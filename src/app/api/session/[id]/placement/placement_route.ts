import { NextRequest, NextResponse } from "next/server";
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
    participantId?: string;
    placements?: { cardId: number; position: number }[];
  };

  if (!body.participantId || !body.placements) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  if (session.status !== "placement") {
    return NextResponse.json(
      { error: "Сейчас не фаза раскладки" },
      { status: 400 }
    );
  }

  const participant = session.participants[body.participantId];
  if (!participant) {
    return NextResponse.json({ error: "Участник не найден" }, { status: 404 });
  }

  if (participant.isObserver) {
    return NextResponse.json({ error: "Наблюдатели не раскладывают карточки" }, { status: 400 });
  }

  for (const p of body.placements) {
    if (p.position < 1 || p.position > 12) {
      return NextResponse.json({ error: "Позиция должна быть от 1 до 12" }, { status: 400 });
    }
    if (!participant.assignedCardIds.includes(p.cardId)) {
      return NextResponse.json({ error: "Неверная карточка" }, { status: 400 });
    }
  }

  await updateSession(id, (s) => {
    const p = s.participants[body.participantId!];
    const updatedParticipant = {
      ...p,
      placements: body.placements!.map((pl) => ({
        cardId: pl.cardId,
        position: pl.position,
      })),
      submittedAt: Date.now(),
    };
    return {
      ...s,
      participants: {
        ...s.participants,
        [body.participantId!]: updatedParticipant,
      },
    };
  });

  return NextResponse.json({ ok: true });
}
