import { useEffect, useRef, useState } from "react";
import { alertApi, locationApi } from "../services/api";

const initialStatus = {
  state: "idle",
  label: "Ready to trigger Mash Emergency",
  detail: "Tap the button to activate live emergency response.",
};

function playEmergencyTone() {
  if (typeof window === "undefined") return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, context.currentTime);
    gain.gain.setValueAtTime(0.12, context.currentTime);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.25);
    oscillator.onended = () => context.close();
  } catch (error) {
    console.warn("Unable to play emergency tone", error);
  }
}

function dispatchVibration() {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate([200, 120, 200]);
  }
}

export default function useMashEmergency() {
  const [status, setStatus] = useState(initialStatus);
  const [toast, setToast] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [active, setActive] = useState(false);
  const watchIdRef = useRef(null);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const showToast = (type, message) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const updateStatus = (state, label, detail) => {
    setStatus({ state, label, detail });
  };

  const startLiveTracking = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation || watchIdRef.current !== null) {
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        updateStatus("active", "Emergency active", "Sharing live GPS location with trusted contacts...");
        try {
          await locationApi.save({
            latitude,
            longitude,
            accuracy,
            is_emergency: true,
          });
        } catch (error) {
          console.warn("Unable to save live emergency location", error);
        }
      },
      (error) => {
        const message = error.code === 1 ? "Location permission denied" : error.message || "Unable to track location";
        updateStatus("warning", "Location tracking paused", message);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 12000,
      }
    );
  };

  const triggerMashEmergency = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setActive(true);
    updateStatus("progress", "Sending alerts...", "Acquiring live location and notifying contacts.");
    playEmergencyTone();
    dispatchVibration();

    let locationPayload = {
      location: "Location unavailable",
      map_url: "https://maps.google.com",
      latitude: null,
      longitude: null,
      accuracy: null,
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 12000,
            maximumAge: 0,
          });
        });
        const { latitude, longitude, accuracy } = position.coords;
        const locationText = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        const mapUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
        locationPayload = {
          location: locationText,
          map_url: mapUrl,
          latitude,
          longitude,
          accuracy,
        };
        updateStatus("progress", "Sharing location...", "Uploading emergency GPS coordinates.");
        await locationApi.save({
          latitude,
          longitude,
          accuracy,
          is_emergency: true,
        });
      } catch (error) {
        console.warn("Mash Emergency location error", error);
        showToast("error", "Unable to get live location. Emergency mode will continue with available data.");
      }
    }

    try {
      const payload = {
        message: `⚡ Mash Emergency activated. Live location is available here: ${locationPayload.map_url}`,
        location: locationPayload.location,
        latitude: locationPayload.latitude,
        longitude: locationPayload.longitude,
        map_url: locationPayload.map_url,
        capture_image: false,
        broadcast_all: true,
      };

      await alertApi.triggerSOS(payload);
      updateStatus("success", "Mash Emergency Activated Successfully", "Emergency alerts and live tracking are now active.");
      showToast("success", "Mash Emergency activated. Contacts have been notified.");
      startLiveTracking();
    } catch (error) {
      const serverMessage =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Emergency activation failed.";
      updateStatus("error", "Emergency activation failed", serverMessage);
      showToast("error", serverMessage);
      setActive(false);
      console.error("Mash Emergency failed", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    status,
    toast,
    isProcessing,
    active,
    triggerMashEmergency,
  };
}
