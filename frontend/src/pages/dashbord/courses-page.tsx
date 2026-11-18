import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { z } from "zod";

import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} from "@/api/course";
import { getProfessors } from "@/api/professor";
import type {
  CourseRead,
  CourseCreate,
  CourseUpdate,
} from "@/api/course";
import type { ProfessorRead } from "@/api/professor";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";

const courseSchema = z.object({
  name: z.string().min(1, "Name is required"),
  professor_ids: z.array(z.number()).optional(),
  td_hours: z.number().min(0),
  tp_hours: z.number().min(0),
  cours_hours: z.number().min(0),
});

export default function CoursesPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [courses, setCourses] = useState<CourseRead[]>([]);
  const [professors, setProfessors] = useState<ProfessorRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseRead | undefined>(undefined);
  const [courseToDelete, setCourseToDelete] = useState<CourseRead | null>(null);

  const fetchCourses = async () => {
    try {
      const data = await getCourses();
      setCourses(data);
    } catch (error) {
      console.error("Failed to fetch courses:", error);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Courses");
    void Promise.all([getCourses(), getProfessors()])
      .then(([coursesData, professorsData]) => {
        setCourses(coursesData);
        setProfessors(professorsData);
      })
      .catch((error) => {
        console.error("Failed to fetch courses page data:", error);
      });
  }, [changeBreadCrumb]);

  const handleAdd = () => {
    setEditingCourse(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (course: CourseRead) => {
    const formValues = {
      ...course,
      professor_ids: course.professors.map(p => p.id),
      // Map initial hours from enrollments if available, otherwise 0
      td_hours: course.enrollments.find(e => e.type_id === 2)?.nbr_hours || 0,
      tp_hours: course.enrollments.find(e => e.type_id === 3)?.nbr_hours || 0,
      cours_hours: course.enrollments.find(e => e.type_id === 1)?.nbr_hours || 0,
    }
    setEditingCourse(formValues);
    setIsModalOpen(true);
  };

  const handleDelete = (course: CourseRead) => {
    setCourseToDelete(course);
  };

  const confirmDelete = async () => {
    if (!courseToDelete) return;
    try {
      await deleteCourse(courseToDelete.id);
      fetchCourses();
      setCourseToDelete(null);
    } catch (error) {
      console.error("Failed to delete course:", error);
      setCourseToDelete(null);
    }
  };

  const handleSave = async (data: CourseCreate | CourseUpdate) => {
    try {
      if (editingCourse) {
        await updateCourse(editingCourse.id, data as CourseUpdate);
      } else {
        await createCourse(data as CourseCreate);
      }
      fetchCourses();
      setIsModalOpen(false);
    } catch (error) {
      console.error("Failed to save course:", error);
    }
  };

  const columns: ColumnDef<CourseRead>[] = [
    {
      id: "name",
      accessorKey: "name",
      header: "Course Name",
    },
    {
      id: "cours_hours",
      header: "Cours",
      accessorFn: (row) => row.enrollments.find(e => e.type_id === 1)?.nbr_hours || 0,
    },
    {
      id: "td_hours",
      header: "TD",
      accessorFn: (row) => row.enrollments.find(e => e.type_id === 2)?.nbr_hours || 0,
    },
    {
      id: "tp_hours",
      header: "TP",
      accessorFn: (row) => row.enrollments.find(e => e.type_id === 3)?.nbr_hours || 0,
    },
  ];

  const formFields: FormFieldConfig[] = [
    { name: "name", label: "Course Name", type: "text" },
    {
      name: "professor_ids",
      label: "Professors",
      type: "multi-select",
      options: professors.map(p => ({ label: `${p.first_name} ${p.last_name}`, value: p.id }))
    },
    { name: "td_hours", label: "TD Hours", type: "number" },
    { name: "tp_hours", label: "TP Hours", type: "number" },
    { name: "cours_hours", label: "Course Hours", type: "number" },
  ];

  return (
    <div>
      <CrudDataTable
        columns={columns}
        data={courses}
        searchKey="name"
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingCourse ? "Edit Course" : "Add Course"}
        formFields={formFields}
        validationSchema={courseSchema}
        defaultValues={editingCourse}
      />
      <DeleteConfirmDialog
        isOpen={!!courseToDelete}
        onClose={() => setCourseToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Course"
        description={`Are you sure you want to delete course ${courseToDelete?.name}?`}
      />
    </div>
  );
}
