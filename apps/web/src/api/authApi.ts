import {
  apiClient,
  refreshAccessToken,
  type AuthResponse,
  type AuthUser,
} from "./apiClient";

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
  error: boolean;
  success: boolean;
  user: AuthUser;
}

export const authApi = {
  register: (data: RegisterPayload) =>
    apiClient<RegisterResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: LoginPayload) =>
    apiClient<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  refresh: refreshAccessToken,

  logout: () =>
    apiClient<void>("/auth/logout", {
      method: "POST",
    }),
};