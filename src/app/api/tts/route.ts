import textToSpeech from '@google-cloud/text-to-speech';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { text, gender } = await req.json();

    if (!text) {
      return NextResponse.json({ error: "No text provided" }, { status: 400 });
    }

    const client = new textToSpeech.TextToSpeechClient({ apiKey: process.env.GEMINI_API_KEY });

    const normalizedGender = (gender || "Male").toLowerCase();
    const voiceName = normalizedGender === "female" ? "en-US-Neural2-F" : "en-US-Neural2-D";

    const request = {
      input: { text },
      voice: { languageCode: 'en-US', name: voiceName },
      audioConfig: { audioEncoding: 'MP3' as const, pitch: 0, speakingRate: 1.0 },
    };

    const [response] = await client.synthesizeSpeech(request);

    if (!response.audioContent) {
      return NextResponse.json({ error: "No audio generated" }, { status: 500 });
    }

    const base64Audio = typeof response.audioContent === 'string' 
      ? response.audioContent 
      : Buffer.from(response.audioContent).toString('base64');

    return NextResponse.json({ audioContent: base64Audio });
  } catch (error: any) {
    console.error("TTS_ERROR:", error);
    return NextResponse.json({ 
      error: "Critical server error during TTS generation",
      details: error.message 
    }, { status: 500 });
  }
}
