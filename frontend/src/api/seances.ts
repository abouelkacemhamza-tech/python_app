import axiosInstance from "../axios/axios";

export const saveSeancesBulk = async (data: { seances: unknown[], display_timetable: unknown[] }): Promise<unknown> => {
    const response = await axiosInstance.post("seances/bulk", data);
    return response.data;
};
