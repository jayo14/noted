import React from "react";

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = "",
  width = "100%",
  height = "1em",
}) => {
  return (
    <div
      className={`rounded-lg bg-[var(--bg-surface-hover)] animate-pulse ${className}`}
      style={{ width, height }}
    />
  );
};

Skeleton.displayName = "Skeleton";

export const NoteSkeleton: React.FC = () => {
  return (
    <div className="flex gap-2.5 rounded-xl p-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse">
      <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md bg-[var(--bg-surface-active)]" />
      <div className="flex-1 flex-col gap-2">
        <Skeleton width="60%" height="1rem" />
        <Skeleton width="100%" height="0.875rem" />
        <Skeleton width="80%" height="0.875rem" />
      </div>
    </div>
  );
};

NoteSkeleton.displayName = "NoteSkeleton";
