import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";

import { z } from "zod";
import {
  getProfessors,
  createProfessor,
  updateProfessor,
  deleteProfessor,
} from "@/api/professor";
import { getCourses } from "@/api/course"; // Import getCourses
import type {
  ProfessorRead,
  ProfessorCreate,
  ProfessorUpdate,
  ProfessorReadWithRelations,
} from "@/api/professor";
import type { CourseRead } from "@/api/course"; // Import CourseRead type
import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";


const professorSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  hours_for_week: z.number().min(0, "Hours must be positive"),
  course_ids: z.array(z.number()).optional(),
});

export default function ProfessorsPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [professors, setProfessors] = useState<ProfessorReadWithRelations[]>([]);
  const [courses, setCourses] = useState<CourseRead[]>([]); // State for courses
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProfessor, setEditingProfessor] = useState<
    ProfessorRead | undefined
  >(undefined);
  const [professorToDelete, setProfessorToDelete] = useState<ProfessorReadWithRelations | null>(null);

  const fetchProfessors = async () => {
    try {
      const data = await getProfessors();
      setProfessors(data);
    } catch (error) {
      console.error("Failed to fetch professors:", error);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Professors");
    void Promise.all([getProfessors(), getCourses()])
      .then(([professorsData, coursesData]) => {
        setProfessors(professorsData);
        setCourses(coursesData);
      })
      .catch((error) => {
        console.error("Failed to fetch professors page data:", error);
      });
  }, [changeBreadCrumb]);

  const handleAdd = () => {
    setEditingProfessor(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (p: ProfessorReadWithRelations) => {
    // Map existing courses to IDs for the form
    const formValues = {
      ...p,
      course_ids: p.courses ? p.courses.map(c => c.id) : []
    }
    setEditingProfessor(formValues);
    setIsModalOpen(true);
  };

  const handleDelete = (p: ProfessorReadWithRelations) => {
    setProfessorToDelete(p);
  };

  const confirmDelete = async () => {
    if (!professorToDelete) return;
    try {
      await deleteProfessor(professorToDelete.id);
      fetchProfessors();
      setProfessorToDelete(null);
    } catch (error) {
      console.error("Failed to delete professor:", error);
      alert("Failed to delete professor. Check console.");
      setProfessorToDelete(null);
    }
  };

  const handleSave = async (data: ProfessorCreate | ProfessorUpdate) => {
    try {
      console.log("Submitting professor data:", data);
      if (editingProfessor) {
        await updateProfessor(editingProfessor.id, data);
      } else {
        await createProfessor(data as ProfessorCreate);
      }
      fetchProfessors();
      setIsModalOpen(false);
    } catch (error: unknown) {
      console.error("Failed to save professor:", error);
      const responseData = (error as { response?: { data?: { detail?: unknown } } }).response?.data;
      if (responseData) {
        console.error("Server validation details:", responseData);
        alert(`Failed to save: ${JSON.stringify(responseData.detail || responseData)}`);
      } else {
        alert("Failed to save professor. Check console for details.");
      }
    }
  };

  const columns: ColumnDef<ProfessorReadWithRelations>[] = [
    {
      id: "first_name",
      accessorKey: "first_name",
      header: "First name",
    },
    {
      id: "last_name",
      accessorKey: "last_name",
      header: "Last name",
    },
    {
      id: "hours_for_week",
      accessorKey: "hours_for_week",
      header: "Hours/Week",
    },
    {
      id: "courses",
      accessorFn: (row) => (row.courses ? row.courses.map((c) => c.name).join(", ") : ""),
      header: "Courses",
    },
  ];

  const formFields: FormFieldConfig[] = [
    { name: "first_name", label: "First name", type: "text" },
    { name: "last_name", label: "Last name", type: "text" },
    { name: "hours_for_week", label: "Hours/Week", type: "number" },
    {
      name: "course_ids",
      label: "Courses",
      type: "multi-select",
      options: courses.map(c => ({ label: c.name, value: c.id }))
    },
  ];

  return (
    <div>
      <CrudDataTable
        columns={columns}
        data={professors}
        searchKey="first_name"
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingProfessor ? "Edit Professor" : "Add Professor"}
        formFields={formFields}
        validationSchema={professorSchema}
        defaultValues={editingProfessor}
      />

      <AlertDialog open={!!professorToDelete} onOpenChange={(open) => !open && setProfessorToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the professor
              {professorToDelete && ` ${professorToDelete.first_name} ${professorToDelete.last_name}`} and remove their data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white">Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
