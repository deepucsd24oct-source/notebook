interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Clean geometric NOTEBOOK brand emblem in the botanical palette.
 */
export function BrandMark({ size = 36, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="NOTEBOOK emblem"
    >
      <rect width="48" height="48" rx="14" fill="#4CA771" />
      <rect x="11" y="9" width="26" height="30" rx="6" fill="#EAF9E7" />
      <path d="M11 15C11 11.6863 13.6863 9 17 9H19V39H17C13.6863 39 11 36.3137 11 33V15Z" fill="#C0E6BA" />
      <rect x="22.5" y="16.5" width="10" height="2.6" rx="1.3" fill="#013237" />
      <rect x="22.5" y="22.5" width="8.5" height="2.6" rx="1.3" fill="#4CA771" />
      <rect x="22.5" y="28.5" width="6" height="2.6" rx="1.3" fill="#C0E6BA" />
    </svg>
  );
}
