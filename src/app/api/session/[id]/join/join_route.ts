import { NextRequest, NextResponse } from "next/server";
import { generateToken } from "@/lib/session-logic";
import { getSession, updateSession } from "@/lib/store";
import type { Participant } from "@/lib/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession(id);

  if (!session) {
    return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
  }

  if (session.status !== "lobby") {
    return NextResponse.json(
      { error: "Регистрация закрыта — игра уже началась" },
      { status: 400 }
    );
  }

  const body = (await request.json()) as { name?: string; participantId?: string };
  const name = body.name?.trim();

  if (!name) {
    return NextResponse.json({ error: "Введите имя" }, { status: 400 });
  }

  if (body.participantId && session.participants[body.participantId]) {
    const existing = session.participants[body.participantId];
    if (existing.name === name) {
      return NextResponse.json({ participantId: existing.id });
    }
  }

  const participantId = body.participantId || generateToken();
  const participant: Participant = {
    id: participantId,
    sessionId: session.id,
    name,
    joinedAt: Date.now(),
    assignedCardIds: [],
    placements: [],
    submittedAt: null,
    isObserver: false,
  };

  await updateSession(id, (s) => ({
    ...s,
    participants: { ...s.participants, [participantId]: participant },
  }));

  return NextResponse.json({ participantId });
}
