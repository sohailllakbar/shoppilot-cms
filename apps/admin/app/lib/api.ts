import { getToken } from "./auth";

export type ApiResponse<TData> = {
  success: boolean;
  message: string;
  data?: TData;
  errors?: Array<{
    field: string;
    message: string;
  }>;
};

export class ApiClientError extends Error {
  status: number;
  errors?: ApiResponse<unknown>["errors"];

  constructor(message: string, status: number, errors?: ApiResponse<unknown>["errors"]) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errors = errors;
  }
}

export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type ApiFetchOptions = RequestInit & {
  token?: string | null;
};

export const apiFetch = async <TData>(path: string, options: ApiFetchOptions = {}) => {
  const token = options.token ?? getToken();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  const payload = (await response.json().catch(() => ({
    success: false,
    message: "Invalid API response"
  }))) as ApiResponse<TData>;

  if (!response.ok || !payload.success) {
    throw new ApiClientError(payload.message || "Request failed", response.status, payload.errors);
  }

  return payload;
};
