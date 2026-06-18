import PlayClient from "./PlayClient";

interface PageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function PlaySessionPage({ params }: PageProps) {
  const { sessionId } = await params;
  return <PlayClient sessionId={sessionId.toUpperCase()} />;
}
