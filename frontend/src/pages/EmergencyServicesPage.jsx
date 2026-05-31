import { useState } from "react";
import {
  FaUserShield,
  FaTruckMedical,
  FaFlask,
  FaShieldHalved,
  FaHeartPulse,
  FaMapLocationDot,
  FaStar,
} from "react-icons/fa6";
import { MdCall } from "react-icons/md";
import Card from "../components/Card";

// Emergency Services Data with More Details
const EMERGENCY_SERVICES = [
  {
    id: 1,
    name: "Police Helpline",
    number: "15",
    icon: FaUserShield,
    color: "from-blue-600 to-blue-700",
    status: "Available",
    description: "Emergency police response and assistance",
    details: "Contact the police for any emergency situation requiring law enforcement assistance.",
    availability: "24/7",
    jurisdiction: "City-wide",
  },
  {
    id: 2,
    name: "Dolphin Force",
    number: "1715",
    icon: FaShieldHalved,
    color: "from-cyan-600 to-cyan-700",
    status: "Available",
    description: "Women protection and safety unit",
    details: "Specialized unit for women's safety and protection services.",
    availability: "24/7",
    jurisdiction: "City-wide",
  },
  {
    id: 3,
    name: "Rescue / Ambulance",
    number: "1122",
    icon: FaTruckMedical,
    color: "from-red-600 to-red-700",
    status: "Available",
    description: "Medical emergency and rescue services",
    details: "Professional ambulance service for medical emergencies and rescue operations.",
    availability: "24/7",
    jurisdiction: "City-wide",
  },
  {
    id: 4,
    name: "Fire Brigade",
    number: "16",
    icon: FaFlask,
    color: "from-orange-600 to-orange-700",
    status: "Available",
    description: "Fire emergency response and rescue",
    details: "Emergency response to fire incidents and rescue operations.",
    availability: "24/7",
    jurisdiction: "City-wide",
  },
  {
    id: 5,
    name: "Security Department",
    number: "1787",
    icon: FaShieldHalved,
    color: "from-purple-600 to-purple-700",
    status: "Available",
    description: "General security assistance and support",
    details: "Security services and assistance for various emergency situations.",
    availability: "24/7",
    jurisdiction: "City-wide",
  },
  {
    id: 6,
    name: "Women Helpline",
    number: "1043",
    icon: FaHeartPulse,
    color: "from-pink-600 to-pink-700",
    status: "Available",
    description: "Women support and counseling services",
    details: "Comprehensive support services for women in distress or requiring assistance.",
    availability: "24/7",
    jurisdiction: "City-wide",
  },
];

