import { useState } from "react";
import {
  FaUserShield,
  FaTruckMedical,
  FaFlask,
  FaShieldHalved,
  FaHeartPulse,
  FaCircle,
} from "react-icons/fa6";
import { MdCall } from "react-icons/md";

// Emergency Services Data
const EMERGENCY_SERVICES = [
  {
    id: 1,
    name: "Police Helpline",
    number: "15",
    icon: FaUserShield,
    category: "Police",
    color: "from-fuchsia-500 to-pink-600",
    status: "Online",
    description: "Rapid police response for urgent incidents.",
  },
  {
    id: 2,
    name: "Dolphin Force",
    number: "1715",
    icon: FaShieldHalved,
    category: "Safety",
    color: "from-violet-500 to-fuchsia-600",
    status: "Available",
    description: "Women protection and safety rapid response.",
  },
  {
    id: 3,
    name: "Rescue / Ambulance",
    number: "1122",
    icon: FaTruckMedical,
    category: "Medical",
    color: "from-pink-500 to-fuchsia-600",
    status: "Available",
    description: "Emergency medical and rescue dispatch.",
  },
  {
    id: 4,
    name: "Fire Brigade",
    number: "16",
    icon: FaFlask,
    category: "Fire",
    color: "from-rose-500 to-orange-500",
    status: "Online",
    description: "Fire incident response and rescue support.",
  },
  {
    id: 5,
    name: "Security Department",
    number: "1787",
    icon: FaShieldHalved,
    category: "Security",
    color: "from-purple-500 to-fuchsia-500",
    status: "Available",
    description: "Security backup and rapid assistance.",
  },
  {
    id: 6,
    name: "Women Helpline",
    number: "1043",
    icon: FaHeartPulse,
    category: "Support",
    color: "from-fuchsia-500 to-pink-600",
    status: "Online",
    description: "Support and emergency counseling services.",
  },
];

export default function EmergencyServices() {
  const [favorites, setFavorites] = useState(new Set());
  const [callInProgress, setCallInProgress] = useState(null);

  const toggleFavorite = (id) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(id)) {
      newFavorites.delete(id);
    } else {
      newFavorites.add(id);
    }
    setFavorites(newFavorites);
  };

  const handleCall = (number) => {
    setCallInProgress(number);
    setTimeout(() => {
      setCallInProgress(null);
    }, 2000);
  };

  return (
    <div className="space-y-4">
      <div className="px-1">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#9D174D] font-semibold">Emergency Services</p>
            <h3 className="text-lg font-bold text-[#4A044E] mt-1">Instant Access</h3>
          </div>
          <div className="rounded-full border border-[#F4D0E4] bg-white/90 px-3 py-1 text-[11px] uppercase tracking-[0.3em] text-[#9D174D] shadow-sm">
            Live
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {EMERGENCY_SERVICES.map((service) => {
          const IconComponent = service.icon;
          const isFavorite = favorites.has(service.id);
          const isCallingNow = callInProgress === service.number;

          return (
            <div
              key={service.id}
              className="group relative overflow-hidden rounded-[26px] border border-white/20 bg-white/95 p-3 shadow-[0_18px_50px_rgba(236,72,153,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#EC4899]/30"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#C026D3] via-[#EC4899] to-[#FF7AB6] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="relative flex items-center gap-3">
                <div
                  className={`flex-shrink-0 w-12 h-12 rounded-3xl bg-gradient-to-br ${service.color} shadow-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105`}
                >
                  <IconComponent className="w-6 h-6 text-white" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-[#4A044E]">{service.name}</p>
                    <span className="rounded-full bg-[#FFF1F7] px-2 py-0.5 text-[10px] uppercase tracking-[0.24em] text-[#9D174D]">
                      {service.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#9D174D] truncate">{service.description}</p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#9D174D]">
                    <FaCircle className={`w-2 h-2 ${service.status === "Online" ? "text-emerald-400" : "text-amber-400"}`} />
                    <span>{service.status}</span>
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#4A044E]">{service.number}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleFavorite(service.id)}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-white/20 bg-white/60 text-[#9D174D] transition duration-300 hover:border-[#EC4899]/50 ${isFavorite ? "text-[#EC4899] bg-white" : ""}`}
                    title={isFavorite ? "Remove favorite" : "Add favorite"}
                  >
                    ★
                  </button>
                  <a
                    href={`tel:${service.number}`}
                    onClick={() => handleCall(service.number)}
                    className={`inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-[#C026D3] to-[#EC4899] px-3 py-2 text-sm font-semibold text-white shadow-lg transition duration-300 hover:scale-105 active:scale-95 ${
                      isCallingNow ? "opacity-70 pointer-events-none" : ""
                    }`}
                    title={`Call ${service.name}`}
                    aria-disabled={isCallingNow}
                  >
                    {isCallingNow ? "Calling" : "Call"}
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-3xl border border-white/20 bg-white/95 p-3 text-xs text-[#9D174D]">
          <p className="font-semibold uppercase tracking-[0.3em] text-[#9D174D]">Favorites</p>
          <p className="mt-2 text-sm text-[#4A044E]">{favorites.size} saved quick contacts</p>
        </div>
        <button
          type="button"
          className="rounded-3xl border border-white/20 bg-gradient-to-r from-[#C026D3]/10 to-[#EC4899]/10 px-4 py-3 text-sm font-semibold text-[#4A044E] shadow transition duration-300 hover:scale-102"
        >
          SOS Quick Dial
        </button>
      </div>

      <div className="rounded-3xl border border-white/20 bg-white/95 p-3 text-xs text-[#9D174D]">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold uppercase tracking-[0.3em] text-[#9D174D]">Nearest Service</p>
          <span className="rounded-full bg-white/60 px-2 py-1 text-[10px] uppercase tracking-[0.24em] text-[#9D174D]">
            GPS ready
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-[#9D174D]">
          Enable location to show the nearest police station, ambulance, and fire brigade in your area.
        </p>
      </div>
    </div>
  );
}
