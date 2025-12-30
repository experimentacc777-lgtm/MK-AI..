
import { GoogleGenAI, Type } from "@google/genai";
import { MODELS, SYSTEM_INSTRUCTION } from "../constants.ts";
import { IntentResponse } from "../types.ts";

const getApiKey = () => {
  try {
    return (window as any).process?.env?.API_KEY || "";
  } catch (e) {
    return "";
  }
};

export const classifyIntent = async (prompt: string, hasImage: boolean): Promise<IntentResponse> => {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: MODELS.TEXT,
    contents: `User Prompt: "${prompt}"\nHas Image Attachment: ${hasImage}`,
    config: {
      systemInstruction: "You are an intent classifier. Analyze the user prompt and respond with JSON containing: intent (TEXT, IMAGE_GEN, IMAGE_EDIT, IMAGE_ANALYZE), refinedPrompt (an improved version of the user prompt for the specific AI tool), and replyText (a brief conversational acknowledgment in English/Hinglish).",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          intent: { type: Type.STRING },
          refinedPrompt: { type: Type.STRING },
          replyText: { type: Type.STRING }
        },
        required: ["intent", "refinedPrompt", "replyText"]
      }
    }
  });

  try {
    const text = response.text || "{}";
    return JSON.parse(text) as IntentResponse;
  } catch (e) {
    return {
      intent: 'TEXT',
      refinedPrompt: prompt,
      replyText: "Samajh gaya, main check karta hoon!"
    };
  }
};

export const generateChatResponse = async (prompt: string, history: any[] = []) => {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  const chat = ai.chats.create({
    model: MODELS.TEXT,
    config: { systemInstruction: SYSTEM_INSTRUCTION }
  });
  
  const response = await chat.sendMessage({ message: prompt });
  return response.text || "I couldn't generate a response.";
};

export const generateImage = async (prompt: string): Promise<string> => {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: MODELS.IMAGE,
    contents: { parts: [{ text: prompt }] },
    config: { imageConfig: { aspectRatio: "1:1" } }
  });

  const parts = response.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

export const editImage = async (base64Image: string, prompt: string): Promise<string> => {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: MODELS.IMAGE,
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: 'image/png' } },
        { text: prompt }
      ]
    }
  });

  const parts = response.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No edited image generated");
};

export const analyzeImage = async (base64Image: string, prompt: string): Promise<string> => {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: MODELS.TEXT,
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: 'image/png' } },
        { text: prompt || "Analyze this image in detail." }
      ]
    },
    config: { systemInstruction: SYSTEM_INSTRUCTION }
  });
  return response.text || "I couldn't analyze the image.";
};
