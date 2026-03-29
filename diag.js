const { GoogleGenAI } = require("@google/genai");
const fs = require("fs");
const path = require("path");

// Load .env.local manually
const envPath = path.join(__dirname, ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  envContent.split("\n").forEach(line => {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith("#")) return;
    
    const [key, ...valueParts] = trimmedLine.split("=");
    if (key && valueParts.length > 0) {
      let value = valueParts.join("=").trim();
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.substring(1, value.length - 1);
      }
      process.env[key.trim()] = value;
    }
  });
}

async function run() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY NOT FOUND");
    return;
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const modelsToTry = [
    "models/gemini-1.5-flash",
    "models/gemini-1.5-pro",
    "models/gemini-1.5-pro-latest",
    "models/gemini-2.0-flash",
    "models/gemini-2.0-pro-exp-02-05"
  ];

  console.log("PROBING MODELS WITH models/ PREFIX...");
  for (const modelId of modelsToTry) {
    try {
      process.stdout.write(`Trying ${modelId}... `);
      const response = await ai.models.generateContent({
        model: modelId,
        contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
        config: { maxOutputTokens: 5 }
      });
      console.log("✅ SUCCESS");
    } catch (error) {
        if (error.status === 404) {
            console.log("❌ 404 NOT FOUND");
        } else {
            console.log(`❌ ERROR ${error.status}: ${error.message.substring(0, 100)}...`);
        }
    }
  }
}

run();
