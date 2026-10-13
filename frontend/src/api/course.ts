// src/api/course.ts

import axiosInstance from "../axios/axios";

// --- Interfaces based on FastAPI Course schemas ---

export interface ProfessorSimple {
  id: number;
  first_name: string;
  last_name: string;
}

export interface EnrollmentRead {
  // FIX 1: Use 'type_id' instead of 'id_type'
  type_id: number;
  // FIX 2: Use 'course_id' instead of 'id_course'
  course_id: number;
  // FIX 3: Use 'nbr_hours' (plural) instead of 'nbr_hour'
  nbr_hours: number;

  courses?: CourseSimple[];
  types?: TypeSimple[];
}

export interface CourseSimple {
  id: number;
  name: string;
}

export interface TypeSimple {
  id: number;
  name: string;
}

export interface CourseCreate {
  name: string;
  professor_ids?: number[];
  // Keep the hour fields here as they are used for input, not reading nested data
  td_hours: number;
  tp_hours: number;
  cours_hours: number;
}

export interface CourseUpdate {
  name?: string;
  professor_ids?: number[];
  // Keep the hour fields here as they are used for input
  td_hours?: number;
  tp_hours?: number;
  cours_hours?: number;
}

export interface CourseRead {
  id: number;
  name: string;
  professors: ProfessorSimple[];
  // The 'enrollments' array will now contain the corrected EnrollmentRead objects
  enrollments: EnrollmentRead[];
}

// --- API Methods (Rest of the file remains unchanged) ---
const COURSES_BASE_URL = "/courses";

export const createCourse = async (
  courseData: CourseCreate
): Promise<CourseRead> => {
  const response = await axiosInstance.post<CourseRead>(
    COURSES_BASE_URL,
    courseData
  );
  return response.data;
};

export const getCourse = async (courseId: number): Promise<CourseRead> => {
  const response = await axiosInstance.get<CourseRead>(
    `${COURSES_BASE_URL}/${courseId}`
  );
  return response.data;
};

export const getCourses = async (): Promise<CourseRead[]> => {
  const response = await axiosInstance.get<CourseRead[]>(COURSES_BASE_URL);
  return response.data;
};

export const updateCourse = async (
  courseId: number,
  courseData: CourseUpdate
): Promise<CourseRead> => {
  const response = await axiosInstance.put<CourseRead>(
    `${COURSES_BASE_URL}/${courseId}`,
    courseData
  );
  return response.data;
};

export const deleteCourse = async (courseId: number): Promise<void> => {
  await axiosInstance.delete(`${COURSES_BASE_URL}/${courseId}`);
};
