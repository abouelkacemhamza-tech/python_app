import axiosInstance from "../axios/axios";

export type RawSeance = {
    day: string;
    start_time: string;
    end_time: string;
    user_id: number;
    professor_id: number;
    course_id: number;
    room_id: number;
    type_id: number;
};

export type RawSeanceGroup = {
    field_id: number;
    semester: string;
    schedule: RawSeance[];
};

export type PreviewScheduleItem = {
    day: string;
    start_time: string;
    end_time: string;
    course: string;
    professor: string;
    room: string;
    type?: string;
};

export type PreviewTable = {
    field: string;
    semester: string;
    schedule: PreviewScheduleItem[];
};

export type GeneratedTimetableResponse = {
    raw_seances: { seances: RawSeanceGroup[] };
    display_timetable: { timetable: PreviewTable[] };
};

export const generateSchedule = async (semesterGroup: number): Promise<GeneratedTimetableResponse> => {
    const response = await axiosInstance.post(`generation/generate?semester_group=${semesterGroup}`);
    return response.data;
};
