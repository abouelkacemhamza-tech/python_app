import axiosInstance from "../axios/axios";

export interface FieldCreate {
  name: string;
  course_ids: number[];
}

export interface FieldUpdate {
  name?: string | null;
  course_ids?: number[] | null;
}

export interface FieldRead {
  id: number;
  name: string;
  courses: { id: number; name: string }[];
}

const FIELDS_BASE_URL = "/fields";

export const getFields = async (): Promise<FieldRead[]> => {
  const res = await axiosInstance.get<FieldRead[]>(FIELDS_BASE_URL);
  return res.data;
};

export const createField = async (
  data: FieldCreate
): Promise<FieldRead> => {
  const res = await axiosInstance.post<FieldRead>(FIELDS_BASE_URL, data);
  return res.data;
};

export const updateField = async (
  id: number,
  data: FieldUpdate
): Promise<FieldRead> => {
  const res = await axiosInstance.put<FieldRead>(
    `${FIELDS_BASE_URL}/${id}`,
    data
  );
  return res.data;
};

export const deleteField = async (id: number): Promise<void> => {
  await axiosInstance.delete(`${FIELDS_BASE_URL}/${id}`);
};
