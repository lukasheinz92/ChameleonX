// ChameleonX mark: two arrows chasing each other (conversion) on a colour-shifting tile.
export const Logo = ({ class: className = "size-8" }: { class?: string }) => (
  <svg viewBox="0 0 32 32" class={className} aria-hidden="true">
    <defs>
      <linearGradient id="cx-logo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#34d399" />
        <stop offset="0.55" stop-color="#22d3ee" />
        <stop offset="1" stop-color="#a78bfa" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill="url(#cx-logo)" />
    <g
      fill="none"
      stroke="#0b0b10"
      stroke-width="2.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M9.5 13.5a7 7 0 0 1 12.2-3.3" />
      <path d="M22.2 6.6v3.9h-3.9" />
      <path d="M22.5 18.5a7 7 0 0 1-12.2 3.3" />
      <path d="M9.8 25.4v-3.9h3.9" />
    </g>
  </svg>
);
