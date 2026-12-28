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
  }).catch((cause: unknown) => {
    // Stopped on purpose, for example because something newer was asked.
    if (options.signal?.aborted) throw cause;
    // The browser itself only says "Failed to fetch".
    throw new ApiClientError("We could not reach the server. Check your internet connection and try again.", 0);
  });

  const payload = (await response.json().catch(() => ({
    success: false,
    message: "The server did not answer as expected. Please try again in a moment."
  }))) as ApiResponse<TData>;

  if (!response.ok || !payload.success) {
    throw new ApiClientError(payload.message || "Request failed", response.status, payload.errors);
  }

  return payload;
};

/**
 * What went wrong, in words for the owner. A form that was refused brings one sentence for each field, and
 * those help more than the general one. A mistake in our own code never shows its technical words.
 */
export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof ApiClientError && error.errors?.length) return error.errors.map((detail) => detail.message).join(" ");
  return error instanceof Error && !(error instanceof TypeError) ? error.message : fallback;
};
