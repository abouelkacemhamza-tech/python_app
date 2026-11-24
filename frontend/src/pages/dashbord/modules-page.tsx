import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";

import { getModules, createModule, updateModule, deleteModule, requiredActivityTypes } from "@/api/module";
import type { ModuleRead } from "@/api/module";
import { getCohorts } from "@/api/cohort";
import type { CohortRead } from "@/api/cohort";
import { getTeachers } from "@/api/teacher";
import type { TeacherRead } from "@/api/teacher";
import { ACTIVITY_TYPE_LABELS } from "@/api/room";
import type { ActivityType } from "@/api/room";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ModuleFormState {
  name: string;
  cohort_id: string;
  weekly_hours: number;
  two_hour_type: ActivityType;
  teachers: Partial<Record<ActivityType, string[]>>;
}

const emptyForm: ModuleFormState = {
  name: "",
  cohort_id: "",
  weekly_hours: 4,
  two_hour_type: "COURSE",
  teachers: {},
};

export default function ModulesPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [modules, setModules] = useState<ModuleRead[]>([]);
  const [cohorts, setCohorts] = useState<CohortRead[]>([]);
  const [teachers, setTeachers] = useState<TeacherRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleRead | undefined>(undefined);
  const [moduleToDelete, setModuleToDelete] = useState<ModuleRead | null>(null);
  const [form, setForm] = useState<ModuleFormState>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    try {
      const [m, c, t] = await Promise.all([getModules(), getCohorts(), getTeachers()]);
      setModules(m);
      setCohorts(c);
      setTeachers(t);
    } catch (e) {
      console.error("Failed to fetch modules page data:", e);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Modules");
    void fetchAll();
  }, [changeBreadCrumb]);

  const requiredTypes = useMemo(
    () => requiredActivityTypes(form.weekly_hours, form.weekly_hours === 2 ? form.two_hour_type : null),
    [form.weekly_hours, form.two_hour_type]
  );

  const openAdd = () => {
    setEditingModule(undefined);
    setForm(emptyForm);
    setError("");
    setIsModalOpen(true);
  };

  const openEdit = (m: ModuleRead) => {
    setEditingModule(m);
    setForm({
      name: m.name,
      cohort_id: m.cohort_id,
      weekly_hours: m.weekly_hours,
      two_hour_type: (m.two_hour_type ?? "COURSE") as ActivityType,
      teachers: Object.fromEntries(
        Object.entries(m.teachers).map(([k, v]) => [k, (v ?? []).map((t) => t.id)])
      ),
    });
    setError("");
    setIsModalOpen(true);
  };

  const setHours = (hours: number) => {
    setForm((f) => {
      const types = requiredActivityTypes(hours, hours === 2 ? f.two_hour_type : null);
      const teachers: Partial<Record<ActivityType, string[]>> = {};
      for (const t of types) teachers[t] = f.teachers[t] ?? [];
      return { ...f, weekly_hours: hours, teachers };
    });
  };

  const setTwoHourType = (t: ActivityType) => {
    setForm((f) => ({ ...f, two_hour_type: t, teachers: { [t]: f.teachers[t] ?? [] } }));
  };

  const toggleTeacher = (atype: ActivityType, id: string) => {
    setForm((f) => {
      const current = f.teachers[atype] ?? [];
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      return { ...f, teachers: { ...f.teachers, [atype]: next } };
    });
  };

  const handleSave = async () => {
    setError("");
    if (!form.name.trim()) return setError("Name is required.");
    if (!form.cohort_id) return setError("Cohort is required.");
    for (const t of requiredTypes) {
      if (!(form.teachers[t] ?? []).length) {
        return setError(`Select at least one teacher for ${ACTIVITY_TYPE_LABELS[t]}.`);
      }
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        weekly_hours: form.weekly_hours,
        two_hour_type: form.weekly_hours === 2 ? form.two_hour_type : null,
        teachers: Object.fromEntries(requiredTypes.map((t) => [t, form.teachers[t] ?? []])),
      };
      if (editingModule) {
        await updateModule(editingModule.id, payload);
      } else {
        await createModule({ ...payload, cohort_id: form.cohort_id });
      }
      await fetchAll();
      setIsModalOpen(false);
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Failed to save the module.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!moduleToDelete) return;
    setError("");
    try {
      await deleteModule(moduleToDelete.id);
      await fetchAll();
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(detail || "Failed to delete the module.");
    } finally {
      setModuleToDelete(null);
    }
  };

  const columns: ColumnDef<ModuleRead>[] = [
    { id: "id", accessorKey: "id", header: "ID" },
    { id: "name", accessorKey: "name", header: "Module" },
    { id: "cohort_label", accessorKey: "cohort_label", header: "Cohort" },
    {
      id: "weekly_hours",
      accessorKey: "weekly_hours",
      header: "Hours/Week",
      cell: ({ row }) => {
        const m = row.original;
        return (
          <span>
            {m.weekly_hours}h{" "}
            <span className="text-xs text-neutral-500">
              ({m.weekly_hours === 2 ? ACTIVITY_TYPE_LABELS[m.two_hour_type ?? "COURSE"] : m.weekly_hours === 4 ? "Cours+TD" : "Cours+TD + TP"})
            </span>
          </span>
        );
      },
    },
    {
      id: "teachers",
      header: "Teachers",
      accessorFn: (row) =>
        Object.values(row.teachers).flat().map((t) => t?.name ?? "").join(", "),
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          {Object.entries(row.original.teachers).map(([atype, list]) => (
            <div key={atype} className="flex flex-wrap items-center gap-1">
              <Badge variant="outline" className="text-[10px]">
                {ACTIVITY_TYPE_LABELS[atype as ActivityType] ?? atype}
              </Badge>
              <span className="text-xs">{(list ?? []).map((t) => t.name).join(", ")}</span>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div>
      {error && !isModalOpen && <p className="text-sm text-red-600 py-2">{error}</p>}
      <CrudDataTable
        columns={columns}
        data={modules}
        searchKey="name"
        onAdd={openAdd}
        onEdit={openEdit}
        onDelete={(m) => setModuleToDelete(m)}
      />

      <Dialog open={isModalOpen} onOpenChange={(o) => !o && setIsModalOpen(false)}>
        <DialogContent className="sm:max-w-[520px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingModule ? `Edit ${editingModule.id}` : "Add Module"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="module-name">Module Name</Label>
              <Input
                id="module-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Databases"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Cohort</Label>
              <Select
                value={form.cohort_id}
                onValueChange={(v) => setForm((f) => ({ ...f, cohort_id: v }))}
                disabled={!!editingModule}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a cohort" />
                </SelectTrigger>
                <SelectContent>
                  {cohorts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.major_name}   Year {c.academic_year} ({c.student_count} students)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editingModule && (
                <p className="text-xs text-neutral-500">The cohort cannot be changed after creation.</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Weekly Hours</Label>
                <Select value={String(form.weekly_hours)} onValueChange={(v) => setHours(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2h</SelectItem>
                    <SelectItem value="4">4h (Cours+TD block)</SelectItem>
                    <SelectItem value="6">6h (Cours+TD + TP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.weekly_hours === 2 && (
                <div className="space-y-1.5">
                  <Label>Session Type</Label>
                  <Select value={form.two_hour_type} onValueChange={(v) => setTwoHourType(v as ActivityType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COURSE">Cours</SelectItem>
                      <SelectItem value="TD">TD</SelectItem>
                      <SelectItem value="TP">TP (one session per group)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {requiredTypes.map((atype) => (
              <div key={atype} className="space-y-1.5">
                <Label>
                  Teachers   {ACTIVITY_TYPE_LABELS[atype]}{" "}
                  <span className="text-neutral-500 font-normal">(allowed to teach this part)</span>
                </Label>
                <div className="max-h-36 overflow-y-auto rounded-md border p-2 space-y-1">
                  {teachers.length === 0 && (
                    <p className="text-xs text-neutral-500">No teachers yet   create teachers first.</p>
                  )}
                  {teachers.map((t) => {
                    const checked = (form.teachers[atype] ?? []).includes(t.id);
                    return (
                      <label key={t.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTeacher(atype, t.id)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        <span>{t.name}</span>
                        <span className="text-xs text-neutral-400">({t.max_weekly_hours}h max)</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        isOpen={!!moduleToDelete}
        onClose={() => setModuleToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Module"
        description={`Delete ${moduleToDelete?.name}? (Refused if used by a saved timetable.)`}
      />
    </div>
  );
}