import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Bot, User, Trash2, ShieldAlert } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const PRESETS = [
  "Why did GBR recommend Lot's O' Nuts in AZ for Wonka Bar - Nutty Crunch?",
  "What is the environmental carbon impact of prioritizing Speed over Profit?",
  "Explain the difference between Random Forest and Gradient Boosting predictions for East coast routes.",
  "How can Nassau Candy manage capacity overload at Sugar Shack factory?"
];

export default function AICopilot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Welcome to the Nassau Candy Decision Intelligence Copilot. I have analyzed all 500 historical order vectors, GBR residuals, and multi-commodity factory constraints. Ask me any strategic supply chain or reallocation questions!"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    setError(null);
    const newMsg: Message = { role: "user", content: textToSend };
    const updatedMessages = [...messages, newMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages })
      });

      if (!response.ok) {
        throw new Error("Failed to receive response from decision brain server.");
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.text || "I was unable to compute a definitive response." }
      ]);
    } catch (err: any) {
      console.error(err);
      setError(
        err.message?.includes("API_KEY") || err.message?.includes("key")
          ? "Gemini API Key is missing. Please configure GEMINI_API_KEY under Settings > Secrets in AI Studio to unlock full AI Copilot functionalities."
          : err.message || "Network issue contacting Copilot server."
      );
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        content: "Nassau decision brain re-initialized. Let me know what supply chain scenarios we should dissect."
      }
    ]);
    setError(null);
  };

  return (
    <div id="ai-copilot-container" className="bg-white border border-[#E5E1DA] rounded shadow-xs flex flex-col md:flex-row h-[600px] overflow-hidden">
      
      {/* Suggestions Sidebar */}
      <div className="w-full md:w-80 border-r border-[#E5E1DA] bg-[#FAF3E7]/40 p-5 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#B99F72] font-semibold text-xs uppercase tracking-wider font-mono">
            <Sparkles className="w-4 h-4" />
            <span>Interactive Scenarios</span>
          </div>
          <h3 className="font-serif italic text-base text-[#1A1A1A] font-semibold">
            Copilot Prompts
          </h3>
          <p className="text-[#8C8279] text-xs leading-relaxed">
            Quick-launch simulated queries to audit model weights, analyze route bottlenecks, or optimize lead-time metrics.
          </p>

          <div className="space-y-2 pt-2">
            {PRESETS.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleInputPreset(p)}
                className="w-full text-left p-3 rounded border border-[#E5E1DA] bg-white hover:bg-[#FAF3E7]/50 text-xs text-[#1A1A1A] transition-all duration-150 leading-relaxed font-sans cursor-pointer hover:border-[#B99F72]/40"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={clearChat}
          className="mt-6 w-full text-xs font-semibold py-2.5 px-4 bg-white border border-[#E5E1DA] text-rose-700 hover:bg-rose-50 rounded flex items-center justify-center gap-1.5 transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Purge Chat History
        </button>
      </div>

      {/* Main Conversation Panel */}
      <div className="flex-1 flex flex-col bg-white">
        
        {/* Chat Title bar */}
        <div className="px-6 py-4 border-b border-[#E5E1DA] bg-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs font-bold font-mono text-[#8C8279] uppercase tracking-wider">
              AI Decision Copilot v3.5
            </span>
          </div>
          <span className="text-[10px] bg-[#FAF3E7] text-[#B99F72] font-bold font-mono px-2 py-1 rounded border border-[#B99F72]/20">
            MODEL: GEMINI-3.5-FLASH
          </span>
        </div>

        {/* Message Log */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-white to-[#FDFCFB]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-4 max-w-3xl ${
                m.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs shrink-0 select-none ${
                  m.role === "user"
                    ? "bg-[#B99F72]/10 border-[#B99F72]/30 text-[#B99F72]"
                    : "bg-[#1A1A1A] border-[#1A1A1A] text-white"
                }`}
              >
                {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`p-4 rounded border text-xs leading-relaxed font-sans ${
                  m.role === "user"
                    ? "bg-[#FAF3E7] border-[#B99F72]/20 text-[#1A1A1A] rounded-tr-none"
                    : "bg-white border-[#E5E1DA] text-[#1A1A1A] rounded-tl-none shadow-xs"
                }`}
              >
                <div className="prose prose-stone max-w-none prose-xs whitespace-pre-line">
                  {m.content}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-4 max-w-3xl mr-auto">
              <div className="w-8 h-8 rounded-full bg-[#1A1A1A] flex items-center justify-center text-white shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-[#E5E1DA] p-4 rounded rounded-tl-none text-xs text-[#8C8279] flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-[#B99F72] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-[#B99F72] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-[#B99F72] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span>Computing neural cost metrics and routing alternatives...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded text-xs flex items-start gap-2.5 max-w-xl mx-auto">
              <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold mb-1">Copilot Server Advisory</h4>
                <p>{error}</p>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input panel */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="p-4 border-t border-[#E5E1DA] bg-white flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about factory capacities, cost optimization, carbon footprints..."
            className="flex-1 bg-[#FAF3E7]/30 hover:bg-[#FAF3E7]/50 focus:bg-white border border-[#E5E1DA] focus:border-[#B99F72] rounded px-4 py-2.5 text-xs text-[#1A1A1A] outline-none transition-all placeholder:text-[#8C8279]"
            disabled={loading}
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#1A1A1A] hover:bg-[#1A1A1A]/90 text-white rounded font-semibold text-xs flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
            disabled={loading || !input.trim()}
          >
            <span>Query</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

      </div>
    </div>
  );

  function handleInputPreset(p: string) {
    setInput(p);
    handleSend(p);
  }
}
