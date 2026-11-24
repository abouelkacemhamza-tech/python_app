import axiosInstance from "../axios/axios";

export interface TeacherRead {
  id: string;
  name: string;
  max_weekly_hours: number;
}

export interface TeacherCreate {
  name: string;
  max_weekly_hours: number;
}

export interface TeacherUpdate {
  name?: string;
  max_weekly_hours?: number;
}

const BASE = "/teachers";

export const getTeachers = async (): Promise<TeacherRead[]> => {
  const res = await axiosInstance.get<TeacherRead[]>(BASE);
  return res.data;
};

export const getTeacher = async (id: string): Promise<TeacherRead> => {
  const res = await axiosInstance.get<TeacherRead>(`${BASE}/${id}`);
  return res.data;
};

export const createTeacher = async (data: TeacherCreate): Promise<TeacherRead> => {
  const res = await axiosInstance.post<TeacherRead>(BASE, data);
  return res.data;
};

export const updateTeacher = async (id: string, data: TeacherUpdate): Promise<TeacherRead> => {
  const res = await axiosInstance.put<TeacherRead>(`${BASE}/${id}`, data);
  return res.data;
};

export const deleteTeacher = async (id: string): Promise<void> => {
  await axiosInstance.delete(`${BASE}/${id}`);
};