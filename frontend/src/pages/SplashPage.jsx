import { Link } from "react-router-dom";

export default function SplashPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(248,215,241,0.75),transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(209,70,239,0.18),transparent_35%),#f8d7f1] px-6 text-slate-950">
      <div className="animate-fade-in flex h-52 w-52 items-center justify-center rounded-[3rem] bg-white/70 shadow-[0_35px_80px_rgba(183,28,255,0.18)] backdrop-blur-2xl">
        <div className="flex h-40 w-40 flex-col items-center justify-center rounded-[2.5rem] bg-gradient-to-br from-pink-200 via-fuchsia-200 to-purple-300 shadow-xl shadow-pink-300/30">
          <div className="mb-3 inline-flex h-20 w-20 items-center justify-center rounded-full bg-white/90 text-4xl shadow-inner shadow-white/70">🛡️</div>
          <p className="text-center text-sm uppercase tracking-[0.45em] text-fuchsia-700">Women Safety</p>
        </div>
      </div>

      <div className="mt-12 max-w-lg text-center">
        <h1 className="text-4xl font-semibold text-slate-950 sm:text-5xl">Guardian</h1>
        <p className="mt-4 text-base leading-7 text-slate-700 sm:text-lg">
          A modern safety app for every journey. Soft, responsive, and designed to keep your trusted circle connected.
        </p>
      </div>

      <Link
        to="/login"
        className="mt-10 inline-flex rounded-full bg-gradient-to-r from-[#B000B9] to-[#D946EF] px-10 py-4 text-sm font-semibold text-white shadow-[0_25px_60px_rgba(209,70,239,0.25)] transition duration-300 hover:scale-[1.02]"
      >
        Start protecting
      </Link>
    </div>
  );
}
