import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { messages, personaContext, leadName, initialMessage, isCustom, customGender, customAge, customVibe } = await req.json();

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    // Hard-coded Relocation Rules & Dynamic Voice
    const scenarioRules = `\n\nBVB Relocation Policy (Do NOT offer "Money Back" or refunds):\n- 0-90 Days: Free relocation if the spot isn't performing.\n- After 90 Days: $50 USD per relocation service.\n- Self-Service: The owner is free to move their own machines anytime.\n\nYou are ${customAge || 45} years old. Incorporate this age into your speech patterns (a 22-year-old speaks differently than a 65-year-old). Your overall vibe/tone throughout the chat must be ${customVibe || 'natural'}.`;

    // The user's dynamic system prompt:
    let systemInstruction = `You are roleplaying as ${personaContext || leadName}. The current conversation context is a bulk vending business sale (10 machines for $4,900, includes secured locations with Approve/Deny rights, machines arrive empty). Your very first thought in this conversation is: ${initialMessage || "I'm not sure about this."}. Do not start with a generic ROI objection unless it is specifically in your initial message. Stay in character as a ${personaContext || leadName} throughout the entire chat.` + scenarioRules;

    if (isCustom) {
      systemInstruction = `You are roleplaying as ${leadName}. You are a potential bulk vending buyer but you have a specific hang-up: ${personaContext}. Your very first message in this chat must be a direct statement about this issue. Do not deviate from this persona until the rep addresses the issue.` + scenarioRules;
    }

    // Map messages to SDK format
    const contents = messages.map((msg: any) => ({
      role: msg.role === "assistant" ? "model" : msg.role,
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "models/gemini-3.1-pro-preview",
      contents,
      config: {
        systemInstruction,
      }
    });

    return NextResponse.json({
      text: response.text
    });
  } catch (error) {
    console.error("Chat API Error:", error);
    return NextResponse.json({ error: "Failed to generate chat response" }, { status: 500 });
  }
}
