import React, { useState, useEffect } from 'react';
import DiaryCanvas from './components/DiaryCanvas';
import ReplyArea from './components/ReplyArea';
import InstallPrompt from './components/InstallPrompt';

const BACKEND_URL = `http://${window.location.hostname}:5000`;

/**
 * Retrieves the existing session ID from localStorage or creates a new one.
 */
const getOrCreateSessionId = () => {
  let session = localStorage.getItem('riddle_diary_session');
  if (!session) {
    session = 'session_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('riddle_diary_session', session);
  }
  return session;
};

/**
 * Sends the drawing base64 data to the Express backend.
 * 
 * @param {string} imageBase64 - The exported canvas drawing as a base64 PNG data URL
 * @param {string} sessionId - The unique user/session ID
 * @returns {Promise<string>} Tom Riddle's handwritten reply
 */
const sendToAI = async (imageBase64, sessionId) => {
  const response = await fetch(`${BACKEND_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      session_id: sessionId,
      image_base64: imageBase64
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'The connection to the diary was severed.');
  }

  const data = await response.json();
  return data.text;
};

export default function App() {
  const [conversation, setConversation] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const [sessionId, setSessionId] = useState('');
  
  // Minimal UI active response states
  const [activeResponse, setActiveResponse] = useState(null);
  const [responseBounds, setResponseBounds] = useState(null);

  // 1. Fetch past conversation history on mount (preserves context logic)
  useEffect(() => {
    const activeSessionId = getOrCreateSessionId();
    setSessionId(activeSessionId);

    const loadHistory = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/history/${activeSessionId}`);
        if (!response.ok) throw new Error('Failed to fetch history');
        const data = await response.json();
        if (data.conversation) {
          setConversation(data.conversation);
        }
      } catch (error) {
        console.error('Error loading diary history:', error);
      }
    };

    loadHistory();
  }, []);

  const handleSendDrawing = async (imageBase64, bounds) => {
    setIsThinking(true);
    setResponseBounds(bounds);

    // Track user query in state for history continuity
    const newUserMessage = {
      role: 'user',
      image: imageBase64,
      timestamp: Date.now()
    };
    setConversation((prev) => [...prev, newUserMessage]);

    try {
      // Send to the real Tom Riddle API backend
      const responseText = await sendToAI(imageBase64, sessionId);
      
      // Update history
      const newAIMessage = {
        role: 'assistant',
        text: responseText,
        timestamp: Date.now()
      };
      setConversation((prev) => [...prev, newAIMessage]);

      // Set response to trigger inline reveal overlay
      setActiveResponse(responseText);
    } catch (error) {
      console.error('Error contacting Tom Riddle:', error);
      // In-theme error message
      setActiveResponse('The pages remain blank... The link to the shadows has been severed. Whisper your thoughts once more.');
    } finally {
      setIsThinking(false);
    }
  };

  const handleFadeOutComplete = () => {
    // Clear response states returning page to blank
    setActiveResponse(null);
    setResponseBounds(null);
  };

  const handleResetSession = () => {
    localStorage.removeItem('riddle_diary_session');
    window.location.reload();
  };

  return (
    <>
      {/* Decorative PWA Aesthetic Overlays */}
      <div className="parchment-texture" />
      <div className="vignette" />
      <div className="candle-glow" />

      {/* Subtle, barely-visible shimmer on thinking */}
      {isThinking && <div className="page-shimmer" />}

      {/* Absolute positioned floating reset button in top corner */}
      <button 
        onClick={handleResetSession} 
        style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          zIndex: 50,
          background: 'rgba(28, 14, 7, 0.6)',
          border: '1px solid rgba(217, 119, 6, 0.25)',
          color: '#c5bdae',
          fontFamily: 'IM Fell English, Georgia, serif',
          fontSize: '0.75rem',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          padding: '6px 12px',
          borderRadius: '4px',
          cursor: 'pointer',
          boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.target.style.borderColor = '#fbbf24';
          e.target.style.color = '#fbbf24';
          e.target.style.boxShadow = '0 0 8px rgba(217, 119, 6, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.target.style.borderColor = 'rgba(217, 119, 6, 0.25)';
          e.target.style.color = '#c5bdae';
          e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.5)';
        }}
      >
        Clear Diary
      </button>

      {/* Main Full-Screen Layout */}
      <main className="diary-main minimal-layout">
        <DiaryCanvas 
          onSend={handleSendDrawing} 
          isThinking={isThinking} 
          isReplyActive={!!activeResponse} 
        />
        
        <ReplyArea 
          key={activeResponse}
          activeResponse={activeResponse} 
          bounds={responseBounds} 
          onFadeOutComplete={handleFadeOutComplete} 
        />
      </main>

      {/* PWA Install Prompts (iOS & Android) */}
      <InstallPrompt />
    </>
  );
}
