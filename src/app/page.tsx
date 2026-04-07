"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { supabase } from "../utils/supabase";

type Lead = {
  id: string;
  name: string;
  age: number;
  gender: string;
  machine_goal: string;
  budget: number;
  credit_score: number;
  persona_type: string;
  initial_objection: string;
  voice_id: string;
  urgency: string;
};

export default function LeadInventoryDashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [activeCallLeadIds, setActiveCallLeadIds] = useState<Set<string>>(new Set());
  const [isSpawning, setIsSpawning] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customObjection, setCustomObjection] = useState("");
  const [customGoal, setCustomGoal] = useState("10 Machines");
  const [customGender, setCustomGender] = useState("Male");
  const [customAge, setCustomAge] = useState("45");
  const [customVibe, setCustomVibe] = useState("");
  const [customBudget, setCustomBudget] = useState("10000");
  const [customCreditScore, setCustomCreditScore] = useState("720");

  // Fetch leads from Supabase on mount
  useEffect(() => {
    async function fetchLeadsAndCalls() {
      const { data: leadsData, error: leadsError } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });
        
      if (leadsData && !leadsError) {
        setLeads(leadsData as Lead[]);
      }

      const { data: callsData } = await supabase
        .from("calls")
        .select("lead_id")
        .in("status", ["active", "paused"]);
        
      if (callsData) {
        setActiveCallLeadIds(new Set(callsData.map((c: any) => c.lead_id)));
      }
    }
    fetchLeadsAndCalls();
  }, []);

  // Spawn a new lead via Gemini
  const handleSpawnLead = async () => {
    setIsSpawning(true);
    try {
      const res = await fetch("/api/generate-lead", { method: "POST" });
      const lead = await res.json();
      if (lead && lead.name) {
        setLeads((prev) => [lead, ...prev]);
      }
    } catch (err) {
      console.error("Failed to spawn lead:", err);
    } finally {
      setIsSpawning(false);
    }
  };

  // Delete a lead
  const handleDeleteLead = async (id: string) => {
    if (id.startsWith("local-")) {
      setLeads((prev) => prev.filter((l) => l.id !== id));
      return;
    }
    const { error } = await supabase.from("leads").delete().eq("id", id);
    if (!error) {
      setLeads((prev) => prev.filter((l) => l.id !== id));
    }
  };

  // Initials helper
  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  // Urgency-based avatar background
  const getUrgencyBg = (urgency: string) => {
    if (urgency === "Urgency") return "bg-gradient-to-br from-red-600 to-red-900";
    if (urgency === "Trust") return "bg-gradient-to-br from-blue-600 to-blue-900";
    if (urgency === "Attention") return "bg-gradient-to-br from-amber-600 to-amber-900";
    return "bg-gradient-to-br from-slate-600 to-slate-800";
  };

  const handleGenerateRandom = () => {
    const firstNames = ["James","Robert","Maria","Wei","Fatima","Andrei","Priya","Carlos","Yuki","Olga","Kwame","Amara","Raj","Sofia","Hassan","Ingrid","Tomás","Mei","Kofi","Leila","Diego","Aisha","Jin","Irina","Samuel","Chioma","Lars","Nalini","Pedro","Zara"];
    const lastNames = ["Smith","Nakamura","Okafor","Petrov","Singh","García","Müller","Al-Rashid","Kim","Johansson","Chen","Obi","Fernández","Nguyen","Ivanov","Patel","Abadi","Eriksson","Tanaka","Williams","Santos","Brown","Mensah","Kovacs","Dubois"];
    const vibes = ["Skeptical", "Excited", "Analytical", "Tire-Kicker", "Professional"];
    const genders = ["Male", "Female"];
    
    const gender = genders[Math.floor(Math.random() * genders.length)];
    const name = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
    const age = Math.floor(Math.random() * (70 - 22 + 1)) + 22;
    const budget = [1000, 2500, 5000, 10000, 25000, 50000][Math.floor(Math.random() * 6)];
    const credit = Math.floor(Math.random() * (850 - 500 + 1)) + 500;
    const vibe = vibes[Math.floor(Math.random() * vibes.length)];

    setCustomName(name);
    setCustomGender(gender);
    setCustomAge(age.toString());
    setCustomBudget(budget.toString());
    setCustomCreditScore(credit.toString());
    setCustomVibe(vibe);
    
    if (budget < 5000) {
      setCustomObjection("I love the business, but I just don't have the capital right now.");
    } else {
      setCustomObjection("I'm interested, but how much time will I really spend on this?");
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName || !customObjection || !customGoal) return;
    
    let finalObjection = customObjection;
    if (parseInt(customBudget) < 5000) {
      finalObjection = "I love the business, but I just don't have the capital right now.";
    }

    const voiceId = customGender === "Female" 
      ? (parseInt(customAge) > 50 ? "zira" : "samantha")
      : (parseInt(customAge) > 50 ? "mark" : "david");

    const { data: lead, error } = await supabase
      .from('leads')
      .insert({
        name: customName,
        age: parseInt(customAge),
        gender: customGender,
        machine_goal: customGoal,
        persona_type: customVibe || 'Neutral',
        initial_objection: finalObjection,
        budget: parseInt(customBudget),
        credit_score: parseInt(customCreditScore),
        voice_id: voiceId,
        urgency: "Attention",
      })
      .select('*')
      .single();

    if (error || !lead) {
      console.error('Error saving lead to Supabase:', error);
      alert('Failed to save to database. Check console.');
      return;
    }

    setLeads((prev) => [lead as Lead, ...prev]);
    setShowModal(false);
    // Reset fields
    setCustomName(""); setCustomObjection(""); setCustomGoal("10 Machines");
    setCustomGender("Male"); setCustomAge("45"); setCustomVibe("");
    setCustomBudget("10000"); setCustomCreditScore("720");
  };

  // Dynamic Pipeline Value
  const totalPipelineValue = leads.reduce((sum, lead) => sum + (lead.budget || 0), 0);
  const formattedPipelineValue = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(totalPipelineValue);

  // Credit score color
  const getCreditColor = (score: number) => {
    if (score >= 750) return "text-emerald-400";
    if (score >= 650) return "text-yellow-400";
    return "text-red-400";
  };

  // Urgency styling
  const getUrgencyDot = (urgency: string) => {
    if (urgency === "Attention") return "bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.6)]";
    if (urgency === "Trust") return "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]";
    if (urgency === "Urgency") return "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]";
    return "bg-gray-400";
  };

  const getUrgencyLabel = (urgency: string) => {
    if (urgency === "Urgency") return "HOT";
    if (urgency === "Trust") return "WARM";
    if (urgency === "Attention") return "COLD";
    return "NEW";
  };

  return (
    <main className="min-h-screen bg-[var(--color-surface-base)] text-[var(--color-on-surface)] p-8">
      {/* Header */}
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between border-b border-[var(--color-surface-container-high)] pb-6">
        <div>
          <h1 className="text-[3.5rem] leading-none tracking-tight font-extrabold text-[var(--color-on-surface)] mb-2">
            Pipeline Velocity
          </h1>
        </div>
        <div className="flex gap-12 mt-6 md:mt-0">
          <div>
            <span className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase">Total Pipeline Value</span>
            <div className="text-3xl font-bold mt-1 text-[#FFFFFF]">{formattedPipelineValue}</div>
          </div>
          <div>
            <span className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase">Active Leads</span>
            <div className="text-3xl font-bold mt-1 text-[#FFFFFF]">{leads.length}</div>
          </div>
        </div>
      </header>

      {/* Action Bar */}
      <div className="flex gap-4 mb-8">
        <button
          onClick={handleSpawnLead}
          disabled={isSpawning}
          className="bg-primary-gradient text-[var(--color-on-primary-fixed)] font-bold uppercase tracking-wider px-8 py-4 rounded-[var(--radius-DEFAULT)] hover:shadow-ambient transition-all duration-300 disabled:opacity-50 flex items-center gap-3"
        >
          {isSpawning ? (
            <>
              <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>⚡ Spawn New Lead</>
          )}
        </button>
        <button
          onClick={() => setShowModal(true)}
          className="bg-transparent border border-[var(--color-surface-container-high)] text-[var(--color-on-surface)] font-bold uppercase tracking-wider px-8 py-4 rounded-[var(--radius-DEFAULT)] hover:bg-[var(--color-surface-container-high)] transition-all duration-300"
        >
          + Custom Scenario
        </button>
      </div>

      {/* Leads Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {leads.map((lead) => (
          <div
            key={lead.id}
            className="group flex flex-col p-6 bg-[#1a1a1a] rounded-[var(--radius-DEFAULT)] hover:bg-[#222228] transition-all duration-300 shadow-md hover:shadow-xl relative border border-white/[0.04]"
          >
            {/* Delete button */}
            <button
              onClick={(e) => { e.stopPropagation(); handleDeleteLead(lead.id); }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[var(--color-surface-container-high)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-error)] hover:text-white transition-all flex items-center justify-center text-xs opacity-0 group-hover:opacity-100"
              title="Remove Lead"
            >
              ✕
            </button>

            {/* Initials Avatar + Info Row */}
            <div className="flex items-center gap-4 mb-5">
              <div className={`w-14 h-14 min-w-[3.5rem] rounded-full flex items-center justify-center text-lg font-extrabold text-white tracking-wide ${getUrgencyBg(lead.urgency || 'Attention')}`}>
                {getInitials(lead.name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-[#FFFFFF] truncate">{lead.name}</h2>
                  <span className={`inline-block w-2.5 h-2.5 rounded-full flex-shrink-0 ${getUrgencyDot(lead.urgency || 'Attention')}`}></span>
                  <span className="text-[10px] font-bold tracking-widest text-[var(--color-on-surface-variant)] uppercase">{getUrgencyLabel(lead.urgency || 'Attention')}</span>
                </div>
                <div className="text-[var(--color-on-surface-variant)] text-sm mt-0.5">{lead.persona_type} · Age {lead.age} · {lead.gender}</div>
              </div>
            </div>

            {/* Stats Row — Enlarged */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="glass-badge p-4 rounded-[var(--radius-sm)] text-center">
                <div className="text-[var(--color-on-surface-variant)] text-[10px] tracking-widest uppercase mb-1">Budget</div>
                <div className="text-lg font-extrabold text-[#60A5FA]">
                  ${lead.budget ? lead.budget.toLocaleString() : '0'}
                </div>
              </div>
              <div className="glass-badge p-4 rounded-[var(--radius-sm)] text-center">
                <div className="text-[var(--color-on-surface-variant)] text-[10px] tracking-widest uppercase mb-1">Credit</div>
                <div className={`text-lg font-extrabold ${getCreditColor(lead.credit_score || 0)}`}>
                  {lead.credit_score || 'N/A'}
                </div>
              </div>
              <div className="glass-badge p-4 rounded-[var(--radius-sm)] text-center">
                <div className="text-[var(--color-on-surface-variant)] text-[10px] tracking-widest uppercase mb-1">Machines</div>
                <div className="text-lg font-extrabold text-[#FFFFFF]">{lead.machine_goal || '10'}</div>
              </div>
            </div>

            {/* Objection Preview */}
            <p className="text-[var(--color-on-surface-variant)] text-sm italic mb-6 line-clamp-2">
              &ldquo;{lead.initial_objection}&rdquo;
            </p>

            {/* Start / Resume Call Button */}
            <div className="mt-auto">
              <Link
                href={`/simulation?leadId=${lead.id}&isCustom=true`}
                className={`flex items-center justify-center gap-2 w-full text-sm font-bold uppercase tracking-wider px-6 py-4 rounded-[var(--radius-DEFAULT)] hover:shadow-ambient transition-all duration-300 ${
                  activeCallLeadIds.has(lead.id) 
                    ? "bg-[#1E293B] border border-[#38BDF8] text-[#38BDF8] hover:bg-[#38BDF8] hover:text-black"
                    : "bg-primary-gradient text-[var(--color-on-primary-fixed)]"
                }`}
              >
                {activeCallLeadIds.has(lead.id) ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#38BDF8] animate-pulse shadow-[0_0_8px_rgba(56,189,248,0.8)]"></span>
                    Resume Call
                  </>
                ) : (
                  "Start Call"
                )}
              </Link>
            </div>
          </div>
        ))}

        {/* Empty State */}
        {leads.length === 0 && !isSpawning && (
          <div className="col-span-full flex flex-col items-center justify-center py-24 text-center">
            <div className="text-6xl mb-6">🎯</div>
            <h2 className="text-2xl font-bold text-[#FFFFFF] mb-3">No Leads Yet</h2>
            <p className="text-[var(--color-on-surface-variant)] mb-8 max-w-md">
              Hit &ldquo;Spawn New Lead&rdquo; to generate an AI-powered prospect, or create a custom scenario.
            </p>
          </div>
        )}
      </div>

      {/* Custom Scenario Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[var(--color-surface-container)] rounded-[var(--radius-DEFAULT)] p-8 w-full max-w-lg shadow-ambient border border-[var(--color-surface-container-high)] animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-[#FFFFFF] mb-6">Create Custom Lead</h2>
            <form onSubmit={handleCustomSubmit} className="flex flex-col gap-6">
              <div>
                <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Prospect Name</label>
                <input 
                  type="text" 
                  value={customName} 
                  onChange={(e) => setCustomName(e.target.value)} 
                  required 
                  placeholder="e.g. Analytical Architect"
                  className="w-full bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] p-4 rounded-[var(--radius-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
                />
              </div>
              <div>
                <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Primary Objection / Hang-up</label>
                <textarea 
                  value={customObjection} 
                  onChange={(e) => setCustomObjection(e.target.value)} 
                  required 
                  placeholder="e.g. 'I'm waiting on my tax return, so don't have the capital right now.'"
                  rows={3}
                  className="w-full bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] p-4 rounded-[var(--radius-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)] resize-none"
                />
              </div>
              <div>
                <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Initial Machine Goal</label>
                <div className="flex gap-4">
                  <input 
                    type="text" 
                    value={customGoal} 
                    onChange={(e) => setCustomGoal(e.target.value)} 
                    required 
                    placeholder="e.g. 15 Machines"
                    className="flex-1 bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] p-4 rounded-[var(--radius-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
                  />
                  <button 
                    type="button"
                    onClick={handleGenerateRandom}
                    className="px-6 bg-[var(--color-surface-container-highest)] text-[var(--color-secondary)] border border-[var(--color-secondary)] rounded-[var(--radius-sm)] hover:bg-[var(--color-secondary)] hover:text-white transition-all text-xs font-bold uppercase tracking-widest"
                  >
                    Randomize
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Budget ($)</label>
                  <input 
                    type="number" 
                    value={customBudget} 
                    onChange={(e) => setCustomBudget(e.target.value)} 
                    className="w-full bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] p-4 rounded-[var(--radius-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
                  />
                </div>
                <div>
                  <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Credit Score (300-850)</label>
                  <input 
                    type="number" 
                    min="300" max="850"
                    value={customCreditScore} 
                    onChange={(e) => setCustomCreditScore(e.target.value)} 
                    className="w-full bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] p-4 rounded-[var(--radius-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Gender</label>
                  <div className="flex gap-4 p-4 bg-[var(--color-surface-container-highest)] rounded-[var(--radius-sm)]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" value="Male" checked={customGender === "Male"} onChange={(e) => setCustomGender(e.target.value)} className="accent-[var(--color-secondary)]" />
                      Male
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" value="Female" checked={customGender === "Female"} onChange={(e) => setCustomGender(e.target.value)} className="accent-[var(--color-secondary)]" />
                      Female
                    </label>
                  </div>
                </div>
                <div>
                  <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Age (18-80)</label>
                  <input 
                    type="number" 
                    min="18" max="80" 
                    value={customAge} 
                    onChange={(e) => setCustomAge(e.target.value)} 
                    className="w-full bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] p-4 rounded-[var(--radius-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-2 block">Vibe/Tone (Optional)</label>
                <select 
                  value={customVibe} 
                  onChange={(e) => setCustomVibe(e.target.value)} 
                  className="w-full bg-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] p-4 rounded-[var(--radius-sm)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
                >
                  <option value="">Select a vibe...</option>
                  <option value="Skeptical">Skeptical</option>
                  <option value="Excited">Excited</option>
                  <option value="Tire-Kicker">Tire-Kicker</option>
                  <option value="Analytical">Analytical</option>
                  <option value="Professional">Professional</option>
                </select>
              </div>
              
              <div className="flex gap-4 mt-4">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-4 border border-[var(--color-surface-container-highest)] text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-high)] font-bold tracking-wider uppercase rounded-[var(--radius-DEFAULT)] transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-4 bg-primary-gradient text-[var(--color-on-primary-fixed)] font-bold tracking-wider uppercase rounded-[var(--radius-DEFAULT)] hover:shadow-ambient transition-all"
                >
                  Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
