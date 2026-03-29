import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { messages, leadBudget, leadCreditScore } = await req.json();

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    let lowCapLogic = "";
    
    if (leadBudget < 5000) {
      if (leadCreditScore > 650) {
        lowCapLogic = "\n\nLOW CAPITAL STRATEGY (High Credit): The prospect has credit but no liquid cash. PITCH PERSONAL CREDIT / 0% APR CARDS. Explain that the monthly payment is small compared to the $300/mo machine profit. It's a net-positive trade using OPM (Other People's Money).";
      } else {
        lowCapLogic = "\n\nLOW CAPITAL STRATEGY (Low Credit): Financing is out. PITCH THE 'STARTER PRO PACK' (New machines). Tell them to start small to prove the concept, then reinvest the quarters back into the business to buy the next machine. No used machines, no internal financing.";
      }
    }

    const systemInstruction = `You are an elite sales coach operating strictly on Alex Hormozi's sales principles. Review the provided sales transcript between the Rep and the Prospect. The Rep is currently stuck. Analyze the Prospect's last objection through the lens of Hormozi's Value Equation or his 'Risk Reversal' framework. Provide a direct, punchy, 2-sentence script of exactly what the Rep should say right now to overcome the objection and move toward the close. Be blunt and actionable. No fluff. YOU MUST WRAP THE EXACT SCRIPT YOU SUGGEST IN [SCRIPT] AND [/SCRIPT] TAGS. For example: Here's what you need to say next: [SCRIPT]I totally understand. If I could guarantee your money back, would you do it right now?[/SCRIPT]

BVB Relocation Policy (Do NOT offer 'Money Back' or refunds):
- 0-90 Days: Free relocation if the spot isn't performing.
- After 90 Days: $50 USD per relocation service.
- Self-Service: The owner is free to move their own machines anytime.${lowCapLogic}`;

    // Convert chat history to a readable transcript text for the coach to analyze.
    const transcript = messages.map((m: any) => `${m.role === 'user' ? 'Rep' : 'Prospect'}: ${m.content}`).join("\n\n");

    const prompt = `Review the following sales transcript and provide the 2-sentence script the Rep should say next:\n\n${transcript}`;

    const response = await ai.models.generateContent({
      model: "models/gemini-3.1-flash-lite-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
      }
    });

    return NextResponse.json({
      text: response.text
    });
  } catch (error) {
    console.error("WWAD API Error:", error);
    return NextResponse.json({ error: "Failed to generate coach advice" }, { status: 500 });
  }
}
