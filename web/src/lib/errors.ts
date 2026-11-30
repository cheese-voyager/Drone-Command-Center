import { CommandError } from "../api/droneMqtt";

const ERROR_TEXT: Record<string, string> = {
  drone_not_connected: "Pixhawk belum terhubung",
  not_enough_seeds: "Benih tidak cukup, isi dulu benihnya",
  busy: "Thruster masih berjalan, tunggu sebentar",
  drone_armed: "Tes motor hanya boleh saat drone disarm",
  validation_error: "Nilai di luar batas",
  invalid_parameter: "Nilai tidak valid",
  mavlink_command_failed: "Perintah gagal terkirim ke Pixhawk",
};

export function errorMessage(e: unknown): string {
  if (e instanceof CommandError) return ERROR_TEXT[e.code] ?? `${e.code}: ${e.message}`;
  if (e instanceof Error) return e.message;
  return "Terjadi kesalahan";
}
