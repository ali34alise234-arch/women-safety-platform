import { FaPhoneAlt, FaShieldAlt, FaHeartbeat, FaFire, FaAmbulance } from "react-icons/fa";
import Button from "../components/Button";
import Card from "../components/Card";

const helplines = [
  { title: "Women Helpline", number: "1043", icon: FaHeartbeat, color: "from-pink-500 to-fuchsia-600" },
  { title: "Dolphin Force", number: "1715", icon: FaShieldAlt, color: "from-violet-500 to-pink-500" },
  { title: "Police", number: "15", icon: FaPhoneAlt, color: "from-fuchsia-500 to-purple-600" },
  { title: "Fire Brigade", number: "16", icon: FaFire, color: "from-orange-400 to-pink-500" },
  { title: "Ambulance", number: "1122", icon: FaAmbulance, color: "from-cyan-400 to-violet-500" },
];

export default function EmergencyHelplinePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-white/20 bg-white/95 p-6 shadow-[0_18px_60px_rgba(236,72,153,0.08)] backdrop-blur-xl">
        <p className="text-sm uppercase tracking-[0.35em] text-[#9D174D]">Emergency Helplines</p>
        <h1 className="mt-3 text-3xl font-semibold text-[#4A044E]">Call any service instantly</h1>
        <p className="mt-2 text-sm text-[#9D174D]">Tap a helpline card to call immediately and share your location with the nearest responders.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {helplines.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="space-y-4 rounded-[32px] border border-white/20 p-6">
              <div className="flex items-center justify-between gap-4">
                <div className={`flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br ${item.color} shadow-md`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <span className="rounded-full bg-white/60 px-3 py-1 text-xs uppercase tracking-[0.35em] text-[#9D174D]">Live</span>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[#4A044E]">{item.title}</h2>
                <p className="mt-2 text-sm text-[#9D174D]">Emergency number</p>
                <p className="mt-2 text-3xl font-bold text-[#4A044E]">{item.number}</p>
              </div>
              <Button type="button" variant="primary" className="w-full py-3">
                <span className="inline-flex items-center gap-2">
                  <FaPhoneAlt className="h-4 w-4" /> Call now
                </span>
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
