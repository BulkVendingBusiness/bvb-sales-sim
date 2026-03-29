import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const systemInstruction = "You are an elite sales coach operating strictly on Alex Hormozi's sales principles. Review the provided sales transcript between the Rep and the Prospect. The Rep is currently stuck. Analyze the Prospect's last objection through the lens of Hormozi's Value Equation or his 'Risk Reversal' framework. Provide a direct, punchy, 2-sentence script of exactly what the Rep should say right now to overcome the objection and move toward the close. Be blunt and actionable. No fluff. YOU MUST WRAP THE EXACT SCRIPT YOU SUGGEST IN [SCRIPT] AND [/SCRIPT] TAGS. For example: Here's what you need to say next: [SCRIPT]I totally understand. If I could guarantee your money back, would you do it right now?[/SCRIPT]\n\nBVB Relocation Policy (Do NOT offer 'Money Back' or refunds under any circumstances):\n- 0-90 Days: Free relocation if the spot isn't performing.\n- After 90 Days: $50 USD per relocation service.\n- Self-Service: The owner is free to move their own machines anytime.";

    // Convert chat history to a readable transcript text for the coach to analyze.
    const transcript = messages.map((m: any) => `${m.role === 'user' ? 'Rep' : 'Prospect'}: ${m.content}`).join("\n\n");

    const prompt = `Review the following sales transcript and provide the 2-sentence script the Rep should say next:\n\n${transcript}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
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
