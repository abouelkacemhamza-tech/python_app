import axiosInstance from "../axios/axios";

export const saveSeancesBulk = async (data: { seances: any[], display_timetable: any[] }): Promise<any> => {
    const response = await axiosInstance.post("seances/bulk", data);
    return response.data;
};
