import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";

export default function OtpVerificationPage() {
  const [values, setValues] = useState(["", "", "", ""]);
  const [timer, setTimer] = useState(45);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(248,215,241,0.85),transparent_30%),linear-gradient(180deg,#f8d7f1,#f1c4e4)] px-6 py-12 text-slate-950">
      <div className="mx-auto w-full max-w-md rounded-[36px] border border-white/70 bg-white/70 p-8 shadow-[0_30px_80px_rgba(183,28,255,0.15)] backdrop-blur-2xl">
        <div className="space-y-4 text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-pink-500">OTP verification</p>
          <h1 className="text-3xl font-semibold">Enter the code we sent</h1>
          <p className="text-sm text-slate-600">
            We sent a 4-digit code to your email. Enter it below to verify your identity and continue.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-4 gap-4">
          {values.map((value, index) => (
            <input
              key={index}
              type="text"
              maxLength={1}
              value={value}
              onChange={(e) => {
                const next = [...values];
                next[index] = e.target.value.replace(/[^0-9]/g, "");
                setValues(next);
              }}
              className="h-16 rounded-[24px] border border-[#E9D7F0] bg-white/90 text-center text-2xl font-semibold text-slate-900 shadow-sm outline-none transition focus:border-pink-500"
            />
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-4">
          <Button className="w-full py-4" variant="primary">
            Verify now
          </Button>
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Resend code in {timer}s</span>
            <Link to="/forgot-password" className="font-semibold text-pink-600 hover:text-fuchsia-700">
              Resend
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
