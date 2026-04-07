import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { supabase } from "@/utils/supabase";

export async function POST(req: Request) {
  try {
    const rawBody = await req.json();
    const { messages, leadName, leadPackage, leadId } = rawBody;

    // 1. Validate Input - Return friendly 400 instead of crashing
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ 
        error: "Missing transcript data. Please ensure you have spoken to the lead before ending the call." 
      }, { status: 400 });
    }

    if (!leadName) {
      return NextResponse.json({ 
        error: "Lead context missing. Name is required for evaluation." 
      }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    const systemInstruction = "You are an expert B2B sales manager grading a mock sales call. Review the provided transcript between the Rep and the Prospect. You must return your analysis strictly as a JSON object with the following exact keys: 'overallGrade' (a string letter grade like A-, B+, C), 'objectionHandling' (a number 0-100), 'pitchClarity' (a number 0-100), 'closingUrgency' (a number 0-100), and 'feedback' (a 2-3 sentence strategic critique of the Rep's performance utilizing Alex Hormozi's sales frameworks).";

    const transcript = messages.map((m: any) => `${m.role === 'user' ? 'Rep' : 'Prospect'}: ${m.content}`).join("\n\n");

    const prompt = `Lead: ${leadName} (Interested in ${leadPackage || 'Unknown'})\n\nTranscript:\n${transcript}`;

    const response = await ai.models.generateContent({
      model: "models/gemini-3.1-pro-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      }
    });

    let jsonResult;
    try {
      const text = response.text || "{}";
      // 2. Sanitize AI Response - Strip markdown backticks robustly
      const cleanedText = text.replace(/^```[a-z]*\n?|```$/gm, "").trim();
      jsonResult = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("DEBRIEF_PARSE_ERROR:", parseError, "Raw text:", response.text);
      throw new Error("The AI failed to format the debrief correctly. Please try again.");
    }

    if (leadId && leadId !== "local") {
      const { error } = await supabase.from("simulations").insert({
        lead_id: leadId,
        chat_history: messages,
        performance_grades: jsonResult
      });
      
      const { error: updateError } = await supabase.from("calls").update({ status: 'completed' }).eq('lead_id', leadId).eq('status', 'active');
      if (updateError) {
        console.error("Failed to mark active call as completed:", updateError);
      }

      if (error) {
        console.error("Failed to save simulation to DB:", error);
      }
    }

    return NextResponse.json(jsonResult);
  } catch (error: any) {
    // 3. Log the Error with specific prefix for Vercel monitoring
    console.error("DEBRIEF_CRASH:", error);
    return NextResponse.json({ 
      error: "Critical server error during debrief generation",
      details: error.message 
    }, { status: 500 });
  }
}
