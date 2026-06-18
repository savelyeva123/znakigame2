import { NextRequest, NextResponse } from "next/server";
import {
  BUSINESS_BRIDGE,
  DEBRIEF_QUESTIONS,
} from "@/lib/constants";
import {
  buildResults,
  getTimerInfo,
  toParticipantSummary,
} from "@/lib/session-logic";
import { getSession } from "@/lib/store";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession(id);

  if (!session) {
    return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
  }

  const token = request.nextUrl.searchParams.get("token");
  const participantId = request.nextUrl.searchParams.get("participantId");
  const timer = getTimerInfo(session);
  const participants = Object.values(session.participants).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );

  if (token && token === session.adminToken) {
    return NextResponse.json({
      role: "admin",
      session: {
        id: session.id,
        status: session.status,
        timerPhase: session.timerPhase,
        timer,
        participantCount: participants.length,
      },
      participants: participants.map(toParticipantSummary),
      results:
        session.status === "results" ? buildResults(session) : null,
      debrief: {
        questions: DEBRIEF_QUESTIONS,
        businessBridge: BUSINESS_BRIDGE,
      },
    });
  }

  if (participantId) {
    const participant = session.participants[participantId];
    if (!participant) {
      return NextResponse.json(
        { error: "Участник не найден" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      role: "player",
      session: {
        id: session.id,
        status: session.status,
        timerPhase: session.timerPhase,
        timer,
        participantCount: participants.length,
      },
      participant: {
        id: participant.id,
        name: participant.name,
        assignedCardIds: participant.assignedCardIds,
        placements: participant.placements,
        submittedAt: participant.submittedAt,
        isObserver: participant.isObserver,
      },
      others: participants.map((p) => ({
        name: p.name,
        hasCards: p.assignedCardIds.length > 0,
        submitted: !!p.submittedAt,
        isObserver: p.isObserver,
      })),
    });
  }

  return NextResponse.json({
    role: "guest",
    session: {
      id: session.id,
      status: session.status,
      participantCount: participants.length,
    },
  });
}
