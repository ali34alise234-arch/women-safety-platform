import { useEffect, useRef, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import { assistantApi } from "../services/api";
import { FaMicrophone, FaPaperPlane, FaTrash } from "react-icons/fa";

function Message({ m }) {
  return (
    <div className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"} mb-3`}> 
      <div className={`max-w-[80%] rounded-2xl p-3 text-sm leading-relaxed ${m.sender === "user" ? "bg-brand-600 text-white" : "bg-slate-800/60 text-slate-100"}`}>
        <div className="whitespace-pre-wrap">{m.content}</div>
        <div className="mt-2 text-xs opacity-60 text-right">{new Date(m.created_at).toLocaleString()}</div>
      </div>
    </div>
  );
}

const initialMessages = [
  {
    sender: "assistant",
    content: "Hi! I'm your safety assistant. Ask me anything about personal safety, SOS, or emergency support.",
    created_at: new Date().toISOString(),
  },
];

export default function AIAssistantPage() {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const scroller = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await assistantApi.history();
        const history = res.data.messages || [];
        if (history.length > 0) {
          setMessages(history.map((m) => ({ sender: m.sender, content: m.content, created_at: m.created_at })));
        }
      } catch (err) {
        setErrorMessage("Unable to load previous assistant history.");
      }
    };
    loadHistory();
  }, []);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages, loading]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    const userMsg = { sender: "user", content: text, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setErrorMessage("");
    setLoading(true);

    try {
      const res = await assistantApi.chat({ message: text });
      const assistant = res.data.assistant || { content: res.data.content };
      const aiMsg = {
        sender: "assistant",
        content: assistant.content || res.data.content || "Sorry, I couldn't understand that. Please try again.",
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setErrorMessage("Sorry, the assistant is unavailable. Please try again.");
      setMessages((prev) => [...prev, { sender: "assistant", content: "Sorry, something went wrong. Please try again.", created_at: new Date().toISOString() }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = async () => {
    setMessages(initialMessages);
    setErrorMessage("");
    try {
      await assistantApi.clear();
    } catch (e) {
      console.warn("Failed to clear assistant history", e);
    }
  };

  const toggleListen = () => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!recognitionRef.current) {
      const r = new SpeechRecognition();
      r.lang = "en-US";
      r.interimResults = false;
      r.onresult = (e) => {
        const t = e.results[0][0].transcript;
        setInput((s) => (s ? s + " " + t : t));
      };
      r.onend = () => setListening(false);
      recognitionRef.current = r;
    }
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      recognitionRef.current.start();
      setListening(true);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-100">AI Assistant</h2>
        <div className="flex gap-2">
          <Button variant="neutral" onClick={clearChat}><FaTrash className="mr-2"/>Clear</Button>
        </div>
      </div>

      {errorMessage && (
        <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          {errorMessage}
        </div>
      )}

      <Card className="mt-4 p-0 overflow-hidden">
        <div className="flex h-[70vh] flex-col">
          <div ref={scroller} className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-slate-900/40 to-transparent">
            {messages.length === 0 && !loading && (
              <div className="text-center text-slate-400">Ask something about safety or SOS — e.g. "Someone is following me"</div>
            )}
            <div className="mt-2 space-y-2">
              {messages.map((m, i) => (
                <Message key={i} m={m} />
              ))}
              {loading && (
                <div className="flex justify-start mb-3">
                  <div className="rounded-2xl bg-slate-800/60 p-3 text-sm text-slate-100">
                    <div className="flex gap-1 items-end">
                      <span className="h-2 w-2 rounded-full bg-slate-300 animate-pulse inline-block"></span>
                      <span className="h-2 w-2 rounded-full bg-slate-300 animate-pulse inline-block"></span>
                      <span className="h-2 w-2 rounded-full bg-slate-300 animate-pulse inline-block"></span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-700 p-4">
            <div className="flex gap-3">
              <button onClick={toggleListen} className={`rounded-full p-3 ${listening ? "bg-red-600 text-white" : "bg-slate-800 text-slate-100"}`} title="Voice input">
                <FaMicrophone />
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Describe your emergency or ask for safety advice"
                className="flex-1 rounded-2xl bg-slate-900/60 px-4 py-3 text-slate-100 outline-none"
              />
              <Button onClick={sendMessage} disabled={loading} className="flex items-center gap-2" variant="primary"><FaPaperPlane/>Send</Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
