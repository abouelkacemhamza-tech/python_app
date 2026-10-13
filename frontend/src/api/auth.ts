import axiosInstance from "@/axios/axios";

const BASE = '/auth';

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  last_name: string;
  first_name: string;
  password: string;
  email: string;
}

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

export interface UpdateUser {
  first_name: string;
  last_name: string;
  email: string;
}

export interface UserPasswordUpdate {
  old_password: string;
  new_password: string;
}

export interface AuthResponse {
  token: string;
}

export const login = async (data: LoginData): Promise<AuthResponse> => {
  const resp = await axiosInstance.post<AuthResponse>(`${BASE}/login`, data);
  return resp.data;
};

export const getUser = async (): Promise<User> => {
  const resp = await axiosInstance.get<User>(`/user`);
  return resp.data;
};

export const registerUser = async (
  data: RegisterData
): Promise<AuthResponse> => {
  const resp = await axiosInstance.post<AuthResponse>(`${BASE}/register`, data);
  return resp.data;
};

export const updateUser = async (data: UpdateUser): Promise<User> => {
  const resp = await axiosInstance.put<User>(`/user`, data);
  return resp.data;
}


export const deleteUser = async (): Promise<void> => {
  await axiosInstance.delete(`/user`);
}

export const changePassword = async (data: UserPasswordUpdate): Promise<void> => {
  const resp = await axiosInstance.post(`${BASE}/change-password`, data);
  return resp.data;
}

export const sendResetPasswordEmail = async (email: string): Promise<void> => {
  const resp = await axiosInstance.post(`${BASE}/reset-password`, { email });
  return resp.data;
}
