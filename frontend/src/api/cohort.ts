import axiosInstance from "../axios/axios";

export interface TPGroupRead {
  id: string;
  student_count: number;
}

export interface CohortRead {
  id: string;
  major_id: string;
  major_name: string;
  academic_year: number;
  student_count: number;
  tp_groups: TPGroupRead[];
}

export interface CohortCreate {
  major_id: string;
  academic_year: number;
  student_count: number;
  tp_group_count: number;
}

export interface CohortUpdate {
  student_count?: number;
  tp_group_count?: number;
  tp_group_sizes?: number[];
}

const BASE = "/cohorts";

export const getCohorts = async (): Promise<CohortRead[]> => {
  const res = await axiosInstance.get<CohortRead[]>(BASE);
  return res.data;
};

export const getCohort = async (id: string): Promise<CohortRead> => {
  const res = await axiosInstance.get<CohortRead>(`${BASE}/${id}`);
  return res.data;
};

export const createCohort = async (data: CohortCreate): Promise<CohortRead> => {
  const res = await axiosInstance.post<CohortRead>(BASE, data);
  return res.data;
};

export const updateCohort = async (id: string, data: CohortUpdate): Promise<CohortRead> => {
  const res = await axiosInstance.put<CohortRead>(`${BASE}/${id}`, data);
  return res.data;
};

export const deleteCohort = async (id: string): Promise<void> => {
  await axiosInstance.delete(`${BASE}/${id}`);
};