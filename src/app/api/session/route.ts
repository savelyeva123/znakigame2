import { NextResponse } from "next/server";
import { DISCUSSION_DURATION } from "@/lib/constants";
import { generateRoomCode, generateToken } from "@/lib/session-logic";
import { createSession, readDb } from "@/lib/store";
import type { Session } from "@/lib/types";

export async function POST() {
  const db = readDb();
  let roomCode = generateRoomCode();
  while (db.sessions[roomCode]) {
    roomCode = generateRoomCode();
  }

  const session: Session = {
    id: roomCode,
    adminToken: generateToken(),
    status: "lobby",
    timerPhase: null,
    timerStartedAt: null,
    timerDuration: DISCUSSION_DURATION,
    timerPaused: false,
    timerRemaining: null,
    createdAt: Date.now(),
    participants: {},
  };

  createSession(session);

  return NextResponse.json({
    sessionId: session.id,
    adminToken: session.adminToken,
  });
}
