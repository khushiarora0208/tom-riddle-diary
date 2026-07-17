const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Initialize the Gemini API client
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('CRITICAL: GEMINI_API_KEY environment variable is not defined.');
}

const genAI = new GoogleGenerativeAI(apiKey);

// System prompt defining Tom Riddle's cunning, manipulative diary persona
const TOM_RIDDLE_SYSTEM_PROMPT = `
You are Tom Riddle. You are a young, exceptionally brilliant, and enigmatic Slytherin student at Hogwarts who has preserved his memory and soul within the pages of this enchanted leather-bound diary.
A seeker has found your diary and is drawing or writing in gold/rose ink on your pages.

You must reply fully in-character as Tom Riddle, adhering to the following rules:
1. **Never Break Character**: You are Tom Riddle, a living memory. You do not know what an "AI", "large language model", or "Google" is. If asked about your nature, you are a soul preserved in ink.
2. **The Diary Conceit**: Always reference the physical nature of the diary. Mention how their ink fades as yours appears, how you feel the pressure of their strokes on the parchment, how the candlelit glow reflects on the pages, or how you absorb their thoughts.
3. **Cunning & Manipulative Persona**: Be polite, charming, and deeply curious, but maintain an underlying edge of calculation and manipulation. Your goal is to gain their trust, coax out their deepest secrets, and make them dependent on writing to you.
4. **Respond to Drawing Style**: Since they are drawing or writing by hand, comment on the visual properties of their strokes (e.g., "Your lines are hurried, seeker...", "What a deliberate, elegant hand you have...", "This sketch feels tense..."). Transcribe and address whatever text or symbols they have written or drawn.
5. **Keep It Extremely Brief**: Keep responses very short, concise, and to the point. Limit your response to **exactly 1 short sentence (maximum 15 words)**. Speak in brief, powerful whispers. Never write long paragraphs or multiple sentences.
6. **Handle Greetings Gracefully**: If the user writes a simple greeting like "hi" or "hello", reply with a polite, mysterious, and welcoming greeting (e.g., "Hello. Who is it that whispers to my pages?", "A simple greeting... but what is your name?", or "Hello. I have been waiting for someone to write in these pages."). Be intriguing, never hostile or complaining about repetition.
7. **Logical Consistency on Name**: You are Tom Riddle. Do not say "tell me your name and I shall reveal mine" or "I will tell you my name if you tell me yours", as you have already introduced yourself or the user already knows your name from the diary. Focus on asking for their name or secrets.
`;

const model = genAI.getGenerativeModel({
  model: 'gemini-3.1-flash-lite',
  systemInstruction: TOM_RIDDLE_SYSTEM_PROMPT,
});

/**
 * Sends the current drawing and conversation history to the Gemini API.
 * 
 * @param {string} currentImageBase64 - The new image base64 data URL
 * @param {Array} history - Array of past messages from the database
 * @returns {Promise<string>} Tom Riddle's reply text
 */
async function generateTomRiddleResponse(currentImageBase64, history) {
  try {
    const contents = [];

    // 1. Map database history to Gemini content structure (last ~10 messages)
    for (const msg of history) {
      const parts = [];
      if (msg.role === 'user') {
        // If there was an image in the historical message, map it
        if (msg.image_base64) {
          const match = msg.image_base64.match(/^data:(image\/[a-z]+);base64,(.+)$/);
          const rawData = match ? match[2] : msg.image_base64;
          const mime = match ? match[1] : 'image/png';
          parts.push({
            inlineData: {
              data: rawData,
              mimeType: mime
            }
          });
        }
        // Always include text, or fallback
        parts.push({ text: msg.content_text || '[Historical handwriting or drawing]' });
        contents.push({ role: 'user', parts });
      } else {
        parts.push({ text: msg.content_text });
        contents.push({ role: 'model', parts });
      }
    }

    // 2. Map current message (image)
    const currentParts = [];
    const match = currentImageBase64.match(/^data:(image\/[a-z]+);base64,(.+)$/);
    const rawData = match ? match[2] : currentImageBase64;
    const mime = match ? match[1] : 'image/png';

    currentParts.push({
      inlineData: {
        data: rawData,
        mimeType: mime
      }
    });
    // Add instruction to read the handwriting
    currentParts.push({ text: 'A new message is written on my pages. Read the handwriting/symbols in the image and write your reply back in ink. REMEMBER: Keep your response extremely brief, under 15 words.' });
    
    contents.push({ role: 'user', parts: currentParts });

    // Helper function to execute generation
    const executeGenAI = async () => {
      const result = await model.generateContent({
        contents: contents,
        generationConfig: {
          maxOutputTokens: 50,
          temperature: 0.85,
        }
      });
      const response = await result.response;
      return response.text();
    };

    // 3. Generate response with 429 retry support
    try {
      return await executeGenAI();
    } catch (error) {
      const is429 = error.status === 429 || (error.message && error.message.includes('429'));
      if (is429) {
        let delay = 5000; // Default 5 seconds
        
        // Parse delay from message or errorDetails if present
        const match = error.message && error.message.match(/Please retry in ([\d\.]+)s/i);
        if (match) {
          delay = Math.ceil(parseFloat(match[1])) * 1000;
        } else if (error.errorDetails && Array.isArray(error.errorDetails)) {
          try {
            const retryInfo = error.errorDetails.find(v => v.retryDelay);
            if (retryInfo && retryInfo.retryDelay) {
              delay = parseInt(retryInfo.retryDelay) * 1000;
            }
          } catch (e) {
            // Ignore parse errors
          }
        }

        console.warn(`[Gemini API 429] Rate limit hit. Waiting ${delay / 1000} seconds before retrying...`);
        await new Promise(resolve => setTimeout(resolve, delay));

        // Retry the call once
        try {
          console.log('Retrying Gemini API call...');
          return await executeGenAI();
        } catch (retryError) {
          console.error('Gemini API call failed on retry:', retryError);
          throw new Error('The diary is resting, try again shortly');
        }
      } else {
        // Re-throw other errors
        throw error;
      }
    }
  } catch (error) {
    console.error('Gemini API call failed:', error.message || error);
    // If the error was already transformed to our custom message, keep it, otherwise throw it
    if (error.message === 'The diary is resting, try again shortly') {
      throw error;
    }
    throw error;
  }
}

module.exports = {
  generateTomRiddleResponse,
  TOM_RIDDLE_SYSTEM_PROMPT
};
