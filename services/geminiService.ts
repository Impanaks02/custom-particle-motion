import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ParticleConfig, MovementType } from "../types";

const apiKey = process.env.API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key-for-build' });

const particleSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    color: { type: Type.STRING, description: "Hex color code for particles, e.g., #FF5733" },
    backgroundColor: { type: Type.STRING, description: "Hex color code for background, e.g., #000000" },
    count: { type: Type.INTEGER, description: "Number of particles, between 1000 and 15000" },
    size: { type: Type.NUMBER, description: "Size of particles, between 0.01 and 0.2" },
    speed: { type: Type.NUMBER, description: "Animation speed multiplier, between 0.1 and 3.0" },
    movementType: { 
      type: Type.STRING, 
      enum: [
        MovementType.FLOAT, 
        MovementType.SPIRAL, 
        MovementType.VORTEX, 
        MovementType.PULSE, 
        MovementType.RAIN, 
        MovementType.EXPLOSION
      ] 
    },
    noise: { type: Type.NUMBER, description: "Randomness factor between 0 and 1" },
    description: { type: Type.STRING, description: "A poetic, short description of the visual style generated" }
  },
  required: ["color", "backgroundColor", "count", "size", "speed", "movementType", "noise", "description"]
};

export const generateParticleConfig = async (prompt: string): Promise<ParticleConfig> => {
  if (!apiKey) {
    // Fallback for demo if no key is present, though the prompt ensures API_KEY availability instructions.
    console.warn("No API Key found, returning default config.");
    return {
      color: "#ff00ff",
      backgroundColor: "#1a0510",
      count: 5000,
      size: 0.02,
      speed: 0.5,
      movementType: MovementType.SPIRAL,
      noise: 0.2,
      description: "A default fallback pink nebula because the API key is missing."
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Create a 3D particle system configuration based on this description: "${prompt}". 
      Translate the mood, physics, and style into the JSON schema parameters provided.
      For 'count', keep it performant (under 15000).
      For 'movementType', choose the one that best fits the physical description.
      IMPORTANT: The user loves the color PINK. Unless explicitly asked otherwise, favor pink, magenta, rose, and violet color palettes.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: particleSchema,
        systemInstruction: "You are a creative coder specializing in generative art and Three.js visuals. You love the color pink."
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    const data = JSON.parse(text) as ParticleConfig;
    return data;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};