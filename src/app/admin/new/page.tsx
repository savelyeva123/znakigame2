"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";

const ADMIN_PASSWORD = "12345";

export default function AdminNewPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createGame() {
    if (password !== ADMIN_PASSWORD) {
      setPasswordError("Неверный пароль");
      return;
    }
    setPasswordError("");
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/session", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      router.push(`/admin/${data.sessionId}?token=${data.adminToken}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка создания");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createGame();
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-white">Новая игра</h1>
          <p className="text-zinc-400 text-sm">
            Введите пароль ведущего, чтобы создать игру
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setPasswordError(""); }}
            placeholder="Пароль ведущего"
            autoFocus
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-4 text-lg text-center text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20"
          />
          {passwordError && <p className="text-red-400 text-sm text-center">{passwordError}</p>}
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? "Создаём…" : "Создать игру"}
          </Button>
        </form>
      </div>
    </main>
  );
}
