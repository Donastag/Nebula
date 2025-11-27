import { GoogleGenAI } from "@google/genai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const generateEmailTemplate = async (prompt: string): Promise<string> => {
  if (!apiKey) {
    console.warn("API Key is missing. Returning mock response.");
    return `Subject: [Generated Subject]\n\nDear [Name],\n\nThis is a simulated AI response because the API key is missing. \n\nPrompt was: ${prompt}`;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Create a professional, executive-level email body based on this request: "${prompt}". 
      Return ONLY the body of the email. Keep it concise, professional, and impactful. Do not include subject lines or placeholders like [Subject].`,
      config: {
        systemInstruction: "You are a C-level executive assistant for a high-end tech firm. Your tone is authoritative yet polite, clear, and sophisticated.",
        temperature: 0.7,
      }
    });
    
    return response.text || "Failed to generate content.";
  } catch (error) {
    console.error("Gemini API Error (Text):", error);
    return "Error generating content. Please check your API key and try again.";
  }
};

export const generateEmailImage = async (visualPrompt: string): Promise<string | null> => {
  if (!apiKey) {
    console.warn("API Key is missing. Returning mock image.");
    return "https://picsum.photos/800/400?grayscale";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { text: `A professional, abstract, high-quality background image suitable for a corporate email header or slide background. Style: ${visualPrompt}. No text, no people, soft lighting, executive aesthetic.` }
        ]
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
        }
      }
    });

    // Extract image from response parts
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    return null;
  } catch (error) {
    console.error("Gemini API Error (Image):", error);
    return null;
  }
};
