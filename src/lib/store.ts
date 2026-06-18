import type { Session } from "./types";

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL!;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN!;

async function redisRequest(command: unknown[]) {
  const res = await fetch(UPSTASH_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  const data = await res.json();
  return data.result;
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const key = `session:${sessionId.toUpperCase()}`;
  const raw = await redisRequest(["GET", key]);
  if (!raw) return null;
  return JSON.parse(raw) as Session;
}

export async function createSession(session: Session): Promise<Session> {
  const key = `session:${session.id}`;
  await redisRequest(["SET", key, JSON.stringify(session), "EX", 86400]);
  return session;
}

export async function updateSession(
  sessionId: string,
  updater: (session: Session) => Session
): Promise<Session | null> {
  const session = await getSession(sessionId);
  if (!session) return null;
  const updated = updater(session);
  const key = `session:${sessionId.toUpperCase()}`;
  await redisRequest(["SET", key, JSON.stringify(updated), "EX", 86400]);
  return updated;
}

// Оставляем для совместимости с кодом который использует readDb/writeDb
export function readDb() {
  throw new Error("readDb не поддерживается. Используй async функции getSession/updateSession/createSession");
}

export function writeDb() {
  throw new Error("writeDb не поддерживается. Используй async функции getSession/updateSession/createSession");
}
