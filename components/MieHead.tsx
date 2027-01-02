/**
 * mie's head: a blue circle with two white oval eyes, exactly as in
 * the approved mockup. The body is a radial gradient (pale sky blue
 * highlight upper left, deep sky blue lower right), the eyes are two
 * solid white vertical ovals, and there is no mouth, antenna, or
 * letter. With `float` it bobs gently up and down, 4.5s, the same
 * float the mockup uses on its home screen. With `badge` it carries
 * the small white menu mark at its lower right, as the mockup's
 * header logo does. Reduced motion stops the float.
 */
export default function MieHead({
  size = 74,
  float = false,
  badge = false,
}: {
  size?: number;
  float?: boolean;
  badge?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 ${float ? "mie-float" : ""}`}
      style={{
        width: size,
        height: size,
        filter: "drop-shadow(0 6px 16px rgba(14, 165, 233, 0.35))",
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 74 74"
        className="block"
      >
        <defs>
          <radialGradient
            id="mie-head-g"
            gradientUnits="userSpaceOnUse"
            cx="23.7"
            cy="20.7"
            r="52"
          >
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </radialGradient>
        </defs>
        <circle cx="37" cy="37" r="37" fill="url(#mie-head-g)" />
        <ellipse cx="27" cy="37" rx="4.8" ry="7.4" fill="#ffffff" />
        <ellipse cx="47" cy="37" rx="4.8" ry="7.4" fill="#ffffff" />
        {badge && (
          <g>
            <circle cx="60" cy="60" r="10" fill="#ffffff" />
            <path
              d="M55.5 56.5h9M55.5 60h9M55.5 63.5h9"
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </span>
  );
}
