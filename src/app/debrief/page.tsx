"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type DebriefResult = {
  overallGrade: string;
  objectionHandling: number;
  pitchClarity: number;
  closingUrgency: number;
  feedback: string;
};

export default function DebriefDashboard() {
  const [leadName, setLeadName] = useState("Unknown Lead");
  const [leadPackage, setLeadPackage] = useState("Unknown Package");
  const [isLoading, setIsLoading] = useState(true);
  const [result, setResult] = useState<DebriefResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sessionData = sessionStorage.getItem("sales-sim-session");
    if (!sessionData) {
      setIsLoading(false);
      setError("No session data found.");
      return;
    }

    const { leadName, leadPackage, messages, leadId } = JSON.parse(sessionData);
    setLeadName(leadName);
    setLeadPackage(leadPackage);

    async function fetchDebrief() {
      try {
        const res = await fetch("/api/debrief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadName, leadPackage, messages, leadId }),
        });
        if (!res.ok) throw new Error("Failed to fetch grading.");
        const data = await res.json();
        setResult(data);
      } catch (err) {
        console.error("Debrief fetch error:", err);
        setError("Error generating debrief metrics.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchDebrief();
  }, []);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[var(--color-surface-base)] text-[var(--color-on-surface)] flex flex-col items-center justify-center p-8">
        <div className="flex items-center gap-4">
          <span className="w-4 h-4 rounded-[var(--radius-sm)] bg-[var(--color-primary)] animate-pulse" />
          <span className="text-xl font-bold tracking-widest uppercase text-[var(--color-on-surface-variant)]">Analyzing session metrics...</span>
        </div>
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="min-h-screen bg-[var(--color-surface-base)] text-[var(--color-on-surface)] p-8">
        <header className="mb-16">
          <Link href="/" className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase hover:text-[var(--color-on-surface)] transition-colors mb-6 inline-block">
            &larr; Back to Pipeline
          </Link>
          <h1 className="text-[3.5rem] leading-none tracking-tight font-extrabold text-[var(--color-error)] mb-4">
            Analysis Failed
          </h1>
          <div className="text-[var(--color-on-surface-variant)] text-lg tracking-wide max-w-2xl">
            {error || "Unknown error occurred."}
          </div>
        </header>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--color-surface-base)] text-[var(--color-on-surface)] p-8">
      {/* Header */}
      <header className="mb-16">
        <Link
          href="/"
          className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase hover:text-[var(--color-on-surface)] transition-colors mb-6 inline-block"
        >
          &larr; Back to Pipeline
        </Link>
        <h1 className="text-[3.5rem] leading-none tracking-tight font-extrabold text-[var(--color-on-surface)] mb-4">
          Session Debrief
        </h1>
        <div className="text-[var(--color-on-surface-variant)] text-lg tracking-wide max-w-2xl">
          Lead: {leadName} &bull; Target: {leadPackage}
        </div>
      </header>

      {/* Grid Layout for Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Performance Score */}
        <section className="col-span-1 lg:col-span-1 bg-[var(--color-surface-container)] p-8 flex flex-col justify-center items-center h-[400px]">
          <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-4 text-center">
            Overall Grade
          </div>
          <div className="text-[8rem] leading-none font-extrabold text-[var(--color-primary)] mb-2">
            {result.overallGrade}
          </div>
          <div className="text-[var(--color-on-surface-variant)] text-sm tracking-widest uppercase text-center mt-4">
            Debrief Complete
          </div>
        </section>

        {/* Detailed Metrics */}
        <section className="col-span-1 lg:col-span-2 bg-[var(--color-surface-container)] p-8 flex flex-col justify-between h-[400px]">
          <div>
            <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-8">
              Micro-Metrics
            </div>
            
            <div className="space-y-8">
              {/* Metric 1 */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <span className="text-lg font-bold">Objection Handling</span>
                  <span className="text-[var(--color-on-surface-variant)] text-sm">{result.objectionHandling}%</span>
                </div>
                <div className="w-full h-2 bg-[var(--color-surface-container-lowest)] rounded-[var(--radius-sm)] overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)] rounded-[var(--radius-sm)] transition-all duration-1000" style={{ width: `${result.objectionHandling}%` }} />
                </div>
              </div>

              {/* Metric 2 */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <span className="text-lg font-bold">Pitch Clarity</span>
                  <span className="text-[var(--color-on-surface-variant)] text-sm">{result.pitchClarity}%</span>
                </div>
                <div className="w-full h-2 bg-[var(--color-surface-container-lowest)] rounded-[var(--radius-sm)] overflow-hidden">
                  <div className="h-full bg-primary-gradient rounded-[var(--radius-sm)] transition-all duration-1000" style={{ width: `${result.pitchClarity}%` }} />
                </div>
              </div>

              {/* Metric 3 */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <span className="text-lg font-bold">Closing Hook Urgency</span>
                  <span className="text-[var(--color-on-surface-variant)] text-sm">{result.closingUrgency}%</span>
                </div>
                <div className="w-full h-2 bg-[var(--color-surface-container-lowest)] rounded-[var(--radius-sm)] overflow-hidden">
                  <div className="h-full bg-[var(--color-secondary)] rounded-[var(--radius-sm)] transition-all duration-1000" style={{ width: `${result.closingUrgency}%` }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WWAD Analysis Placeholder */}
        <section className="col-span-1 lg:col-span-3 bg-[var(--color-surface-container)] p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 h-full bg-[var(--color-tertiary)]" />
          <div className="text-[var(--color-on-surface-variant)] text-xs tracking-widest uppercase mb-6 ml-4">
            Strategic Feedback
          </div>
          <h2 className="text-2xl font-bold mb-4 ml-4 text-[var(--color-on-surface)]">
            "What Would Alex Do?"
          </h2>
          <p className="text-lg text-[var(--color-on-surface-variant)] ml-4 max-w-4xl leading-relaxed">
            {result.feedback}
          </p>

          <div className="ml-4 mt-12 flex gap-4">
            <Link
              href="/simulation"
              className="bg-primary-gradient text-[var(--color-on-primary-fixed)] font-bold uppercase tracking-wider px-8 py-4 rounded-[var(--radius-DEFAULT)] hover:shadow-ambient transition-all duration-300 inline-block"
            >
              Retry Scenario
            </Link>
            <Link
              href="/"
              className="bg-transparent border-ghost text-[var(--color-on-surface)] font-bold uppercase tracking-wider px-8 py-4 rounded-[var(--radius-DEFAULT)] hover:bg-[var(--color-surface-container-high)] transition-all duration-300 inline-block"
            >
              Next Lead
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
