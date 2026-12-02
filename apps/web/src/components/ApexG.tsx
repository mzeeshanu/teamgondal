type Props = {
  size?: number;
  className?: string;
  /** Draws the dark circular badge behind the G. */
  badge?: boolean;
};

/** The Team Gondal Apex G mark: a G drawn as a corner, the line every driver is chasing. */
export function ApexG({ size = 40, className, badge = false }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label="Team Gondal"
    >
      {badge && <circle cx="100" cy="100" r="96" fill="#15171B" stroke="#2A2D33" strokeWidth="2" />}
      <path d="M143.8 56.2 A62 62 0 1 0 162 100" fill="none" stroke="#FFD100" strokeWidth="26" />
      <rect x="100" y="89" width="75" height="22" fill="#FFD100" />
    </svg>
  );
}
