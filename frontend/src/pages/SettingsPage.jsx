import Card from "../components/Card";

const SETTINGS_SECTIONS = [
  {
    icon: "🔒",
    title: "Security",
    description: "Protect your account with strong authentication, access control, and fast incident response settings.",
  },
  {
    icon: "🔔",
    title: "Notifications",
    description: "Enable alert channels, email updates, and VIP notifications for trusted contacts.",
  },
  {
    icon: "📍",
    title: "Location Tracking",
    description: "Keep live location sharing ready for emergency dispatch and guardian visibility.",
  },
  {
    icon: "🎤",
    title: "Voice Detection",
    description: "Turn on AI keyword listening for instant SOS activation while staying discreet.",
  },
  {
    icon: "🛡",
    title: "Privacy",
    description: "Control how data is shared and keep your personal safety settings private.",
  },
  {
    icon: "📱",
    title: "Device Access",
    description: "Manage trusted devices and session access across your safety network.",
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-[36px] p-8">
        <div className="space-y-4">
          <p className="text-sm uppercase tracking-[0.35em] text-[#C026D3]">Settings</p>
          <h2 className="text-3xl font-bold text-[#3B0764]">Personalize your safety experience</h2>
          <p className="max-w-2xl text-sm leading-7 text-[#6D4C6D]">Use these settings to make your platform feel polished, reliable, and tailored to your safety needs.</p>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {SETTINGS_SECTIONS.map((section) => (
            <div key={section.title} className="rounded-[28px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.92)] p-6 shadow-[0_10px_40px_rgba(236,72,153,0.08)]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C026D3] to-[#EC4899] text-xl text-white shadow-sm">
                  {section.icon}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-[#C026D3]">{section.title}</p>
                  <h3 className="mt-2 text-xl font-semibold text-[#3B0764]">{section.title}</h3>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#6D4C6D]">{section.description}</p>
              <div className="mt-6 flex items-center justify-between gap-4 rounded-3xl bg-[#FFF1F7] px-4 py-3 border border-[rgba(236,72,153,0.12)]">
                <span className="text-sm font-semibold text-[#4A044E]">Enabled</span>
                <div className="flex h-8 w-14 items-center rounded-full bg-gradient-to-r from-[#C026D3] to-[#EC4899] p-1">
                  <span className="ml-auto h-6 w-6 rounded-full bg-white shadow-sm" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
