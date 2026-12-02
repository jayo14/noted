import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "surface" | "active" | "transparent";
  padding?: "sm" | "md" | "lg";
  isHoverable?: boolean;
}

const variantStyles: Record<string, string> = {
  surface: "bg-[var(--bg-surface)] border border-[var(--border-subtle)]",
  active: "bg-[var(--bg-card-active)] border border-[var(--border-strong)] shadow-[0_2px_8px_rgba(0,0,0,0.06)]",
  transparent: "bg-transparent border border-transparent",
};

const paddingStyles: Record<string, string> = {
  sm: "p-2",
  md: "p-3",
  lg: "p-4",
};

export const Card: React.FC<CardProps> = ({
  children,
  variant = "surface",
  padding = "md",
  isHoverable = false,
  className = "",
  ...props
}) => {
  return (
    <div
      className={`rounded-xl transition-all duration-150 ${variantStyles[variant]} ${paddingStyles[padding]} ${
        isHoverable
          ? "hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] cursor-pointer"
          : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

Card.displayName = "Card";
