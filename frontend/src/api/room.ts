import axiosInstance from "../axios/axios";

export const ACTIVITY_TYPES = ["COURSE", "TD", "TP", "COURSE_TD"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  COURSE: "Cours",
  TD: "TD",
  TP: "TP",
  COURSE_TD: "Cours+TD",
};

export interface RoomRead {
  id: string;
  name: string;
  capacity: number;
  activity_types: ActivityType[];
}

export interface RoomCreate {
  name: string;
  capacity: number;
  activity_types: ActivityType[];
}

export interface RoomUpdate {
  name?: string;
  capacity?: number;
  activity_types?: ActivityType[];
}

const BASE = "/rooms";

export const getRooms = async (): Promise<RoomRead[]> => {
  const res = await axiosInstance.get<RoomRead[]>(BASE);
  return res.data;
};

export const getRoom = async (id: string): Promise<RoomRead> => {
  const res = await axiosInstance.get<RoomRead>(`${BASE}/${id}`);
  return res.data;
};

export const createRoom = async (data: RoomCreate): Promise<RoomRead> => {
  const res = await axiosInstance.post<RoomRead>(BASE, data);
  return res.data;
};

export const updateRoom = async (id: string, data: RoomUpdate): Promise<RoomRead> => {
  const res = await axiosInstance.put<RoomRead>(`${BASE}/${id}`, data);
  return res.data;
};

export const deleteRoom = async (id: string): Promise<void> => {
  await axiosInstance.delete(`${BASE}/${id}`);
};