export default function Card({ className = "", children }) {
  return (
    <div
      className={`glass-card rounded-[28px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-6 shadow-[0_10px_40px_rgba(236,72,153,0.12)] text-[var(--text-primary)] ${className}`}
    >
      {children}
    </div>
  );
}
