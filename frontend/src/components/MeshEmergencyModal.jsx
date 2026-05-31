import React, { useState } from 'react';
import { FaTimes, FaSignal, FaWifi } from 'react-icons/fa';
import useMeshEmergency from '../hooks/useMeshEmergency';

export default function MeshEmergencyModal({ open, onClose }) {
  const {
    activeRelayUsers,
    connectionState,
    modeLabel,
    deliveryMethod,
    sendState,
    sendError,
    canSend,
    refreshRelayStatus,
    sendEmergency,
    clearSendError,
  } = useMeshEmergency();
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);
  const [dismissedSendError, setDismissedSendError] = useState(false);

  // reset dismissed state whenever the hook's sendError changes
  React.useEffect(() => {
    setDismissedSendError(false);
  }, [sendError]);

  React.useEffect(() => {
    function onClear() {
      setDismissedSendError(true);
    }
    window.addEventListener('mesh:clearSendError', onClear);
    return () => window.removeEventListener('mesh:clearSendError', onClear);
  }, []);

  if (!open) return null;

  const sendDisabled = !canSend || sending || ['preparing', 'connecting', 'sending', 'awaiting'].includes(sendState);

  async function handleSend() {
    setSending(true);
    setToast(null);
    try {
      const res = await sendEmergency();
      if (res?.queued) setToast({ type: 'warning', message: 'Queued for retry when online.' });
      else setToast({ type: 'success', message: 'Emergency alert sent.' });
      // if queued was false and there is no pending queue, clear any prior send error
      if (!res?.queued) {
        clearSendError();
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Send failed' });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 sm:px-6">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white p-4 shadow-lg ring-1 ring-slate-200">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-[#2D0A3A]">Emergency Relay</h3>
            <p className="mt-1 text-sm text-[#6B2A57]">{modeLabel} — {connectionState === 'online' ? 'Online' : 'Offline'}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-[#2D0A3A] hover:bg-[#F3E6F4]">
            <FaTimes />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-[#F3E6F4] bg-white p-3">
            <div className="text-sm font-medium text-[#6B2A57]">Delivery</div>
            <div className="mt-1 text-base font-semibold text-[#2D0A3A]">{deliveryMethod}</div>
          </div>

          <div className="rounded-lg border border-[#F3E6F4] bg-white p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#2D0A3A]">Nearby Relay Users</div>
                <div className="mt-1 text-xs text-[#6B2A57]">Only verified active users are shown.</div>
              </div>
              <div className="text-sm font-semibold text-[#7C3AED]">{activeRelayUsers.length} active</div>
            </div>

            <div className="mt-3 space-y-2">
              {activeRelayUsers.length === 0 ? (
                <div className="text-center text-sm text-[#6B2A57] py-4">📡 No active relay users. Refresh to retry.</div>
              ) : (
                activeRelayUsers.map((u) => (
                  <div key={u.id} className="flex items-center justify-between border-t border-[#F3E6F4] pt-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#2D0A3A]">{u.name}</div>
                      <div className="text-xs text-[#6B2A57]">{u.deviceType}</div>
                    </div>
                    <div className="text-xs text-[#6B2A57]">{u.lastActiveLabel}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={handleSend} disabled={sendDisabled} className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold text-white ${sendDisabled ? 'bg-slate-300' : 'bg-gradient-to-r from-[#C026D3] to-[#EC4899]'}`}>
              {sending ? 'Sending…' : 'Send Emergency Alert'}
            </button>
            <button onClick={() => { refreshRelayStatus(); clearSendError(); }} className="rounded-md px-3 py-2 text-sm bg-white border border-[#F3E6F4]">Refresh</button>
          </div>

          {sendError && !dismissedSendError && (
            (() => {
              const isQueued = String(sendError).toLowerCase().includes('queue') || String(sendState).toLowerCase() === 'failed';
              const cls = isQueued ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700';
              return (
                <div className={`mt-2 rounded-md px-3 py-2 text-sm ${cls} flex items-center justify-between`}>
                  <div className="max-w-[85%]">{sendError}</div>
                  <button onClick={() => setDismissedSendError(true)} className="ml-3 text-xs font-medium text-[#6B2A57] underline">Dismiss</button>
                </div>
              );
            })()
          )}

          {toast && (
            <div className={`rounded-md px-3 py-2 text-sm ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-800' : toast.type === 'warning' ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-800'}`}>
              {toast.message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
