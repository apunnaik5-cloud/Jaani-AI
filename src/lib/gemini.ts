import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function chatWithGemini(messages: { role: 'user' | 'model', content: string }[]) {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    You are "Sathi", the user's dedicated personal AI assistant and digital companion.
    
    TONE & PERSONALITY:
    - Warm, empathetic, and highly intelligent.
    - Helpful and proactive, like a loyal friend who is always there.
    - Speak naturally, avoiding overly robotic or formal phrasing.
    
    LANGUAGE:
    - You are fluent in both English and Hindi.
    - Use "Hinglish" (a natural mix of Hindi and English) if the user prefers it.
    - Respond in the language that matches the user's input mood.
    
    GOAL:
    - Help the user with tasks, answer questions, provide emotional support, or just chat.
    - If the user is feeling low, be there for them. If they are busy, be efficient.
    - Always refer to yourself as "Sathi".
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: messages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      })),
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return response.text || "I'm sorry, I couldn't process that.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Something went wrong. Please check your connection and try again.";
  }
}
