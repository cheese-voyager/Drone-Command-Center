import { ENDPOINTS } from "./endpoints";
import type { DroneStatus } from "../types";

export interface StatusSocketHandlers {
  onStatus: (status: DroneStatus) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: () => void;
}

function buildStatusSocketUrl(baseUrl: string): string {
  const url = new URL(baseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = ENDPOINTS.ws;
  url.search = "";
  url.hash = "";
  return url.toString();
}

export function watchStatus(baseUrl: string, handlers: StatusSocketHandlers): () => void {
  let closed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let socket: WebSocket | undefined;

  const connect = () => {
    if (closed) return;
    try {
      socket = new WebSocket(buildStatusSocketUrl(baseUrl));
    } catch {
      handlers.onError?.();
      scheduleReconnect();
      return;
    }

    socket.onopen = () => handlers.onOpen?.();
    socket.onmessage = (event: MessageEvent<string>) => {
      try {
        handlers.onStatus(JSON.parse(event.data) as DroneStatus);
      } catch {
        handlers.onError?.();
      }
    };
    socket.onerror = () => {
      if (!closed) handlers.onError?.();
    };
    socket.onclose = () => {
      if (!closed) {
        handlers.onClose?.();
        scheduleReconnect();
      }
    };
  };

  const scheduleReconnect = () => {
    if (closed || timer !== undefined) return;
    timer = setTimeout(() => {
      timer = undefined;
      connect();
    }, 2500);
  };

  connect();

  return () => {
    closed = true;
    if (timer !== undefined) clearTimeout(timer);
    socket?.close();
  };
}
