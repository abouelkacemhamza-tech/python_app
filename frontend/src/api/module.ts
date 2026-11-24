import axiosInstance from "../axios/axios";
import type { ActivityType } from "./room";
import type { TeacherRead } from "./teacher";

export const WEEKLY_HOURS_CHOICES = [2, 4, 6] as const;
export const TWO_HOUR_TYPES = ["COURSE", "TD", "TP"] as const;

/** Activity types a module needs teachers for (mirrors the backend rule). */
export const requiredActivityTypes = (
  weeklyHours: number,
  twoHourType: string | null
): ActivityType[] => {
  if (weeklyHours === 2) return [twoHourType as ActivityType];
  if (weeklyHours === 4) return ["COURSE_TD"];
  return ["COURSE_TD", "TP"];
};

export interface ModuleRead {
  id: string;
  name: string;
  cohort_id: string;
  cohort_label: string;
  weekly_hours: number;
  two_hour_type: ActivityType | null;
  teachers: Partial<Record<ActivityType, TeacherRead[]>>;
}

export interface ModuleCreate {
  name: string;
  cohort_id: string;
  weekly_hours: number;
  two_hour_type?: ActivityType | null;
  teachers: Partial<Record<ActivityType, string[]>>;
}

export interface ModuleUpdate {
  name?: string;
  weekly_hours?: number;
  two_hour_type?: ActivityType | null;
  teachers?: Partial<Record<ActivityType, string[]>>;
}

const BASE = "/modules";

export const getModules = async (): Promise<ModuleRead[]> => {
  const res = await axiosInstance.get<ModuleRead[]>(BASE);
  return res.data;
};

export const getModule = async (id: string): Promise<ModuleRead> => {
  const res = await axiosInstance.get<ModuleRead>(`${BASE}/${id}`);
  return res.data;
};

export const createModule = async (data: ModuleCreate): Promise<ModuleRead> => {
  const res = await axiosInstance.post<ModuleRead>(BASE, data);
  return res.data;
};

export const updateModule = async (id: string, data: ModuleUpdate): Promise<ModuleRead> => {
  const res = await axiosInstance.put<ModuleRead>(`${BASE}/${id}`, data);
  return res.data;
};

export const deleteModule = async (id: string): Promise<void> => {
  await axiosInstance.delete(`${BASE}/${id}`);
};