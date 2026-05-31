import { useEffect, useRef, useState } from "react";
import { FaBell, FaClock, FaShieldAlt, FaMapMarkerAlt } from "react-icons/fa";
import Card from "../components/Card";
import Button from "../components/Button";
import { useAuth } from "../contexts/AuthContext";
import { alertApi, contactsApi, locationApi, offlineApi } from "../services/api";
import EmergencyService from "../services/emergencyService";
import OfflineStore from "../services/offlineStore";
import SyncService from "../services/syncService";
import MeshService from "../services/meshService";

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const KEYWORDS = [
  "help me", 
  "emergency", 
  "save me", 
  "help", 
  "sos",
  "bachao",      // Urdu/Hindi: save me
  "madad",       // Urdu/Hindi: help
  "bacha",       // Urdu: save
  "koi to help kro",  // Urdu: someone help me
  "danger"
];

function formatMessage(userName, mapUrl) {
  const nameLine = userName ? `${userName} may be in danger.` : "A user may be in danger.";
  return `🚨 Emergency Alert!\n${nameLine}\nLive location: ${mapUrl}\nPlease contact immediately.`;
}

export default function SOSPage() {
  const { user } = useAuth();
  const policeNumber = import.meta.env.VITE_POLICE_NUMBER || "15";
  const [coordinates, setCoordinates] = useState(null);
  const [geoStatus, setGeoStatus] = useState("Acquiring secure GPS...");
  const [mapUrl, setMapUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [contacts, setContacts] = useState([]);
  const [latestContact, setLatestContact] = useState(null);
  // manual contact selection removed; SOS will broadcast to all saved contacts by default
  const [locationUpdatedAt, setLocationUpdatedAt] = useState(null);
  const [trackingActive, setTrackingActive] = useState(false);
  const [countdownActive, setCountdownActive] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("Ready to activate voice emergency.");

  const [localEmergencyContact, setLocalEmergencyContact] = useState(() => window.localStorage.getItem("emergencyContact") || "");
  const [localUserName, setLocalUserName] = useState(() => window.localStorage.getItem("userName") || (user?.name || ""));
  const primaryContact = contacts && contacts.length > 0 ? contacts[0] : null;
  const emergencyNumber = primaryContact?.whatsapp || primaryContact?.phone || localEmergencyContact || "";
  const locationAge = locationUpdatedAt ? `${Math.max(0, Math.round((Date.now() - new Date(locationUpdatedAt)) / 1000))}s ago` : "Pending";
  const [voiceDetected, setVoiceDetected] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [sosStatus, setSosStatus] = useState(null);
  const [autoSendAllContacts, setAutoSendAllContacts] = useState(true);

  // Network/mesh/offline status helpers (non-intrusive additions)
  const [networkOnline, setNetworkOnline] = useState(typeof navigator !== 'undefined' ? !!navigator.onLine : true);
  const [nearbyPeers, setNearbyPeers] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  const watchIdRef = useRef(null);
  const recognitionRef = useRef(null);
  const recognitionStopRequestedRef = useRef(false);
  const countdownRef = useRef(null);
  const whatsappWindowRef = useRef(null);
  const whatsappAlreadyOpenedRef = useRef(false);

  const normalizeWhatsAppPhone = (rawPhone) => {
    const digits = (rawPhone || "").replace(/[^0-9]/g, "");
    if (!digits) return "";
    if (digits.startsWith("92") && digits.length >= 10) return digits;
    if (digits.startsWith("0") && digits.length === 11) return `92${digits.slice(1)}`;
    if (digits.length === 10) return `92${digits}`;
    return digits;
  };


  // Request geolocation permission and start watching position
  const requestGeolocationPermission = async () => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation not supported in this browser.");
      return false;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const formatted = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          const url = `https://maps.google.com/?q=${latitude},${longitude}`;
          setCoordinates({ latitude, longitude, formatted });
          setMapUrl(url);
          setGeoStatus("Live location acquired.");
          resolve(true);
        },
        (error) => {
          const errorMsg = error.code === 1 
            ? "Location permission denied. Please enable location access in browser settings." 
            : error.message || "Unable to get location";
          setGeoStatus(`GPS error: ${errorMsg}`);
          resolve(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  };

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation not supported in this browser.");
      return;
    }

    // Request initial location permission on mount
    requestGeolocationPermission();

    // Also set up continuous watch for live updates
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const formatted = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        const url = `https://maps.google.com/?q=${latitude},${longitude}`;
        setCoordinates({ latitude, longitude, formatted });
        setMapUrl(url);
        setGeoStatus("Live location acquired.");
        setLocationUpdatedAt(new Date());
        setTrackingActive(true);

        try {
          await locationApi.save({
            latitude,
            longitude,
            accuracy,
            is_emergency: false,
          });
        } catch (saveError) {
          console.warn("Unable to save live location", saveError);
        }
      },
      (error) => {
        if (error.code === 1) {
          setGeoStatus("Location permission denied. Enable location access.");
        } else {
          setGeoStatus(`GPS error: ${error.message}`);
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [contactsRes, latestContactRes, latestLocationRes] = await Promise.allSettled([
          contactsApi.list(),
          contactsApi.latest(),
          locationApi.latest(),
        ]);

        if (contactsRes.status === "fulfilled") {
          const currentContacts = contactsRes.value.data || [];
          setContacts(currentContacts);
          await OfflineStore.saveContacts(currentContacts);
        }

        if (latestContactRes.status === "fulfilled") {
          setLatestContact(latestContactRes.value.data || null);
        }

        if (latestLocationRes.status === "fulfilled") {
          const locationData = latestLocationRes.value.data;
          if (locationData && locationData.latitude != null && locationData.longitude != null) {
            setCoordinates({
              latitude: Number(locationData.latitude),
              longitude: Number(locationData.longitude),
              formatted: `${Number(locationData.latitude).toFixed(6)}, ${Number(locationData.longitude).toFixed(6)}`,
            });
            setLocationUpdatedAt(new Date(locationData.timestamp));
            setGeoStatus("Live location synced.");
            setTrackingActive(true);
          }
        }
      } catch (error) {
        console.warn("Unable to load initial SOS data", error);
        if (!navigator.onLine) {
          const cachedContacts = await OfflineStore.getContacts();
          if (cachedContacts?.length) {
            setContacts(cachedContacts);
          }
        }
      }
    };

    loadInitialData();

    // Start retry manager so queued alerts are attempted and local mesh broadcasts occur
    let _retryStarted = false;
    import('../services/retryService')
      .then((m) => {
        try {
          if (m && m.default && m.default.start) {
            m.default.start();
            _retryStarted = true;
          }
        } catch (e) {
          console.warn('Unable to start RetryService', e);
        }
      })
      .catch((err) => console.warn('Unable to start RetryService', err));

    MeshService.init((message) => {
      if (message?.packet) {
        const info = message.packet;
        setSosStatus({
          type: "warning",
          message: `Emergency packet shared via mesh (${message.source}).`,
        });
        console.debug("Mesh packet received", info);
      }
    });

    // Periodically refresh network/mesh/pending status for small UI indicators
    let mounted = true;
    const refreshStatus = async () => {
      try {
        if (!mounted) return;
        setNetworkOnline(!!navigator.onLine);
        try {
          const count = await SyncService.getPendingCount();
          if (mounted) setPendingCount(count || 0);
        } catch (e) {
          // ignore
        }
        try {
          const loc = coordinates || {};
          // refresh presence with location so backend has accurate peer coordinates
          try {
            if (navigator.onLine) await MeshService.refreshPresence({ latitude: loc.latitude, longitude: loc.longitude });
          } catch (e) {
            // ignore
          }
          const peers = navigator.onLine ? await MeshService.nearbyCount({ latitude: loc.latitude, longitude: loc.longitude }) : 0;
          if (mounted) setNearbyPeers(peers || 0);
        } catch (e) {
          // ignore
        }
      } catch (err) {
        // nothing
      }
    };

    // also gather richer network info for status messages
    const refreshNetworkInfo = async () => {
      try {
        const NetworkService = (await import('../services/networkService')).default;
        const info = await NetworkService.checkNetwork();
        if (!mounted) return;
        setNetworkOnline(!!info.online);
        // If connection unstable, reflect in status
        if (!info.online) {
          setSosStatus({ type: 'warning', message: 'Offline detected: Emergency will be queued and retried.' });
        } else if (!info.stable) {
          setSosStatus({ type: 'progress', message: 'Checking network stability...' });
        }
      } catch (e) {
        // ignore
      }
    };

    refreshStatus();
    refreshNetworkInfo();
    const statusInterval = window.setInterval(() => {
      refreshStatus();
      refreshNetworkInfo();
    }, 5000);
    window.addEventListener("online", () => { refreshStatus(); refreshNetworkInfo(); });
    window.addEventListener("offline", () => { refreshStatus(); refreshNetworkInfo(); });

    const refreshInterval = window.setInterval(async () => {
      try {
        const [latestContactRes, latestLocationRes] = await Promise.allSettled([
          contactsApi.latest(),
          locationApi.latest(),
        ]);

        if (latestContactRes.status === "fulfilled") {
          setLatestContact(latestContactRes.value.data || null);
        }

        if (latestLocationRes.status === "fulfilled") {
          const locationData = latestLocationRes.value.data;
          if (locationData && locationData.latitude != null && locationData.longitude != null) {
            setCoordinates({
              latitude: Number(locationData.latitude),
              longitude: Number(locationData.longitude),
              formatted: `${Number(locationData.latitude).toFixed(6)}, ${Number(locationData.longitude).toFixed(6)}`,
            });
            setLocationUpdatedAt(new Date(locationData.timestamp));
            setGeoStatus("Live location synced.");
            setTrackingActive(true);
          }
        }
      } catch (error) {
        console.warn("Unable to refresh SOS data", error);
      }
    }, 5000);

    return () => {
      window.clearInterval(refreshInterval);
      window.clearInterval(statusInterval);
      window.removeEventListener("online", refreshStatus);
      window.removeEventListener("offline", refreshStatus);
      mounted = false;
      if (_retryStarted) {
        import('../services/retryService')
          .then((m) => m.default && m.default.stop && m.default.stop())
          .catch(() => {});
      }
    };
  }, [user]);

  useEffect(() => {
    // Selection removed; keep hook for future compatibility.
  }, [contacts]);

  useEffect(() => {
    const e = window.localStorage.getItem("emergencyContact") || "";
    const n = window.localStorage.getItem("userName") || user?.name || "";
    setLocalEmergencyContact(e);
    setLocalUserName(n);
  }, [user]);

  useEffect(() => {
    if (!voiceListening || !SpeechRecognition) {
      if (voiceListening && !SpeechRecognition) {
        setVoiceStatus("Voice recognition is not supported in this browser.");
        setVoiceListening(false);
      }
      return;
    }

    recognitionStopRequestedRef.current = false;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .map((result) => result[0].transcript)
        .join(" ")
        .toLowerCase();

      setVoiceTranscript(transcript);

      if (KEYWORDS.some((keyword) => transcript.includes(keyword))) {
        recognitionStopRequestedRef.current = true;
        setVoiceDetected(true);
        setVoiceStatus("Emergency keyword detected. Triggering SOS...");
        setVoiceListening(false);
        recognition.stop();
        startCountdown();
      }
    };

    recognition.onstart = () => setVoiceStatus("Voice listener active. Say your emergency keyword.");
    recognition.onerror = (event) => {
      recognitionStopRequestedRef.current = true;
      console.error("SpeechRecognition error", event);
      const message = event?.error || event?.message || "Please retry.";
      setVoiceStatus(`Voice detection unavailable. ${message}`);
      setVoiceListening(false);
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      if (!recognitionStopRequestedRef.current) {
        setVoiceStatus("Voice listener stopped unexpectedly. Please retry.");
      }
      setVoiceListening(false);
    };

    recognition.start();

    return () => {
      if (recognitionRef.current) {
        recognitionStopRequestedRef.current = true;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, [voiceListening]);

  useEffect(() => {
    if (countdownActive && countdown === 0) {
      sendSOS();
      clearCountdown();
    }
  }, [countdown, countdownActive]);

  const clearCountdown = () => {
    if (countdownRef.current) {
      window.clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdownActive(false);
    setCountdown(0);
  };

  const startCountdown = () => {
    if (countdownActive) {
      return;
    }
    setSosStatus({ type: "warning", message: "Emergency activation will begin in 3 seconds." });
    setCountdown(3);
    setCountdownActive(true);
    countdownRef.current = window.setInterval(() => {
      setCountdown((current) => {
        if (current <= 1) {
          return 0;
        }
        return current - 1;
      });
    }, 1000);
  };

  const cancelSOS = () => {
    clearCountdown();
    setSosStatus({ type: "neutral", message: "Emergency alert canceled." });
  };

  const buildPayload = (photoUrl) => {
    const activeMapUrl = mapUrl || "https://maps.google.com/";
    const userName = user?.name || "A user";
    const payload = {
      location: coordinates ? coordinates.formatted : "Location unavailable",
      map_url: activeMapUrl,
      message: formatMessage(userName, activeMapUrl),
      capture_image: !!photoUrl,
    };
    if (photoUrl) {
      payload.photo_url = photoUrl;
    }
    return payload;
  };

  const emailjsServiceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const emailjsTemplateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const emailjsUserId = import.meta.env.VITE_EMAILJS_USER_ID;

  const sendEmailJSAlert = async (payload) => {
    try {
      // Validate configuration
      if (!emailjsServiceId || !emailjsTemplateId || !emailjsUserId) {
        throw new Error("EmailJS is not configured in the frontend environment.");
      }

      // Get email contacts
      const emailContacts = contacts.filter((contact) => contact.email && contact.email.trim());
      if (!emailContacts.length) {
        throw new Error("No emergency contact email addresses available.");
      }

      // Send emergency alerts using the service
      const result = await EmergencyService.sendEmergencyAlerts({
        contacts: emailContacts,
        userData: {
          name: user?.name || "A user",
          email: user?.email || "No email",
          phone: user?.phone || "N/A",
        },
        location: {
          formatted: payload.location,
          latitude: coordinates?.latitude,
          longitude: coordinates?.longitude,
        },
        mapUrl: payload.map_url,
        message: payload.message,
        photoUrl: payload.photo_url || "",
      });

      // Check if at least one email was sent successfully
      if (result.success === 0) {
        const errorDetails = result.errors.slice(0, 2).join("; ");
        throw new Error(`All email deliveries failed: ${errorDetails}`);
      }

      // Log partial failures
      if (result.failed > 0) {
        console.warn(`${result.failed} of ${result.total} email(s) failed:`, result.errors);
      }

      return true;
    } catch (error) {
      console.warn("EmailJS alert failed", error);
      throw error;
    }
  };

  // --- WhatsApp alert helper (client-side wa.me flow) ---
  const captureFrontPhoto = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Camera not supported");
    }
    const constraints = { video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    const video = document.createElement("video");
    video.style.display = "none";
    video.muted = true;
    video.playsInline = true;
    document.body.appendChild(video);
    video.srcObject = stream;
    await video.play();
    // wait for video to have enough data
    await new Promise((resolve, reject) => {
      if (video.readyState >= 2) return resolve();
      const cleanup = () => {
        video.onloadeddata = null;
        video.onerror = null;
      };
      video.onloadeddata = () => {
        cleanup();
        resolve();
      };
      video.onerror = (err) => {
        cleanup();
        reject(err);
      };
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to capture image from camera");
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    // stop tracks and cleanup
    try {
      stream.getTracks().forEach((t) => t.stop());
    } catch (e) {}
    video.pause();
    video.srcObject = null;
    video.remove();
    return dataUrl.split(",")[1]; // return base64 string without prefix
  };

  const captureAndUploadPhoto = async () => {
    const base64 = await captureFrontPhoto();
    return await uploadToImgBB(base64);
  };

  const uploadToImgBB = async (base64Data) => {
    const key = import.meta.env.VITE_IMGBB_API_KEY;
    if (!key) throw new Error("ImgBB API key not configured (VITE_IMGBB_API_KEY)");
    const form = new FormData();
    form.append("key", key);
    form.append("image", base64Data);
    const res = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`ImgBB upload failed: ${txt}`);
    }
    const json = await res.json();
    const url = json.data?.url || json.data?.display_url || json.data?.image?.url;
    if (!url) {
      throw new Error("ImgBB response did not include an image URL.");
    }
    return url; // public image url
  };

  const openWhatsAppAlert = ({ latitude, longitude, mapUrl, photoUrl }) => {
    try {
      const selectedNumber = primaryContact?.whatsapp || primaryContact?.phone || "";
      let emergencyContact = selectedNumber || window.localStorage.getItem("emergencyContact") || localEmergencyContact || "";
      let userName = window.localStorage.getItem("userName") || localUserName || user?.name || "A user";

      if (!emergencyContact) throw new Error("No emergency contact configured. Save a valid WhatsApp number first.");

      const mapsLink = latitude && longitude ? `https://maps.google.com/?q=${latitude},${longitude}` : mapUrl || "Location unavailable";
      const message = `🚨 EMERGENCY ALERT!\n${userName} needs immediate help!\n📍 Location: ${mapsLink}\n${photoUrl ? `📸 Live Photo: ${photoUrl}\n` : ""}Please respond immediately!`;

      const normalizedPhone = normalizeWhatsAppPhone(emergencyContact);
      if (!normalizedPhone) {
        throw new Error("Emergency WhatsApp number invalid. Use an international number like +92XXXXXXXXXX.");
      }

      const encoded = encodeURIComponent(message);
      const waUrl = `https://web.whatsapp.com/send?phone=${normalizedPhone}&text=${encoded}`;
      const waUrlFallback = `https://wa.me/${normalizedPhone}?text=${encoded}`;
      const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(window.navigator.userAgent || "");
      const primaryUrl = isMobile ? waUrlFallback : waUrl;
      const fallbackUrl = isMobile ? waUrl : waUrlFallback;

      console.debug("WhatsApp alert prepared", {
        emergencyContact,
        normalizedPhone,
        mapsLink,
        message,
        primaryUrl,
        fallbackUrl,
        isMobile,
      });

      let targetWindow;

      try {
        targetWindow = window.open(primaryUrl, "_blank");
      } catch (err) {
        console.warn("WhatsApp open failed for primary URL", err);
      }

      if (!targetWindow) {
        try {
          targetWindow = window.open(fallbackUrl, "_blank");
        } catch (fallbackErr) {
          console.error("WhatsApp fallback open failed", fallbackErr);
        }
      }

      if (!targetWindow) {
        throw new Error("Unable to open WhatsApp. Please check your browser settings or allow popups.");
      }

      try {
        targetWindow.focus?.();
      } catch (focusErr) {
        console.debug("Unable to focus WhatsApp window", focusErr);
      }

      whatsappWindowRef.current = targetWindow;
      setSosStatus({ type: "success", message: "✅ WhatsApp window opened — please send the message to your emergency contact." });
      return true;
    } catch (err) {
      console.warn("WhatsApp alert failed", err);
      setSosStatus({ type: "warning", message: `WhatsApp alert failed: ${err.message}` });
      return false;
    }
  };

  const queueOfflineEmergency = async (payload) => {
    await SyncService.queueEmergencyAlert(payload);
    MeshService.broadcastEmergencyPacket({
      user_name: user?.name || "Unknown user",
      location: payload.location,
      time: new Date().toISOString(),
      message: payload.message || "Emergency detected",
      latitude: payload.latitude,
      longitude: payload.longitude,
    });
    setSosStatus({
      type: "warning",
      message: "Offline mode: Emergency has been queued and will sync when the network returns.",
    });
  };

  const sendSOS = async () => {
    // Prevent duplicate/spam alerts
    if (!EmergencyService.canSendAlert()) {
      const remainingSeconds = Math.ceil(EmergencyService.getAlertCooldownRemaining() / 1000);
      setSosStatus({
        type: "warning",
        message: `Please wait ${remainingSeconds} seconds before sending another alert to prevent spam.`,
      });
      return;
    }

    setLoading(true);
    setSosStatus({ type: "progress", message: "📍 Fetching live location..." });
    setVoiceStatus("Emergency mode active. Fetching your location...");
    
    let emailSent = false;
    let freshCoords = coordinates; // use existing coords if available
    
    try {
      // Ensure we have fresh coordinates before sending alert
      if (!freshCoords) {
        setSosStatus({ type: "progress", message: "📍 Fetching live location..." });
        const locAcquired = await requestGeolocationPermission();
        if (!locAcquired) {
          setSosStatus({ 
            type: "warning", 
            message: "Location permission denied, but alert will be sent. Enable location in browser settings for next time." 
          });
        }
        freshCoords = coordinates;
      }

      // Try to open WhatsApp FIRST for voice triggers
      let waOpened = false;
      let photoUrl = null;
      
      try {
        setSosStatus({ type: "progress", message: "📸 Capturing live photo..." });
        photoUrl = await captureAndUploadPhoto();
      } catch (err) {
        console.warn("Live photo failed", err);
        // Don't show error - continue with alert
      }

      // CRITICAL: Ensure WhatsApp is opened for voice SOS
      if (voiceDetected) {
        setSosStatus({ type: "progress", message: "📱 Opening WhatsApp emergency alert..." });
        try {
          waOpened = await openWhatsAppAlert({ 
            latitude: freshCoords?.latitude, 
            longitude: freshCoords?.longitude, 
            mapUrl: mapUrl, 
            photoUrl 
          });
          if (waOpened) {
            setVoiceStatus("✅ WhatsApp alert opened! Please send the message to your emergency contact.");
          }
        } catch (e) {
          console.error("WhatsApp alert failed", e);
          setSosStatus({ 
            type: "warning", 
            message: `WhatsApp alert failed: ${e.message}. Continuing with email alert.` 
          });
        }
      }

      // Build payload with fresh coordinates
      const payload = buildPayload(photoUrl);
      
      // Send EmailJS alert
      setSosStatus({ type: "progress", message: "📧 Sending email alerts..." });
      try {
        emailSent = await sendEmailJSAlert({ ...payload, photo_url: photoUrl });
      } catch (emailError) {
        console.warn("EmailJS alert failed", emailError);
      }

      // Open WhatsApp if not already opened (for manual SOS)
      if (!waOpened && !voiceDetected && !whatsappAlreadyOpenedRef.current) {
        try {
          waOpened = await openWhatsAppAlert({ 
            latitude: freshCoords?.latitude, 
            longitude: freshCoords?.longitude, 
            mapUrl: mapUrl, 
            photoUrl 
          });
          whatsappAlreadyOpenedRef.current = waOpened;
        } catch (e) {
          console.warn("WhatsApp alert failed", e);
        }
      }

      // Send to backend for logging. Broadcast to all saved contacts by default.
      const emergencyContact = window.localStorage.getItem("emergencyContact") || localEmergencyContact || primaryContact?.whatsapp || primaryContact?.phone || "";
      const sosPayload = {
        ...payload,
        emailjs_sent: !!emailSent,
        whatsapp_client_opened: !!waOpened || whatsappAlreadyOpenedRef.current,
        local_emergency_contact: emergencyContact,
        broadcast_all: autoSendAllContacts,
      };
      // No contact_id: backend will broadcast to all saved contacts when `broadcast_all` is true.
      if (photoUrl) {
        sosPayload.photo_url = photoUrl;
      }

      if (!navigator.onLine) {
        await queueOfflineEmergency(sosPayload);
        return;
      }

      const response = await alertApi.triggerSOS(sosPayload);

      const successMessage = [];
      const failureMessage = [];
      if (emailSent || response.data.email_sent) {
        successMessage.push("📧 Email alert delivered");
      } else {
        failureMessage.push("📧 Email delivery failed");
      }
      if (waOpened || response.data.whatsapp_sent) {
        successMessage.push("📱 WhatsApp alert sent");
      } else if (!waOpened && !response.data.whatsapp_sent) {
        failureMessage.push("📱 WhatsApp delivery failed");
      }
      
      const successText = successMessage.length > 0 ? `${successMessage.join(" & ")} successfully.` : "Emergency alert was attempted.";
      const failureText = failureMessage.length > 0 ? `${failureMessage.join(" & ")}.` : "";
      
      setSosStatus({
        type: (emailSent || waOpened || response.data.whatsapp_sent) ? "success" : "warning",
        message: `${successText}${failureText ? ` ${failureText}` : ""}`.trim(),
      });
      
      if (failureMessage.length > 0) {
        setSosStatus({
          type: "warning",
          message: `Alert sent but some channels failed. ${response.data.failure_details?.email || ""} ${response.data.failure_details?.whatsapp || ""}`.trim(),
        });
      }
    } catch (error) {
      const offlineError = !navigator.onLine || error.message?.toLowerCase()?.includes("network");
      if (offlineError) {
        const packet = buildPayload(photoUrl);
        const emergencyContact = window.localStorage.getItem("emergencyContact") || localEmergencyContact || primaryContact?.whatsapp || primaryContact?.phone || "";
        const queuedPayload = {
          ...packet,
          emailjs_sent: !!emailSent,
          whatsapp_client_opened: !!waOpened,
          local_emergency_contact: emergencyContact,
          broadcast_all: autoSendAllContacts,
          photo_url: photoUrl,
          message: packet.message,
          latitude: freshCoords?.latitude,
          longitude: freshCoords?.longitude,
        };
        await queueOfflineEmergency(queuedPayload);
      } else {
        const serverMessage =
          error.response?.data?.detail ||
          error.response?.data?.message ||
          error.response?.data?.error ||
          (error.response?.data ? JSON.stringify(error.response.data) : null);
        setSosStatus({
          type: "error",
          message: serverMessage || error.message || "Unable to send emergency alert.",
        });
        if (voiceDetected) {
          setVoiceStatus("Voice recognition stopped. An emergency alert was attempted.");
        }
      }
    } finally {
      setLoading(false);
      setVoiceDetected(false);
    }
  };

  const activateSOS = () => {
    if (loading) return;
    if (voiceListening) {
      recognitionRef.current?.stop();
      setVoiceListening(false);
    }

    setSosStatus({ type: "progress", message: "📱 Preparing WhatsApp alert..." });
    const opened = openWhatsAppAlert({
      latitude: coordinates?.latitude,
      longitude: coordinates?.longitude,
      mapUrl,
      photoUrl: null,
    });
    whatsappAlreadyOpenedRef.current = opened;
    startCountdown();
  };

  const activateVoiceEmergency = async () => {
    if (!SpeechRecognition) {
      setVoiceStatus("Voice recognition is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    // Request microphone permission explicitly
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (err) {
      setVoiceStatus(`Microphone permission denied. Enable microphone access in browser settings. Error: ${err.message}`);
      return;
    }

    // Toggle voice listening
    if (voiceListening) {
      recognitionStopRequestedRef.current = true;
      recognitionRef.current?.stop();
      setVoiceListening(false);
      setVoiceStatus("Voice emergency deactivated.");
    } else {
      setVoiceListening(true);
      setVoiceStatus("🎤 Voice emergency active. Say one of: 'help me', 'emergency', 'SOS', 'bachao', 'madad'");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FFF7FB] px-8 py-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-0 top-8 h-72 w-72 rounded-full bg-[#FBCFE8]/70 blur-3xl" />
        <div className="absolute right-0 top-24 h-72 w-72 rounded-full bg-[#FDE8F6]/80 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1600px]">
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <main className="space-y-6">
            <section className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.82)] p-6 shadow-[0_20px_50px_rgba(236,72,153,0.08)] backdrop-blur-xl">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="space-y-3 max-w-2xl">
                  <p className="text-[12px] uppercase tracking-[0.35em] text-[#C026D3] font-medium">Emergency status</p>
                  <h1 className="text-[56px] font-bold text-[#2D0A3A]">SOS Control Panel</h1>
                  <p className="text-[16px] leading-7 text-[#6B4B6B]">Live incident control, location tracking, and emergency action tools in one compact dashboard.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#EC4899]/20 bg-[#FFF0F6] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.32em] text-[#BE185D] shadow-sm">
                    <FaShieldAlt className="h-3.5 w-3.5" /> Secure mode
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#E9D5FF]/60 bg-white/90 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#6D4C6D] shadow-sm">
                    {geoStatus}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
                <div className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-5 shadow-[0_20px_60px_rgba(236,72,153,0.12)]">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[12px] uppercase tracking-[0.35em] text-[#C026D3] font-medium">Primary action</p>
                      <p className="mt-2 text-[24px] font-semibold text-[#2D0A3A]">Activate SOS</p>
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#FBCFE8] via-[#E9D5FF] to-[#FDE68A] shadow-[0_10px_20px_rgba(236,72,153,0.12)]">
                      <FaBell className="h-5 w-5 text-[#7C3AED]" />
                    </div>
                  </div>
                  <div className="mt-6 flex flex-col gap-3">
                    <Button type="button" variant="danger" className="h-12 text-sm font-semibold" onClick={activateSOS}>
                      Activate SOS
                    </Button>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-12 text-sm"
                        onClick={() => {
                          if (typeof window !== "undefined") {
                            window.open(mapUrl || "https://maps.google.com", "_blank");
                          }
                        }}
                      >
                        Open Map
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-12 text-sm"
                        onClick={() => openWhatsAppAlert({ latitude: coordinates?.latitude, longitude: coordinates?.longitude, mapUrl, photoUrl: null })}
                      >
                        Send Alert
                      </Button>
                    </div>
                  </div>
                  {/* Status indicators: non-intrusive UI showing network, mesh peers, and queued alerts */}
                  <div className="mt-3 text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${networkOnline ? 'bg-[#ECFDF5] text-[#065F46] border border-[#D1FAE5]' : 'bg-[#FEF2F2] text-[#991B1B] border border-[#FEE2E2]'}`}>
                        Network: {networkOnline ? 'Online' : 'Offline'}
                      </span>
                      <span className="rounded-full px-3 py-1 text-xs font-semibold bg-white border border-[rgba(236,72,153,0.08)] text-[#6D4C6D]">{nearbyPeers > 0 ? `Relay users: ${nearbyPeers}` : 'No verified nearby relay users available'}</span>
                      <span className="rounded-full px-3 py-1 text-xs font-semibold bg-white border border-[rgba(236,72,153,0.08)] text-[#6D4C6D]">Queued: {pendingCount}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-white/90 p-5 shadow-[0_10px_30px_rgba(236,72,153,0.08)]">
                  <p className="text-[11px] uppercase tracking-[0.35em] text-[#BE185D]">Emergency contacts</p>
                  <p className="mt-3 text-lg font-semibold text-[#3B0764]">{contacts.length > 0 ? `${contacts.length} saved contact(s)` : (emergencyNumber || "Not configured")}</p>
                  <p className="mt-2 text-sm leading-6 text-[#6D4C6D]">Alerts will be automatically sent to all your saved emergency contacts. No manual selection required.</p>
                  <div className="mt-4 rounded-[18px] border border-[rgba(236,72,153,0.12)] bg-[#FEF2F8] p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-[0.35em] text-[#BE185D] font-semibold">Auto-send SOS</p>
                        <p className="mt-1 text-sm leading-6 text-[#6D4C6D]">Send emergency alerts to all saved contacts automatically.</p>
                      </div>
                      <button
                        type="button"
                        className={`relative inline-flex h-11 w-20 flex-shrink-0 items-center rounded-full transition ${autoSendAllContacts ? 'bg-gradient-to-r from-[#C026D3] to-[#EC4899]' : 'bg-slate-300'}`}
                        onClick={() => setAutoSendAllContacts((value) => !value)}
                      >
                        <span className={`inline-block h-9 w-9 rounded-full bg-white transition ${autoSendAllContacts ? 'translate-x-9' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    <p className="mt-3 text-xs text-[#5B2B5A]">{autoSendAllContacts ? 'Auto-send is ON' : 'Auto-send is OFF. The system may fallback to nearby contact dispatch.'}</p>
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-12 text-sm"
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          const tel = `tel:${String(policeNumber).replace(/[^+0-9]/g, "")}`;
                          try {
                            const w = window.open(tel);
                            if (!w) window.location.href = tel;
                          } catch (e) {
                            window.location.href = tel;
                          }
                        }
                      }}
                    >
                      Call Police
                    </Button>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    label: "Live GPS",
                    value: coordinates?.formatted || "Awaiting",
                    description: geoStatus,
                    icon: FaMapMarkerAlt,
                  },
                  {
                    label: "WhatsApp",
                    value: emergencyNumber || "Not configured",
                    description: "Emergency contact ready",
                    icon: FaBell,
                  },
                  {
                    label: "Last updated",
                    value: locationAge,
                    description: trackingActive ? "Live GPS active" : "Tracking paused",
                    icon: FaShieldAlt,
                  },
                  {
                    label: "Status",
                    value: countdownActive ? `${countdown}s` : "System armed",
                    description: "Security monitoring active",
                    icon: FaClock,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-white/90 p-4 shadow-[0_8px_24px_rgba(236,72,153,0.06)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#FBCFE8] via-[#E9D5FF] to-[#FDE68A] text-[#7C3AED]">
                          <item.icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-[12px] uppercase tracking-[0.35em] text-[#C026D3] font-medium">{item.label}</p>
                        </div>
                      </div>
                      <span className="rounded-full border border-[#EC4899]/20 bg-[#FFF0F6] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#C026D3] shadow-sm">
                        Live
                      </span>
                    </div>
                    <p className="mt-4 text-[24px] font-semibold text-[#2D0A3A]">{item.value}</p>
                    <p className="mt-2 text-[16px] leading-7 text-[#6B4B6B]">{item.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </main>

          <aside className="space-y-6">
            <section className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-5 shadow-[0_20px_60px_rgba(236,72,153,0.12)] backdrop-blur-xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] uppercase tracking-[0.35em] text-[#C026D3] font-medium">Voice AI</p>
                  <h3 className="mt-2 text-[32px] font-semibold text-[#2D0A3A]">Live keyword monitoring</h3>
                </div>
                <span className="rounded-full border border-[#EC4899]/20 bg-[#FFF0F6] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C026D3]">
                  {voiceListening ? "Listening" : "Idle"}
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {KEYWORDS.map((keyword) => (
                  <button
                    key={keyword}
                    className="rounded-[16px] border border-[rgba(236,72,153,0.12)] bg-white/90 px-3 py-2 text-sm font-semibold text-[#3B0764] transition hover:border-[#D946EF]/30 hover:shadow-sm"
                    onClick={() => {
                      setVoiceTranscript(keyword);
                      setVoiceDetected(true);
                      startCountdown();
                    }}
                  >
                    {keyword}
                  </button>
                ))}
              </div>

              <div className="mt-5 rounded-[20px] border border-[rgba(236,72,153,0.12)] bg-white/90 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.32em] text-[#BE185D]">Microphone status</p>
                  <Button type="button" variant={voiceListening ? "danger" : "primary"} className="h-12 text-sm" onClick={activateVoiceEmergency}>
                    {voiceListening ? "Stop" : "Enable"} listening
                  </Button>
                </div>
                <p className="mt-4 text-sm leading-6 text-[#6D4C6D]">{voiceStatus}</p>
              </div>

              <div className="mt-4 rounded-[20px] border border-[rgba(236,72,153,0.12)] bg-white/90 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.32em] text-[#BE185D]">Live transcript</p>
                  <span className="rounded-full bg-[#FFE5F0] px-3 py-1 text-[10px] font-semibold text-[#BE185D]">AI</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#6D4C6D]">{voiceTranscript || (voiceDetected ? "Keyword detected — activating..." : "Transcript will appear here while listening.")}</p>
              </div>
            </section>

            <section className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-5 shadow-[0_20px_60px_rgba(236,72,153,0.12)] backdrop-blur-xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] uppercase tracking-[0.35em] text-[#C026D3] font-medium">Quick actions</p>
                  <h3 className="mt-2 text-[24px] font-semibold text-[#2D0A3A]">Emergency tools</h3>
                </div>
                <span className="rounded-full border border-[#EC4899]/20 bg-[#FFF0F6] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#C026D3]">Fast</span>
              </div>
              <div className="mt-5 grid gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-12 text-sm"
                  onClick={() => openWhatsAppAlert({ latitude: coordinates?.latitude, longitude: coordinates?.longitude, mapUrl, photoUrl: null })}
                >
                  Send WhatsApp Alert
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  className="h-12 text-sm"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      const tel = `tel:${String(policeNumber).replace(/[^+0-9]/g, "")}`;
                      try {
                        const w = window.open(tel);
                        if (!w) window.location.href = tel;
                      } catch (e) {
                        window.location.href = tel;
                      }
                    }
                  }}
                >
                  Contact Police
                </Button>
              </div>
              {sosStatus && (
                <div className="mt-4 rounded-[18px] border border-[rgba(236,72,153,0.12)] bg-[#FFF4FB]/95 p-3 text-sm text-[#6D4C6D] shadow-sm">
                  {sosStatus.message}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
