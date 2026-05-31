import Button from "../components/Button";
import Card from "../components/Card";

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-white/20 bg-white/95 p-6 shadow-[0_18px_60px_rgba(236,72,153,0.08)] backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-[2.25rem] bg-gradient-to-br from-[#C026D3] via-[#EC4899] to-[#FF7AB6] text-3xl text-white shadow-md">
            👩
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-[#9D174D]">My profile</p>
            <h1 className="mt-2 text-2xl font-semibold text-[#4A044E]">Ayesha Ali</h1>
            <p className="text-sm text-[#9D174D]">Trusted guardian · Premium safety access</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-4 rounded-[32px] border border-white/20 p-6">
          <p className="text-sm uppercase tracking-[0.35em] text-[#9D174D]">Account</p>
          <div className="space-y-2">
            <p className="text-sm text-[#9D174D]">Email</p>
            <p className="font-semibold text-[#4A044E]">ayesha@example.com</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-[#9D174D]">Phone</p>
            <p className="font-semibold text-[#4A044E]">+92 300 1234567</p>
          </div>
        </Card>
        <Card className="space-y-4 rounded-[32px] border border-white/20 p-6">
          <p className="text-sm uppercase tracking-[0.35em] text-[#9D174D]">Safety mode</p>
          <div className="rounded-[28px] bg-white/95 p-4">
            <p className="text-sm text-[#9D174D]">Voice activation</p>
            <p className="mt-2 font-semibold text-[#4A044E]">Enabled</p>
          </div>
          <Button type="button" variant="secondary" className="w-full py-3">
            Manage features
          </Button>
        </Card>
      </div>
    </div>
  );
}
