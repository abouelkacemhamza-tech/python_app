import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { z } from "zod";

import {
  getFields,
  createField,
  updateField,
  deleteField,
} from "@/api/field";
import { getCourses } from "@/api/course";
import type {
  FieldRead,
  FieldCreate,
  FieldUpdate,
} from "@/api/field";
import type { CourseRead } from "@/api/course";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";

const fieldSchema = z.object({
  name: z.string().min(1, "Name is required"),
  course_ids: z.array(z.number()).min(1, "At least one course is required"),
});

export default function FieldsPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [fields, setFields] = useState<FieldRead[]>([]);
  const [courses, setCourses] = useState<CourseRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<FieldRead | undefined>(undefined);
  const [fieldToDelete, setFieldToDelete] = useState<FieldRead | null>(null);

  const fetchFields = async () => {
    try {
      const data = await getFields();
      setFields(data);
    } catch (error) {
      console.error("Failed to fetch fields:", error);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Fields");
    void Promise.all([getFields(), getCourses()])
      .then(([fieldsData, coursesData]) => {
        setFields(fieldsData);
        setCourses(coursesData);
      })
      .catch((error) => {
        console.error("Failed to fetch fields page data:", error);
      });
  }, [changeBreadCrumb]);

  const handleAdd = () => {
    setEditingField(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (field: FieldRead) => {
    // Map objects to IDs for the form
    const formValues = {
      ...field,
      course_ids: field.courses.map(c => c.id)
    }
    setEditingField(formValues);
    setIsModalOpen(true);
  };

  const handleDelete = (field: FieldRead) => {
    setFieldToDelete(field);
  };

  const confirmDelete = async () => {
    if (!fieldToDelete) return;
    try {
      await deleteField(fieldToDelete.id);
      fetchFields();
      setFieldToDelete(null);
    } catch (error) {
      console.error("Failed to delete field:", error);
      setFieldToDelete(null);
    }
  };

  const handleSave = async (data: FieldCreate | FieldUpdate) => {
    try {
      if (editingField) {
        await updateField(editingField.id, data as FieldUpdate);
      } else {
        await createField(data as FieldCreate);
      }
      fetchFields();
      setIsModalOpen(false);
    } catch (error) {
      console.error("Failed to save field:", error);
    }
  };

  const columns: ColumnDef<FieldRead>[] = [
    {
      id: "name",
      accessorKey: "name",
      header: "Field Name",
    },
    {
      id: "courses",
      header: "Courses",
      accessorFn: (row) => row.courses.map(c => c.name).join(", "),
    },
  ];

  const formFields: FormFieldConfig[] = [
    { name: "name", label: "Field Name", type: "text" },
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
        data={fields}
        searchKey="name"
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingField ? "Edit Field" : "Add Field"}
        formFields={formFields}
        validationSchema={fieldSchema}
        defaultValues={editingField}
      />
      <DeleteConfirmDialog
        isOpen={!!fieldToDelete}
        onClose={() => setFieldToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Field"
        description={`Are you sure you want to delete field ${fieldToDelete?.name}?`}
      />
    </div>
  );
}