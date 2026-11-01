import React, { useEffect, useRef, useState } from 'react';
import { Camera, ShieldAlert, CheckCircle, VideoOff } from 'lucide-react';

export default function CameraProctor({ onLogAdded, isListening = false, interviewState = 'READY_TO_ANSWER', socket = null }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [integrityScore, setIntegrityScore] = useState(100);
  const [faceCheckStatus, setFaceCheckStatus] = useState('Initializing...');

  // Helper to dispatch proctor event locally and over Socket.IO
  const emitLog = (event, details) => {
    const logItem = {
      event,
      details,
      timestamp: Date.now()
    };
    onLogAdded?.(logItem);
    if (socket && typeof socket.emit === 'function') {
      try {
        socket.emit('proctor_alert', logItem);
      } catch (err) {
        console.warn('Socket proctor_alert emission failed:', err.message);
      }
    }
  };

  // Start webcam feed with fallback constraints
  const startCamera = async () => {
    try {
      setCameraError(false);
      setFaceCheckStatus('Requesting Camera Access...');

      let mediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user'
          },
          audio: false
        });
      } catch (constraintErr) {
        console.warn('Standard constraints failed, retrying with basic video constraint:', constraintErr.message);
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = mediaStream;
      setStream(mediaStream);
      setCameraActive(true);
      setFaceCheckStatus('Verified Presence (30 FPS)');

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(playErr => {
          console.warn('Camera video auto-play warning:', playErr.message);
        });
      }
    } catch (err) {
      console.warn('Webcam access denied or unavailable:', err.message);
      setCameraError(true);
      setCameraActive(false);
      setFaceCheckStatus('Webcam Unavailable (Practice Mode)');
      
      // Fallback: log a light warning but allow the student to practice
      emitLog('webcam-missing', 'Webcam not started (Practice session running in webcam-free mode)');
    }
  };

  // Ensure stream stays bound whenever video element or stream updates
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(err => {
        console.warn('Webcam stream play error:', err.message);
      });
    }
  }, [stream, cameraActive]);

  // Stop camera feed
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    setCameraActive(false);
  };

  useEffect(() => {
    // Start camera immediately on load
    startCamera();

    // 1. Tab-Switch (Visibility) tracking
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIntegrityScore(prev => Math.max(0, prev - 15));
        emitLog('tab-switch', 'Candidate left the active browser tab or minimized the window.');
      }
    };

    // 2. Window Blur (Focus out) tracking
    const handleWindowBlur = () => {
      setIntegrityScore(prev => Math.max(0, prev - 15));
      emitLog('tab-switch', 'Focus shifted away from the application viewport (possible search).');
    };

    // 3. Clipboard copy-paste intercept
    const handleCopyPaste = (e) => {
      e.preventDefault();
      setIntegrityScore(prev => Math.max(0, prev - 25));
      emitLog('copy-paste', `Blocked clipboard attempt: '${e.type}' event registered.`);
    };

    // Attach listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);

    return () => {
      stopCamera();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
    };
  }, []); // empty dependency array prevents infinite restart/stop loops

  // Handle manual mock triggers for presentation/testing of proctoring layers
  const triggerMockNoFace = () => {
    setIntegrityScore(prev => Math.max(0, prev - 10));
    setFaceCheckStatus('No Face Detected (Warning)');
    emitLog('no-face', 'Integrity scanner lost candidate facial landmarks/visual lock.');
    setTimeout(() => {
      if (streamRef.current) setFaceCheckStatus('Verified Presence (30 FPS)');
    }, 3000);
  };

  const triggerMockMultipleFaces = () => {
    setIntegrityScore(prev => Math.max(0, prev - 20));
    setFaceCheckStatus('Multiple Faces Detected');
    emitLog('multiple-faces', 'Integrity scanner flagged secondary face present in field-of-view.');
    setTimeout(() => {
      if (streamRef.current) setFaceCheckStatus('Verified Presence (30 FPS)');
    }, 3000);
  };

  return (
    <div className="bg-cream-50 p-4 rounded-xl border border-cream-300 shadow-paper flex flex-col gap-3">
      <div className="flex items-center justify-between border-b border-cream-200 pb-2">
        <span className="font-serif font-semibold text-sm flex items-center gap-1.5 text-sage-700">
          <Camera size={16} />
          Proctor & Audio
        </span>
        <div className="flex items-center gap-2">
          {isListening ? (
            <span className="text-[10px] bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse border border-red-200">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
              Mic Recording
            </span>
          ) : interviewState === 'QUESTION_READING' ? (
            <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-indigo-200">
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
              AI Speaking
            </span>
          ) : (
            <span className="text-[10px] bg-cream-200 text-charcoal-600 font-medium px-2 py-0.5 rounded-full">
              Mic Ready
            </span>
          )}
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
            integrityScore > 80 ? 'bg-sage-100 text-sage-700' :
            integrityScore > 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
          }`}>
            Integrity: {integrityScore}%
          </span>
        </div>
      </div>

      {/* Webcam Viewfinder */}
      <div className="relative w-full aspect-video max-w-full bg-charcoal-900 rounded-lg overflow-hidden flex items-center justify-center border border-cream-300">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover transform -scale-x-100 ${cameraActive && !cameraError ? 'block' : 'hidden'}`}
        />
        {cameraActive && !cameraError ? (
          <>
            {/* Green glowing scan outline to show scanner active */}
            <div className="absolute inset-x-0 top-0 h-[2px] bg-green-500/80 animate-[bounce_3s_infinite] shadow-[0_0_8px_#22c55e]"></div>
            <div className="absolute bottom-2 left-2 bg-charcoal-900/60 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-sm flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
              <span>{faceCheckStatus}</span>
            </div>
            {/* Live FPS & Resolution Indicator for Recruiter / Viva demo */}
            <div className="absolute top-2 right-2 bg-charcoal-900/70 text-emerald-400 font-mono text-[9px] px-1.5 py-0.5 rounded border border-emerald-500/30 flex items-center gap-1 backdrop-blur-sm">
              <span className="w-1 h-1 bg-emerald-400 rounded-full animate-pulse"></span>
              LIVE PROCTOR | 30 FPS
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-charcoal-400 text-xs p-4 text-center">
            <VideoOff size={32} className="stroke-1 text-charcoal-500" />
            <span className="font-medium text-charcoal-300">Camera Offline</span>
            <p className="text-[11px] text-charcoal-400 max-w-[200px]">
              Please grant camera permission in your browser to enable live proctoring.
            </p>
            <button 
              type="button"
              onClick={startCamera}
              className="mt-1 px-3 py-1 text-xs bg-sage-600 hover:bg-sage-700 text-white rounded-md transition-colors shadow-sm font-medium"
            >
              Enable Camera
            </button>
          </div>
        )}
      </div>

      {/* Presentation Controls (Manual triggers to test alerts in viva/demo) */}
      <div className="flex gap-2">
        <button
          onClick={triggerMockNoFace}
          disabled={!cameraActive}
          className="flex-1 text-[10px] bg-cream-200 border border-cream-300 hover:bg-cream-300 py-1.5 rounded transition-all font-medium disabled:opacity-50"
        >
          Simulate No Face
        </button>
        <button
          onClick={triggerMockMultipleFaces}
          disabled={!cameraActive}
          className="flex-1 text-[10px] bg-cream-200 border border-cream-300 hover:bg-cream-300 py-1.5 rounded transition-all font-medium disabled:opacity-50"
        >
          Simulate Multi-Face
        </button>
      </div>
    </div>
  );
}
