import { Worker } from "./Worker";
import type { CallTarget, WorkerData } from "../shared/workersData";

type WorkersProps = {
  workers: WorkerData[];
  paused: boolean;
  selectedWorkerId: string | null;
  hoveredWorkerId: string | null;
  callTarget: CallTarget | null;
  onHover: (id: string | null) => void;
  onSelect: (worker: WorkerData, position: [number, number]) => void;
};

export function Workers({
  workers,
  paused,
  selectedWorkerId,
  hoveredWorkerId,
  callTarget,
  onHover,
  onSelect,
}: WorkersProps) {
  return (
    <group>
      {workers.map((worker) => (
        <Worker
          key={worker.id}
          worker={worker}
          x={worker.position[0]}
          z={worker.position[1]}
          hovered={hoveredWorkerId === worker.id}
          selected={selectedWorkerId === worker.id}
          paused={paused}
          callTarget={callTarget}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

