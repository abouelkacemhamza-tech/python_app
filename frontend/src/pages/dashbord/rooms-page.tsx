import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { z } from "zod";

import {
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom,
} from "@/api/room";
import type {
  RoomRead,
  RoomCreate,
  RoomUpdate,
} from "@/api/room";

import { CrudDataTable } from "@/components/reusable/CrudDataTable";
import { CrudModal } from "@/components/reusable/CrudModal";
import type { FormFieldConfig } from "@/components/reusable/CrudModal";
import { DeleteConfirmDialog } from "@/components/reusable/DeleteConfirmDialog";

const roomSchema = z.object({
  num: z.number().min(1, "Room number is required"),
  room_type: z.string().min(1, "Room type is required"),
});

export default function RoomsPage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const [rooms, setRooms] = useState<RoomRead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomRead | undefined>(undefined);
  const [roomToDelete, setRoomToDelete] = useState<RoomRead | null>(null);

  const fetchRooms = async () => {
    try {
      const data = await getRooms();
      setRooms(data);
    } catch (error) {
      console.error("Failed to fetch rooms:", error);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Rooms");
    void getRooms()
      .then((data) => {
        setRooms(data);
      })
      .catch((error) => {
        console.error("Failed to fetch rooms:", error);
      });
  }, [changeBreadCrumb]);

  const handleAdd = () => {
    setEditingRoom(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (room: RoomRead) => {
    setEditingRoom(room);
    setIsModalOpen(true);
  };

  const handleDelete = (room: RoomRead) => {
    setRoomToDelete(room);
  };

  const confirmDelete = async () => {
    if (!roomToDelete) return;
    try {
      await deleteRoom(roomToDelete.id);
      fetchRooms();
      setRoomToDelete(null);
    } catch (error) {
      console.error("Failed to delete room:", error);
      setRoomToDelete(null);
    }
  };

  const handleSave = async (data: RoomCreate | RoomUpdate) => {
    try {
      if (editingRoom) {
        await updateRoom(editingRoom.id, data as RoomUpdate);
      } else {
        await createRoom(data as RoomCreate);
      }
      fetchRooms();
      setIsModalOpen(false);
    } catch (error) {
      console.error("Failed to save room:", error);
    }
  };

  const columns: ColumnDef<RoomRead>[] = [
    {
      id: "num",
      accessorKey: "num",
      header: "Room Number",
    },
    {
      id: "room_type",
      accessorKey: "room_type",
      header: "Type",
    },
  ];

  const formFields: FormFieldConfig[] = [
    { name: "num", label: "Room Number", type: "number" },
    { name: "room_type", label: "Room Type", type: "text" },
  ];

  return (
    <div>
      <CrudDataTable
        columns={columns}
        data={rooms}
        searchKey="num"
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        title={editingRoom ? "Edit Room" : "Add Room"}
        formFields={formFields}
        validationSchema={roomSchema}
        defaultValues={editingRoom}
      />
      <DeleteConfirmDialog
        isOpen={!!roomToDelete}
        onClose={() => setRoomToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Room"
        description={`Are you sure you want to delete room ${roomToDelete?.num}?`}
      />
    </div>
  );
}