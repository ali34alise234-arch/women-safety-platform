import { useEffect, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";
import { incidentApi } from "../services/api";

export default function IncidentPage() {
  const [incidents, setIncidents] = useState([]);
  const [form, setForm] = useState({ description: "", media: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const loadIncidents = async () => {
    try {
      const response = await incidentApi.list();
      setIncidents(response.data);
    } catch (error) {
      setMessage({ type: "error", text: "Unable to load incident history." });
    }
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    const payload = { description: form.description };
    if (form.media.trim()) {
      payload.media = form.media.trim();
    }

    try {
      await incidentApi.create(payload);
      setForm({ description: "", media: "" });
      await loadIncidents();
      setMessage({ type: "success", text: "Incident reported successfully." });
    } catch (error) {
      setMessage({ type: "error", text: "Unable to report incident." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Incident reporting</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">Capture safety observations</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">Keep a record of incidents with media context and status updates.</p>
        </div>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Description
              <textarea
                className="mt-2 min-h-[140px] w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </label>
          </div>
          <Input
            label="Media URL"
            value={form.media}
            onChange={(e) => setForm({ ...form, media: e.target.value })}
            placeholder="Optional image or video link"
          />
          <div className="flex items-end">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Reporting..." : "Report incident"}
            </Button>
          </div>
        </form>
        {message && (
          <div className={`rounded-3xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-600/10 text-emerald-200" : "bg-red-600/10 text-red-200"}`}>
            {message.text}
          </div>
        )}
      </Card>
      <div className="grid gap-4">
        {incidents.map((incident) => (
          <Card key={incident.id} className="rounded-3xl p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{incident.description}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Status: {incident.status}</p>
              </div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{new Date(incident.created_at).toLocaleString()}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
