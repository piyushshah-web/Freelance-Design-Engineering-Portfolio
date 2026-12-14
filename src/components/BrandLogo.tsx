interface BrandLogoMarkProps {
  className?: string;
}

export function BrandLogoMark({ className = 'h-7 w-7' }: BrandLogoMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="28" height="28" rx="7" fill="#111111" />
      <path
        d="M8 8.5H17.5V11.75H11.5V13.75H16V16.75H11.5V20.5H8V8.5Z"
        fill="#FAF9F6"
      />
      <path
        d="M17.5 16.5L20.5 14L17.5 11.5V13.2L18.45 14L17.5 14.8V16.5Z"
        fill="#2563EB"
      />
      <rect x="17" y="18.25" width="3.5" height="2.25" rx="0.75" fill="#2563EB" />
    </svg>
  );
}
