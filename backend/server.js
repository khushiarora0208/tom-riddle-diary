const express = require('express');
const cors = require('cors');
const { initializeDB, query } = require('./db');
const { generateTomRiddleResponse } = require('./gemini');
const { generateOllamaFallbackResponse } = require('./ollama');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend integration
app.use(cors({
  origin: '*', // In production, replace with specific frontend domain
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

// Set body parser size limit since we receive base64 image data URLs
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

/**
 * POST /api/chat
 * Accepts: { session_id, image_base64 }
 * Action: Saves user drawing, fetches context, calls Gemini API, saves and returns Tom Riddle's reply.
 */
app.post('/api/chat', async (req, res) => {
  const { session_id, image_base64 } = req.body;

  if (!session_id) {
    return res.status(400).json({ error: 'session_id is required' });
  }
  if (!image_base64) {
    return res.status(400).json({ error: 'image_base64 is required' });
  }

  try {
    // 1. Fetch the last 10 messages for conversational history *before* saving the new user message,
    // so the new image is not duplicated in the context history.
    const historyRows = await query(
      'SELECT role, content_text, image_base64 FROM messages WHERE session_id = ? ORDER BY id DESC LIMIT 10',
      [session_id]
    );
    // Reverse to chronological order (oldest first)
    const conversationHistory = historyRows.reverse();

    // 2. Save the User's new drawing message to database
    await query(
      'INSERT INTO messages (session_id, role, content_text, image_base64) VALUES (?, "user", ?, ?)',
      [session_id, '[Handwritten Drawing]', image_base64]
    );

    // 3. Send image and history to Gemini API (Tom Riddle) or fallback to Ollama
    let riddleReply;
    let usedPath = 'Gemini';

    try {
      riddleReply = await generateTomRiddleResponse(image_base64, conversationHistory);
    } catch (geminiError) {
      console.warn(`[Gemini API Failure] Error calling Gemini: ${geminiError.message || geminiError}`);
      console.log('Switching to Ollama fallback path...');
      try {
        riddleReply = await generateOllamaFallbackResponse(image_base64, conversationHistory);
        usedPath = 'Ollama fallback';
      } catch (ollamaError) {
        console.error(`[Ollama Fallback Failure] Error calling Ollama: ${ollamaError.message || ollamaError}`);
        // Both failed, throw a specific error with the required message
        throw new Error('The pages remain blank... The link to the shadows has been severed. Whisper your thoughts once more.');
      }
    }

    console.log(`[Riddle Diary] Response generated using: ${usedPath}`);

    // 4. Save Tom Riddle's response to database
    await query(
      'INSERT INTO messages (session_id, role, content_text, image_base64) VALUES (?, "ai", ?, NULL)',
      [session_id, riddleReply]
    );

    // 5. Send reply back to the client
    res.json({
      role: 'assistant',
      text: riddleReply
    });
  } catch (error) {
    console.error('Error handling /api/chat:', error);
    res.status(500).json({
      error: 'The pages remain blank... The link to the shadows has been severed. Whisper your thoughts once more.',
      details: error.message
    });
  }
});

/**
 * GET /api/history/:session_id
 * Returns the full message log for a particular session to restore frontend chat logs.
 */
app.get('/api/history/:session_id', async (req, res) => {
  const { session_id } = req.params;

  if (!session_id) {
    return res.status(400).json({ error: 'session_id parameter is required' });
  }

  try {
    const rows = await query(
      'SELECT role, content_text, image_base64, created_at FROM messages WHERE session_id = ? ORDER BY id ASC',
      [session_id]
    );

    // Map database roles to frontend expected schema
    const conversation = rows.map(row => {
      if (row.role === 'user') {
        return {
          role: 'user',
          image: row.image_base64,
          timestamp: new Date(row.created_at).getTime()
        };
      } else {
        return {
          role: 'assistant',
          text: row.content_text,
          timestamp: new Date(row.created_at).getTime()
        };
      }
    });

    res.json({ conversation });
  } catch (error) {
    console.error('Error retrieving conversation history:', error);
    res.status(500).json({ error: 'Failed to summon diary history.' });
  }
});

// Initialize database then start server
async function startServer() {
  await initializeDB();
  app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`Riddle Diary Backend is listening on port ${PORT}`);
    console.log(`MySQL: Host localhost | Database riddle_diary`);
    console.log(`==================================================`);
  });
}

startServer();
