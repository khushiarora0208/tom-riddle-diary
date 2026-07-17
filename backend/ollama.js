const { TOM_RIDDLE_SYSTEM_PROMPT } = require('./gemini');
require('dotenv').config();

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const OLLAMA_VISION_MODEL = process.env.OLLAMA_VISION_MODEL || 'llava';
const OLLAMA_CHAT_MODEL = process.env.OLLAMA_CHAT_MODEL || 'llama3';

/**
 * Normalizes and checks which model should be used for text generation.
 * If OLLAMA_CHAT_MODEL is not installed, falls back to OLLAMA_VISION_MODEL.
 */
async function selectChatModel() {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (res.ok) {
      const data = await res.json();
      const models = data.models || [];
      const modelNames = models.map(m => m.name);

      const findModel = (target) => {
        return modelNames.find(name => 
          name === target || 
          name === `${target}:latest` || 
          name.startsWith(`${target}:`) ||
          name.startsWith(target)
        );
      };

      const chatModel = findModel(OLLAMA_CHAT_MODEL);
      if (chatModel) {
        return chatModel;
      }

      const visionModel = findModel(OLLAMA_VISION_MODEL);
      if (visionModel) {
        console.warn(`[Ollama Fallback] Preferred chat model "${OLLAMA_CHAT_MODEL}" not found. Falling back to vision model "${visionModel}".`);
        return visionModel;
      }

      if (modelNames.length > 0) {
        console.warn(`[Ollama Fallback] Preferred models not found. Using first available model: "${modelNames[0]}".`);
        return modelNames[0];
      }
    }
  } catch (err) {
    console.warn(`[Ollama Fallback] Failed to fetch tags from Ollama API. Defaulting to "${OLLAMA_CHAT_MODEL}":`, err.message);
  }
  return OLLAMA_CHAT_MODEL;
}

/**
 * Extracts raw base64 data from a data URL string.
 */
function getBase64Data(currentImageBase64) {
  const match = currentImageBase64.match(/^data:(image\/[a-z]+);base64,(.+)$/);
  return match ? match[2] : currentImageBase64;
}

/**
 * Local fallback response generation via Ollama (Llava + Llama3).
 * 
 * @param {string} imageBase64 - Base64 image string of user's handwritten input
 * @param {Array} history - Array of previous messages for context
 * @returns {Promise<string>} Generated text response
 */
async function generateOllamaFallbackResponse(imageBase64, history) {
  // Step 1: Handwriting transcription via vision model
  const rawImage = getBase64Data(imageBase64);
  console.log(`[Ollama Fallback] Step 1: Transcribing handwriting in the image using model: "${OLLAMA_VISION_MODEL}"...`);
  
  const transcriptionRes = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_VISION_MODEL,
      prompt: 'transcribe the handwritten text in the image as plainly as possible.',
      images: [rawImage],
      stream: false
    })
  });

  if (!transcriptionRes.ok) {
    throw new Error(`Ollama transcription failed with status: ${transcriptionRes.status} ${transcriptionRes.statusText}`);
  }

  const transcriptionData = await transcriptionRes.json();
  const transcribedText = (transcriptionData.response || '').trim();
  console.log(`[Ollama Fallback] Transcription result: "${transcribedText}"`);

  // Step 2: Dialogue generation using the selected chat model
  const chatModel = await selectChatModel();
  console.log(`[Ollama Fallback] Step 2: Generating response using model: "${chatModel}"...`);

  // Format conversation history for completion prompt context
  let historyBlock = '';
  for (const msg of history) {
    if (msg.role === 'user') {
      historyBlock += `User: ${msg.content_text}\n`;
    } else {
      historyBlock += `Tom Riddle: ${msg.content_text}\n`;
    }
  }

  const promptText = `${historyBlock}User: ${transcribedText}\nTom Riddle (brief, 1 sentence, max 15 words):`;

  const chatRes = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: chatModel,
      system: TOM_RIDDLE_SYSTEM_PROMPT,
      prompt: promptText,
      stream: false,
      options: {
        temperature: 0.85,
        num_predict: 50
      }
    })
  });

  if (!chatRes.ok) {
    throw new Error(`Ollama chat generation failed with status: ${chatRes.status} ${chatRes.statusText}`);
  }

  const chatData = await chatRes.json();
  const replyText = (chatData.response || '').trim();
  return replyText;
}

module.exports = {
  generateOllamaFallbackResponse
};
