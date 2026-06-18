export type SessionStatus = "lobby" | "discussion" | "placement" | "results";
export type TimerPhase = "discussion" | "placement" | null;

export interface Placement {
  cardId: number;
  position: number | null;
}

export interface Participant {
  id: string;
  sessionId: string;
  name: string;
  joinedAt: number;
  assignedCardIds: number[];
  placements: Placement[];
  submittedAt: number | null;
  isObserver: boolean;
}

export interface Session {
  id: string;
  adminToken: string;
  status: SessionStatus;
  timerPhase: TimerPhase;
  timerStartedAt: number | null;
  timerDuration: number;
  timerPaused: boolean;
  timerRemaining: number | null;
  createdAt: number;
  participants: Record<string, Participant>;
}

export interface Database {
  sessions: Record<string, Session>;
}

export interface TimerInfo {
  phase: TimerPhase;
  remaining: number;
  paused: boolean;
  running: boolean;
}

export interface ParticipantSummary {
  id: string;
  name: string;
  assignedCardIds: number[];
  placements: Placement[];
  submittedAt: number | null;
  isObserver: boolean;
  statusLabel: string;
}

export interface PositionEntry {
  cardId: number;
  participantName: string;
  participantId: string;
  isCorrect: boolean;
}

export interface PositionResult {
  position: number;
  entries: PositionEntry[];
  isEmpty: boolean;
  isConflict: boolean;
}
