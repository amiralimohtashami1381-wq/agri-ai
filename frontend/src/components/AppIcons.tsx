export function AgriLogoIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className}>
      <rect width="40" height="40" rx="12" fill="#15803D" />
      <path
        d="M20 8C13.5 11.5 10.5 18 12.5 24.5C13.8 29 17.5 31.5 20 32C22.5 31.5 26.2 29 27.5 24.5C29.5 18 26.5 11.5 20 8Z"
        fill="#DCFCE7"
      />
      <path
        d="M20 12V31M20 19.5L15 15.5M20 24L25 19.5"
        stroke="#15803D"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="30" cy="10" r="3.5" fill="#4ADE80" />
    </svg>
  );
}

export function ChatBotIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
      <path
        d="M12 3C7.03 3 3 6.58 3 11c0 2.13.93 4.06 2.45 5.5L4.5 21l4.66-1.76c.9.25 1.85.39 2.84.39 4.97 0 9-3.58 9-8s-4.03-8.63-9-8.63Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9.5 11.5c1.5-2.5 4.5-2.5 5 0M12 8.5v5" strokeLinecap="round" />
    </svg>
  );
}

export function EncyclopediaIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
      <path
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 7c-2 1.2-3 3.2-2.4 5.2.4 1.3 1.4 2.1 2.4 2.3 1-.2 2-1 2.4-2.3.6-2-.4-4-2.4-5.2Z" />
    </svg>
  );
}

export function ProfileLeafIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
      <path d="M18 5c1.5 0 2.5 1 2.5 2.5-1.5 0-2.5-1-2.5-2.5Z" strokeLinejoin="round" />
    </svg>
  );
}
