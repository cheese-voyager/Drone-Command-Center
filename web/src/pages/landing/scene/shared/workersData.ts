export type WorkerData = {
  id: string;
  name: string;
  role: string;
  description: string;
  position: [number, number];
  facing: number;
  shirt: string;
  accent: string;
  route: [number, number][];
  speed: number;
  task: string;
  talkWith?: string;
  talkAt?: number;
  talkDuration?: number;
};

export type CallTarget = {
  workerId: string;
  position: [number, number];
  token: number;
};

export const CALL_POINTS: { id: string; position: [number, number] }[] = [
  { id: "workstation", position: [-2.6, -3.8] },
  { id: "partner", position: [0.9, -0.8] },
  { id: "field", position: [2, 2] },
];

export const WORKERS: WorkerData[] = [
  {
    id: "perakit",
    name: "Fathan Kairu",
    role: "Mechanical engineer",
    description: "Merakit rangka dan memasang rotor sebelum misi berangkat.",
    position: [-4.2, -2.8],
    facing: -1.7,
    shirt: "#f26a1b",
    accent: "#16211c",
    route: [[-4.2, -2.8], [-6.2, -2.2], [-6.6, 0.6], [-3.2, -2], [-4.2, -2.8]],
    speed: 7,
    task: "Merakit rangka drone",
    talkWith: "checker",
    talkAt: 6,
    talkDuration: 3,
  },
  {
    id: "web",
    name: "Moch Riezky Dwi Kuswanto",
    role: "Website developer & Mobile app developer",
    description: "Membuat dan mengelola website serta aplikasi mobile.",
    position: [-6.2, 1.2],
    facing: 0,
    shirt: "#2f9e5e",
    accent: "#16211c",
    route: [[-6.2, 1.2], [-4.5, -1.6], [-2, -0.4], [-6.2, 1.2]],
    speed: 8,
    task: "Membuat website dan aplikasi mobile",
    talkWith: "benih",
    talkAt: 15,
    talkDuration: 3,
  },
  {
    id: "checker",
    name: "Najwa Hikmatyar",
    role: "Teknisi pengecekan drone",
    description: "Mengecek baterai, baling-baling, dan sensor sebelum lepas landas.",
    position: [-0.6, -1.6],
    facing: -0.8,
    shirt: "#4c86b8",
    accent: "#ffffff",
    route: [[-0.6, -1.6], [0.2, -0.6], [-2.2, 0.2], [-0.6, -1.6]],
    speed: 7,
    task: "Mengecek sensor",
    talkWith: "perakit",
    talkAt: 6,
    talkDuration: 3,
  },
  {
    id: "pimpinan",
    name: "Zakhwa Aliya Maryam",
    role: "Pimpinan Divisi Drone",
    description: "Memberi arahan dan memantau jalannya misi.",
    position: [2.2, 0.2],
    facing: -2.2,
    shirt: "#16211c",
    accent: "#f26a1b",
    route: [[2.2, 0.2], [4.8, 0.6], [1.2, -0.8], [2.2, 0.2]],
    speed: 9,
    task: "Mengarahkan misi",
    talkWith: "benih",
    talkAt: 24,
    talkDuration: 3,
  },
  {
    id: "backend",
    name: "Farhan Kamil",
    role: "Backend developer",
    description: "Mengelola dan memperbarui sistem backend.",
    position: [-7.2, 2.2],
    facing: -2.3,
    shirt: "#e6a817",
    accent: "#2f9e5e",
    route: [[-7.2, 2.2], [-5.4, 3.4], [-8.4, 3.6], [-7.2, 2.2]],
    speed: 8,
    task: "Mengelola sistem backend",
    talkWith: "web",
    talkAt: 15,
    talkDuration: 3,
  },
  {
    id: "benih",
    name: "Gathan Gairu",
    role: "UI/UX Designer",
    description: "Mendesain prototipe mekanisme drop dan memetakan titik tanam.",
    position: [7, 0],
    facing: -1.4,
    shirt: "#5f8f6f",
    accent: "#ffffff",
    route: [[7, 0], [5.2, 0.8], [7.6, -0.6], [7, 0]],
    speed: 9,
    task: "Memetakan titik tanam",
    talkWith: "pimpinan",
    talkAt: 24,
    talkDuration: 3,
  },
  {
    id: "petaniSawah",
    name: "Raka Wibowo",
    role: "Petani sawah",
    description: "Merawat petak sawah dan memastikan bibit tumbuh merata.",
    position: [-11.8, 10.2],
    facing: 0.8,
    shirt: "#7a9b4a",
    accent: "#8a6a45",
    route: [[-11.8, 10.2], [-13.6, 11.4], [-10.4, 12.0], [-8.8, 10.4], [-11.8, 10.2]],
    speed: 10,
    task: "Merawat petak sawah",
    talkWith: "petaniKebun",
    talkAt: 12,
    talkDuration: 3,
  },
  {
    id: "petaniKebun",
    name: "Sari Lestari",
    role: "Petani kebun",
    description: "Menyiangi kebun dan menyiapkan bibit untuk area tanam berikutnya.",
    position: [4.8, 6.2],
    facing: -1.2,
    shirt: "#6fa06a",
    accent: "#c79f2c",
    route: [[4.8, 6.2], [6.2, 7.4], [3.4, 8.0], [2.6, 6.4], [4.8, 6.2]],
    speed: 10,
    task: "Merawat kebun bibit",
    talkWith: "petaniSawah",
    talkAt: 12,
    talkDuration: 3,
  },
];
