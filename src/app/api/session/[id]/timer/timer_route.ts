import { NextRequest, NextResponse } from "next/server";
import {
  pauseTimer,
  resetTimer,
  resumeTimer,
  startTimer,
} from "@/lib/session-logic";
import { getSession, updateSession } from "@/lib/store";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession(id);

  if (!session) {
    return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
  }

  const body = (await request.json()) as {
    token?: string;
    action?: "start" | "pause" | "resume" | "reset" | "next_phase";
  };

  if (body.token !== session.adminToken) {
    return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  }

  const action = body.action;

  if (action === "start") {
    if (!session.timerPhase) {
      return NextResponse.json({ error: "Таймер не активен" }, { status: 400 });
    }
    await updateSession(id, (s) => {
      if (s.timerPaused) return resumeTimer(s);
      if (!s.timerStartedAt) {
        return { ...s, timerStartedAt: Date.now(), timerPaused: false };
      }
      return s;
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "pause") {
    await updateSession(id, (s) => pauseTimer(s));
    return NextResponse.json({ ok: true });
  }

  if (action === "resume") {
    await updateSession(id, (s) => resumeTimer(s));
    return NextResponse.json({ ok: true });
  }

  if (action === "reset") {
    await updateSession(id, (s) => resetTimer(s));
    return NextResponse.json({ ok: true });
  }

  if (action === "next_phase") {
    if (session.status === "discussion") {
      await updateSession(id, (s) => startTimer(s, "placement"));
      return NextResponse.json({ ok: true, phase: "placement" });
    }
    if (session.status === "placement") {
      await updateSession(id, (s) => ({
        ...s,
        status: "results",
        timerPhase: null,
        timerStartedAt: null,
        timerPaused: false,
        timerRemaining: null,
      }));
      return NextResponse.json({ ok: true, phase: "results" });
    }
    return NextResponse.json(
      { error: "Нельзя перейти к следующей фазе" },
      { status: 400 }
    );
  }

  return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
}
