import { DISCUSSION_DURATION, PLACEMENT_DURATION, TOTAL_CARDS } from "./constants";
import type {
  Participant,
  ParticipantSummary,
  PositionEntry,
  PositionResult,
  Session,
  TimerInfo,
} from "./types";

const ROOM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return code;
}

export function generateToken(): string {
  return crypto.randomUUID();
}

export function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function distributeCards(
  participants: Participant[],
  duplicateCards = false
): Participant[] {
  const sorted = [...participants].sort((a, b) => a.joinedAt - b.joinedAt);
  const n = sorted.length;

  const updated = sorted.map((p) => ({
    ...p,
    assignedCardIds: [] as number[],
    placements: [] as { cardId: number; position: number | null }[],
    submittedAt: null,
    isObserver: false,
  }));

  if (n === 0) return updated;

  if (duplicateCards) {
    const shuffled = shuffle(
      Array.from({ length: TOTAL_CARDS }, (_, i) => i + 1)
    );
    updated.forEach((p, i) => {
      const cardId = shuffled[i % TOTAL_CARDS];
      p.assignedCardIds = [cardId];
      p.placements = [{ cardId, position: null }];
    });
    return updated;
  }

  const cardHolders = updated.slice(0, Math.min(n, TOTAL_CARDS));
  const observers = updated.slice(TOTAL_CARDS);
  observers.forEach((p) => {
    p.isObserver = true;
  });

  const holderCount = cardHolders.length;
  if (holderCount === 0) return updated;

  const base = Math.floor(TOTAL_CARDS / holderCount);
  const extra = TOTAL_CARDS % holderCount;
  const shuffledCards = shuffle(
    Array.from({ length: TOTAL_CARDS }, (_, i) => i + 1)
  );

  let cardIndex = 0;
  cardHolders.forEach((participant, index) => {
    const count = index < extra ? base + 1 : base;
    const cards = shuffledCards.slice(cardIndex, cardIndex + count);
    cardIndex += count;
    participant.assignedCardIds = cards;
    participant.placements = cards.map((cardId) => ({ cardId, position: null }));
  });

  return [...cardHolders, ...observers];
}

export function getTimerInfo(session: Session): TimerInfo {
  const phase = session.timerPhase;
  if (!phase) {
    return { phase: null, remaining: 0, paused: false, running: false };
  }

  if (session.timerPaused) {
    return {
      phase,
      remaining: session.timerRemaining ?? session.timerDuration,
      paused: true,
      running: false,
    };
  }

  if (session.timerStartedAt) {
    const elapsed = Math.floor((Date.now() - session.timerStartedAt) / 1000);
    const remaining = Math.max(0, session.timerDuration - elapsed);
    return { phase, remaining, paused: false, running: true };
  }

  return {
    phase,
    remaining: session.timerDuration,
    paused: false,
    running: false,
  };
}

export function startTimer(session: Session, phase: "discussion" | "placement"): Session {
  const duration = phase === "discussion" ? DISCUSSION_DURATION : PLACEMENT_DURATION;
  return {
    ...session,
    status: phase === "discussion" ? "discussion" : "placement",
    timerPhase: phase,
    timerStartedAt: Date.now(),
    timerDuration: duration,
    timerPaused: false,
    timerRemaining: null,
  };
}

export function pauseTimer(session: Session): Session {
  const info = getTimerInfo(session);
  return {
    ...session,
    timerPaused: true,
    timerRemaining: info.remaining,
    timerStartedAt: null,
  };
}

export function resumeTimer(session: Session): Session {
  const remaining = session.timerRemaining ?? session.timerDuration;
  return {
    ...session,
    timerPaused: false,
    timerStartedAt: Date.now(),
    timerDuration: remaining,
    timerRemaining: null,
  };
}

export function resetTimer(session: Session): Session {
  const duration =
    session.timerPhase === "discussion" ? DISCUSSION_DURATION : PLACEMENT_DURATION;
  return {
    ...session,
    timerStartedAt: null,
    timerDuration: duration,
    timerPaused: false,
    timerRemaining: null,
  };
}

export function participantStatusLabel(p: Participant): string {
  if (p.isObserver) return "наблюдатель";
  if (p.submittedAt) return "ответ отправлен";
  if (p.assignedCardIds.length > 0) return "есть карточки";
  return "зарегистрирован";
}

export function toParticipantSummary(p: Participant): ParticipantSummary {
  return {
    id: p.id,
    name: p.name,
    assignedCardIds: p.assignedCardIds,
    placements: p.placements,
    submittedAt: p.submittedAt,
    isObserver: p.isObserver,
    statusLabel: participantStatusLabel(p),
  };
}

export function buildResults(session: Session): PositionResult[] {
  const positions: PositionResult[] = [];
  const participants = Object.values(session.participants);

  for (let pos = 1; pos <= TOTAL_CARDS; pos++) {
    const entries: PositionEntry[] = [];
    for (const p of participants) {
      for (const placement of p.placements) {
        if (placement.position === pos) {
          entries.push({
            cardId: placement.cardId,
            participantName: p.name,
            participantId: p.id,
            isCorrect: placement.cardId === pos,
          });
        }
      }
    }
    positions.push({
      position: pos,
      entries,
      isEmpty: entries.length === 0,
      isConflict: entries.length > 1,
    });
  }
  return positions;
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function resetSessionForNewGroup(session: Session): Session {
  const resetParticipants: Record<string, Participant> = {};
  for (const [id, p] of Object.entries(session.participants)) {
    resetParticipants[id] = {
      ...p,
      assignedCardIds: [],
      placements: [],
      submittedAt: null,
      isObserver: false,
    };
  }
  return {
    ...session,
    status: "lobby",
    timerPhase: null,
    timerStartedAt: null,
    timerDuration: DISCUSSION_DURATION,
    timerPaused: false,
    timerRemaining: null,
    participants: resetParticipants,
  };
}
