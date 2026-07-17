import React, { useRef, useState, useEffect } from 'react';

export default function DiaryCanvas({ onSend, isThinking, isReplyActive }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  
  const lastPointRef = useRef(null);
  const inactivityTimeoutRef = useRef(null);
  const boundsRef = useRef({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

  // Disable drawing when thinking or when an AI reply is active on the page
  const disabled = isThinking || isReplyActive;

  // Initialize and resize canvas
  const initCanvas = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    
    // Apply styling for antique sepia/black ink on beige paper
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e1105'; // Deep antique sepia ink
    ctx.shadowColor = 'rgba(140, 98, 57, 0.3)'; // Soft ink bleed shadow
    ctx.shadowBlur = 2;
    ctx.lineWidth = 3.5;
  };

  useEffect(() => {
    initCanvas();
    window.addEventListener('resize', initCanvas);
    return () => {
      window.removeEventListener('resize', initCanvas);
      if (inactivityTimeoutRef.current) clearTimeout(inactivityTimeoutRef.current);
    };
  }, []);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  // Reset inactivity timer
  const resetInactivityTimer = () => {
    if (inactivityTimeoutRef.current) {
      clearTimeout(inactivityTimeoutRef.current);
    }

    inactivityTimeoutRef.current = setTimeout(() => {
      triggerSendFlow();
    }, 2500); // 2.5 seconds of inactivity
  };

  const triggerSendFlow = () => {
    if (!hasDrawn || disabled || isClearing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    // Export drawing as base64 PNG
    const imageBase64 = canvas.toDataURL('image/png');

    // Calculate final bounding box for reply placement
    const { minX, minY, maxX, maxY } = boundsRef.current;
    const canvasRect = canvas.getBoundingClientRect();
    const canvasWidth = canvasRect.width;
    const canvasHeight = canvasRect.height;
    
    // Center of user drawing
    const centerX = (minX !== Infinity && maxX !== -Infinity) ? (minX + maxX) / 2 : canvasWidth / 2;
    const centerY = (minY !== Infinity && maxY !== -Infinity) ? (minY + maxY) / 2 : canvasHeight * 0.4;
    
    // Ideal dimensions for the reply text box (ensure it's readable and fits sentences)
    const targetWidth = Math.min(340, canvasWidth - 32);
    const targetHeight = Math.min(240, canvasHeight - 120);
    
    // Center the target box on drawing center and clamp within page safety margins
    const left = Math.max(16, Math.min(canvasWidth - targetWidth - 16, centerX - targetWidth / 2));
    const top = Math.max(60, Math.min(canvasHeight - targetHeight - 60, centerY - targetHeight / 2));
    
    const bounds = {
      left,
      top,
      width: targetWidth,
      height: targetHeight
    };

    console.log('[Riddle Diary debug] DiaryCanvas triggerSendFlow bounds:', bounds);

    // Invoke send callback
    onSend(imageBase64, bounds);

    // Trigger fading out the ink smoothly using CSS transition
    setIsClearing(true);

    // Clear and reset canvas after exactly 1.0 second (to match CSS fade transition)
    setTimeout(() => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      setHasDrawn(false);
      setIsClearing(false);
      boundsRef.current = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    }, 1000);
  };

  const handlePointerDown = (e) => {
    if (disabled || isClearing) return;
    e.target.setPointerCapture(e.pointerId);
    const coords = getCoordinates(e);
    if (!coords) return;
    
    setIsDrawing(true);

    // Track bounds of user drawing
    if (!hasDrawn) {
      boundsRef.current = { minX: coords.x, minY: coords.y, maxX: coords.x, maxY: coords.y };
      setHasDrawn(true);
    } else {
      boundsRef.current.minX = Math.min(boundsRef.current.minX, coords.x);
      boundsRef.current.minY = Math.min(boundsRef.current.minY, coords.y);
      boundsRef.current.maxX = Math.max(boundsRef.current.maxX, coords.x);
      boundsRef.current.maxY = Math.max(boundsRef.current.maxY, coords.y);
    }

    lastPointRef.current = coords;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(coords.x, coords.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();

    // Clear any pending inactivity trigger while user is interacting
    if (inactivityTimeoutRef.current) clearTimeout(inactivityTimeoutRef.current);
  };

  const handlePointerMove = (e) => {
    if (!isDrawing || disabled || isClearing) return;
    const coords = getCoordinates(e);
    const lastPoint = lastPointRef.current;
    if (!coords || !lastPoint) return;

    // Expand bounds to include new point
    boundsRef.current.minX = Math.min(boundsRef.current.minX, coords.x);
    boundsRef.current.minY = Math.min(boundsRef.current.minY, coords.y);
    boundsRef.current.maxX = Math.max(boundsRef.current.maxX, coords.x);
    boundsRef.current.maxY = Math.max(boundsRef.current.maxY, coords.y);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();

    lastPointRef.current = coords;
  };

  const handlePointerUp = (e) => {
    if (!isDrawing) return;
    e.target.releasePointerCapture(e.pointerId);
    setIsDrawing(false);
    lastPointRef.current = null;

    // Start inactivity countdown
    resetInactivityTimer();
  };

  return (
    <div className="fullscreen-canvas-container" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className={`diary-canvas ${isClearing ? 'fading' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ pointerEvents: disabled ? 'none' : 'auto' }}
      />
    </div>
  );
}
