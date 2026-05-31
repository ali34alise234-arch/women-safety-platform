import { useState, useRef } from 'react';
import { contactsApi, alertApi } from '../services/api';

export default function useEmergencyAlert() {
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);
  const abortRef = useRef(false);

  const getLocation = async () => {
    if (!navigator.geolocation) return null;
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, formatted: `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}` }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  const sendAlerts = async ({ message = 'Emergency alert', note = '', includeLocation = true, capturePhotoUrl = '' } = {}) => {
    if (sending) return { ok: false, reason: 'already_sending' };
    setSending(true);
    setStatus({ type: 'progress', text: 'Preparing emergency alert...' });
    abortRef.current = false;

    try {
      // Get location if requested
      let location = null;
      if (includeLocation) {
        setStatus({ type: 'progress', text: 'Acquiring location...' });
        location = await getLocation();
      }

      const mapUrl = location ? `https://maps.google.com/?q=${location.latitude},${location.longitude}` : '';

      // Call backend to send SOS email
      setStatus({ type: 'progress', text: 'Sending emergency email alerts...' });
      const emailResponse = await alertApi.sendSOSEmail({
        location: location?.formatted || 'Location unavailable',
        latitude: location?.latitude || null,
        longitude: location?.longitude || null,
        location_link: mapUrl,
        map_url: mapUrl,
        message: message,
        photo_url: capturePhotoUrl || null,
      });

      // Check response
      if (emailResponse.data?.ok) {
        setStatus({ 
          type: 'success', 
          text: `Emergency alerts sent to ${emailResponse.data.recipients_count} contact(s) successfully.` 
        });

        // Also log to backend SOS history
        try {
          await alertApi.triggerSOS({
            location: location?.formatted || 'Location unavailable',
            map_url: mapUrl || '',
            message: message,
            emailjs_sent: true,
          });
        } catch (e) {
          console.warn('Unable to log alert to backend', e);
        }

        setSending(false);
        return { ok: true, result: emailResponse.data };
      } else {
        const error = emailResponse.data?.error || 'Failed to send emergency emails';
        const details = emailResponse.data?.details || '';
        setStatus({ 
          type: 'error', 
          text: `Error: ${error}. ${details}` 
        });
        setSending(false);
        return { ok: false, reason: error };
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message || 'Failed to send emergency alerts';
      const errorDetails = err.response?.data?.details || '';
      setStatus({ 
        type: 'error', 
        text: `${errorMessage}. ${errorDetails}`.trim() 
      });
      console.error('Error sending SOS:', err);
      setSending(false);
      return { ok: false, reason: errorMessage };
    }
  };

  return { sending, status, sendAlerts, setStatus };
}
