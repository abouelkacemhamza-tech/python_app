import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { z } from "zod";

import { getRooms, createRoom, updateRoom, deleteRoom, ACTIVITY_TYPES, ACTIVITY_TYPE_LABELS } from "@/api/room";
import type { RoomRead, RoomCreate, RoomUpdate } from "@/api/room";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";
import { Badge } from "@/components/ui/badge";

const roomSchema = z.object({
  name: z.string().min(1, "Name is required"),
  capacity: z.number().int().min(1, "Capacity must be positive"),
  activity_types: z.array(z.enum(ACTIVITY_TYPES)).min(1, "Select at least one activity type"),
});

export default function RoomsPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [rooms, setRooms] = useState<RoomRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomRead | undefined>(undefined);
  const [roomToDelete, setRoomToDelete] = useState<RoomRead | null>(null);
  const [error, setError] = useState("");

  const fetchRooms = async () => {
    try {
      setRooms(await getRooms());
    } catch (e) {
      console.error("Failed to fetch rooms:", e);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Rooms");
    void fetchRooms();
  }, [changeBreadCrumb]);

  const handleSave = async (data: RoomCreate | RoomUpdate) => {
    setError("");
    try {
      if (editingRoom) {
        await updateRoom(editingRoom.id, data as RoomUpdate);
      } else {
        await createRoom(data as RoomCreate);
      }
      await fetchRooms();
      setIsModalOpen(false);
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Failed to save the room.");
    }
  };

  const confirmDelete = async () => {
    if (!roomToDelete) return;
    setError("");
    try {
      await deleteRoom(roomToDelete.id);
      await fetchRooms();
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(detail || "Failed to delete the room.");
    } finally {
      setRoomToDelete(null);
    }
  };

  const columns: ColumnDef<RoomRead>[] = [
    { id: "id", accessorKey: "id", header: "ID" },
    { id: "name", accessorKey: "name", header: "Room" },
    { id: "capacity", accessorKey: "capacity", header: "Capacity" },
    {
      id: "activity_types",
      header: "Hosts",
      accessorFn: (row) => row.activity_types.join(", "),
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.activity_types.map((t) => (
            <Badge key={t} variant="secondary">
              {ACTIVITY_TYPE_LABELS[t] ?? t}
            </Badge>
          ))}
        </div>
      ),
    },
  ];

  const formFields: FormFieldConfig[] = [
    { name: "name", label: "Room Name", type: "text" },
    { name: "capacity", label: "Capacity", type: "number" },
    {
      name: "activity_types",
      label: "Activity Types",
      type: "multi-select",
      options: ACTIVITY_TYPES.map((t) => ({ label: ACTIVITY_TYPE_LABELS[t], value: t })),
    },
  ];

  return (
    <div>
      {error && <p className="text-sm text-red-600 py-2">{error}</p>}
      <p className="text-xs text-neutral-500 dark:text-neutral-400 pb-3">
        Tick every session type a room can host: COURSE (lecture), TD (tutorial), TP (lab) and
        Cours+TD (the 4h block used by 4h and 6h modules). A room is only used for a session when
        its type matches exactly and its capacity covers the students.
      </p>
      <CrudDataTable
        columns={columns}
        data={rooms}
        searchKey="name"
        onAdd={() => {
          setEditingRoom(undefined);
          setIsModalOpen(true);
        }}
        onEdit={(r) => {
          setEditingRoom(r);
          setIsModalOpen(true);
        }}
        onDelete={(r) => setRoomToDelete(r)}
      />
      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingRoom ? "Edit Room" : "Add Room"}
        formFields={formFields}
        validationSchema={roomSchema}
        defaultValues={editingRoom ?? { capacity: 30, activity_types: [] }}
      />
      <DeleteConfirmDialog
        isOpen={!!roomToDelete}
        onClose={() => setRoomToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Room"
        description={`Delete ${roomToDelete?.name}? (Refused if used by a saved timetable.)`}
      />
    </div>
  );
}