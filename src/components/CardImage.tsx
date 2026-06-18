import Image from "next/image";
import { cardImagePath } from "@/lib/constants";

interface CardImageProps {
  cardId: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: { w: 80, h: 80, class: "w-20 h-20" },
  md: { w: 200, h: 200, class: "w-full max-w-[220px] aspect-square" },
  lg: { w: 320, h: 320, class: "w-full max-w-[340px] aspect-square" },
};

export function CardImage({ cardId, size = "md", className = "" }: CardImageProps) {
  const s = sizes[size];
  return (
    <Image
      src={cardImagePath(cardId)}
      alt={`Карточка ${cardId}`}
      width={s.w}
      height={s.h}
      className={`rounded-xl border border-zinc-700 bg-white object-contain ${s.class} ${className}`}
      priority={size === "lg"}
    />
  );
}
