import React from "react";

export type ButtonVariant =
  | "primary"
  | "ghost"
  | "danger"
  | "outline"
  | "accent";

export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  isDisabled?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent)]/90 active:scale-95",
  ghost:
    "text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] active:scale-95",
  danger:
    "text-red-600 hover:bg-red-500/10 hover:text-red-600 active:scale-95 dark:text-red-400 dark:hover:bg-red-950/20",
  outline:
    "border border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] active:scale-95",
  accent:
    "bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent)]/90 active:scale-95 shadow-xs",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1 text-xs",
  md: "px-3.5 py-1.5 text-xs",
  lg: "px-4 py-2 text-sm",
};

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "ghost",
  size = "md",
  isLoading = false,
  isDisabled = false,
  className = "",
  ...props
}) => {
  return (
    <button
      className={`flex items-center justify-center gap-1.5 rounded-xl font-medium transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none ${
        variantStyles[variant]
      } ${sizeStyles[size]} ${className}`}
      disabled={isDisabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <svg
          className="w-4 h-4 animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 2 5.373 2 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
      ) : (
        children
      )}
    </button>
  );
};

Button.displayName = "Button";
