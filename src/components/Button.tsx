import { ReactNode } from "react";

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  className?: string;
}

const variants = {
  primary: "bg-white text-zinc-900 hover:bg-zinc-200",
  secondary: "bg-zinc-800 text-white border border-zinc-600 hover:bg-zinc-700",
  danger: "bg-red-900/60 text-red-100 border border-red-700 hover:bg-red-900",
  ghost: "bg-transparent text-zinc-300 border border-zinc-700 hover:bg-zinc-800",
};

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled,
  className = "",
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`w-full rounded-xl px-5 py-3.5 text-base font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
