import { useEffect, useState } from "react";
import { useDroneStore } from "../../store/droneStore";
import { useToast } from "../ui/Toast";
import type { ThrusterStopResponse } from "../../types";

type StopState = "idle" | "sending" | "sent" | "unconfirmed" | "failed";

const LABEL: Record<StopState, string> = {
  idle: "Stop darurat",
  sending: "Mengirim stop",
  sent: "Stop terkirim",
  unconfirmed: "Stop tak terkonfirmasi",
  failed: "Stop gagal, ulangi",
};

/**
 * B7: tombol stop darurat tidak pernah dinonaktifkan (boleh ditekan ulang saat mengirim)
 * dan tanpa dialog konfirmasi. Kegagalan dilaporkan jujur di tombol dan lewat toast.
 */
export function EmergencyStopButton() {
  const send = useDroneStore((state) => state.send);
  const [state, setState] = useState<StopState>("idle");
  const [message, setMessage] = useState("");
  const { push } = useToast();

  useEffect(() => {
    if (state !== "sent") return;
    const timer = window.setTimeout(() => setState("idle"), 4000);
    return () => window.clearTimeout(timer);
  }, [state]);

  const run = async () => {
    setState("sending");
    try {
      const result = await send<ThrusterStopResponse>("thruster-stop");
      if (!result.stopped) {
        const text = "Stop darurat terkirim, tetapi Pixhawk tidak mengonfirmasi berhenti. Putuskan daya secara manual!";
        setState("unconfirmed");
        setMessage(text);
        push(text, "error");
      } else {
        setState("sent");
        setMessage("Thruster berhasil dihentikan.");
        push("Thruster berhasil dihentikan.", "ok");
      }
    } catch (e) {
      const detail = e instanceof Error && e.message ? ` (${e.message})` : "";
      const text = `Stop darurat gagal terkirim${detail}. Putuskan daya secara manual!`;
      setState("failed");
      setMessage(text);
      push(text, "error");
    }
  };

  return (
    <>
      <button
        type="button"
        className="av-btn av-btn--danger av-estop"
        data-state={state}
        onClick={() => void run()}
        title={state === "failed" || state === "unconfirmed" ? message : "Hentikan thruster sekarang, tanpa konfirmasi"}
      >
        {LABEL[state]}
      </button>
      <span className="av-sr-only" role="alert">
        {state === "failed" || state === "unconfirmed" ? message : ""}
      </span>
    </>
  );
}
