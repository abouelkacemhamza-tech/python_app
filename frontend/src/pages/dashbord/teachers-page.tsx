import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { z } from "zod";

import { getTeachers, createTeacher, updateTeacher, deleteTeacher } from "@/api/teacher";
import type { TeacherRead, TeacherCreate, TeacherUpdate } from "@/api/teacher";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";

const teacherSchema = z.object({
  name: z.string().min(1, "Name is required"),
  max_weekly_hours: z.number().int().min(1, "Hours must be positive").max(40),
});

export default function TeachersPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [teachers, setTeachers] = useState<TeacherRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherRead | undefined>(undefined);
  const [teacherToDelete, setTeacherToDelete] = useState<TeacherRead | null>(null);
  const [error, setError] = useState("");

  const fetchTeachers = async () => {
    try {
      setTeachers(await getTeachers());
    } catch (e) {
      console.error("Failed to fetch teachers:", e);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Teachers");
    void fetchTeachers();
  }, [changeBreadCrumb]);

  const handleSave = async (data: TeacherCreate | TeacherUpdate) => {
    setError("");
    try {
      if (editingTeacher) {
        await updateTeacher(editingTeacher.id, data as TeacherUpdate);
      } else {
        await createTeacher(data as TeacherCreate);
      }
      await fetchTeachers();
      setIsModalOpen(false);
    } catch (e) {
      console.error("Failed to save teacher:", e);
      setError("Failed to save the teacher.");
    }
  };

  const confirmDelete = async () => {
    if (!teacherToDelete) return;
    setError("");
    try {
      await deleteTeacher(teacherToDelete.id);
      await fetchTeachers();
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(detail || "Failed to delete the teacher.");
    } finally {
      setTeacherToDelete(null);
    }
  };

  const columns: ColumnDef<TeacherRead>[] = [
    { id: "id", accessorKey: "id", header: "ID" },
    { id: "name", accessorKey: "name", header: "Name" },
    { id: "max_weekly_hours", accessorKey: "max_weekly_hours", header: "Max Hours/Week" },
  ];

  const formFields: FormFieldConfig[] = [
    { name: "name", label: "Full Name", type: "text" },
    { name: "max_weekly_hours", label: "Max Weekly Hours", type: "number" },
  ];

  return (
    <div>
      {error && <p className="text-sm text-red-600 py-2">{error}</p>}
      <CrudDataTable
        columns={columns}
        data={teachers}
        searchKey="name"
        onAdd={() => {
          setEditingTeacher(undefined);
          setIsModalOpen(true);
        }}
        onEdit={(t) => {
          setEditingTeacher(t);
          setIsModalOpen(true);
        }}
        onDelete={(t) => setTeacherToDelete(t)}
      />
      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingTeacher ? "Edit Teacher" : "Add Teacher"}
        formFields={formFields}
        validationSchema={teacherSchema}
        defaultValues={editingTeacher ?? { max_weekly_hours: 12 }}
      />
      <DeleteConfirmDialog
        isOpen={!!teacherToDelete}
        onClose={() => setTeacherToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Teacher"
        description={`Delete ${teacherToDelete?.name}? They will be removed from all module teacher lists (refused if used by a saved timetable).`}
      />
    </div>
  );
}