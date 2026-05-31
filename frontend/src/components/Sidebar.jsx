import { NavLink } from "react-router-dom";
import { FaHome, FaBolt, FaUserFriends, FaShieldAlt, FaMapMarkedAlt, FaAmbulance, FaNetworkWired } from "react-icons/fa";
import { AiOutlineRobot } from "react-icons/ai";

const links = [
  { label: "Dashboard", to: "/app/dashboard", icon: FaHome },
  { label: "SOS", to: "/app/sos", icon: FaBolt, isEmergency: true },
  { label: "Emergency Relay", to: "/app/emergency-mesh", icon: FaNetworkWired, isMesh: true },
  { label: "Emergency Services", to: "/app/emergency", icon: FaAmbulance },
  { label: "Contacts", to: "/app/contacts", icon: FaUserFriends },
  { label: "AI Assistant", to: "/app/assistant", icon: AiOutlineRobot },
  { label: "Live Map", to: "/app/map", icon: FaMapMarkedAlt },
  { label: "Settings", to: "/app/settings", icon: FaShieldAlt },
];

export default function Sidebar() {

  return (
    <aside
      className="hidden w-56 shrink-0 rounded-2xl border border-[rgba(236,72,153,0.08)] bg-white/60 p-3 shadow-lg backdrop-blur-md lg:flex lg:flex-col lg:items-stretch lg:overflow-y-auto lg:max-h-[calc(100vh-2rem)] lg:transition-all lg:duration-300"
      aria-label="Main Sidebar"
    >
      {/* Header */}
      <div className="mb-6 flex items-center justify-between px-2 py-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#C026D3] to-[#EC4899]">
            <FaBolt className="h-5 w-5 text-white" />
          </div>
          <span className="text-sm font-bold text-[#2D0A3A]">Women Safety</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? item.isEmergency
                    ? 'bg-gradient-to-r from-[#FF1744] to-[#D50000] text-white shadow-md shadow-[#D50000]/30'
                    : 'bg-gradient-to-r from-[#C026D3] to-[#EC4899] text-white shadow-md shadow-[#EC4899]/30'
                  : 'text-[#2D0A3A] hover:bg-[#FCE7F3]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-all duration-200 ${
                    isActive
                      ? 'bg-white/15'
                      : 'bg-white/70 group-hover:bg-gradient-to-br group-hover:from-[#C026D3]/10 group-hover:to-[#EC4899]/10'
                  }`}
                >
                  <item.icon className={`h-4 w-4 transition-all duration-200 ${isActive ? 'text-white' : 'text-[#2D0A3A] group-hover:text-[#C026D3]'}`} />
                </span>
                <span className="truncate font-medium">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
