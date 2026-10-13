import axiosInstance from "../axios/axios";

export const generateSchedule = async (semesterGroup: number): Promise<any> => {
    const response = await axiosInstance.post(`generation/generate?semester_group=${semesterGroup}`);
    return response.data;
};
