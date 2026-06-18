import { formatTime } from "@/lib/session-logic";
import type { TimerInfo } from "@/lib/types";

interface TimerDisplayProps {
  timer: TimerInfo;
  large?: boolean;
  label?: string;
}

export function TimerDisplay({ timer, large, label }: TimerDisplayProps) {
  if (!timer.phase) return null;

  const phaseLabel =
    label ??
    (timer.phase === "discussion" ? "Обсуждение" : "Раскладка");

  return (
    <div
      className={`text-center ${large ? "py-6" : "py-3"}`}
    >
      <p className="text-sm uppercase tracking-widest text-zinc-400 mb-2">
        {phaseLabel}
        {timer.paused && " · пауза"}
      </p>
      <p
        className={`font-mono font-bold tabular-nums ${
          large ? "text-6xl sm:text-7xl" : "text-3xl"
        } ${timer.remaining <= 30 && timer.running ? "text-amber-400" : "text-white"}`}
      >
        {formatTime(timer.remaining)}
      </p>
    </div>
  );
}
