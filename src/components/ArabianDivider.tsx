interface ArabianDividerProps {
  className?: string;
}

export function ArabianDivider({ className = '' }: ArabianDividerProps) {
  return (
    <div
      className={`flex items-center justify-center gap-4 ${className}`}
      aria-hidden="true"
    >
      <span className="h-px w-16 sm:w-28 bg-gradient-to-r from-transparent to-[#d4a24c]/45" />
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        className="text-[#d4a24c]/70 shrink-0"
      >
        <path
          d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <rect
          x="7.75"
          y="7.75"
          width="8.5"
          height="8.5"
          transform="rotate(45 12 12)"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.6"
        />
      </svg>
      <span className="h-px w-16 sm:w-28 bg-gradient-to-l from-transparent to-[#d4a24c]/45" />
    </div>
  );
}
