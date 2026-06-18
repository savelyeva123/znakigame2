import { NextRequest, NextResponse } from "next/server";
import { distributeCards, startTimer } from "@/lib/session-logic";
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

  const body = (await request.json()) as { token?: string; duplicateCards?: boolean };
  if (body.token !== session.adminToken) {
    return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  }

  if (session.status !== "lobby") {
    return NextResponse.json(
      { error: "Игра уже запущена" },
      { status: 400 }
    );
  }

  const participants = Object.values(session.participants);

  if (participants.length === 0) {
    return NextResponse.json(
      { error: "Нет зарегистрированных участников" },
      { status: 400 }
    );
  }

  const distributed = distributeCards(participants, body.duplicateCards === true);
  const participantsMap = Object.fromEntries(
    distributed.map((p) => [p.id, p])
  );

  await updateSession(id, (s) => {
    const updated = startTimer({ ...s, participants: participantsMap }, "discussion");
    return updated;
  });

  return NextResponse.json({ ok: true });
}
