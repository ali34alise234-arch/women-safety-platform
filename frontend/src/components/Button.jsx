export default function Button({ children, className = "", variant = "primary", ...props }) {
  const base = "inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition duration-200 transform-gpu";
  const variants = {
    primary: "bg-gradient-to-r from-[#C026D3] to-[#EC4899] text-white shadow-[0_20px_60px_rgba(192,38,211,0.18)] hover:shadow-[0_25px_70px_rgba(192,38,211,0.24)] hover:scale-105",
    secondary: "bg-white text-[#4A154B] border border-[rgba(236,72,153,0.12)] shadow-sm hover:bg-[#FFF1F7] hover:text-[#4A154B]",
    neutral: "bg-white text-[#4A154B] border border-[rgba(236,72,153,0.12)] shadow-sm hover:bg-[#FFF7FB] hover:text-[#4A154B]",
    danger: "bg-gradient-to-r from-[#FF1744] to-[#D50000] text-white shadow-[0_20px_60px_rgba(255,23,68,0.18)] hover:from-[#D50000] hover:to-[#A50000] hover:scale-102",
  };
  return (
    <button className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </button>
  );
}
