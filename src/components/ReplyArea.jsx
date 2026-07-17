import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Framer Motion variants for character-by-character ink typing animation
const textContainerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04, // Stagger delay between consecutive letters (40ms)
    }
  }
};

const letterVariants = {
  hidden: { 
    opacity: 0, 
    filter: 'blur(3px)', 
    y: 1 
  },
  visible: {
    opacity: 1,
    filter: 'blur(0px)',
    y: 0,
    transition: {
      duration: 0.7, // Slow, gradual bleed into visibility (700ms)
      ease: 'easeOut'
    }
  }
};

export default function ReplyArea({ activeResponse, bounds, onFadeOutComplete }) {
  const [isFading, setIsFading] = useState(false);

  const cleanResponse = (activeResponse || '').trim();
  const chars = Array.from(cleanResponse);
  const words = cleanResponse.split(' ');

  console.log('[Riddle Diary debug] ReplyArea render:', { activeResponse, cleanResponse, bounds, isFading, charsLength: chars.length });

  useEffect(() => {
    if (cleanResponse) {
      setIsFading(false);

      // Wait until all characters are typed (0.04s per char + 0.7s final fade), then wait 2.5 seconds before fading out
      const typingDuration = chars.length * 0.04 + 0.7;
      const fadeDelay = (typingDuration + 2.5) * 1000;

      const timer = setTimeout(() => {
        setIsFading(true);
      }, fadeDelay);

      return () => clearTimeout(timer);
    }
  }, [cleanResponse]);

  if (!cleanResponse || !bounds) return null;

  const handleContainerAnimationComplete = () => {
    if (isFading) {
      onFadeOutComplete();
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="ink-reply-overlay"
        style={{
          position: 'absolute',
          left: `${bounds.left}px`,
          top: `${bounds.top}px`,
          width: `${bounds.width}px`,
          minHeight: `${bounds.height}px`,
          pointerEvents: 'none',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center'
        }}
        initial={{ opacity: 0 }}
        animate={isFading ? { opacity: 0 } : { opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
        onAnimationComplete={handleContainerAnimationComplete}
      >
        <motion.div 
          variants={textContainerVariants} 
          initial="hidden" 
          animate="visible"
          inherit={false}
          className="handwritten-ink-text"
          style={{ width: '100%' }}
        >
          {words.map((word, wordIdx) => {
            const wordChars = Array.from(word);
            return (
              <span 
                key={wordIdx} 
                style={{ display: 'inline-block', whiteSpace: 'nowrap' }}
              >
                {wordChars.map((char, charIdx) => (
                  <motion.span
                    key={charIdx}
                    variants={letterVariants}
                    style={{ display: 'inline-block' }}
                  >
                    {char}
                  </motion.span>
                ))}
                {/* Add space after word, except the last word */}
                {wordIdx < words.length - 1 && (
                  <motion.span
                    variants={letterVariants}
                    style={{ display: 'inline-block', whiteSpace: 'pre' }}
                  >
                    {' '}
                  </motion.span>
                )}
              </span>
            );
          })}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
