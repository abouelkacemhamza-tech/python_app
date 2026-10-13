import axiosInstance from '@/axios/axios';

export interface ProfessorCreate {
  first_name: string;
  last_name: string;
  course_ids?: number[];
  hours_for_week: number;
}

export interface ProfessorUpdate {
  first_name?: string;
  last_name?: string;
  course_ids?: number[];
  hours_for_week?: number;
}

export interface ProfessorRead {
  id: number;
  first_name: string;
  last_name: string;
  hours_for_week: number;
}

export interface CourseRef {
  id: number;
  name: string;
}

// ProfessorRead may include related course references from the backend
export interface ProfessorReadWithRelations extends ProfessorRead {
  courses?: CourseRef[];
}

const BASE = '/professors';

export const getProfessors = async (): Promise<ProfessorReadWithRelations[]> => {
  const resp = await axiosInstance.get<ProfessorReadWithRelations[]>(BASE);
  return resp.data;
};

export const getProfessor = async (id: number): Promise<ProfessorReadWithRelations> => {
  const resp = await axiosInstance.get<ProfessorReadWithRelations>(`${BASE}/${id}`);
  return resp.data;
};

export const createProfessor = async (data: ProfessorCreate): Promise<ProfessorReadWithRelations> => {
  const resp = await axiosInstance.post<ProfessorReadWithRelations>(BASE, data);
  return resp.data;
};

export const updateProfessor = async (id: number, data: ProfessorUpdate): Promise<ProfessorReadWithRelations> => {
  const resp = await axiosInstance.put<ProfessorReadWithRelations>(`${BASE}/${id}`, data);
  return resp.data;
};

export const deleteProfessor = async (id: number): Promise<{ message: string }> => {
  const resp = await axiosInstance.delete<{ message: string }>(`${BASE}/${id}`);
  return resp.data;
};
