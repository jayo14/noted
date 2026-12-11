import React from "react";

// Reusable Setting Row
export const SettingRow: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="flex items-center justify-between py-3 border-b border-[var(--border-subtle)]/70 last:border-b-0 gap-4">
    <div className="flex flex-col min-w-0 pr-2">
      <span className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
        {title}
      </span>
      {description && (
        <span className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5">
          {description}
        </span>
      )}
    </div>
    <div className="flex-shrink-0">{children}</div>
  </div>
);

// iOS-style switch: green track, white knob, springy travel
export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-[28px] w-[46px] flex-shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
      checked ? "bg-[#34c759]" : "bg-[var(--border-strong)]"
    }`}
  >
    <span
      className={`pointer-events-none absolute left-[2px] top-[2px] h-6 w-6 rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.3)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
        checked ? "translate-x-[18px]" : "translate-x-0"
      }`}
    />
  </button>
);
