import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    // Check if already installed / running in standalone mode
    const checkStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    setIsStandalone(checkStandalone);

    // Detect iOS device
    const checkIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    setIsIOS(checkIOS);

    // Capture standard install prompt for Chrome/Android/Desktop
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Wait a little before showing to avoid annoying the user immediately
      setTimeout(() => {
        if (!checkStandalone) {
          setShowPrompt(true);
        }
      }, 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Also show standard iOS install banner if Safari and not standalone
    if (checkIOS && !checkStandalone) {
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
      if (isSafari) {
        setTimeout(() => {
          setShowPrompt(true);
        }, 3000);
      }
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSInstructions(true);
      return;
    }

    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setShowPrompt(false);
      setDeferredPrompt(null);
    }
  };

  const handleClose = () => {
    setShowPrompt(false);
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <>
      <AnimatePresence>
        {showPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="install-banner"
          >
            <div className="install-banner-content">
              <div className="install-banner-text">
                <strong>Summon the Diary</strong>
                <span>Add Riddle Diary to your home screen for quick, offline access.</span>
              </div>
              <div className="install-banner-actions">
                <button onClick={handleInstallClick} className="install-btn">
                  <Download size={14} />
                  <span>Install</span>
                </button>
                <button onClick={handleClose} className="close-btn" aria-label="Close">
                  <X size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* iOS Safari Instructions Dialog */}
      <AnimatePresence>
        {showIOSInstructions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="ios-modal-overlay"
            onClick={() => setShowIOSInstructions(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="ios-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ios-modal-header">
                <h3>Add to Home Screen</h3>
                <button onClick={() => setShowIOSInstructions(false)} className="close-btn">
                  <X size={16} />
                </button>
              </div>
              <div className="ios-modal-body">
                <p>To bind this magical journal to your Apple device, follow these steps in Safari:</p>
                <ol className="ios-steps">
                  <li>
                    Tap the <strong>Share</strong> button <Share size={18} className="inline-icon" /> at the bottom of Safari.
                  </li>
                  <li>
                    Scroll down and select <strong>Add to Home Screen</strong> <PlusSquare size={18} className="inline-icon" />.
                  </li>
                  <li>
                    Tap <strong>Add</strong> in the top right to complete the ritual.
                  </li>
                </ol>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
