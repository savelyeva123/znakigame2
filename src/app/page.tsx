"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/Button";

export default function HomePage() {
  const [roomCode, setRoomCode] = useState("");

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-white">Знаки</h1>
          <p className="text-zinc-400 text-sm">
            Тренинговая игра на командное взаимодействие
          </p>
        </div>

        <div className="space-y-4">
          <Link href="/admin/new" className="block">
            <Button>Я ведущий</Button>
          </Link>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
            <p className="text-sm text-zinc-400 text-center">Я участник</p>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="Код комнаты"
              maxLength={6}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3.5 text-center text-xl font-mono tracking-widest text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20"
            />
            <Link
              href={roomCode.trim().length >= 4 ? `/play/${roomCode.trim()}` : "#"}
              className={`block ${roomCode.trim().length < 4 ? "pointer-events-none" : ""}`}
            >
              <Button variant="secondary" disabled={roomCode.trim().length < 4}>
                Войти в комнату
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
