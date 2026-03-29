import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { supabase } from "@/utils/supabase";

export async function POST(req: Request) {
  try {
    const { messages, leadName, leadPackage, leadId } = await req.json();

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    // Strict schema enforcement via system instructions and responseMimeType
    const systemInstruction = "You are an expert B2B sales manager grading a mock sales call. Review the provided transcript between the Rep and the Prospect. You must return your analysis strictly as a JSON object with the following exact keys: 'overallGrade' (a string letter grade like A-, B+, C), 'objectionHandling' (a number 0-100), 'pitchClarity' (a number 0-100), 'closingUrgency' (a number 0-100), and 'feedback' (a 2-3 sentence strategic critique of the Rep's performance utilizing Alex Hormozi's sales frameworks).";

    const transcript = messages.map((m: any) => `${m.role === 'user' ? 'Rep' : 'Prospect'}: ${m.content}`).join("\n\n");

    const prompt = `Lead: ${leadName || 'Unknown'} (Interested in ${leadPackage || 'Unknown'})\n\nTranscript:\n${transcript}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite", // Utilizing the more efficient model as explicitly specified
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      }
    });

    const jsonResult = JSON.parse(response.text!);

    if (leadId && leadId !== "local") {
      const { error } = await supabase.from("simulations").insert({
        lead_id: leadId,
        chat_history: messages,
        performance_grades: jsonResult
      });
      if (error) {
        console.error("Failed to save simulation to DB:", error);
      }
    }

    return NextResponse.json(jsonResult);
  } catch (error) {
    console.error("Debrief API Error:", error);
    return NextResponse.json({ error: "Failed to generate debrief" }, { status: 500 });
  }
}
