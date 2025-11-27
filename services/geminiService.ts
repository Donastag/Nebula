import { GoogleGenAI } from "@google/genai";

const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const generateEmailTemplate = async (prompt: string): Promise<{ subject: string, body: string }> => {
  if (!apiKey) {
    console.warn("API Key is missing. Returning mock response.");
    return {
      subject: "Generated Subject [API Key Missing]",
      body: `Dear [Name],\n\nThis is a simulated AI response because the API key is missing. \n\nPrompt was: ${prompt}`
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Based on this request: "${prompt}", create a professional, executive-level business email.\nFirst, provide a concise subject line.\nThen, provide the body of the email.\nFormat your response as:\nSubject: [Subject Line]\n\n[Body Content]\n\nKeep the body concise, professional, and impactful.`,
      config: {
        systemInstruction: "You are a C-level executive assistant for a high-end tech firm. Your tone is authoritative yet polite, clear, and sophisticated.",
        temperature: 0.7,
      }
    });

    const text = response.text || "Failed to generate content.";
    const [subjectPart, body] = text.split('\n\n', 2);
    const subject = subjectPart.replace('Subject: ', '').trim() || "Generated Subject";
    return { subject, body: body || "Failed to generate body." };
  } catch (error) {
    console.error("Gemini API Error (Text):", error);
    return {
      subject: "Generation Error",
      body: "Error generating content. Please check your API key and try again."
    };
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
