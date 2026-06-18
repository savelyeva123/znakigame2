"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { CardImage } from "@/components/CardImage";
import { TimerDisplay } from "@/components/TimerDisplay";
import { usePolling } from "@/hooks/usePolling";
import type { Placement, TimerInfo } from "@/lib/types";

const STORAGE_KEY = "znaki_participant";

interface PlayerState {
  role: string;
  session: {
    id: string;
    status: string;
    timerPhase: string | null;
    timer: TimerInfo;
    participantCount: number;
  };
  participant: {
    id: string;
    name: string;
    assignedCardIds: number[];
    placements: Placement[];
    submittedAt: number | null;
    isObserver: boolean;
  };
}

interface PlayPageProps {
  sessionId: string;
}

function getStoredParticipantId(sessionId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { sessionId: string; participantId: string };
    return data.sessionId === sessionId.toUpperCase() ? data.participantId : null;
  } catch {
    return null;
  }
}

function storeParticipant(sessionId: string, participantId: string) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ sessionId: sessionId.toUpperCase(), participantId })
  );
}

export default function PlayPage({ sessionId }: PlayPageProps) {
  const [name, setName] = useState("");
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [state, setState] = useState<PlayerState | null>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingPlacement, setEditingPlacement] = useState(false);
  const [selections, setSelections] = useState<Record<number, number | null>>({});

  useEffect(() => {
    const stored = getStoredParticipantId(sessionId);
    if (stored) setParticipantId(stored);
  }, [sessionId]);

  const fetchState = useCallback(async () => {
    if (!participantId) return null;
    const res = await fetch(
      `/api/session/${sessionId}/state?participantId=${encodeURIComponent(participantId)}`
    );
    if (!res.ok) {
      const data = await res.json();
      if (res.status === 404) {
        localStorage.removeItem(STORAGE_KEY);
        setParticipantId(null);
      }
      throw new Error(data.error || "Ошибка");
    }
    return res.json() as Promise<PlayerState>;
  }, [sessionId, participantId]);

  usePolling(
    fetchState,
    (data) => {
      if (data) {
        setState(data);
        setError("");
        if (data.participant.submittedAt) {
          const sel: Record<number, number | null> = {};
          for (const cardId of data.participant.assignedCardIds) {
            const existing = data.participant.placements.find((p) => p.cardId === cardId);
            sel[cardId] = existing?.position ?? null;
          }
          setSelections(sel);
        }
      }
    },
    !!participantId
  );

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setJoining(true);
    setError("");
    try {
      const storedId = getStoredParticipantId(sessionId);
      const res = await fetch(`/api/session/${sessionId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), participantId: storedId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      storeParticipant(sessionId, data.participantId);
      setParticipantId(data.participantId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка входа");
    } finally {
      setJoining(false);
    }
  }

  const submitLockRef = useRef(false);

  async function handleSubmit() {
    if (!participantId || !state) return;
    if (submitLockRef.current) return;
    const placements = state.participant.assignedCardIds.map((cardId) => ({
      cardId,
      position: selections[cardId]!,
    }));
    if (placements.some((p) => !p.position)) {
      setError("Выберите позицию для каждой карточки");
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/session/${sessionId}/placement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId, placements }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      setEditingPlacement(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка отправки");
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  if (!participantId) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12 min-h-[70vh]">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center">
            <p className="text-xs uppercase tracking-widest text-zinc-500">Комната</p>
            <h1 className="text-3xl font-mono font-bold text-white mt-1">{sessionId}</h1>
          </div>
          <form onSubmit={handleJoin} className="space-y-4">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ваше имя"
              autoFocus
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-4 text-lg text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20"
            />
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <Button type="submit" disabled={joining || !name.trim()}>
              {joining ? "Входим…" : "Войти"}
            </Button>
          </form>
        </div>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p className="text-zinc-400">Загрузка…</p>
      </main>
    );
  }

  const { session, participant } = state;
  const hasCards = participant.assignedCardIds.length > 0;

  if (session.status === "lobby") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center min-h-[70vh]">
        <p className="text-zinc-400 text-sm uppercase tracking-widest mb-2">Ожидание</p>
        <h1 className="text-2xl font-bold text-white mb-4">
          Ждём начала игры
        </h1>
        <p className="text-zinc-400">
          Зарегистрировано участников:{" "}
          <span className="text-white font-semibold">{session.participantCount}</span>
        </p>
        <p className="text-zinc-500 text-sm mt-6">Привет, {participant.name}!</p>
      </main>
    );
  }

  if (participant.isObserver) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center min-h-[70vh]">
        <h1 className="text-xl font-bold text-white mb-3">Вы — наблюдатель</h1>
        <p className="text-zinc-400 text-sm">
          Карточек не хватило всем участникам. Следите за обсуждением вместе с командой.
        </p>
        {(session.status === "discussion" || session.status === "placement") && (
          <div className="mt-8 w-full">
            <TimerDisplay timer={session.timer} large />
          </div>
        )}
      </main>
    );
  }

  if (session.status === "discussion") {
    return (
      <main className="flex flex-1 flex-col px-4 py-6 max-w-lg mx-auto w-full">
        <TimerDisplay timer={session.timer} large />
        <div className="flex-1 flex flex-col items-center justify-center gap-6 py-6">
          <p className="text-center text-amber-300/90 text-sm font-medium px-4">
            ⚠️ Не показывай эту карточку другим участникам
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {participant.assignedCardIds.map((cardId) => (
              <CardImage key={cardId} cardId={cardId} size="lg" />
            ))}
          </div>
          {participant.assignedCardIds.length > 1 && (
            <p className="text-zinc-500 text-sm text-center">
              У вас {participant.assignedCardIds.length} карточки
            </p>
          )}
        </div>
        <p className="text-center text-zinc-500 text-xs pb-4">
          Обсуждайте с командой порядок карточек — не раскрывая свои знаки
        </p>
      </main>
    );
  }

  if (session.status === "placement") {
    const allSelected = participant.assignedCardIds.every(
      (id) => selections[id] != null
    );

    return (
      <main className="flex flex-1 flex-col px-4 py-6 max-w-lg mx-auto w-full">
        <TimerDisplay timer={session.timer} large />

        {participant.submittedAt && !editingPlacement ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-8">
            <p className="text-2xl font-bold text-white">Ответ отправлен</p>
            <p className="text-zinc-400 text-sm">Спасибо! Можно изменить ответ до конца таймера.</p>
            <Button variant="secondary" onClick={() => setEditingPlacement(true)}>
              Изменить ответ
            </Button>
          </div>
        ) : (
          <div className="space-y-8 py-4">
            {participant.assignedCardIds.map((cardId) => (
              <div key={cardId} className="space-y-4">
                <div className="flex items-center gap-4">
                  <CardImage cardId={cardId} size="sm" />
                  <p className="text-sm text-zinc-400">
                    Выберите позицию для этой карточки (1–12)
                  </p>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        setSelections((s) => ({ ...s, [cardId]: pos }))
                      }
                      className={`rounded-xl py-4 text-lg font-bold transition ${
                        selections[cardId] === pos
                          ? "bg-white text-zinc-900"
                          : "bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700"
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <Button
              onClick={handleSubmit}
              disabled={submitting || !allSelected}
            >
              {submitting ? "Отправляем…" : "Отправить"}
            </Button>
          </div>
        )}
      </main>
    );
  }

  if (session.status === "results") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center min-h-[70vh]">
        <h1 className="text-2xl font-bold text-white mb-3">Игра завершена</h1>
        <p className="text-zinc-400 text-sm">
          Ведущий показывает итоговую раскладку. Спасибо за участие, {participant.name}!
        </p>
      </main>
    );
  }

  return null;
}
