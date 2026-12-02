import { ENDPOINTS } from "./endpoints";
import type { DroneStatus, DropRecord, MqttInfo } from "../types";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status = 0, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function buildApiUrl(apiUrl: string, path: string): string {
  const base = apiUrl.trim().replace(/\/+$/, "");
  if (!base) throw new ApiError("Alamat backend belum diatur.");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function api<T>(apiUrl: string, path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(buildApiUrl(apiUrl, path), {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Tidak bisa menghubungi backend. Periksa alamat API dan koneksi jaringan.");
  }

  const contentType = response.headers.get("content-type") ?? "";
  let body: unknown = null;
  if (response.status !== 204 && contentType.includes("application/json")) {
    try {
      body = await response.json();
    } catch {
      throw new ApiError("Backend mengirim JSON yang tidak valid.", response.status);
    }
  }

  if (!response.ok) {
    const payload = body as { detail?: unknown; code?: string } | null;
    const detail = payload?.detail;
    const message = typeof detail === "string"
      ? detail
      : detail !== null && detail !== undefined
        ? JSON.stringify(detail)
        : `Request gagal (HTTP ${response.status}).`;
    throw new ApiError(message, response.status, payload?.code);
  }

  return body as T;
}

export const fetchStatus = (apiUrl: string) => api<DroneStatus>(apiUrl, ENDPOINTS.status);
export const fetchDrops = (apiUrl: string) => api<DropRecord[]>(apiUrl, ENDPOINTS.drops);
export const fetchMqttInfo = (apiUrl: string) => api<MqttInfo>(apiUrl, ENDPOINTS.mqtt);
export const fetchDebugMavlink = (apiUrl: string) => api<unknown>(apiUrl, ENDPOINTS.debugMavlink);

export const apiCommand = <T>(apiUrl: string, path: string, body?: unknown): Promise<T> => {
  const init: RequestInit = {
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
  return api<T>(apiUrl, path, init);
};
