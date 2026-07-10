import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Brain, ArrowUp, RefreshCw, ChevronDown, CheckCircle2, AlertCircle } from "lucide-react";
import { ChatMessage } from "../types";

// Quick simple helper to parse basic markdown format for mobile bubbles
function renderMessageContent(content: string) {
  if (!content) return "";
  
  // Split by double newlines for paragraphs
  const paragraphs = content.split(/\n\n+/);
  
  return paragraphs.map((p, pIdx) => {
    // Check if paragraph is a list
    if (p.trim().startsWith("- ") || p.trim().startsWith("* ") || /^\d+\.\s/.test(p.trim())) {
      const items = p.split(/\n+/);
      return (
        <ul key={pIdx} className="list-disc list-inside pl-1.5 space-y-1 my-2 text-[13px] text-slate-300 leading-relaxed font-sans">
          {items.map((item, itemIdx) => {
            const cleanItem = item.replace(/^([-*]|\d+\.)\s+/, "");
            return (
              <li key={itemIdx} className="marker:text-amber-400">
                {parseInlineFormatting(cleanItem)}
              </li>
            );
          })}
        </ul>
      );
    }

    // Check if it's a heading
    if (p.trim().startsWith("###")) {
      return (
        <h4 key={pIdx} className="text-sm font-display font-semibold text-cyan-300 mt-3.5 mb-1 bg-white/5 px-2 py-0.5 rounded-md border-l-2 border-cyan-400 w-fit">
          {parseInlineFormatting(p.replace(/^###\s+/, ""))}
        </h4>
      );
    }
    if (p.trim().startsWith("##") || p.trim().startsWith("#")) {
      return (
        <h3 key={pIdx} className="text-[14px] font-display font-bold text-cyan-300 mt-4 mb-1.5 uppercase tracking-wide">
          {parseInlineFormatting(p.replace(/^(##|#)\s+/, ""))}
        </h3>
      );
    }

    return (
      <p key={pIdx} className="text-[13px] text-white/90 leading-relaxed font-sans mb-2.5">
        {parseInlineFormatting(p)}
      </p>
    );
  });
}

function parseInlineFormatting(text: string) {
  // Simple regex parser for bold **text**
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-cyan-300 bg-white/10 px-1 rounded">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

export default function AICoach() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "m0",
      role: "model",
      content: `Hello! I am your AI Habit Strategist.

I am configured with **Gemini's High Thinking Mode**, meaning I don't just give simple advice—I perform deep psychological and analytical reasoning to help you overcome procrastination, design your environment, and build habits that stick.

What are we working on today? Select one of the high-impact starter strategies below, or tell me about a specific habit routine you are struggling to build.`,
      timestamp: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingTimer, setThinkingTimer] = useState(0);
  const [thinkingStep, setThinkingStep] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const starterPrompts = [
    {
      label: "☕ Morning Habit Stacking",
      prompt: "Show me how to stack a new 'technical reading' or 'meditation' habit onto my existing morning coffee routine."
    },
    {
      label: "🛑 Defeat Procrastination",
      prompt: "I keep putting off my 'workout' habit. Give me a psychological strategy using the Two-Minute Rule to make starting effortless."
    },
    {
      label: "💧 30-Day Hydration Routine",
      prompt: "Design a high-impact environment layout to make drinking 8 glasses of water daily practically automatic with low resistance."
    }
  ];

  const thinkingSteps = [
    "Analyzing behavior friction points...",
    "Applying cognitive behavioral science principles...",
    "Structuring habit stacking layout...",
    "Formulating environmental design recommendations...",
    "Calibrating micro-step reinforcement..."
  ];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isThinking) {
      setThinkingTimer(0);
      setThinkingStep(0);
      interval = setInterval(() => {
        setThinkingTimer(prev => prev + 1);
        setThinkingStep(prev => (prev < thinkingSteps.length - 1 ? prev + 1 : prev));
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isThinking]);

  const handleSend = async (text: string) => {
    if (!text.trim() || isThinking) return;

    const userMsg: ChatMessage = {
      id: "u_" + Math.random().toString(36).substr(2, 9),
      role: "user",
      content: text,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsThinking(true);

    try {
      // Create request payload including history
      const historyPayload = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch("/api/ai/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historyPayload })
      });

      if (!res.ok) {
        throw new Error("Failed to receive coaching advice from server.");
      }

      const data = await res.json();
      
      const coachMsg: ChatMessage = {
        id: "m_" + Math.random().toString(36).substr(2, 9),
        role: "model",
        content: data.content,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, coachMsg]);
    } catch (error: any) {
      console.error(error);
      const errMsg: ChatMessage = {
        id: "err_" + Math.random().toString(36).substr(2, 9),
        role: "model",
        content: `⚠️ **Coaching Interrupted**\n\nI was unable to complete my deep reasoning process. Please ensure your Gemini API Key is configured in the Secrets panel.\n\nError: ${error.message || "Unknown connectivity problem"}`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-transparent">
      {/* Tab Header */}
      <div className="px-5 py-3 border-b border-white/10 bg-white/5 backdrop-blur-md flex items-center gap-3 shrink-0">
        <div className="p-2 bg-cyan-500/15 border border-cyan-500/30 rounded-xl text-cyan-300">
          <Brain size={18} className="animate-pulse" />
        </div>
        <div>
          <h1 className="text-sm font-display font-semibold text-white flex items-center gap-1.5">
            AI Habit Strategist 
            <span className="text-[9px] font-mono font-bold bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded border border-cyan-500/25">HIGH THINKING</span>
          </h1>
          <p className="text-[10px] text-white/50 font-mono">Cognitive planning powered by Gemini</p>
        </div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar bg-transparent">
        {messages.map((m) => {
          const isUser = m.role === "user";
          return (
            <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 border ${
                isUser 
                  ? "bg-gradient-to-tr from-cyan-400 to-purple-500 border-white/10 text-white rounded-tr-none shadow-lg shadow-cyan-500/10 font-semibold text-[13px]"
                  : "bg-white/10 border-white/15 text-white/90 rounded-tl-none shadow-sm backdrop-blur-md"
              }`}>
                {isUser ? (
                  <p className="leading-relaxed whitespace-pre-line">{m.content}</p>
                ) : (
                  <div>
                    {renderMessageContent(m.content)}
                  </div>
                )}
                <span className={`block text-[9px] mt-1.5 font-mono ${
                  isUser ? "text-white/60" : "text-white/40"
                }`}>
                  {new Date(m.timestamp).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            </div>
          );
        })}

        {/* Deep Thinking Status Visualizer */}
        {isThinking && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-tl-none p-4 bg-white/10 border border-white/20 shadow-xl backdrop-blur-md w-full">
              <div className="flex items-center gap-2.5">
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-6 h-6 border border-cyan-500/30 rounded-full animate-ping"></div>
                  <Brain size={16} className="text-cyan-300 animate-pulse relative" />
                </div>
                <div className="flex-1">
                  <span className="block text-[11px] font-mono text-white/50 font-semibold uppercase tracking-wider animate-pulse">
                    Deep Reasoning Mode Active
                  </span>
                  <span className="block text-xs text-white/95 font-sans mt-0.5 font-medium">
                    {thinkingSteps[thinkingStep]}
                  </span>
                </div>
                <span className="text-xs font-mono text-cyan-300 bg-cyan-500/15 px-2 py-0.5 rounded-full font-bold border border-cyan-500/25">
                  {thinkingTimer}s
                </span>
              </div>

              {/* Progress track */}
              <div className="w-full bg-white/10 h-1 rounded-full overflow-hidden mt-3.5 border border-white/5">
                <div 
                  className="bg-gradient-to-r from-cyan-400 to-purple-400 h-full rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(34,211,238,0.4)]"
                  style={{ width: `${((thinkingStep + 1) / thinkingSteps.length) * 100}%` }}
                ></div>
              </div>

              <span className="block text-[9px] text-white/40 font-mono mt-2 uppercase tracking-wide">
                * Reasoning with gemini-2.5-flash at HIGH thinking level
              </span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Starter Prompts - Render if message history is minimal and not currently thinking */}
      {!isThinking && messages.length <= 2 && (
        <div className="px-5 py-2 space-y-1.5 bg-transparent border-t border-white/10 shrink-0 select-none">
          <span className="block text-[9px] font-mono text-white/40 uppercase tracking-widest pl-1">
            Suggested Coaching Scenarios
          </span>
          <div className="flex flex-col gap-1.5">
            {starterPrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(p.prompt)}
                className="text-left w-full bg-white/10 hover:bg-white/15 border border-white/25 p-2 rounded-xl text-xs text-white/80 hover:text-white transition-all flex items-center justify-between cursor-pointer active:scale-[0.99]"
              >
                <span>{p.label}</span>
                <ArrowUp size={11} className="text-cyan-300" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Form */}
      <div className="p-4 border-t border-white/10 bg-white/[0.03] backdrop-blur-md shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl p-1.5 focus-within:border-cyan-400/50 transition-colors"
        >
          <input
            type="text"
            placeholder={isThinking ? "Thinking deeply..." : "Ask AI Habit Strategist..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isThinking}
            className="flex-1 bg-transparent border-none text-white text-xs px-2.5 py-1.5 placeholder-white/30 focus:outline-none focus:ring-0 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            className="p-2.5 rounded-xl bg-cyan-400 text-slate-950 hover:bg-cyan-300 active:scale-95 disabled:opacity-30 disabled:scale-100 transition-all cursor-pointer flex items-center justify-center shrink-0"
          >
            <Send size={13} strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </div>
  );
}
