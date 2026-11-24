import axiosInstance from "../axios/axios";

export interface CohortSimple {
  id: string;
  academic_year: number;
  student_count: number;
}

export interface MajorRead {
  id: string;
  name: string;
  cohorts: CohortSimple[];
}

export interface MajorCreate {
  name: string;
}

export interface MajorUpdate {
  name?: string;
}

const BASE = "/majors";

export const getMajors = async (): Promise<MajorRead[]> => {
  const res = await axiosInstance.get<MajorRead[]>(BASE);
  return res.data;
};

export const getMajor = async (id: string): Promise<MajorRead> => {
  const res = await axiosInstance.get<MajorRead>(`${BASE}/${id}`);
  return res.data;
};

export const createMajor = async (data: MajorCreate): Promise<MajorRead> => {
  const res = await axiosInstance.post<MajorRead>(BASE, data);
  return res.data;
};

export const updateMajor = async (id: string, data: MajorUpdate): Promise<MajorRead> => {
  const res = await axiosInstance.put<MajorRead>(`${BASE}/${id}`, data);
  return res.data;
};

export const deleteMajor = async (id: string): Promise<void> => {
  await axiosInstance.delete(`${BASE}/${id}`);
};