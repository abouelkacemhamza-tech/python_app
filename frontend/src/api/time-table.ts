import axiosInstance from "../axios/axios";

export interface TimeTableRead {
    id: number;
    university_year: string;
    semester: number;
    field: string;
    url: string;
}

const BASE = "time-tables";

export const getTimeTables = async (): Promise<TimeTableRead[]> => {
    const resp = await axiosInstance.get<TimeTableRead[]>(BASE);
    return resp.data;
};
