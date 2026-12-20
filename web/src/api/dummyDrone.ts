import { CommandError, type CommandName, type DroneClient, type DroneStatus, type DropRecord } from "./droneMqtt";
import { DEFAULT_DROP_CONFIG, DEFAULT_MAP_CENTER } from "../utils/constants";

const M_PER_DEG = 111_320;
const ORBIT_RAD_S = 0.1;
const ORBIT_LAT = 0.00065;
const ORBIT_LON = 0.00072;

/**
 * Drone simulasi (padanan DummyDroneDataSource di aplikasi Mobile). Memakai antarmuka DroneClient
 * yang sama dengan klien MQTT, tetapi tidak membuka koneksi apa pun: perintah dijawab di browser.
 */
export function createDummyClient(startedAt = Date.now()): DroneClient {
  const timers: number[] = [];
  const dropCbs: ((drop: DropRecord) => void)[] = [];
  let capacity = 8000;
  let minSafePercent = 20;
  let loaded = 40;
  let dropped = 6;
  let dropConfig = { ...DEFAULT_DROP_CONFIG };
  let stoppedUntil = 0;

  const drops: DropRecord[] = Array.from({ length: dropped }, (_, i) => ({
    time: startedAt / 1000 - (48 - i * 8) * 60,
    lat: DEFAULT_MAP_CENTER.lat + Math.sin(i * 1.1) * 0.0009,
    lon: DEFAULT_MAP_CENTER.lon + Math.cos(i * 1.1) * 0.0011,
    thrust: 60 + (i % 3) * 8,
    duration: 1 + (i % 2) * 0.4,
  }));

  const snapshot = (): DroneStatus => {
    const now = Date.now();
    const t = (now - startedAt) / 1000;
    const phase = t * 0.35;
    const orbit = t * ORBIT_RAD_S;
    const stopped = now < stoppedUntil;
    // Kecepatan dan heading diturunkan dari lintasan agar cocok dengan gerak di peta.
    const north = Math.cos(orbit) * ORBIT_LAT * ORBIT_RAD_S * M_PER_DEG;
    const east = -Math.sin(orbit) * ORBIT_LON * ORBIT_RAD_S * M_PER_DEG * Math.cos((DEFAULT_MAP_CENTER.lat * Math.PI) / 180);
    const percent = Math.max(45, 82 - (t / 60) * 0.08);
    const remaining = (capacity * percent) / 100;
    return {
      connected: true,
      armed: !stopped,
      mode: "GUIDED",
      lat: DEFAULT_MAP_CENTER.lat + Math.sin(orbit) * ORBIT_LAT,
      lon: DEFAULT_MAP_CENTER.lon + Math.cos(orbit) * ORBIT_LON,
      alt: 12.5 + Math.sin(phase * 0.4) * 2.4,
      pitch: Math.sin(phase * 0.6) * 4.2,
      roll: Math.cos(phase * 0.6) * 3.1,
      yaw: ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360,
      speed: Math.hypot(north, east),
      avg_speed: 7.4 + Math.sin(phase * 0.3) * 0.4,
      voltage: 16.4 + Math.sin(phase * 0.5) * 0.35,
      current: 18.5 + Math.sin(phase * 0.7) * 3.2,
      gps_fix: 3,
      satellites: 14,
      motors: [1, 2, 3, 4].map((id) => {
        const wave = Math.sin(phase + (id - 1) * 0.8);
        return { id, pwm: stopped ? 1000 : Math.round(1350 + wave * 180), percent: stopped ? 0 : 35 + wave * 18 };
      }),
      battery: {
        capacity_mah: capacity,
        used_mah: capacity - remaining,
        remaining_mah: remaining,
        remaining_percent: percent,
        avg_current: 21.4 + Math.sin(phase * 0.2) * 1.6,
        estimated_minutes_left: Math.round((remaining / 22_000) * 60),
        low: percent <= minSafePercent,
      },
      seed: { loaded, dropped, remaining: loaded - dropped },
    };
  };

  // Aturan penolakan mengikuti backend: benih habis dan tes motor saat armed.
  const run = (cmd: CommandName, body: Record<string, unknown>): unknown => {
    switch (cmd) {
      case "drop": {
        if (loaded - dropped < dropConfig.seeds_per_drop) throw new CommandError("not_enough_seeds", "Benih simulasi habis");
        const { lat, lon } = snapshot();
        const drop = { time: Date.now() / 1000, lat, lon, thrust: dropConfig.thrust_percent, duration: dropConfig.duration_s };
        dropped += dropConfig.seeds_per_drop;
        drops.push(drop);
        dropCbs.forEach((cb) => cb(drop));
        return drop;
      }
      case "drop-config":
        dropConfig = { ...dropConfig, ...body };
        return dropConfig;
      case "seed-load":
        loaded = Number(body.loaded);
        dropped = 0;
        return { loaded, dropped };
      case "battery":
        capacity = Number(body.capacity_mah);
        minSafePercent = Number(body.min_safe_percent);
        return body;
      case "thruster-test":
        if (body.target !== "seeder" && snapshot().armed) throw new CommandError("drone_armed", "Drone simulasi sedang armed");
        return {
          target: body.target,
          thrust: body.thrust_percent,
          duration: body.duration_s,
          pwm: 1000 + Number(body.thrust_percent) * 10,
          total_duration: Number(body.duration_s),
        };
      case "thruster-stop":
        stoppedUntil = Date.now() + 4000;
        return { stopped: true };
    }
  };

  return {
    info: {
      enabled: true,
      commands_enabled: true,
      connected: true,
      host: "simulasi",
      port: 0,
      ws_port: 0,
      base_topic: "simulasi",
      topics: { online: "-", status: "-", drop_event: "-", response: "-", commands: {} },
    },
    simulatedDrops: () => [...drops],
    onStatus: (cb) => {
      cb(snapshot());
      timers.push(window.setInterval(() => cb(snapshot()), 1000));
    },
    onOnline: (cb) => cb(true),
    onDrop: (cb) => void dropCbs.push(cb),
    send: async <T>(cmd: CommandName, body: object = {}) => run(cmd, body as Record<string, unknown>) as T,
    close: () => timers.forEach((timer) => window.clearInterval(timer)),
  };
}
