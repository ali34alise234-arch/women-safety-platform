import { Link } from "react-router-dom";
import Button from "../components/Button";

function LandingPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(248,215,241,0.75),transparent_25%),radial-gradient(circle_at_bottom_right,_rgba(209,70,239,0.18),transparent_22%),#f8d7f1] px-6 py-10 text-slate-950 sm:px-8 lg:px-12">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between gap-10">
        <header className="flex flex-col gap-6 rounded-[3rem] border border-white/60 bg-white/80 p-6 shadow-[0_35px_70px_rgba(209,70,239,0.12)] backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-lg font-semibold tracking-[0.24em] text-pink-600">GUARDIAN</div>
            <p className="mt-2 text-sm text-slate-500">Feminine safety-first mobile experience</p>
          </div>
          <nav className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <Link to="/login" className="rounded-full border border-slate-200 bg-white/70 px-4 py-2 transition hover:bg-pink-50">Log in</Link>
            <Link to="/signup" className="rounded-full bg-gradient-to-r from-[#B000B9] to-[#D946EF] px-5 py-2 text-white transition hover:opacity-95">Get started</Link>
          </nav>
        </header>

        <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 text-center">
          <div className="space-y-6 rounded-[3rem] border border-white/60 bg-white/80 p-10 shadow-[0_35px_70px_rgba(209,70,239,0.12)] backdrop-blur-2xl">
            <p className="text-sm uppercase tracking-[0.4em] text-pink-500">Women Safety App UI</p>
            <h1 className="text-5xl font-semibold leading-tight tracking-tight text-slate-950 md:text-6xl">
              A soft pink safety experience for every step.
            </h1>
            <p className="mx-auto max-w-2xl text-base text-slate-600 sm:text-lg">
              Premium design inspired by Dribbble and Behance — rounded shapes, pastel gradients, voice alerts, SOS, and trusted contacts.
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link to="/signup">
                <Button className="min-w-[180px]" variant="primary">Start protection</Button>
              </Link>
              <Link to="/login">
                <Button className="min-w-[180px]" variant="secondary">Explore demo</Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[2.5rem] border border-white/50 bg-white/80 p-6 shadow-lg shadow-pink-200/20">
              <p className="text-sm uppercase tracking-[0.35em] text-pink-500">SOS mode</p>
              <h2 className="mt-4 text-xl font-semibold text-slate-950">One-tap alerts</h2>
              <p className="mt-2 text-sm text-slate-600">Trigger help quickly with the premium SOS button and live location share.</p>
            </div>
            <div className="rounded-[2.5rem] border border-white/50 bg-white/80 p-6 shadow-lg shadow-pink-200/20">
              <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Trusted contacts</p>
              <h2 className="mt-4 text-xl font-semibold text-slate-950">Guardian network</h2>
              <p className="mt-2 text-sm text-slate-600">Save your closest contacts and share alerts automatically in emergencies.</p>
            </div>
            <div className="rounded-[2.5rem] border border-white/50 bg-white/80 p-6 shadow-lg shadow-pink-200/20">
              <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Smart assistance</p>
              <h2 className="mt-4 text-xl font-semibold text-slate-950">AI safety companion</h2>
              <p className="mt-2 text-sm text-slate-600">Get advice, safe-route mapping, and quick support from the AI assistant.</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default LandingPage;
