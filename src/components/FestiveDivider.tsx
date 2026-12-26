export function FestiveDivider({ label }: { label?: string }) {
  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-14 lg:pt-16">
      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#E0B34E]/75 to-[#B91C22]/45" />
        <div className="flex items-center gap-2.5 text-[#F49A93]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#E0B34E" aria-hidden="true">
            <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4L12 1z" />
          </svg>
          {label && (
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#F49A93] font-medium whitespace-nowrap">
              {label}
            </span>
          )}
          {label && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#E0B34E" aria-hidden="true">
              <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4L12 1z" />
            </svg>
          )}
        </div>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#E0B34E]/75 to-[#B91C22]/45" />
      </div>
    </div>
  );
}
