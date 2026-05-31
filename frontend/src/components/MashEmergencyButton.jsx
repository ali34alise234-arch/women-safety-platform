import { FaBolt, FaSpinner } from "react-icons/fa";
import useMashEmergency from "../hooks/useMashEmergency";

export default function MashEmergencyButton() {
  const { status, toast, isProcessing, active, triggerMashEmergency } = useMashEmergency();

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={triggerMashEmergency}
        className={`group inline-flex w-full items-center justify-center gap-3 rounded-[20px] border border-transparent bg-gradient-to-r from-[#C026D3] via-[#DE2F7A] to-[#EC4899] px-4 py-4 text-sm font-semibold text-white shadow-[0_25px_60px_rgba(192,38,211,0.22)] transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_30px_80px_rgba(192,38,211,0.28)] ${isProcessing ? 'cursor-wait opacity-90' : ''}`}
        aria-label="Mash Emergency"
      >
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 text-white shadow-lg shadow-pink-500/20 transition duration-200 group-hover:bg-white/25">
          {isProcessing ? <FaSpinner className="h-5 w-5 animate-spin" /> : <FaBolt className="h-5 w-5" />}
        </span>
        <div className="text-left">
          <p className="text-sm font-semibold">⚡ Mash Emergency</p>
          <p className="text-xs text-white/80">Instantly notify trusted contacts and share live GPS.</p>
        </div>
      </button>

      <div className="rounded-3xl border border-white/20 bg-white/10 p-3 text-sm text-white/90 shadow-lg shadow-pink-500/10 backdrop-blur-sm">
        <p className="font-semibold text-white">{status.label}</p>
        <p className="mt-1 text-xs text-white/80">{status.detail}</p>
      </div>

      {toast && (
        <div className={`fixed right-4 top-20 z-50 max-w-sm rounded-3xl px-4 py-3 shadow-2xl transition ${toast.type === "success" ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-100" : "bg-red-500/20 border border-red-400/40 text-red-100"}`}>
          <p className="text-sm font-semibold">{toast.type === "success" ? "Mash Emergency Activated" : "Alert Failed"}</p>
          <p className="mt-1 text-xs leading-5">{toast.message}</p>
        </div>
      )}
    </div>
  );
}
