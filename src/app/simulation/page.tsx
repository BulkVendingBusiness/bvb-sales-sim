"use client";

import Link from "next/link";
import { useState, useRef, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useProspectVoice } from "@/hooks/useProspectVoice";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

function SimulationContent() {
  const searchParams = useSearchParams();
  const leadId = searchParams.get("leadId");
  const isCustom = searchParams.get("isCustom") === "true";
  
  const [leadName, setLeadName] = useState(searchParams.get("name") || "Skeptical Calgary Investor");
  const [leadPackage, setLeadPackage] = useState(searchParams.get("pkg") || "$45K Route Package");
  const [leadPersona, setLeadPersona] = useState(searchParams.get("persona") || "Highly defensive about risk.");
  const [leadUrgency, setLeadUrgency] = useState("Attention");
  const [initialMessage, setInitialMessage] = useState(searchParams.get("initialMsg") || "I'm interested.");
  const [customGender, setCustomGender] = useState(searchParams.get("gender") || "Male");
  const [customAge, setCustomAge] = useState(searchParams.get("age") || "45");
  const [customVibe, setCustomVibe] = useState(searchParams.get("vibe") || "");
  const [leadBudget, setLeadBudget] = useState(searchParams.get("budget") || "10000");
  const [leadCreditScore, setLeadCreditScore] = useState(searchParams.get("credit") || "720");
  const [voiceId, setVoiceId] = useState(searchParams.get("voiceId") || "");

  const { speak } = useProspectVoice(customAge, customGender, voiceId || undefined);

  const [messages, setMessages] = useState<Message[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    async function initLead() {
      if (leadId) {
        const { supabase } = await import('@/utils/supabase');
        
        // Try to fetch an active call
        const { data: callData } = await supabase.from('calls').select('*').eq('lead_id', leadId).eq('status', 'active').single();
        
        const { data } = await supabase.from('leads').select('*').eq('id', leadId).single();
        if (data) {
          setLeadName(data.name);
          setLeadPackage(data.machine_goal);
          setLeadPersona(data.initial_objection);
          setInitialMessage(data.initial_objection);
          setCustomGender(data.gender);
          setCustomAge(data.age.toString());
          setCustomVibe(data.persona_type);
          setLeadBudget(data.budget?.toString() || "10000");
          setLeadCreditScore(data.credit_score?.toString() || "720");
          setVoiceId(data.voice_id || "");
          setLeadUrgency(data.urgency || "Attention");
          
          if (callData && callData.transcript && callData.transcript.length > 0) {
            setMessages(callData.transcript);
          } else {
            const initialTranscript = [{
              id: "1",
              role: "assistant" as const,
              content: data.initial_objection,
            }];
            setMessages(initialTranscript);
            
            // Insert fresh active call
            if (leadId && !leadId.startsWith("local")) {
              await supabase.from('calls').insert({
                lead_id: leadId,
                status: 'active',
                transcript: initialTranscript
              });
            }
          }
        }
      } else {
        setMessages([{
          id: "1",
          role: "assistant",
          content: searchParams.get("initialMsg") || "I'm interested in learning more.",
        }]);
      }
      setIsInitializing(false);
    }
    initLead();
  }, [leadId, searchParams]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showHormoziJolt, setShowHormoziJolt] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  
  const [coachAdvice, setCoachAdvice] = useState<string | null>(null);
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const sr = new SpeechRecognition();
        sr.continuous = true;
        sr.interimResults = true;
        sr.onresult = (event: any) => {
          let currentTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setInput((prev) => prev + " " + currentTranscript.trim());
        };
        sr.onend = () => setIsRecording(false);
        setRecognition(sr);
      }
    }
  }, []);

  // Auto-save logic
  useEffect(() => {
    async function saveTranscript() {
      if (!isInitializing && messages.length > 0 && leadId && !leadId.startsWith("local")) {
        const { supabase } = await import('@/utils/supabase');
        await supabase.from('calls')
          .update({ transcript: messages })
          .eq('lead_id', leadId)
          .eq('status', 'active');
      }
    }
    
    const timeoutId = setTimeout(saveTranscript, 1000);
    return () => clearTimeout(timeoutId);
  }, [messages, isInitializing, leadId]);

  const toggleRecording = () => {
    if (isRecording && recognition) {
      recognition.stop();
      setIsRecording(false);
    } else if (recognition) {
      recognition.start();
      setIsRecording(true);
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, coachAdvice, isTyping]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsTyping(true);
    setCoachAdvice(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, personaContext: leadPersona, leadName, initialMessage, isCustom, customGender, customAge, customVibe }),
      });
      const data = await res.json();
      if (data.text) {
        setMessages((prev) => [
          ...prev,
          { id: Date.now().toString(), role: "assistant", content: data.text }
        ]);
        speak(data.text);
      }
    } catch (err) {
      console.error("Chat error:", err);
    } finally {
      setIsTyping(false);
    }
  };

  const handleWWADClick = async () => {
    if (messages.length === 0) return;
    
    // Trigger Hormozi Jolt
    setShowHormoziJolt(true);
    setTimeout(() => {
      setShowHormoziJolt(false);
    }, 1200);

    setIsCoachLoading(true);
    setCoachAdvice(null);
    try {
      const res = await fetch("/api/wwad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          messages,
          leadBudget: parseInt(leadBudget),
          leadCreditScore: parseInt(leadCreditScore)
        }),
      });
      const data = await res.json();
      if (data.text) {
        setCoachAdvice(data.text);
      }
    } catch (err) {
      console.error("Failed to fetch coach advice:", err);
    } finally {
      setIsCoachLoading(false);
    }
  };

  const handleAdviceClick = () => {
    if (!coachAdvice) return;
    
    // Extract script if present, else use full text
    const scriptMatch = coachAdvice.match(/\[SCRIPT\]([\s\S]*?)\[\/SCRIPT\]/);
    const textToInject = scriptMatch ? scriptMatch[1].trim() : coachAdvice;
    
    setInput(textToInject);
    
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  };

  const renderCoachAdvice = (text: string) => {
    const scriptRegex = /\[SCRIPT\]([\s\S]*?)\[\/SCRIPT\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = scriptRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(<span key={`text-${lastIndex}`}>{text.slice(lastIndex, match.index)}</span>);
      }
      parts.push(
        <div key={`script-${match.index}`} className="bg-[#FACC15]/10 text-[#FDE68A] border-l-4 border-[#FACC15] p-4 my-4 rounded-r-md italic">
          {match[1].trim()}
        </div>
      );
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
      parts.push(<span key={`text-${lastIndex}`}>{text.slice(lastIndex)}</span>);
    }

    return parts;
  };

  if (isInitializing) {
    return (
      <main className="min-h-screen bg-[var(--color-surface-base)] text-[var(--color-on-surface)] flex items-center justify-center">
        <div className="animate-pulse text-2xl font-bold tracking-widest text-[var(--color-on-surface-variant)] uppercase">Loading Scenario...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--color-surface-base)] text-[var(--color-on-surface)] flex flex-col md:flex-row">
      {/* Left Column: Lead Profile (Stacks on top for mobile) */}
      <section className="w-full md:w-1/3 p-8 bg-[var(--color-surface-container)] flex flex-col md:border-r border-[var(--color-surface-base)]">
        <div className="mb-8">
          <Link
            href="/"
            className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase hover:text-[var(--color-on-surface)] transition-colors"
          >
            &larr; Back to Pipeline
          </Link>
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <div className={`w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center mb-6 border-4 border-[var(--color-surface-container-high)] text-3xl md:text-4xl font-extrabold text-white tracking-wide ${
            leadUrgency === 'Urgency' ? 'bg-gradient-to-br from-red-600 to-red-900' :
            leadUrgency === 'Trust' ? 'bg-gradient-to-br from-blue-600 to-blue-900' :
            leadUrgency === 'Attention' ? 'bg-gradient-to-br from-amber-600 to-amber-900' :
            'bg-gradient-to-br from-slate-600 to-slate-800'
          }`}>
            {leadName.trim().split(/\s+/).length >= 2
              ? `${leadName.trim().split(/\s+/)[0][0]}${leadName.trim().split(/\s+/).slice(-1)[0][0]}`.toUpperCase()
              : leadName.slice(0, 2).toUpperCase()}
          </div>
          <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2">
            Active Lead
          </div>
          <h1 className="text-[3.5rem] leading-none tracking-tight font-extrabold mb-6">
            {leadName}
          </h1>

          <div className="bg-[var(--color-surface-container-low)] p-6 mb-8 mt-4 rounded-[var(--radius-DEFAULT)]">
            <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-1">
              Machine Count
            </div>
            <div className="text-xl font-bold mb-4">{leadPackage}</div>
            
            <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-1">
              Current Grade
            </div>
            <div className="text-xl font-bold text-[var(--color-secondary)]">Pending Evaluation</div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => {
                sessionStorage.setItem("sales-sim-session", JSON.stringify({
                  leadName,
                  leadPackage,
                  messages,
                  leadId: leadId || "local"
                }));
                window.location.href = "/debrief";
              }}
              className="px-6 py-4 bg-[var(--color-secondary)] text-[var(--color-on-secondary-fixed)] font-bold tracking-wider uppercase rounded-[var(--radius-DEFAULT)] hover:brightness-110 transition-all text-center w-full block"
            >
              End Call & Debrief
            </button>
          </div>
        </div>
      </section>

      {/* Right Column: Chat Interface */}
      <section className="w-full md:w-2/3 h-[60vh] md:h-screen flex flex-col bg-[var(--color-surface-base)] relative overflow-hidden">
        
        {/* Hormozi Jolt Overlay */}
        {showHormoziJolt && (
          <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
            <img 
              src="/images/alex.jpg" 
              alt="Hormozi Jolt" 
              className="w-64 h-64 md:w-96 md:h-96 object-contain drop-shadow-2xl animate-jolt-spring"
            />
          </div>
        )}

        {/* Chat Header (Glassmorphism) */}
        <div className="glass-header sticky top-0 z-10 p-4 md:p-6 flex items-center justify-between border-b border-[var(--color-surface-container)]">
          <h2 className="text-xl font-bold hidden sm:block">Live Roleplay Session</h2>
          <div className="flex items-center gap-4 ml-auto">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-[var(--radius-sm)] bg-[var(--color-tertiary)] animate-pulse"></span>
              <span className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase hidden md:inline-block">
                Recording
              </span>
            </div>
            
            <button
              onClick={() => {
                sessionStorage.setItem("sales-sim-session", JSON.stringify({
                  leadName,
                  leadPackage,
                  messages,
                  leadId: leadId || "local"
                }));
                window.location.href = "/debrief";
              }}
              className="bg-[var(--color-error)] text-white text-xs md:text-sm font-bold uppercase tracking-wider px-4 py-2 md:px-6 md:py-3 rounded-[var(--radius-DEFAULT)] hover:brightness-110 shadow-[0_0_10px_rgba(255,110,132,0.3)] transition-all flex items-center gap-2"
            >
              End & Analyze
            </button>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8 flex flex-col relative" ref={scrollRef}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col max-w-[80%] ${
                msg.role === "user" ? "self-end items-end" : "self-start items-start"
              }`}
            >
              <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2">
                {msg.role === "user" ? "You" : "Lead"}
              </div>
              <div
                className={`p-6 text-lg rounded-[var(--radius-DEFAULT)] ${
                  msg.role === "user"
                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary-fixed)] font-medium"
                    : "bg-[var(--color-surface-container-high)] text-[var(--color-on-surface)] border border-[var(--color-surface-bright)]"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="self-start items-start flex flex-col max-w-[80%]">
              <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2">
                Lead
              </div>
              <div className="p-6 text-lg rounded-[var(--radius-DEFAULT)] bg-[var(--color-surface-container-high)] text-[var(--color-on-surface)] border border-[var(--color-surface-bright)] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--color-on-surface-variant)] opacity-50 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-[var(--color-on-surface-variant)] opacity-50 animate-bounce delay-100" />
                <span className="w-2 h-2 rounded-full bg-[var(--color-on-surface-variant)] opacity-50 animate-bounce delay-200" />
              </div>
            </div>
          )}
        </div>

        {/* Coach Advice Bubble */}
        {coachAdvice && (
          <div 
            onClick={handleAdviceClick}
            className="mx-8 mb-24 p-6 bg-[var(--color-surface-container-high)] border border-[var(--color-secondary)] rounded-[var(--radius-DEFAULT)] relative shadow-ambient animate-in fade-in slide-in-from-bottom-4 duration-300 z-10 cursor-pointer hover:bg-[var(--color-surface-bright)] transition-colors group"
            title="Click to copy into chat input"
          >
            <div className="absolute top-0 left-0 w-2 h-full bg-[var(--color-secondary)] rounded-l-[var(--radius-DEFAULT)]" />
            <div className="flex justify-between items-center mb-2 ml-4">
              <div className="text-[var(--color-secondary)] text-xs font-bold tracking-widest uppercase">
                Coach Alex Says:
              </div>
              <div className="text-[var(--color-secondary)] text-[10px] uppercase font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                Click to Insert ↳
              </div>
            </div>
            <div className="text-[var(--color-on-surface)] font-medium text-lg ml-4 whitespace-pre-wrap relative z-10 pointer-events-none">
              {renderCoachAdvice(coachAdvice)}
            </div>
            <div className="absolute -bottom-3 right-12 w-6 h-6 bg-[var(--color-surface-container-high)] border-r border-b border-[var(--color-secondary)] rotate-45 group-hover:bg-[var(--color-surface-bright)] transition-colors" />
          </div>
        )}

        {/* User Input Area */}
        <div className="p-8 bg-[var(--color-surface-container)] border-t border-[var(--color-surface-base)] relative">
          
          <div className="absolute -top-6 left-8 right-8 flex justify-end z-20">
            <button
              onClick={handleWWADClick}
              disabled={isCoachLoading || isTyping}
              className="bg-[var(--color-secondary)] text-[var(--color-on-secondary-fixed)] font-extrabold shadow-ambient uppercase tracking-wider px-6 py-3 rounded-full hover:brightness-110 hover:-translate-y-1 transition-all text-sm disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {isCoachLoading ? "Coach is Thinking..." : "🤔 What Would Alex Do?"}
            </button>
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-4 pt-2">
            <button
              type="button"
              onClick={toggleRecording}
              className={`p-4 rounded-full flex-shrink-0 transition-all ${
                isRecording 
                  ? "bg-[var(--color-error)] text-white animate-pulse shadow-[0_0_15px_rgba(255,110,132,0.6)]" 
                  : "bg-[var(--color-surface-container-high)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-bright)]"
              }`}
            >
              🎤
            </button>
            <input
              ref={inputRef}
              type="text"
              name="prompt"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
              placeholder="Dictate your response... (Use native device keyboard mic)"
              className="flex-1 bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] placeholder-[var(--color-on-surface-variant)] p-6 rounded-[var(--radius-DEFAULT)] focus:outline-none focus:ring-1 focus:ring-[var(--color-surface-tint)] focus:ring-opacity-20 transition-all duration-300 text-lg disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isTyping || !input.trim()}
              className="bg-primary-gradient text-[var(--color-on-primary-fixed)] font-bold uppercase tracking-wider px-8 py-6 rounded-[var(--radius-DEFAULT)] hover:shadow-ambient transition-all duration-300 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default function SimulationPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--color-surface-base)] text-white p-8 flex items-center justify-center font-bold text-xl uppercase tracking-widest">Loading Simulation...</div>}>
      <SimulationContent />
    </Suspense>
  )
}
