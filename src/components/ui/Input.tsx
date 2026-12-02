import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  className = "",
  ...props
}) => {
  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label
          className="text-xs font-medium text-[var(--text-secondary)] mb-0.5"
        >
          {label}
        </label>
      )}
      <input
        className={`w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] transition-all disabled:bg-[var(--bg-surface-hover)] disabled:text-[var(--text-muted)] ${className}`}
        {...props}
      />
      {error && (
        <span className="text-xs text-red-500 dark:text-red-400">{error}</span>
      )}
      {helperText && !error && (
        <span className="text-xs text-[var(--text-muted)]">{helperText}</span>
      )}
    </div>
  );
};

Input.displayName = "Input";
