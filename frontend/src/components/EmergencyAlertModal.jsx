import { useEffect, useState } from 'react';
import { FaTimes } from 'react-icons/fa';
import useEmergencyAlert from '../hooks/useEmergencyAlert';

export default function EmergencyAlertModal({ isOpen, onClose }) {
  const { sending, status, sendAlerts, setStatus } = useEmergencyAlert();
  const [message, setMessage] = useState('I need immediate help.');
  const [note, setNote] = useState('');
  const [includeLocation, setIncludeLocation] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setMessage('I need immediate help.');
    setNote('');
    setIncludeLocation(true);
    setStatus && setStatus(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSend = async () => {
    try {
      const res = await sendAlerts({ message, note, includeLocation });
      if (res.ok) {
        // auto-close after short delay
        setTimeout(() => onClose && onClose(true), 900);
      }
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !sending && onClose && onClose(false)} />
      <div className="relative w-full max-w-md rounded-2xl bg-white/95 shadow-2xl p-6">
        <button className="absolute right-4 top-4 text-slate-600" onClick={() => !sending && onClose && onClose(false)}>
          <FaTimes />
        </button>
        <h3 className="text-lg font-semibold text-[#2D0A3A]">Send Emergency Alert</h3>
        <p className="text-sm text-[#6B4B6B] mt-2">This will send a secure emergency email to all saved contacts with email addresses.</p>

        <div className="mt-4">
          <label className="text-sm font-medium text-[#3B0764]">Message</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="mt-2 w-full rounded-xl p-3 border border-slate-200" rows={3} />
        </div>

        <div className="mt-3">
          <label className="text-sm font-medium text-[#3B0764]">Additional note (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} className="mt-2 w-full rounded-xl p-3 border border-slate-200" />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <input id="includeLocation" type="checkbox" checked={includeLocation} onChange={(e) => setIncludeLocation(e.target.checked)} />
          <label htmlFor="includeLocation" className="text-sm text-[#6B4B6B]">Include my live location</label>
        </div>

        {status && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${status.type === 'success' ? 'bg-emerald-600/10 text-emerald-700' : status.type === 'error' ? 'bg-red-600/10 text-red-700' : 'bg-yellow-600/10 text-yellow-700'}`}>
            {status.text}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button className="rounded-xl px-4 py-2 bg-slate-100" onClick={() => !sending && onClose && onClose(false)} disabled={sending}>Cancel</button>
          <button className="rounded-xl px-4 py-2 bg-gradient-to-r from-[#C026D3] to-[#EC4899] text-white font-semibold disabled:opacity-60" onClick={handleSend} disabled={sending}>
            {sending ? 'Sending...' : 'Send Emergency Alert'}
          </button>
        </div>
      </div>
    </div>
  );
}
