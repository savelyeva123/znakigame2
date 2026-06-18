import { NextRequest, NextResponse } from "next/server";
import { resetSessionForNewGroup } from "@/lib/session-logic";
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

  const body = (await request.json()) as { token?: string };
  if (body.token !== session.adminToken) {
    return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  }

  await updateSession(id, (s) => resetSessionForNewGroup(s));
  return NextResponse.json({ ok: true });
}
