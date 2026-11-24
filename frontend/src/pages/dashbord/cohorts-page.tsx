import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { z } from "zod";

import { getCohorts, createCohort, updateCohort, deleteCohort } from "@/api/cohort";
import type { CohortRead, CohortCreate, CohortUpdate } from "@/api/cohort";
import { getMajors } from "@/api/major";
import type { MajorRead } from "@/api/major";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";

const createSchema = z.object({
  major_id: z.string().min(1, "Major is required"),
  academic_year: z.number().int().min(1).max(10),
  student_count: z.number().int().min(1, "Student count must be positive"),
  tp_group_count: z.number().int().min(1, "At least one TP group"),
});

const editSchema = z.object({
  student_count: z.number().int().min(1, "Student count must be positive"),
  tp_group_count: z.number().int().min(1, "At least one TP group"),
});

export default function CohortsPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [cohorts, setCohorts] = useState<CohortRead[]>([]);
  const [majors, setMajors] = useState<MajorRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCohort, setEditingCohort] = useState<CohortRead | undefined>(undefined);
  const [cohortToDelete, setCohortToDelete] = useState<CohortRead | null>(null);
  const [error, setError] = useState("");

  const fetchAll = async () => {
    try {
      const [c, m] = await Promise.all([getCohorts(), getMajors()]);
      setCohorts(c);
      setMajors(m);
    } catch (e) {
      console.error("Failed to fetch cohorts:", e);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Cohorts");
    void fetchAll();
  }, [changeBreadCrumb]);

  const handleSave = async (data: CohortCreate | CohortUpdate) => {
    setError("");
    try {
      if (editingCohort) {
        await updateCohort(editingCohort.id, data as CohortUpdate);
      } else {
        await createCohort(data as CohortCreate);
      }
      await fetchAll();
      setIsModalOpen(false);
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Failed to save the cohort.");
    }
  };

  const confirmDelete = async () => {
    if (!cohortToDelete) return;
    setError("");
    try {
      await deleteCohort(cohortToDelete.id);
      await fetchAll();
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(detail || "Failed to delete the cohort.");
    } finally {
      setCohortToDelete(null);
    }
  };

  const columns: ColumnDef<CohortRead>[] = [
    { id: "id", accessorKey: "id", header: "ID" },
    { id: "major_name", accessorKey: "major_name", header: "Major" },
    { id: "academic_year", accessorKey: "academic_year", header: "Year" },
    { id: "student_count", accessorKey: "student_count", header: "Students" },
    {
      id: "tp_groups",
      header: "TP Groups",
      accessorFn: (row) =>
        row.tp_groups
          .map((g) => `${g.id.split("_").pop()}: ${g.student_count}`)
          .join(", "),
    },
  ];

  const createFields: FormFieldConfig[] = [
    {
      name: "major_id",
      label: "Major",
      type: "select",
      options: majors.map((m) => ({ label: m.name, value: m.id })),
    },
    { name: "academic_year", label: "Academic Year (1, 2, 3...)", type: "number" },
    { name: "student_count", label: "Student Count", type: "number" },
    { name: "tp_group_count", label: "Number of TP Groups", type: "number" },
  ];

  const editFields: FormFieldConfig[] = [
    { name: "student_count", label: "Student Count", type: "number" },
    { name: "tp_group_count", label: "Number of TP Groups (re-splits evenly)", type: "number" },
  ];

  return (
    <div>
      {error && <p className="text-sm text-red-600 py-2">{error}</p>}
      <CrudDataTable
        columns={columns}
        data={cohorts}
        searchKey="major_name"
        onAdd={() => {
          setEditingCohort(undefined);
          setIsModalOpen(true);
        }}
        onEdit={(c) => {
          setEditingCohort(c);
          setIsModalOpen(true);
        }}
        onDelete={(c) => setCohortToDelete(c)}
      />
      <CrudModal
        isOpen={isModalOpen && !editingCohort}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title="Add Cohort"
        formFields={createFields}
        validationSchema={createSchema}
        defaultValues={{ academic_year: 1, student_count: 60, tp_group_count: 4 }}
      />
      <CrudModal
        isOpen={isModalOpen && !!editingCohort}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingCohort ? `Edit ${editingCohort.id}` : "Edit Cohort"}
        formFields={editFields}
        validationSchema={editSchema}
        defaultValues={
          editingCohort
            ? {
                student_count: editingCohort.student_count,
                tp_group_count: editingCohort.tp_groups.length,
              }
            : undefined
        }
      />
      <DeleteConfirmDialog
        isOpen={!!cohortToDelete}
        onClose={() => setCohortToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Cohort"
        description={`Delete ${cohortToDelete?.id}? Its modules and TP groups will be removed (refused if used by a saved timetable).`}
      />
    </div>
  );
}