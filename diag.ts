import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function run() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY NOT FOUND in .env.local");
    return;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  
  try {
    console.log("Fetching models...");
    const models = await genAI.listModels();
    console.log("AVAILABLE MODELS:");
    for (const model of models.models) {
      const supportedMethods = model.supportedGenerationMethods.join(", ");
      console.log(`- ${model.name} (${model.displayName}) [Methods: ${supportedMethods}]`);
    }
  } catch (error) {
    console.error("DIAGNOSTIC ERROR:", error);
  }
}

run();
