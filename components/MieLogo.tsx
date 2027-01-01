/**
 * mie's logo mark: a rounded sky-blue square with a white lowercase
 * "m", drawn as two arches. Used in the header (where it opens the
 * menu) and in the drawer and home greeting.
 */
export default function MieLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="mie-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#mie-logo-g)" />
      <path
        d="M11 28V17a3.5 3.5 0 0 1 7 0v11M18 28V17a3.5 3.5 0 0 1 7 0v11"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
