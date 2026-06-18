"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/Button";
import { CardImage } from "@/components/CardImage";
import { TimerDisplay } from "@/components/TimerDisplay";
import { usePolling } from "@/hooks/usePolling";

import type { ParticipantSummary, PositionResult, TimerInfo } from "@/lib/types";

interface AdminState {
  role: string;
  session: {
    id: string;
    status: string;
    timerPhase: string | null;
    timer: TimerInfo;
    participantCount: number;
  };
  participants: ParticipantSummary[];
  results: PositionResult[] | null;
}

interface AdminPageProps {
  sessionId: string;
  token: string;
}

export default function AdminPage({ sessionId, token }: AdminPageProps) {
  const [state, setState] = useState<AdminState | null>(null);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [copied, setCopied] = useState(false);
  const [showOverflowChoice, setShowOverflowChoice] = useState(false);
  const [hostname, setHostname] = useState("");

  useEffect(() => {
    const h = window.location.hostname;
    if (h === "localhost" || h === "127.0.0.1") {
      fetch("/api/host")
        .then((r) => r.json())
        .then((d) => setHostname(d.hostname))
        .catch(() => setHostname(h));
    } else {
      setHostname(h);
    }
  }, []);

  const playUrl = useMemo(() => {
    if (!hostname) return `/play/${sessionId}`;
    const port = window.location.port ? `:${window.location.port}` : "";
    return `http://${hostname}${port}/play/${sessionId}`;
  }, [sessionId, hostname]);

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&bgcolor=1a1a1a&color=ffffff&data=${encodeURIComponent(playUrl)}`;

  const fetchState = useCallback(async () => {
    const res = await fetch(
      `/api/session/${sessionId}/state?token=${encodeURIComponent(token)}`
    );
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Ошибка загрузки");
    }
    return res.json() as Promise<AdminState>;
  }, [sessionId, token]);

  usePolling(
    fetchState,
    (data) => {
      setState(data);
      setError("");
    },
    !!token
  );

  async function apiAction(
    endpoint: string,
    body: Record<string, unknown>
  ): Promise<void> {
    setActionLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      await fetchState().then(setState);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setActionLoading(false);
    }
  }

  function copyLink() {
    const text = playUrl;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function fallbackCopy(text: string) {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
  }

  if (!token) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p className="text-red-400">Нет токена доступа. Используйте ссылку из панели создания игры.</p>
      </main>
    );
  }

  if (!state && !error) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p className="text-zinc-400">Загрузка…</p>
      </main>
    );
  }

  if (error && !state) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p className="text-red-400">{error}</p>
      </main>
    );
  }

  if (!state) return null;

  const status = state.session.status;
  const statusLabels: Record<string, string> = {
    lobby: "Лобби",
    discussion: "Обсуждение",
    placement: "Раскладка",
    results: "Результаты",
  };

  return (
    <main className="flex-1 px-4 py-6 sm:px-8 max-w-4xl mx-auto w-full">
      <header className="mb-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-zinc-500">Панель ведущего</p>
            <h1 className="text-3xl font-bold text-white mt-1">
              Комната <span className="font-mono">{state.session.id}</span>
            </h1>
            <p className="text-zinc-400 mt-1">
              Фаза: <span className="text-white">{statusLabels[status]}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-white">{state.session.participantCount}</p>
            <p className="text-xs text-zinc-500">участников</p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 flex flex-col sm:flex-row gap-5 items-center">
          <img src={qrUrl} alt="QR-код" className="rounded-lg border border-zinc-700" width={140} height={140} />
          <div className="flex-1 space-y-3 w-full">
            <p className="text-sm text-zinc-400">Ссылка для участников:</p>
            <p className="font-mono text-sm text-white break-all bg-zinc-950 rounded-lg px-3 py-2 border border-zinc-800">
              {playUrl}
            </p>
            <Button variant="secondary" onClick={copyLink} className="!w-auto inline-block">
              {copied ? "Скопировано ✓" : "Копировать ссылку"}
            </Button>
          </div>
        </div>
      </header>

      {error && (
        <div className="mb-4 rounded-xl border border-red-800 bg-red-950/30 px-4 py-3 text-red-300 text-sm">
          {error}
        </div>
      )}

      <section className="mb-8">
        <h2 className="text-lg font-semibold text-white mb-3">Участники</h2>
        {state.participants.length === 0 ? (
          <p className="text-zinc-500 text-sm">Пока никто не зарегистрировался</p>
        ) : (
          <ul className="space-y-2">
            {state.participants.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3"
              >
                <span className="font-medium text-white">{p.name}</span>
                <span className="text-xs text-zinc-400">{p.statusLabel}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {status === "lobby" && (
        <section className="mb-8 space-y-3">
          <Button
            disabled={actionLoading || state.participants.length === 0}
            onClick={() => {
              if (state.participants.length > 12) {
                setShowOverflowChoice(true);
              } else {
                apiAction(`/api/session/${sessionId}/start`, {});
              }
            }}
          >
            Начать игру
          </Button>
          {state.participants.length === 0 && (
            <p className="text-zinc-500 text-sm text-center">
              Дождитесь регистрации хотя бы одного участника
            </p>
          )}
        </section>
      )}

      {showOverflowChoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-zinc-900 p-6 space-y-5">
            <h3 className="text-lg font-semibold text-white text-center">
              Участников больше чем карточек
            </h3>
            <p className="text-sm text-zinc-400 text-center">
              Зарегистрировано {state?.participants.length ?? 0} участников, но всего 12 карточек.
              Как поступить?
            </p>
            <div className="space-y-3">
              <Button
                onClick={() => {
                  setShowOverflowChoice(false);
                  apiAction(`/api/session/${sessionId}/start`, { duplicateCards: true });
                }}
              >
                Раздать дубликаты карточек
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowOverflowChoice(false);
                  apiAction(`/api/session/${sessionId}/start`, { duplicateCards: false });
                }}
              >
                Оставить лишних наблюдателями
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowOverflowChoice(false)}
              >
                Отмена
              </Button>
            </div>
          </div>
        </div>
      )}

      {(status === "discussion" || status === "placement") && (
        <section className="mb-8 space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <TimerDisplay timer={state.session.timer} large />
            <div className="grid grid-cols-3 gap-2 mt-4">
              <Button
                variant="secondary"
                disabled={actionLoading}
                onClick={() =>
                  apiAction(`/api/session/${sessionId}/timer`, {
                    action: state.session.timer.paused ? "resume" : state.session.timer.running ? "pause" : "start",
                  })
                }
              >
                {state.session.timer.paused
                  ? "Продолжить"
                  : state.session.timer.running
                    ? "Пауза"
                    : "Старт"}
              </Button>
              <Button
                variant="ghost"
                disabled={actionLoading}
                onClick={() =>
                  apiAction(`/api/session/${sessionId}/timer`, { action: "reset" })
                }
              >
                Сброс
              </Button>
              <Button
                variant="primary"
                disabled={actionLoading}
                onClick={() =>
                  apiAction(`/api/session/${sessionId}/timer`, { action: "next_phase" })
                }
              >
                {status === "discussion" ? "К раскладке" : "Результаты"}
              </Button>
            </div>
          </div>
        </section>
      )}

      {status === "results" && state.results && (
        <section className="mb-8 space-y-6">
          <h2 className="text-lg font-semibold text-white">Итоговая раскладка</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {state.results.map((pos) => (
              <div
                key={pos.position}
                className="rounded-xl border border-zinc-700 bg-zinc-900/40 p-3"
              >
                <p className="text-xs font-mono text-zinc-500 mb-2">Позиция {pos.position}</p>
                {pos.isEmpty ? (
                  <p className="text-xs text-zinc-600 italic">Пусто</p>
                ) : (
                  <div className="space-y-2">
                    {pos.entries.map((e, i) => (
                      <div key={i} className="space-y-1">
                        <CardImage cardId={e.cardId} size="sm" />
                        <p className="text-xs text-zinc-300">{e.participantName}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="pt-4 border-t border-zinc-800">
          <Button
            variant="danger"
            disabled={actionLoading}
            onClick={() => {
              if (confirm("Сбросить сессию для новой группы? Карточки и ответы будут очищены.")) {
                apiAction(`/api/session/${sessionId}/reset`, {});
              }
            }}
          >
          Новая игра (сброс)
        </Button>
      </section>
    </main>
  );
}