export default function EmergencyServicesPage() {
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
    window.location.href = `tel:${number}`;
    setTimeout(() => {
      setCallInProgress(null);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <Card className="space-y-4">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-red-400">
            Emergency Services
          </p>
          <h1 className="mt-3 text-3xl font-bold text-white">
            Quick Emergency Access
          </h1>
          <p className="mt-2 text-slate-400 max-w-2xl">
            One-tap calling to all major emergency services. All services are available 24/7 across the city.
          </p>
        </div>

        {/* Key Stats */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
              Total Services
            </p>
            <p className="mt-2 text-2xl font-bold text-emerald-300">
              {EMERGENCY_SERVICES.length}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4">
            <p className="text-xs text-blue-400 font-semibold uppercase tracking-wider">
              Availability
            </p>
            <p className="mt-2 text-lg font-bold text-blue-300">24/7</p>
          </div>
          <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-4">
            <p className="text-xs text-purple-400 font-semibold uppercase tracking-wider">
              Favorites
            </p>
            <p className="mt-2 text-lg font-bold text-purple-300">
              {favorites.size}
            </p>
          </div>
        </div>
      </Card>

      {/* Emergency Services Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {EMERGENCY_SERVICES.map((service) => {
          const IconComponent = service.icon;
          const isFavorite = favorites.has(service.id);
          const isCallingNow = callInProgress === service.number;

          return (
            <Card
              key={service.id}
              className="group relative overflow-hidden space-y-4 transition-all duration-300 hover:border-slate-500/80 hover:shadow-lg hover:shadow-slate-600/20"
            >
              {/* Header with Icon and Favorite */}
              <div className="flex items-start justify-between">
                <div
                  className={`flex-shrink-0 w-14 h-14 rounded-xl bg-gradient-to-br ${service.color} shadow-lg shadow-slate-900/50 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}
                >
                  <IconComponent className="w-7 h-7 text-white" />
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(service.id);
                  }}
                  className="p-2 rounded-lg hover:bg-slate-800/50 transition-colors"
                  title="Add to favorites"
                >
                  <FaStar
                    className={`w-5 h-5 transition-colors ${
                      isFavorite ? "text-yellow-400" : "text-slate-600"
                    }`}
                  />
                </button>
              </div>

              {/* Service Info */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {service.name}
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    {service.description}
                  </p>
                </div>

                {/* Details Section */}
                <div className="space-y-2 pt-2 border-t border-slate-700/50">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Emergency Number:</span>
                    <span className="font-mono font-bold text-red-400 text-lg">
                      {service.number}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Availability:</span>
                    <span className="text-emerald-400 font-medium">
                      {service.availability}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Coverage:</span>
                    <span className="text-blue-400">{service.jurisdiction}</span>
                  </div>
                </div>

                {/* Call Button */}
                <a
                  href={`tel:${service.number}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCall(service.number);
                  }}
                  className={`w-full mt-4 py-3 rounded-lg bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold shadow-lg shadow-red-500/30 flex items-center justify-center gap-2 transition-all duration-300 hover:shadow-xl hover:shadow-red-500/50 active:scale-95 ${
                    isCallingNow ? "opacity-75 pointer-events-none" : ""
                  }`}
                  aria-disabled={isCallingNow}
                >
                  {isCallingNow ? (
                    <>
                      <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      <span>Calling...</span>
                    </>
                  ) : (
                    <>
                      <MdCall className="w-5 h-5" />
                      <span>Call Now</span>
                    </>
                  )}
                </a>
              </div>
            </Card>
          );
        })}
      </div>
      {favorites.size > 0 && (
        <Card className="space-y-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-yellow-400">
              ⭐ Your Favorites
            </p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              Quick Access Contacts
            </h3>
          </div>
          <div className="grid gap-3">
            {EMERGENCY_SERVICES.filter((s) => favorites.has(s.id)).map(
              (service) => (
                <a
                  key={service.id}
                  href={`tel:${service.number}`}
                  onClick={() => handleCall(service.number)}
                  className="flex w-full items-center justify-between p-4 rounded-xl bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700 hover:border-slate-600 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <FaStar className="w-5 h-5 text-yellow-400" />
                    <div className="text-left">
                      <p className="font-semibold text-white">
                        {service.name}
                      </p>
                      <p className="text-sm text-slate-400">
                        {service.number}
                      </p>
                    </div>
                  </div>
                  <MdCall className="w-5 h-5 text-red-400 group-hover:text-red-300 transition-colors" />
                </a>
              )
            )}
          </div>
        </Card>
      )}

      {/* Emergency Tips */}
      <Card className="space-y-4 bg-[rgba(255,255,255,0.92)] border border-[rgba(219,39,119,0.08)] transition-all duration-250 ease-[ease] hover:-translate-y-1 hover:shadow-xl hover:shadow-pink-300/20">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-[#DB2777] font-semibold">
            💡 Safety Tips
          </p>
          <h3 className="mt-2 text-lg font-bold text-[#2D0A3A]">
            When to Call Emergency Services
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <h4 className="font-bold text-[#C026D3]">Call Police (15):</h4>
            <ul className="text-sm text-[#5B4A66] space-y-1">
              <li>• Theft or robbery</li>
              <li>• Physical assault</li>
              <li>• Harassment or threats</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="font-bold text-[#C026D3]">Call Ambulance (1122):</h4>
            <ul className="text-sm text-[#5B4A66] space-y-1">
              <li>• Severe injuries</li>
              <li>• Chest pain</li>
              <li>• Difficulty breathing</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Location-Based Services Info */}
      <Card className="space-y-4 bg-[rgba(255,255,255,0.92)] border border-[rgba(219,39,119,0.08)] transition-all duration-250 ease-[ease] hover:-translate-y-1 hover:shadow-xl hover:shadow-pink-300/20">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-[#C026D3] to-[#EC4899] text-white shadow-lg shadow-pink-200/30">
            <FaMapLocationDot className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-[#DB2777] font-semibold">
              Location-Based Services
            </p>
            <p className="text-sm text-[#5B4A66] mt-2">
              Enable location services to find the nearest police station, fire brigade, and other emergency services in your area.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
