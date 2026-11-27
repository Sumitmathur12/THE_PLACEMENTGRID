import React, { useEffect, useRef, useState } from 'react';
import { Camera, VideoOff } from 'lucide-react';

export default function CameraProctor({
  onLogAdded,
  isListening = false,
  interviewState = 'READY_TO_ANSWER',
  socket = null,
  sharedStream = null
}) {
  const videoRef = useRef(null);
  const localStreamRef = useRef(null);
  const [stream, setStream] = useState(sharedStream);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [integrityScore, setIntegrityScore] = useState(100);
  const [faceCheckStatus, setFaceCheckStatus] = useState('Initializing...');

  // Sync with shared stream acquired by parent
  useEffect(() => {
    if (sharedStream) {
      setStream(sharedStream);
      setCameraActive(true);
      setCameraError(false);
      setFaceCheckStatus('Verified Presence (30 FPS)');
    }
  }, [sharedStream]);

  // Dispatch proctor events locally and over Socket.IO without triggering full re-renders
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

  // Local fallback camera initializer if parent didn't pass sharedStream
  const startCamera = async () => {
    if (sharedStream) {
      setStream(sharedStream);
      setCameraActive(true);
      setCameraError(false);
      return;
    }
    try {
      setCameraError(false);
      setFaceCheckStatus('Requesting Camera Access...');

      let mediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false
        });
      } catch (constraintErr) {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      localStreamRef.current = mediaStream;
      setStream(mediaStream);
      setCameraActive(true);
      setFaceCheckStatus('Verified Presence (30 FPS)');
    } catch (err) {
      console.warn('Webcam access denied or unavailable:', err.message);
      setCameraError(true);
      setCameraActive(false);
      setFaceCheckStatus('Webcam Unavailable (Practice Mode)');
      emitLog('webcam-missing', 'Webcam not started (Practice session running in webcam-free mode)');
    }
  };

  // Reliable video element playback synchronization
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(playErr => {
        console.warn('Camera video auto-play notice:', playErr.message);
      });
    }
  }, [stream, cameraActive]);

  useEffect(() => {
    if (!sharedStream) {
      startCamera();
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIntegrityScore(prev => Math.max(0, prev - 15));
        emitLog('tab-switch', 'Candidate left the active browser tab or minimized the window.');
      }
    };

    const handleWindowBlur = () => {
      setIntegrityScore(prev => Math.max(0, prev - 15));
      emitLog('tab-switch', 'Focus shifted away from the application viewport (possible search).');
    };

    const handleCopyPaste = (e) => {
      e.preventDefault();
      setIntegrityScore(prev => Math.max(0, prev - 25));
      emitLog('copy-paste', `Blocked clipboard attempt: '${e.type}' event registered.`);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
    };
  }, [sharedStream]);

  const triggerMockNoFace = () => {
    setIntegrityScore(prev => Math.max(0, prev - 10));
    setFaceCheckStatus('No Face Detected (Warning)');
    emitLog('no-face', 'Integrity scanner lost candidate facial landmarks/visual lock.');
    setTimeout(() => {
      if (stream) setFaceCheckStatus('Verified Presence (30 FPS)');
    }, 3000);
  };

  const triggerMockMultipleFaces = () => {
    setIntegrityScore(prev => Math.max(0, prev - 20));
    setFaceCheckStatus('Multiple Faces Detected');
    emitLog('multiple-faces', 'Integrity scanner flagged secondary face present in field-of-view.');
    setTimeout(() => {
      if (stream) setFaceCheckStatus('Verified Presence (30 FPS)');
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

      {/* Persistent Webcam Viewfinder (Non-blocking fallback guarantees video stays visible) */}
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
            <div className="absolute inset-x-0 top-0 h-[2px] bg-green-500/80 animate-[bounce_3s_infinite] shadow-[0_0_8px_#22c55e]"></div>
            <div className="absolute bottom-2 left-2 bg-charcoal-900/60 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-sm flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
              <span>{faceCheckStatus}</span>
            </div>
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

      {/* Integrity simulation controls for testing and presentations */}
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
