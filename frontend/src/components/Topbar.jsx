import { useAuth } from "../contexts/AuthContext";
import { FaBell, FaSearch, FaSignOutAlt, FaUserCircle } from "react-icons/fa";

export default function Topbar() {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-[72px] items-center justify-between rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] px-5 shadow-[0_10px_30px_rgba(236,72,153,0.08)] backdrop-blur-[20px]">
      <div className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.35em] text-[#DB2777]">Welcome back</p>
        <h1 className="text-lg font-bold text-[#2D0A3A]">Hi, {user?.name || "Guardian"}</h1>
      </div>

      <div className="hidden flex-1 px-4 md:block">
        <label className="relative block">
          <FaSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6B8A]" />
          <input
            type="search"
            placeholder="Search dashboard"
            className="w-full rounded-[18px] border border-[rgba(236,72,153,0.12)] bg-white/90 py-3 pl-11 pr-4 text-sm text-[#2D0A3A] placeholder:text-[#8A6B8A] focus:border-[#C026D3] focus:outline-none focus:ring-2 focus:ring-[#FBCFE8]/60"
          />
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] border border-[rgba(236,72,153,0.12)] bg-white/90 text-[#2D0A3A] shadow-sm transition hover:shadow-md">
          <FaBell className="h-5 w-5" />
        </button>
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[rgba(236,72,153,0.12)] bg-white/90 text-[#2D0A3A] shadow-sm">
          <FaUserCircle className="h-5 w-5" />
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex h-12 items-center gap-2 rounded-[16px] bg-gradient-to-r from-[#C026D3] to-[#EC4899] px-4 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(236,72,153,0.18)] transition hover:shadow-lg"
        >
          Logout
          <FaSignOutAlt className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
