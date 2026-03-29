"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "../utils/supabase";

export default function LeadInventoryDashboard() {
  const [showModal, setShowModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customObjection, setCustomObjection] = useState("");
  const [customGoal, setCustomGoal] = useState("10 Machines");
  const [customGender, setCustomGender] = useState("Male");
  const [customAge, setCustomAge] = useState("45");
  const [customVibe, setCustomVibe] = useState("");
  const [customBudget, setCustomBudget] = useState("10000");
  const [customCreditScore, setCustomCreditScore] = useState("720");

  const handleGenerateRandom = () => {
    const firstNames = ["James", "Robert", "John", "Michael", "David", "Mary", "Patricia", "Jennifer", "Linda", "Elizabeth"];
    const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis"];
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
    
    // Save to Supabase
    let finalObjection = customObjection;
    if (parseInt(customBudget) < 5000) {
      finalObjection = "I love the business, but I just don't have the capital right now.";
    }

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
        credit_score: parseInt(customCreditScore)
      })
      .select('id')
      .single();

    if (error || !lead) {
      console.error('Error saving lead to Supabase:', error);
      alert('Failed to save to database. Check console (did you run the SQL script?).');
      return;
    }

    const url = `/simulation?leadId=${lead.id}&avatar=${encodeURIComponent(`https://i.pravatar.cc/300?u=${customName.replace(/\s/g, '')}&gender=${customGender.toLowerCase()}`)}&isCustom=true`;
    window.location.href = url;
  };
  const leads = [
    {
      id: "LD-001",
      name: "Hustling Henry",
      dataLabel: "Budget",
      dataValue: "$10,000 (20 Machines)",
      avatar: "https://i.pravatar.cc/300?u=henry",
      machines: 20,
      status: "Attention",
      persona: "Wants to scale fast. Asks about the 'Approve/Deny' power for the 20 locations.",
      initialMessage: "I want to get these 20 machines placed fast to hit $1,000/mo, but I need to know exactly how much Approve/Deny power I really have over the locations."
    },
    {
      id: "LD-002",
      name: "Skeptical Sarah",
      dataLabel: "Budget",
      dataValue: "$4,900 (10 Machines)",
      avatar: "https://i.pravatar.cc/300?u=sarah",
      machines: 10,
      status: "Urgency",
      persona: "A massive tire-kicker. She's hung up on the fact that machines arrive empty and wants you to pay for the first round of candy.",
      initialMessage: "I've got the $4,900 ready, but I'm really hung up on the fact that these arrive empty. Why should I have to pay for the first round of candy myself?"
    },
    {
      id: "LD-003",
      name: "Corporate Chris",
      dataLabel: "Target",
      dataValue: "$2,500/mo Profit",
      avatar: "https://i.pravatar.cc/300?img=11",
      machines: 50,
      status: "Trust",
      persona: "High-budget investor. Worried about the 'Effort & Sacrifice'—asks how much time he'll actually spend driving the route.",
      initialMessage: "Before we discuss this $2,500/mo profit target, I need to know exactly how much effort and sacrifice is required. How much time will I actually spend driving this route?"
    },
    {
      id: "LD-004",
      name: "Manual Manny",
      dataLabel: "Budget",
      dataValue: "$5,000",
      avatar: "https://i.pravatar.cc/300?u=manny",
      machines: 10,
      status: "Attention",
      persona: "Thinks he can find his own spots. Asks if he can get a discount if he doesn't use the 'Location Specialist'.",
      initialMessage: "I'd like to put down $5,000, but I'm confident I can find my own spots. Can I get a discount if I just place them myself without your Location Specialist?"
    }
  ];

  // Dynamic Pipeline Value (Task 1)
  const totalPipelineValue = leads.reduce((sum, lead) => sum + (lead.machines * 490), 0);
  const formattedPipelineValue = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(totalPipelineValue);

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

      {/* Leads Grid (Task 2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {leads.map((lead) => (
          <div
            key={lead.id}
            className="group flex flex-col p-6 bg-[var(--color-surface-container)] rounded-[var(--radius-DEFAULT)] hover:bg-[var(--color-surface-container-high)] transition-all duration-300 shadow-md hover:shadow-xl"
          >
            {/* Top: Portrait with Filter */}
            <div className="relative w-full aspect-square mb-6 overflow-hidden rounded-[var(--radius-sm)] bg-[#111111]">
              <img 
                src={lead.avatar} 
                alt={lead.name} 
                className="absolute inset-0 w-full h-full object-cover filter grayscale contrast-125 transition-transform duration-500 group-hover:scale-105" 
              />
            </div>

            {/* Middle: Info */}
            <div className="flex flex-col gap-1 mb-8">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-[#FFFFFF]">{lead.name}</h2>
                {/* Status Dot */}
                <div className="flex items-center gap-2" title={`Status: ${lead.status}`}>
                  {lead.status === "Attention" && <span className="inline-block w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.6)]"></span>}
                  {lead.status === "Trust" && <span className="inline-block w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></span>}
                  {lead.status === "Urgency" && <span className="inline-block w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>}
                </div>
              </div>
              <div className="text-[#60A5FA] font-medium tracking-wide">{lead.machines} Machines</div>
            </div>

            {/* Bottom: Start Call Button */}
            <div className="mt-auto">
              <Link
                href={`/simulation?name=${encodeURIComponent(lead.name)}&pkg=${encodeURIComponent(lead.machines + " Machines")}&persona=${encodeURIComponent(lead.persona)}&avatar=${encodeURIComponent(lead.avatar)}&initialMsg=${encodeURIComponent(lead.initialMessage)}`}
                className="block text-center w-full bg-primary-gradient text-[var(--color-on-primary-fixed)] text-sm font-bold uppercase tracking-wider px-6 py-4 rounded-[var(--radius-DEFAULT)] hover:shadow-ambient transition-all duration-300"
              >
                Start Call
              </Link>
            </div>
          </div>
        ))}

        {/* Custom Scenario Card */}
        <div 
          onClick={() => setShowModal(true)}
          className="group flex flex-col items-center justify-center p-6 border-2 border-dashed border-[var(--color-surface-container-high)] rounded-[var(--radius-DEFAULT)] hover:border-[var(--color-secondary)] hover:bg-[var(--color-surface-container-high)] transition-all duration-300 cursor-pointer min-h-[350px]"
        >
          <div className="w-16 h-16 rounded-full bg-[var(--color-surface-container-high)] group-hover:bg-[var(--color-secondary)] text-[var(--color-on-surface-variant)] group-hover:text-[var(--color-on-secondary-fixed)] flex items-center justify-center text-3xl font-bold transition-all duration-300 mb-4">
            +
          </div>
          <h2 className="text-xl font-bold text-[#FFFFFF] mb-2">Create Custom Scenario</h2>
          <p className="text-[var(--color-on-surface-variant)] text-center text-sm">Target specific objections or unique personas.</p>
        </div>
      </div>

      {/* Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[var(--color-surface-container)] rounded-[var(--radius-DEFAULT)] p-8 w-full max-w-lg shadow-ambient border border-[var(--color-surface-container-high)] animate-in zoom-in-95 duration-200">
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
