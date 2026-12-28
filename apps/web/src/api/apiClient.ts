function getBaseUrl(): string {
  const baseUrl = process.env.REACT_APP_API_URL;
  if (!baseUrl) {
    throw new Error("REACT_APP_API_URL must be configured.");
  }
  return baseUrl.replace(/\/+$/, "");
}

const BASE_URL = getBaseUrl();

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let accessToken: string | null = null;
let refreshInFlight: Promise<AuthResponse> | null = null;
let onAuthenticationExpired: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setAuthenticationExpiredHandler(handler: (() => void) | null) {
  onAuthenticationExpired = handler;
}

async function responseError(response: Response): Promise<ApiError> {
  const errorData = await response.json().catch(() => null);
  const message = Array.isArray(errorData?.message)
    ? errorData.message.join(", ")
    : errorData?.message || "Something went wrong";

  return new ApiError(response.status, message);
}

export function refreshAccessToken(): Promise<AuthResponse> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw await responseError(response);
      }

      const auth = (await response.json()) as AuthResponse;
      setAccessToken(auth.accessToken);
      return auth;
    })();
  }

  const refresh = refreshInFlight;
  return refresh.finally(() => {
    if (refreshInFlight === refresh) {
      refreshInFlight = null;
    }
  });
}

function isAuthEndpoint(endpoint: string) {
  return endpoint.startsWith("/auth/");
}

function sendRequest(
  endpoint: string,
  options: RequestInit,
  token: string | null,
) {
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (isFormData) {
    headers.delete("Content-Type");
  } else if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  } else {
    headers.delete("Authorization");
  }

  return fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers,
  });
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const tokenUsed = accessToken;
  let response = await sendRequest(endpoint, options, tokenUsed);

  if (response.status === 401 && !isAuthEndpoint(endpoint)) {
    let retryToken = accessToken !== tokenUsed ? accessToken : null;

    if (!retryToken) {
      try {
        const refreshed = await refreshAccessToken();
        retryToken = refreshed.accessToken;
      } catch (error) {
        setAccessToken(null);
        onAuthenticationExpired?.();
        throw error;
      }
    }

    response = await sendRequest(endpoint, options, retryToken);

    if (response.status === 401) {
      if (accessToken === retryToken) {
        setAccessToken(null);
        onAuthenticationExpired?.();
      }
      throw await responseError(response);
    }
  }

  if (!response.ok) {
    throw await responseError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}