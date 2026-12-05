import {
  CommandError,
  type CommandName,
  type DroneClient,
  type DroneStatus,
  type DropRecord,
  type MqttInfo,
} from "./droneMqtt";

/**
 * Backend palsu yang berjalan di browser, untuk melihat tampilan tanpa drone.
 * Bentuk datanya sama persis dengan GET /status dan aturan perintahnya meniru backend asli
 * (benih kurang -> not_enough_seeds, tes motor saat armed -> drone_armed, dst).
 */
export type DemoClient = DroneClient & {
  demo: { isArmed(): boolean; toggleArm(): void };
};

const BASE = "seeder/drone1";
const HOME = { lat: -6.9175, lon: 107.6191 };
const SPEEDUP = 12; // baterai turun 12x lebih cepat supaya perubahannya terlihat

export function createDemoClient(): DemoClient {
  const statusCbs: ((s: DroneStatus) => void)[] = [];
  const onlineCbs: ((o: boolean) => void)[] = [];
  const dropCbs: ((d: DropRecord) => void)[] = [];

  let armed = true;
  let capacity = 10000;
  let cells = 6;
  let minSafe = 25;
  let usedMah = 1800;
  let loaded = 200;
  let dropped = 36;
  let thrust = 70;
  let duration = 1.5;
  let busyUntil = 0;
  let stopped = false;
  const t0 = Date.now();
  let lastTick = t0;
  let pitch = 0;
  let roll = 0;
  const avgCurrent: number[] = [];

  const info: MqttInfo = {
    enabled: true,
    commands_enabled: true,
    connected: true,
    host: "localhost",
    port: 1883,
    ws_port: 9001,
    base_topic: BASE,
    topics: {
      online: `${BASE}/online`,
      status: `${BASE}/status`,
      drop_event: `${BASE}/drop/event`,
      response: `${BASE}/response`,
      commands: {
        drop: `${BASE}/cmd/drop`,
        "drop-config": `${BASE}/cmd/drop-config`,
        "seed-load": `${BASE}/cmd/seed-load`,
        battery: `${BASE}/cmd/battery`,
        "thruster-test": `${BASE}/cmd/thruster-test`,
        "thruster-stop": `${BASE}/cmd/thruster-stop`,
      },
    },
  };

  function snapshot(): DroneStatus {
    const now = Date.now();
    const dt = Math.min(1, (now - lastTick) / 1000);
    lastTick = now;
    const t = (now - t0) / 1000;
    const ang = t * 0.2;
    const lat = HOME.lat + 0.0005 * Math.sin(ang);
    const lon = HOME.lon + 0.0005 * Math.cos(ang);
    const speed = armed ? 6.5 + 1.6 * Math.sin(t * 0.7) : 0;
    const alt = armed ? 14 + 3 * Math.sin(t * 0.35) : 0;
    const wantPitch = armed ? -7 + 3 * Math.sin(t * 0.7) : 0;
    const wantRoll = armed ? 9 + 4 * Math.sin(t * 0.5) : 0;
    pitch += (wantPitch - pitch) * Math.min(1, dt * 3);
    roll += (wantRoll - roll) * Math.min(1, dt * 3);
    const yaw = ((ang * 57.3 + 90) % 360 + 360) % 360;

    const current = armed ? 17 + 3.5 * Math.sin(t * 0.9) + (now < busyUntil ? 2 : 0) : 0.4;
    usedMah = Math.min(capacity, usedMah + current * dt * (1000 / 3600) * SPEEDUP);
    avgCurrent.push(current);
    if (avgCurrent.length > 50) avgCurrent.shift();
    const avg = avgCurrent.reduce((a, b) => a + b, 0) / avgCurrent.length;
    const remaining = capacity - usedMah;
    const pct = (remaining / capacity) * 100;
    const perCell = 3.3 + 0.9 * Math.max(0, Math.min(1, pct / 100)) ** 0.8 - current * 0.0035;
    const voltage = perCell * cells;
    const base = armed ? 46 : 0;
    const motors = [1, 2, 3, 4].map((id) => {
      const percent = armed
        ? Math.max(0, Math.min(100, base + wantRoll * (id % 2 ? 0.8 : -0.8) + wantPitch * (id < 3 ? 0.9 : -0.9) + 3 * Math.sin(t * 2 + id)))
        : 0;
      return { id, percent: Math.round(percent * 10) / 10, pwm: Math.round(1000 + percent * 10) };
    });

    return {
      connected: true,
      mode: armed ? "GUIDED" : "STABILIZE",
      armed,
      lat,
      lon,
      alt,
      pitch,
      roll,
      yaw,
      speed,
      voltage,
      current,
      gps_fix: 3,
      satellites: 12 + Math.round(Math.sin(t * 0.1)),
      motors,
      battery: {
        capacity_mah: capacity,
        used_mah: usedMah,
        remaining_mah: remaining,
        remaining_percent: pct,
        avg_current: avg,
        estimated_minutes_left: avg >= 0.5 ? (remaining / 1000 / avg) * 60 : null,
        low: pct <= minSafe,
      },
      seed: { loaded, dropped, remaining: Math.max(0, loaded - dropped) },
      avg_speed: armed ? 6.1 : 0,
    };
  }

  const timer = setInterval(() => {
    const s = snapshot();
    statusCbs.forEach((cb) => cb(s));
  }, 500);
  setTimeout(() => onlineCbs.forEach((cb) => cb(true)), 50);

  const fail = (code: string, detail: string) => Promise.reject(new CommandError(code, detail));

  const client: DemoClient = {
    info,
    onStatus: (cb) => void statusCbs.push(cb),
    onOnline: (cb) => void onlineCbs.push(cb),
    onDrop: (cb) => void dropCbs.push(cb),
    demo: {
      isArmed: () => armed,
      toggleArm: () => void (armed = !armed),
    },
    async send<T>(cmd: CommandName, body: object = {}) {
      await new Promise((r) => setTimeout(r, 180));
      const b = body as Record<string, number | string>;
      const now = Date.now();
      switch (cmd) {
        case "battery":
          capacity = Number(b.capacity_mah);
          cells = Number(b.cells);
          minSafe = Number(b.min_safe_percent ?? 25);
          usedMah = 0;
          return { capacity_mah: capacity, cells, min_safe_percent: minSafe } as T;
        case "seed-load":
          loaded = Number(b.loaded);
          dropped = 0;
          return { loaded, dropped } as T;
        case "drop-config":
          if (b.thrust_percent != null) thrust = Number(b.thrust_percent);
          if (b.duration_s != null) duration = Number(b.duration_s);
          return { servo_channel: 9, thrust_percent: thrust, duration_s: duration, seeds_per_drop: 1, pwm_min: 1000, pwm_max: 2000 } as T;
        case "drop": {
          if (now < busyUntil) return fail("busy", "Thruster masih berjalan");
          if (loaded - dropped < 1) return fail("not_enough_seeds", "Benih tidak cukup");
          const s = snapshot();
          dropped += 1;
          busyUntil = now + duration * 1000;
          const rec: DropRecord = { time: now / 1000, lat: s.lat, lon: s.lon, thrust, duration };
          dropCbs.forEach((cb) => cb(rec));
          return rec as T;
        }
        case "thruster-test": {
          if (now < busyUntil) return fail("busy", "Thruster masih berjalan");
          const target = String(b.target ?? "seeder");
          const th = Number(b.thrust_percent ?? 20);
          const du = Number(b.duration_s ?? 2);
          if (target !== "seeder") {
            if (armed) return fail("drone_armed", "Tes motor hanya boleh saat disarm");
            if (th > 30) return fail("validation_error", "Thrust motor maksimal 30%");
          }
          stopped = false;
          busyUntil = now + du * 1000 * (target === "all_motors" ? 4 : 1);
          return { target, thrust: th, duration: du, total_duration: du * (target === "all_motors" ? 4 : 1) } as T;
        }
        case "thruster-stop":
          stopped = true;
          busyUntil = 0;
          return { stopped } as T;
      }
    },
    close: () => clearInterval(timer),
  };
  return client;
}
