import { useState } from "react";
import Button from "../components/Button";
import Input from "../components/Input";

export default function AddGuardianPage() {
  const [form, setForm] = useState({ name: "", phone: "", relationship: "" });

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(248,215,241,0.75),transparent_32%),linear-gradient(180deg,#f8d7f1,#f1c4e4)] px-6 py-12 text-slate-950">
      <div className="mx-auto w-full max-w-lg rounded-[36px] border border-white/70 bg-white/85 p-8 shadow-[0_35px_80px_rgba(183,28,255,0.18)] backdrop-blur-2xl">
        <div className="space-y-4 text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Add guardian</p>
          <h1 className="text-3xl font-semibold">Add a trusted contact</h1>
          <p className="text-sm text-slate-600">
            Create a trusted circle and share your live location instantly with the people who matter.
          </p>
        </div>

        <form className="mt-8 space-y-5">
          <Input
            label="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Phone number"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
          <Input
            label="Relationship"
            value={form.relationship}
            onChange={(e) => setForm({ ...form, relationship: e.target.value })}
            required
          />
          <Button type="submit" className="w-full py-4" variant="primary">
            Add guardian
          </Button>
        </form>
      </div>
    </div>
  );
}
