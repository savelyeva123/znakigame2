import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Знаки — тренинговая игра",
  description: "Платформа для проведения тренинговой игры «Знаки»",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="h-full">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
