import axiosInstance from "../axios/axios";
import type { ActivityType } from "./room";

export type GenerationMode = "best" | "rl" | "greedy";

export interface SolverRunSummary {
  method: string;
  valid: boolean;
  complete: boolean;
  completion: number;
  hard_violations: number;
  soft_score: number;
  seconds: number;
  failure_reason: string | null;
  backtracks: number;
}

/** One scheduled session   same structure as the timetablegen package JSON. */
export interface Placement {
  activity_id: string;
  module_id: string;
  module_name: string;
  major_id: string;
  year_id: string;
  activity_type: ActivityType;
  group_id: string | null;
  group_size: number | null;
  day: "MON" | "TUE" | "WED" | "THU" | "FRI";
  start_slot: "S1" | "S2" | "S3" | "S4";
  end_slot: "S1" | "S2" | "S3" | "S4";
  start_time: string;
  end_time: string;
  teacher_id: string;
  teacher_name: string;
  room_id: string;
  room_name: string;
  duration_hours: number;
  student_count: number;
}

export interface TimetableData {
  instance_id: string;
  schema_version: string;
  run_id: number;
  method: string;
  mode: string;
  generated_at: string;
  n_activities: number;
  valid: boolean;
  hard_violations: number;
  soft_score: number;
  placements: Placement[];
}

export interface GenerationResult {
  valid: boolean;
  run_id: number | null;
  method: string;
  mode: string;
  n_activities: number;
  completion: number;
  hard_violations: number;
  soft_score: number;
  seconds: number;
  saved: boolean;
  runs: SolverRunSummary[];
  message: string;
  data: TimetableData | null;
}

export interface RunSummary {
  id: number;
  created_at: string;
  method: string;
  mode: string;
  is_valid: boolean;
  hard_violations: number;
  soft_score: number | null;
  is_published: boolean;
  n_placements: number;
}

export interface CohortInfo {
  id: string;
  major_id: string;
  major_name: string;
  academic_year: number;
  student_count: number;
  label: string;
}

export interface RunDetail {
  run: RunSummary;
  data: TimetableData | null;
  cohorts: CohortInfo[];
}

export interface GenerationOverview {
  majors: number;
  cohorts: number;
  tp_groups: number;
  teachers: number;
  rooms: number;
  modules: number;
  weekly_teaching_hours: number;
  teacher_capacity_hours: number;
  rooms_by_type: Record<string, number>;
}

export interface ValidateResponse {
  published: boolean;
  run_id: number;
  pdfs: import("./time-table").TimeTableRead[];
}

export const generateSchedule = async (mode: GenerationMode): Promise<GenerationResult> => {
  const res = await axiosInstance.post<GenerationResult>(`/generation/generate?mode=${mode}`);
  return res.data;
};

export const getGenerationOverview = async (): Promise<GenerationOverview> => {
  const res = await axiosInstance.get<GenerationOverview>("/generation/data");
  return res.data;
};

export const getRuns = async (): Promise<RunSummary[]> => {
  const res = await axiosInstance.get<RunSummary[]>("/generation/runs");
  return res.data;
};

export const getRun = async (runId: number): Promise<RunDetail> => {
  const res = await axiosInstance.get<RunDetail>(`/generation/runs/${runId}`);
  return res.data;
};

export const deleteRun = async (runId: number): Promise<void> => {
  await axiosInstance.delete(`/generation/runs/${runId}`);
};

export const validateRun = async (runId: number): Promise<ValidateResponse> => {
  const res = await axiosInstance.post<ValidateResponse>(`/generation/runs/${runId}/validate`);
  return res.data;
};