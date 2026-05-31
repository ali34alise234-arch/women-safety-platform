import { NavLink } from "react-router-dom";
import { FaHome, FaBolt, FaUserFriends, FaRobot, FaMapMarkedAlt } from "react-icons/fa";
import useMashEmergency from "../hooks/useMashEmergency";

const navItems = [
  { label: "Home", to: "/app/dashboard", icon: FaHome },
  { label: "Mash", to: "/app/sos", icon: FaBolt, action: true },
  { label: "Contacts", to: "/app/contacts", icon: FaUserFriends },
  { label: "Assistant", to: "/app/assistant", icon: FaRobot },
  { label: "Map", to: "/app/map", icon: FaMapMarkedAlt },
];

export default function MobileBottomNav() {
  const { triggerMashEmergency, isProcessing } = useMashEmergency();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 mx-auto block w-full max-w-[1600px] rounded-t-[32px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,241,247,0.92)] px-4 py-3 shadow-[0_10px_40px_rgba(236,72,153,0.08)] backdrop-blur-xl lg:hidden">
      <div className="flex items-center justify-between gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          if (item.action) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={triggerMashEmergency}
                className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-3xl px-3 py-2 text-xs font-semibold transition ${
                  isProcessing
                    ? "bg-[#C026D3] text-white shadow-lg opacity-90"
                    : "bg-gradient-to-b from-[#C026D3] to-[#EC4899] text-white shadow-lg hover:scale-[1.02]"
                }`}
              >
                <Icon className="h-5 w-5" />
                {isProcessing ? "Active" : item.label}
              </button>
            );
          }
          return (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center justify-center gap-1 rounded-3xl px-3 py-2 text-xs font-semibold transition ${
                  isActive ? "bg-gradient-to-b from-[#C026D3] to-[#EC4899] text-white shadow-lg" : "text-[#4A044E] hover:bg-[#FCE7F3]"
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
