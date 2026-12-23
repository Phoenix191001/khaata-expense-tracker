// Small line icons, drawn inline so no icon library is needed.
const PATHS = {
  overview: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  target: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8M17 4h3v3',
  bell: 'M6 17V10a6 6 0 0 1 12 0v7l2 1H4zM10 21h4',
  logo: 'M5 20v-6M12 20V9M19 20V4',
  report: 'M6 3h9l4 4v14H6zM9.5 17v-3M12.5 17v-6M15.5 17v-2',
  calendar: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM8 3v5M16 3v5M4 11h16M8 15h.01M12 15h.01',
  income: 'M12 3v11M7 10l5 5 5-5M4 16v4h16v-4',
  plus: 'M12 5v14M5 12h14',
  down: 'M12 4v15M6 13l6 6 6-6',
  up: 'M12 20V5M6 11l6-6 6 6',
  Food: 'M7 3v8a2 2 0 0 0 4 0V3M9 3v18M17 3c-2 1-3 4-3 8h3v10',
  Travel: 'M5 16V11l2-5h10l2 5v5zM5 11h14M8 16v3M16 16v3M8 13.5h.01M16 13.5h.01',
  Bills: 'M13 3 5 14h6l-1 7 9-12h-6z',
  Other: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  desktop: 'M4 5h16v11H4zM9 20h6M12 16v4',
  theme: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z',
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
