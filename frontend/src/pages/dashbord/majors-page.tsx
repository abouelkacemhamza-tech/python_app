import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { z } from "zod";

import { getMajors, createMajor, updateMajor, deleteMajor } from "@/api/major";
import type { MajorRead, MajorCreate, MajorUpdate } from "@/api/major";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";

const majorSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

export default function MajorsPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [majors, setMajors] = useState<MajorRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMajor, setEditingMajor] = useState<MajorRead | undefined>(undefined);
  const [majorToDelete, setMajorToDelete] = useState<MajorRead | null>(null);
  const [error, setError] = useState("");

  const fetchMajors = async () => {
    try {
      setMajors(await getMajors());
    } catch (e) {
      console.error("Failed to fetch majors:", e);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Majors");
    void fetchMajors();
  }, [changeBreadCrumb]);

  const handleSave = async (data: MajorCreate | MajorUpdate) => {
    setError("");
    try {
      if (editingMajor) {
        await updateMajor(editingMajor.id, data as MajorUpdate);
      } else {
        await createMajor(data as MajorCreate);
      }
      await fetchMajors();
      setIsModalOpen(false);
    } catch (e) {
      console.error("Failed to save major:", e);
      setError("Failed to save the major.");
    }
  };

  const confirmDelete = async () => {
    if (!majorToDelete) return;
    setError("");
    try {
      await deleteMajor(majorToDelete.id);
      await fetchMajors();
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(detail || "Failed to delete the major.");
    } finally {
      setMajorToDelete(null);
    }
  };

  const columns: ColumnDef<MajorRead>[] = [
    { id: "id", accessorKey: "id", header: "ID" },
    { id: "name", accessorKey: "name", header: "Major Name" },
    {
      id: "cohorts",
      header: "Years (cohorts)",
      accessorFn: (row) =>
        row.cohorts.map((c) => `Y${c.academic_year} (${c.student_count})`).join(", ") || " ",
    },
  ];

  const formFields: FormFieldConfig[] = [
    { name: "name", label: "Major Name", type: "text" },
  ];

  return (
    <div>
      {error && <p className="text-sm text-red-600 py-2">{error}</p>}
      <CrudDataTable
        columns={columns}
        data={majors}
        searchKey="name"
        onAdd={() => {
          setEditingMajor(undefined);
          setIsModalOpen(true);
        }}
        onEdit={(m) => {
          setEditingMajor(m);
          setIsModalOpen(true);
        }}
        onDelete={(m) => setMajorToDelete(m)}
      />
      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingMajor ? "Edit Major" : "Add Major"}
        formFields={formFields}
        validationSchema={majorSchema}
        defaultValues={editingMajor}
      />
      <DeleteConfirmDialog
        isOpen={!!majorToDelete}
        onClose={() => setMajorToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Major"
        description={`Delete ${majorToDelete?.name}? All its cohorts and modules will be removed (refused if used by a saved timetable).`}
      />
    </div>
  );
}