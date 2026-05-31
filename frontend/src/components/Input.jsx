export default function Input({ className = "", label, ...props }) {
  return (
    <label className="block text-sm font-medium text-slate-900">
      {label}
      <input
        className={`mt-2 w-full rounded-3xl border border-pink-200/70 bg-white/90 px-4 py-3 text-sm text-slate-950 shadow-sm outline-none transition duration-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 ${className}`}
        {...props}
      />
    </label>
  );
}
