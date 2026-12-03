import { Link } from 'react-router-dom';

export default function BrandMark({ variant = 'dark', compact = false }) {
  const isLight = variant === 'light';
  const ink = isLight ? '#F6F1E7' : '#24372E';
  const accent = isLight ? '#D6B77C' : '#98704A';

  return (
    <Link
      to="/"
      aria-label="Woodline Interiors — home"
      className="group inline-flex items-center gap-3"
    >
      <svg
        width={compact ? 34 : 40}
        height={compact ? 34 : 40}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-500 group-hover:-translate-y-0.5"
      >
        <rect x="0.75" y="0.75" width="46.5" height="46.5" stroke={accent} strokeWidth="1" />
        <path d="M10 15.5 16.6 34 24 21.2 31.4 34 38 15.5" stroke={ink} strokeWidth="1.6" strokeLinecap="square" />
        <path d="M14 38.5h20" stroke={accent} strokeWidth="1" />
      </svg>
      <span className="leading-none">
        <span
          className="block font-display text-[1.35rem] tracking-[0.16em] transition-colors duration-300"
          style={{ color: ink }}
        >
          WOODLINE
        </span>
        <span
          className="mt-[6px] block text-[0.58rem] uppercase tracking-[0.46em]"
          style={{ color: isLight ? 'rgba(246,241,231,0.66)' : 'rgba(36,55,46,0.6)' }}
        >
          Interiors
        </span>
      </span>
    </Link>
  );
}