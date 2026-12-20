import type { WorkerData } from "../../shared/workersData";

export type MissionCrewMember = WorkerData & {
  groundY: number;
};

export const MISSION_GROUND_Y = -0.25;

export const MISSION_CREW: MissionCrewMember[] = [
  {
    id: "pilot",
    name: "Operator Drone",
    role: "Pilot misi",
    description: "Mengendalikan drone dan memantau jalur terbang dari ground station.",
    position: [5.8, 8.1],
    facing: 2.3,
    shirt: "#4c86b8",
    accent: "#f26a1b",
    route: [
      [5.8, 8.1],
      [6.25, 7.75],
      [5.95, 8.35],
    ],
    speed: 0.62,
    task: "Mengendalikan drone",
    groundY: MISSION_GROUND_Y,
  },
  {
    id: "petaniSawah",
    name: "Petani Sawah",
    role: "Perawatan bedeng",
    description: "Merapikan pematang dan mengecek kondisi tanaman di bedeng sawah.",
    position: [-8.7, -6.8],
    facing: -1.94,
    shirt: "#2f9e5e",
    accent: "#7a5a3a",
    route: [
      [-8.7, -6.8],
      [-8.7, -3.2],
      [-6.9, -1.4],
      [-8.8, 1.2],
    ],
    speed: 0.68,
    task: "Merawat bedeng sawah",
    groundY: MISSION_GROUND_Y,
  },
  {
    id: "petaniKebun",
    name: "Petani Bibit",
    role: "Pemeriksaan bibit",
    description: "Memeriksa bibit dan menyiapkan tanaman untuk bedeng berikutnya.",
    position: [4.6, -0.9],
    facing: 1.15,
    shirt: "#d1844d",
    accent: "#2f9e5e",
    route: [
      [4.6, -0.9],
      [3.9, 0.2],
      [5.3, 0.8],
      [6.2, -0.2],
    ],
    speed: 0.64,
    task: "Memeriksa bibit",
    groundY: MISSION_GROUND_Y,
  },
];
