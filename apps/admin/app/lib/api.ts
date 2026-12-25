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

/**
 * Zod validation failures arrive as a generic top-level message ("Validation
 * failed") plus a real, specific message per field in `errors` (see the API's
 * validate.middleware.ts) — but every call site that just does
 * `error instanceof Error ? error.message : "..."` only ever sees the generic
 * one, leaving merchants with an unhelpful "Validation failed" instead of e.g.
 * "Desktop hero image is too small. Use at least 1000px wide." Prefer the
 * first specific field message when one exists.
 */
export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof ApiClientError && error.errors?.length) {
    return error.errors.map((detail) => detail.message).join(" ");
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};
