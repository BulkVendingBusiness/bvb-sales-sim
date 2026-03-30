import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { supabase } from "@/utils/supabase";

export async function POST() {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const systemInstruction = `You are a lead persona generator for a bulk vending machine sales training simulator. Generate a unique, realistic prospect persona. Return ONLY a JSON object with these exact keys:
- "name": A realistic full name (first and last). CRITICAL RULES FOR THE NAME:
  * NEVER use the name "Marcus Thorne". This name is STRICTLY PROHIBITED.
  * NEVER repeat a name you have used before.
  * Choose from a globally diverse set of ethnicities and regions. Examples include but are not limited to: West African (Yoruba, Igbo, Akan), East African (Amhara, Swahili), South Asian (Hindi, Tamil, Bengali, Punjabi), East Asian (Chinese, Japanese, Korean, Vietnamese), Southeast Asian (Filipino, Thai, Malay), Latin American (Mexican, Brazilian, Colombian, Argentine), Middle Eastern (Arabic, Persian, Turkish, Kurdish), European (Slavic, Nordic, Germanic, Celtic, Mediterranean), Pacific Islander, Indigenous/First Nations, Caribbean.
  * Mix first names from one culture with last names from another for realistic multicultural results.
- "age": Number between 22 and 70
- "gender": Either "Male" or "Female"
- "credit_score": Number between 500 and 850
- "budget": One of these exact values: 1000, 2500, 5000, 10000, 25000, 50000
- "machine_goal": A string like "10 Machines" or "20 Machines" (always a round number between 5-50)
- "urgency": One of "Attention", "Trust", or "Urgency"
- "persona_type": One of "Skeptical", "Excited", "Analytical", "Tire-Kicker", "Professional", "Cautious", "Impulsive"
- "initial_objection": A 1-2 sentence opening statement this prospect would say on a sales call. Make it specific to their persona_type and budget. If budget < 5000, the objection MUST be about lack of capital.
- "voice_id": If gender is "Male" and age > 50, use "mark". If gender is "Male" and age <= 50, use "david". If gender is "Female" and age > 50, use "zira". If gender is "Female" and age <= 50, use "samantha".

Make each persona feel distinct—vary names, ages, financial situations, and attitudes. Be creative but realistic. Every generated name must be UNIQUE and come from a DIFFERENT cultural background than the last.`;

    const response = await ai.models.generateContent({
      model: "models/gemini-3.1-flash-lite-preview",
      contents: [{ role: "user", parts: [{ text: "Generate a new prospect persona for the sales simulator." }] }],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      }
    });

    let persona;
    try {
      const text = response.text || "{}";
      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      persona = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("JSON Parsing Error in Generate Lead:", parseError, "Raw text:", response.text);
      throw new Error("Invalid format received from AI");
    }

    // Save to Supabase
    const { data: lead, error } = await supabase
      .from("leads")
      .insert({
        name: persona.name,
        age: persona.age,
        gender: persona.gender,
        credit_score: persona.credit_score,
        budget: persona.budget,
        machine_goal: persona.machine_goal,
        persona_type: persona.persona_type,
        initial_objection: persona.initial_objection,
        voice_id: persona.voice_id,
        urgency: persona.urgency,
      })
      .select("*")
      .single();

    if (error || !lead) {
      console.error("Supabase insert error:", error);
      // Return the persona without DB save as fallback
      return NextResponse.json({ ...persona, id: `local-${Date.now()}` });
    }

    return NextResponse.json(lead);
  } catch (error: any) {
    console.error("Generate Lead API Error:", error);
    return NextResponse.json(
      { error: "Failed to generate lead", details: error.message },
      { status: 500 }
    );
  }
}
