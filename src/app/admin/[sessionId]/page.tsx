import { Suspense } from "react";
import AdminPanel from "./AdminPanel";

interface PageProps {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function AdminSessionPage({ params, searchParams }: PageProps) {
  const { sessionId } = await params;
  const { token } = await searchParams;
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-zinc-400">Загрузка…</p>
        </main>
      }
    >
      <AdminPanel sessionId={sessionId} token={token ?? ""} />
    </Suspense>
  );
}
