/** The flowing teal shapes behind the balance and next-payment cards. */
export default function Waves() {
  return (
    <svg className="waves" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">
      <path className="wave-1" d="M300 0H215C185 10 190 55 150 75S90 100 70 120H300z" />
      <path className="wave-2" d="M300 40C260 30 245 65 205 75S150 100 135 120H300z" />
      <path className="wave-3" d="M300 82C275 72 255 92 235 98S205 110 198 120H300z" />
    </svg>
  );
}
