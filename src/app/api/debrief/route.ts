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
      model: "models/gemini-3.1-flash-lite-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      }
    });

    let jsonResult;
    try {
      const text = response.text || "{}";
      // Sanitize response text in case Gemini wraps it in markdown code blocks
      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      jsonResult = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("JSON Parsing Error in Debrief:", parseError, "Raw text:", response.text);
      throw new Error("Invalid format received from AI");
    }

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
  } catch (error: any) {
    console.error("Debrief API Error:", error);
    return NextResponse.json({ 
      error: "Failed to generate debrief",
      details: error.message 
    }, { status: 500 });
  }
}
