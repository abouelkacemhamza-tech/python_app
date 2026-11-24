import axiosInstance from "../axios/axios";

export interface TimeTableRead {
  id: number;
  run_id: number;
  cohort_id: string;
  title: string;
  url: string | null;
  created_at: string | null;
}

const BASE = "/time-tables";

export const getTimeTables = async (): Promise<TimeTableRead[]> => {
  const res = await axiosInstance.get<TimeTableRead[]>(BASE);
  return res.data;
};

export const deleteTimeTable = async (id: number): Promise<void> => {
  await axiosInstance.delete(`${BASE}/${id}`);
};

/** Fetch the protected PDF as a blob URL (owner-only route). */
export const fetchPdfBlobUrl = async (id: number): Promise<string> => {
  const res = await axiosInstance.get(`${BASE}/${id}/download`, { responseType: "blob" });
  return window.URL.createObjectURL(res.data);
};