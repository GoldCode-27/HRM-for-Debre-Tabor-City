import React, { useEffect, useRef, useState } from 'react';
import { Camera, MapPin, ShieldCheck, ShieldAlert, RefreshCw } from 'lucide-react';
import { loadModels, getFaceDescriptor, matchFace, findBestMatch } from '../../../services/faceApi.js';
import { useAuth } from '../../../context/AuthContext.jsx';
import { api } from '../../../services/api.js';
import { DEBRE_TABOR_OFFICE, calculateDistance, cn } from '../../../utils/cn.js';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

export const AttendanceKiosk = () => {
  const { user } = useAuth();
  const videoRef = useRef(null);
  const [status, setStatus] = useState('IDLE');
  const [errorMsg, setErrorMsg] = useState('');
  const [distance, setDistance] = useState(null);
  const [settings, setSettings] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [identifiedUser, setIdentifiedUser] = useState(null);
  const [confidence, setConfidence] = useState(0);
  const [faceDetected, setFaceDetected] = useState(false); // face visible but not yet matched
  const [countdown, setCountdown] = useState(5);
  const [statusMessage, setStatusMessage] = useState('System ready — awaiting operator input');
  const scanningRef = useRef(false);
  const messageTimerRef = useRef(null);

  const clearMsgTimer = () => {
    if (messageTimerRef.current) {
      clearInterval(messageTimerRef.current);
      messageTimerRef.current = null;
    }
  };

  const cycleMsgs = (msgs, ms = 2800) => {
    let i = 0;
    setStatusMessage(msgs[0]);
    messageTimerRef.current = setInterval(() => {
      i = (i + 1) % msgs.length;
      setStatusMessage(msgs[i]);
    }, ms);
  };

  const fetchSettings = async () => {
    try {
      const data = await api.get('/settings');
      setSettings(data);
    } catch (err) {
      console.error('Failed to fetch settings:', err);
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await api.get('/biometrics/descriptors');
      setEmployees(data);
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    }
  };

  useEffect(() => {
    fetchSettings();
    fetchEmployees();
  }, []);

  const steps = [
    { id: 'MODELS', label: 'Biometrics', status: status === 'LOADING_MODELS' ? 'active' : status === 'IDLE' ? 'pending' : 'complete' },
    { id: 'LOCATION', label: 'Geofence', status: status === 'VERIFYING_LOCATION' ? 'active' : (status === 'SCANNING_FACE' || status === 'SUCCESS') ? 'complete' : 'pending' },
    { id: 'FACE', label: 'Identity', status: status === 'SCANNING_FACE' ? 'active' : status === 'SUCCESS' ? 'complete' : identifiedUser ? 'complete' : 'pending' },
  ];

  const isWithinTimeWindow = () => {
    if (!settings?.kioskStartTime || !settings?.kioskEndTime) return true;
    const now = new Date();
    const currentStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return currentStr >= settings.kioskStartTime && currentStr <= settings.kioskEndTime;
  };

  const startKiosk = async () => {
    setErrorMsg('');
    
    if (!isWithinTimeWindow()) {
      setStatus('ERROR');
      setErrorMsg(`Attendance Service Offline: The kiosk is only available between ${settings.kioskStartTime} and ${settings.kioskEndTime}. Please return during operational hours.`);
      return;
    }

    setStatus('LOADING_MODELS');
    try {
      await loadModels();
      setStatus('VERIFYING_LOCATION');
      
      const office = settings?.officeLocation || DEBRE_TABOR_OFFICE;

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const dist = calculateDistance(
            pos.coords.latitude,
            pos.coords.longitude,
            office.lat,
            office.lng
          );
          setDistance(dist);
          if (dist <= office.radiusKm) {
            setStatus('SCANNING_FACE');
            startCamera();
          } else {
            setStatus('ERROR');
            setErrorMsg(`Access Denied: You are ${dist.toFixed(2)}km away. Attendance is restricted to the designated office zone (${(office.radiusKm * 1000).toFixed(0)}m radius).`);
          }
        },
        (err) => {
          setStatus('ERROR');
          setErrorMsg('Geofencing requires location access. Please enable GPS and try again.');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } catch (err) {
      setStatus('ERROR');
      setErrorMsg('Biometric system failure.');
    }
  };
  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 },
            facingMode: 'user'
          } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } else {
        throw new Error('Camera hardware not supported by this browser.');
      }
    } catch (err) {
      console.error('Camera Access Error:', err);
      setStatus('ERROR');
      setErrorMsg('Failed to initialize camera. Please check hardware connection.');
    }
  };

  useEffect(() => {
    if (status === 'SCANNING_FACE' && !scanningRef.current) {
      startDetectionLoop();
    } else if (status !== 'SCANNING_FACE') {
      scanningRef.current = false;
      setIdentifiedUser(null);
      setConfidence(0);
      setFaceDetected(false);
    }
  }, [status]);

  const startDetectionLoop = async () => {
    if (scanningRef.current) return;
    scanningRef.current = true;
    
    const runDetection = async () => {
      if (!scanningRef.current || status === 'SUCCESS' || status === 'ERROR') return;

      try {
        if (videoRef.current && videoRef.current.readyState === 4) {
          const descriptor = await getFaceDescriptor(videoRef.current);
          if (descriptor) {
            // A face IS visible in frame
            setFaceDetected(true);
            const match = findBestMatch(descriptor, employees);
            if (match) {
              setIdentifiedUser(match);
              setConfidence(match.confidence);
            } else {
              // Face visible but doesn't match any enrolled employee
              setIdentifiedUser(null);
              setConfidence(0);
            }
          } else {
            // No face detected in frame at all
            setFaceDetected(false);
            setIdentifiedUser(null);
            setConfidence(0);
          }
        }
      } catch (err) {
        console.error('Detection loop error:', err);
        setFaceDetected(false);
      }

      if (scanningRef.current) {
        setTimeout(runDetection, 1000); // Scan every second
      }
    };

    runDetection();
  };

  const COUNTDOWN_SECONDS = 5;

  // Auto-reset countdown when SUCCESS state is entered
  useEffect(() => {
    if (status !== 'SUCCESS') return;
    setCountdown(COUNTDOWN_SECONDS);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setStatus('IDLE');
          return COUNTDOWN_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [status]);

  // Status-level message cycling
  useEffect(() => {
    clearMsgTimer();
    if (status === 'IDLE') {
      setStatusMessage('System ready — awaiting operator input');
    } else if (status === 'LOADING_MODELS') {
      cycleMsgs([
        'Initializing biometric engine...',
        'Loading neural network models...',
        'Preparing face detection algorithms...',
        'Establishing secure handshake...',
      ], 1400);
    } else if (status === 'VERIFYING_LOCATION') {
      cycleMsgs([
        'Verifying location...',
        'Syncing GPS coordinates...',
        'Checking geofence perimeter...',
        'Validating office boundary...',
      ], 1600);
    } else if (status === 'SUCCESS') {
      setStatusMessage('Attendance recorded — session complete');
    } else if (status === 'ERROR') {
      setStatusMessage('Security alert — access denied');
    }
    return () => clearMsgTimer();
  }, [status]);

  // Scanning-phase message cycling — reacts to face detection sub-states
  useEffect(() => {
    if (status !== 'SCANNING_FACE') return;
    clearMsgTimer();
    if (identifiedUser) {
      setStatusMessage(`Identity confirmed — ${identifiedUser.name}`);
    } else if (faceDetected) {
      cycleMsgs([
        'Face detected — running identity verification...',
        'Comparing biometric signatures...',
        'Querying employee registry...',
        'No matching profile found in database',
      ], 1500);
    } else {
      cycleMsgs([
        'Face match in progress...',
        'Position face within the scanning zone...',
        'Ensure adequate lighting for detection...',
        'Scanning for facial biometrics...',
        'Align face with targeting reticle...',
      ], 2400);
    }
    return () => clearMsgTimer();
  }, [status, faceDetected, identifiedUser]);

  const handleScan = async (type) => {
    if (!identifiedUser) {
      setErrorMsg('Please wait until your identity is verified.');
      return;
    }
    
    try {
      await recordAttendance(type, identifiedUser._id);
      setStatus('SUCCESS');
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to record attendance. Please try again.');
    }
  };

  const recordAttendance = async (type, userId) => {
    const office = settings?.officeLocation || DEBRE_TABOR_OFFICE;
    await api.post('/attendance', {
      userId: userId,
      timestamp: new Date().toISOString(),
      location: { lat: office.lat, lng: office.lng },
      status: 'ON-SITE',
      method: 'FACE',
      type: type
    });
  };

  return (
    <div className="max-w-4xl mx-auto py-12">
      <div className="bg-slate-950 rounded-[2.5rem] shadow-[0_0_80px_rgba(0,0,0,0.4)] border border-slate-900 overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none" />
        
        <div className="p-8 border-b border-slate-900 flex items-center justify-between relative bg-slate-900/50 backdrop-blur-xl">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3 tracking-tight">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <MapPin className="text-blue-500 w-5 h-5" />
              </div>
              Attendance terminal
            </h2>
            <div className="flex items-center gap-3 mt-1.5">
               <span className="text-slate-500 text-xs uppercase font-bold tracking-[0.2em]">Debre Tabor Sector A-1</span>
               <div className="w-1 h-1 bg-slate-800 rounded-full" />
               <span className="text-blue-500/80 text-xs font-mono uppercase tracking-widest">Protocol v4.0.2</span>
            </div>
          </div>

          <div className="flex items-center gap-8">
            {steps.map((step, idx) => (
              <div key={step.id} className="flex items-center gap-3">
                <div className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500",
                  step.status === 'active' ? "bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]" :
                  step.status === 'complete' ? "bg-green-500/20 text-green-500" : "bg-slate-800 text-slate-500"
                )}>
                  {step.status === 'complete' ? <ShieldCheck className="w-3.5 h-3.5" /> : idx + 1}
                </div>
                <span className={cn(
                  "text-xs font-bold uppercase tracking-widest hidden md:block",
                  step.status === 'active' ? "text-white" : "text-slate-500"
                )}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-12 relative">
          <AnimatePresence mode="wait">
            {status === 'IDLE' && (
              <motion.div 
                key="idle"
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center py-12"
              >
                <div className="relative inline-block mb-8">
                  <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full" />
                  <div className="relative w-28 h-28 bg-slate-900 border border-slate-800 text-blue-500 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl">
                    <Camera className="w-12 h-12" />
                  </div>
                </div>
                <h3 className="text-3xl font-bold text-white mb-3">Initialize verification</h3>
                <p className="text-slate-500 mb-10 max-w-sm mx-auto text-base leading-relaxed">
                  System state: <span className="text-green-500 font-mono">READY</span>. Please ensure your face is clearly visible and within the optimal scanning zone.
                </p>
                <div className="space-y-4">
                  <button
                    onClick={startKiosk}
                    disabled={!isWithinTimeWindow()}
                    className={cn(
                      "group relative px-10 py-5 font-bold rounded-[1.25rem] transition-all overflow-hidden",
                      isWithinTimeWindow() 
                        ? "bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-500/20" 
                        : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                    )}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                    <span className="relative flex items-center gap-3">
                      {isWithinTimeWindow() ? 'Start System Scan' : 'System Offline'}
                      <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-700" />
                    </span>
                  </button>
                  
                  {!isWithinTimeWindow() && settings && (
                    <motion.p 
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }}
                      className="text-xs font-mono text-amber-500/60 uppercase tracking-widest"
                    >
                      Available: {settings.kioskStartTime} — {settings.kioskEndTime}
                    </motion.p>
                  )}
                </div>
              </motion.div>
            )}

            {(status === 'LOADING_MODELS' || status === 'VERIFYING_LOCATION') && (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                className="py-20 text-center"
              >
                <div className="relative w-20 h-20 mx-auto mb-8">
                   <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full" />
                   <motion.div 
                    className="absolute inset-0 border-4 border-t-blue-500 rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                   />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2 font-mono uppercase tracking-[0.2em]">
                  {status === 'LOADING_MODELS' ? 'Loading biometrics' : 'Syncing geofence'}
                </h3>
                <div className="flex items-center justify-center gap-2">
                  <div className="w-48 h-1 bg-slate-900 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-blue-500" 
                      animate={{ x: [-192, 192] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </div>
                </div>
                <p className="text-slate-500 text-xs font-mono mt-4 uppercase tracking-widest opacity-60">Establishing secure neural handshake...</p>
              </motion.div>
            )}

            {status === 'SCANNING_FACE' && (
              <motion.div 
                key="scanning"
                initial={{ opacity: 0, scale: 0.98 }} 
                animate={{ opacity: 1, scale: 1 }} 
                className="space-y-10"
              >
                {/* Outer scanning frame wrapper */}
                <div className="relative mx-auto w-fit">

                  {/* ── Animated corner brackets (3-state: blue/red/green) ── */}
                  {['tl','tr','bl','br'].map((pos, i) => {
                    const color = identifiedUser
                      ? 'border-green-400'
                      : faceDetected
                        ? 'border-red-500'
                        : 'border-blue-500';
                    const posClass = {
                      tl: 'absolute -top-5 -left-5 w-14 h-14 border-t-2 border-l-2 rounded-tl-2xl',
                      tr: 'absolute -top-5 -right-5 w-14 h-14 border-t-2 border-r-2 rounded-tr-2xl',
                      bl: 'absolute -bottom-5 -left-5 w-14 h-14 border-b-2 border-l-2 rounded-bl-2xl',
                      br: 'absolute -bottom-5 -right-5 w-14 h-14 border-b-2 border-r-2 rounded-br-2xl',
                    }[pos];
                    return (
                      <motion.div
                        key={pos}
                        className={cn(posClass, color)}
                        animate={
                          faceDetected && !identifiedUser
                            ? { x: [0, -4, 4, -3, 3, 0], opacity: [0.6, 1, 0.6] }
                            : { opacity: [0.4, 1, 0.4], scale: [0.97, 1.03, 0.97] }
                        }
                        transition={{
                          duration: faceDetected && !identifiedUser ? 0.5 : 2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: i * (faceDetected && !identifiedUser ? 0.1 : 0.5),
                        }}
                      />
                    );
                  })}

                  {/* ── Corner glow dots (3-state color) ── */}
                  {[0,1,2,3].map((i) => (
                    <motion.div
                      key={i}
                      className={cn(
                        "absolute w-2 h-2 rounded-full",
                        identifiedUser ? "bg-green-400" : faceDetected ? "bg-red-500" : "bg-blue-500"
                      )}
                      style={{
                        top:    i < 2 ? -2 : 'auto',
                        bottom: i >= 2 ? -2 : 'auto',
                        left:   i % 2 === 0 ? -2 : 'auto',
                        right:  i % 2 === 1 ? -2 : 'auto',
                      }}
                      animate={{ scale: [1, 1.8, 1], opacity: [0.6, 1, 0.6] }}
                      transition={{ duration: faceDetected && !identifiedUser ? 0.6 : 1.5, repeat: Infinity, delay: i * 0.35, ease: "easeInOut" }}
                    />
                  ))}

                  <div className="relative rounded-[2rem] overflow-hidden border border-slate-800 bg-black shadow-2xl">
                    <video ref={videoRef} autoPlay muted className="w-[640px] h-[480px] object-cover -scale-x-100 opacity-80" />

                    {/* ── Horizontal scan line (3-state color) ── */}
                    <motion.div
                      className={cn(
                        "absolute inset-x-0 z-20 pointer-events-none h-0.5",
                        identifiedUser
                          ? "bg-gradient-to-r from-transparent via-green-400 to-transparent shadow-[0_0_20px_6px_rgba(74,222,128,0.4)]"
                          : faceDetected
                            ? "bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_20px_6px_rgba(239,68,68,0.5)]"
                            : "bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_20px_6px_rgba(96,165,250,0.4)]"
                      )}
                      animate={{ top: ['0%', '100%', '0%'] }}
                      transition={{ duration: identifiedUser ? 3 : faceDetected ? 1.2 : 2.5, repeat: Infinity, ease: "linear" }}
                    />

                    {/* ── Radar sweep — blue when searching, hidden when face found ── */}
                    <AnimatePresence>
                      {!faceDetected && !identifiedUser && (
                        <motion.div
                          key="radar"
                          className="absolute inset-0 z-10 pointer-events-none"
                          style={{
                            background: 'conic-gradient(from 0deg, transparent 70%, rgba(59,130,246,0.12) 100%)',
                            transformOrigin: '50% 50%',
                          }}
                          initial={{ opacity: 0 }}
                          animate={{ rotate: 360, opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        />
                      )}
                    </AnimatePresence>

                    {/* ── Mismatch red flash overlay ── */}
                    <AnimatePresence>
                      {faceDetected && !identifiedUser && (
                        <motion.div
                          key="mismatch-overlay"
                          className="absolute inset-0 z-10 pointer-events-none"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0.18, 0] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
                          style={{ background: 'radial-gradient(ellipse at center, rgba(239,68,68,0.25) 0%, transparent 70%)' }}
                        />
                      )}
                    </AnimatePresence>

                    {/* ── Success pulse overlay ── */}
                    <AnimatePresence>
                      {identifiedUser && (
                        <motion.div
                          key="identified-overlay"
                          className="absolute inset-0 z-10 pointer-events-none bg-green-500/10 rounded-[2rem]"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0.35, 0] }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                        />
                      )}
                    </AnimatePresence>

                    {/* ── Mismatch warning banner (inside video, center-top) ── */}
                    <AnimatePresence>
                      {faceDetected && !identifiedUser && (
                        <motion.div
                          key="mismatch-banner"
                          className="absolute top-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 bg-red-950/90 border border-red-500/60 rounded-xl shadow-lg backdrop-blur-md"
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          <span className="text-red-300 text-xs font-mono uppercase tracking-widest whitespace-nowrap">Face not recognised — not enrolled</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="absolute inset-0 pointer-events-none z-30">
                      {/* Face targeting rings (3-state) */}
                      <motion.div
                        className={cn(
                          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border-2",
                          identifiedUser ? "border-green-500/40" : faceDetected ? "border-red-500/50" : "border-blue-500/20"
                        )}
                        animate={
                          faceDetected && !identifiedUser
                            ? { scale: [1, 1.06, 1], opacity: [0.5, 1, 0.5] }
                            : { scale: [1, 1.04, 1], opacity: [0.3, 0.7, 0.3] }
                        }
                        transition={{ duration: faceDetected && !identifiedUser ? 0.8 : 2.5, repeat: Infinity, ease: "easeInOut" }}
                      />
                      <motion.div
                        className={cn(
                          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border",
                          identifiedUser ? "border-green-500/15" : faceDetected ? "border-red-500/20" : "border-white/5"
                        )}
                        animate={{ scale: [1.02, 0.98, 1.02], opacity: [0.15, 0.4, 0.15] }}
                        transition={{ duration: faceDetected && !identifiedUser ? 1 : 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                      />

                      {/* Floating scanning particles (3-state) */}
                      {[...Array(5)].map((_, i) => (
                        <motion.div
                          key={i}
                          className={cn(
                            "absolute w-1 h-1 rounded-full",
                            identifiedUser ? "bg-green-400/70" : faceDetected ? "bg-red-400/70" : "bg-blue-400/60"
                          )}
                          style={{
                            top: `${20 + i * 14}%`,
                            left: `${8 + i * 4}%`,
                          }}
                          animate={{
                            x: [0, 12, -8, 0],
                            y: [0, -10, 6, 0],
                            opacity: [0.2, 0.8, 0.4, 0.2],
                          }}
                          transition={{
                            duration: 2 + i * 0.4,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: i * 0.3,
                          }}
                        />
                      ))}

                      {/* Geo data overlay */}
                      <div className="absolute top-10 left-10 text-xs font-mono text-blue-400/60 uppercase tracking-widest space-y-1">
                        <motion.p
                          animate={{ opacity: [0.5, 1, 0.5] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                        >
                          Lat: {(settings?.officeLocation?.lat || DEBRE_TABOR_OFFICE.lat).toFixed(4)}
                        </motion.p>
                        <motion.p
                          animate={{ opacity: [0.5, 1, 0.5] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                        >
                          Lng: {(settings?.officeLocation?.lng || DEBRE_TABOR_OFFICE.lng).toFixed(4)}
                        </motion.p>
                      </div>

                      {/* Live feed badge */}
                      <div className="absolute top-10 right-10 flex items-center gap-2 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-white/5 shadow-xl">
                        <motion.div
                          className="w-1.5 h-1.5 bg-red-500 rounded-full"
                          animate={{ opacity: [1, 0.2, 1] }}
                          transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
                        />
                        <span className="text-xs font-mono text-white/80 uppercase tracking-widest">Live Feed</span>
                      </div>

                      {/* Scanning progress bar at top edge (3-state) */}
                      <div className="absolute top-0 inset-x-0 h-0.5 bg-slate-800">
                        <motion.div
                          className={cn(
                            "h-full rounded-full",
                            identifiedUser ? "bg-green-400" : faceDetected ? "bg-red-500" : "bg-blue-500"
                          )}
                          animate={{ scaleX: [0, 1, 0], originX: 0 }}
                          transition={{ duration: faceDetected && !identifiedUser ? 1 : 2.5, repeat: Infinity, ease: "easeInOut" }}
                        />
                      </div>
                    </div>

                    {/* Status bar at bottom of video (3-state) */}
                    <div className={cn(
                      "absolute bottom-10 left-1/2 -translate-x-1/2 px-8 py-4 backdrop-blur-xl rounded-2xl flex items-center gap-4 shadow-2xl transition-colors duration-500",
                      identifiedUser
                        ? "bg-green-950/90 border border-green-500/30"
                        : faceDetected
                          ? "bg-red-950/90 border border-red-500/40"
                          : "bg-slate-950/90 border border-white/10"
                    )}>
                      <div className="relative">
                        <motion.div
                          className={cn(
                            "w-3 h-3 rounded-full",
                            identifiedUser ? "bg-green-500" : faceDetected ? "bg-red-500" : "bg-blue-500"
                          )}
                          animate={{ scale: [1, 1.8, 1], opacity: [0.8, 0.2, 0.8] }}
                          transition={{ duration: faceDetected && !identifiedUser ? 0.6 : 1.2, repeat: Infinity, ease: "easeInOut" }}
                        />
                        <div className={cn(
                          "absolute inset-0 w-3 h-3 rounded-full",
                          identifiedUser ? "bg-green-500" : faceDetected ? "bg-red-500" : "bg-blue-500"
                        )} />
                      </div>
                      <div className="space-y-0.5">
                        <motion.p
                          className={cn(
                            "text-sm font-bold uppercase tracking-[0.2em] leading-none",
                            identifiedUser ? "text-green-400" : faceDetected ? "text-red-400" : "text-white"
                          )}
                          animate={identifiedUser ? {} : { opacity: [0.7, 1, 0.7] }}
                          transition={{ duration: faceDetected && !identifiedUser ? 0.8 : 1.5, repeat: Infinity }}
                        >
                          {identifiedUser
                            ? `Verified: ${identifiedUser.name}`
                            : faceDetected
                              ? 'Face detected — no match found'
                              : 'Scanning... position face in frame'}
                        </motion.p>
                        <p className="text-slate-500 text-xs font-mono uppercase">
                          {faceDetected && !identifiedUser
                            ? <span className="text-red-400/80">Not enrolled in this system</span>
                            : <>Neural match intensity: <span className={identifiedUser ? 'text-green-400' : 'text-blue-400'}>{confidence.toFixed(1)}%</span></>
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 justify-center">
                  <button
                    disabled={!identifiedUser}
                    onClick={() => handleScan('IN')}
                    className="px-8 py-5 bg-green-500 hover:bg-green-400 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-white font-bold rounded-2xl shadow-2xl transition-all flex items-center gap-3"
                  >
                    Clock IN
                  </button>
                  <button
                    disabled={!identifiedUser}
                    onClick={() => handleScan('OUT')}
                    className="px-8 py-5 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-white font-bold rounded-2xl shadow-2xl transition-all flex items-center gap-3"
                  >
                    Clock OUT
                  </button>
                  <button
                    onClick={() => {
                      scanningRef.current = false;
                      setStatus('IDLE');
                    }}
                    className="px-8 py-5 bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold rounded-2xl border border-slate-800 transition-all"
                  >
                    Abort Scan
                  </button>
                </div>
                {errorMsg && (
                  <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="text-red-400 text-center font-mono text-xs uppercase tracking-widest bg-red-400/10 border border-red-400/20 py-2 rounded-lg max-w-sm mx-auto">
                    Alert: {errorMsg}
                  </motion.div>
                )}
              </motion.div>
            )}

            {status === 'SUCCESS' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-12 text-center"
              >
                {/* Ambient glow */}
                <div className="absolute inset-0 bg-gradient-to-b from-green-500/5 to-transparent pointer-events-none rounded-[2.5rem]" />

                {/* Icon + countdown ring */}
                <div className="relative inline-flex items-center justify-center mb-8">
                  {/* Ambient blur */}
                  <div className="absolute inset-0 bg-green-500/25 blur-3xl rounded-full" />

                  {/* SVG countdown ring */}
                  <svg className="absolute" width="180" height="180" viewBox="0 0 180 180">
                    {/* Track */}
                    <circle cx="90" cy="90" r="82" fill="none" stroke="rgba(34,197,94,0.1)" strokeWidth="6" />
                    {/* Progress arc — drains clockwise */}
                    <motion.circle
                      cx="90" cy="90" r="82"
                      fill="none"
                      stroke="rgba(34,197,94,0.7)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 82}
                      strokeDashoffset={2 * Math.PI * 82 * (1 - countdown / COUNTDOWN_SECONDS)}
                      transform="rotate(-90 90 90)"
                      style={{ transition: 'stroke-dashoffset 0.9s linear', filter: 'drop-shadow(0 0 6px rgba(34,197,94,0.6))' }}
                    />
                  </svg>

                  {/* Shield icon centre */}
                  <div className="relative w-32 h-32 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(34,197,94,0.25)]">
                    <ShieldCheck className="w-14 h-14" />
                  </div>

                  {/* Countdown number badge */}
                  <motion.div
                    key={countdown}
                    initial={{ scale: 1.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="absolute -bottom-3 -right-3 w-10 h-10 bg-green-500 text-white text-lg font-black rounded-full flex items-center justify-center shadow-lg shadow-green-500/40"
                  >
                    {countdown}
                  </motion.div>
                </div>

                {/* Text block */}
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                >
                  <h3 className="text-4xl font-bold text-white mb-2 tracking-tight">Identification Success</h3>
                  <p className="text-green-400/80 font-mono text-sm uppercase tracking-[0.2em] mb-1">
                    Access granted
                  </p>
                  <p className="text-slate-400 font-mono text-base mb-10">
                    Welcome, <span className="text-white font-bold">{identifiedUser?.name || user?.name}</span>
                  </p>
                </motion.div>

                {/* Auto-reset bar */}
                <div className="max-w-xs mx-auto mb-8">
                  <div className="flex justify-between text-xs font-mono text-slate-500 uppercase tracking-widest mb-2">
                    <span>Auto-resetting in</span>
                    <span className="text-green-400">{countdown}s</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: `${(countdown / COUNTDOWN_SECONDS) * 100}%`, transition: 'width 0.9s linear' }}
                    />
                  </div>
                </div>

                {/* Manual exit */}
                <button
                  onClick={() => setStatus('IDLE')}
                  className="px-10 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold rounded-2xl border border-slate-700 transition-all"
                >
                  Exit Now
                </button>
              </motion.div>
            )}

            {status === 'ERROR' && (
              <motion.div 
                key="error"
                initial={{ opacity: 0, scale: 0.9 }} 
                animate={{ opacity: 1, scale: 1 }} 
                className="py-16 text-center"
              >
                <div className="relative inline-block mb-8">
                  <div className="absolute inset-0 bg-red-500/30 blur-3xl rounded-full" />
                  <div className="relative w-28 h-28 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(239,68,68,0.2)]">
                    <ShieldAlert className="w-12 h-12" />
                  </div>
                </div>
                <h3 className="text-3xl font-bold text-white mb-3 tracking-tight">Security rejection</h3>
                <p className="text-slate-400 mb-10 max-w-md mx-auto text-base font-mono opacity-80 leading-relaxed uppercase tracking-widest">{errorMsg}</p>
                <button
                  onClick={() => setStatus('IDLE')}
                  className="group px-10 py-5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-2xl shadow-xl shadow-red-500/20 transition-all flex items-center gap-3 mx-auto"
                >
                  <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-700" />
                  Retry verification
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Persistent status ticker bar ── */}
        <div className={cn(
          "border-t px-8 py-3 flex items-center gap-3 transition-colors duration-700",
          status === 'ERROR'
            ? "border-red-900/40 bg-red-950/20"
            : status === 'SUCCESS'
              ? "border-green-900/40 bg-green-950/20"
              : (faceDetected && !identifiedUser)
                ? "border-red-900/30 bg-red-950/10"
                : identifiedUser
                  ? "border-green-900/40 bg-green-950/20"
                  : "border-slate-900 bg-slate-900/30"
        )}>
          {/* Pulsing status dot */}
          <motion.div
            className={cn(
              "w-1.5 h-1.5 rounded-full shrink-0",
              status === 'ERROR' || (faceDetected && !identifiedUser)
                ? "bg-red-500"
                : (status === 'SUCCESS' || identifiedUser)
                  ? "bg-green-500"
                  : status === 'IDLE'
                    ? "bg-slate-600"
                    : "bg-blue-500"
            )}
            animate={{ opacity: status === 'IDLE' ? 1 : [1, 0.25, 1] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Animated message */}
          <div className="flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.span
                key={statusMessage}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "block text-xs font-mono uppercase tracking-widest",
                  status === 'ERROR' || (faceDetected && !identifiedUser)
                    ? "text-red-400/80"
                    : (status === 'SUCCESS' || identifiedUser)
                      ? "text-green-400/80"
                      : "text-slate-500"
                )}
              >
                {statusMessage}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* System state tag */}
          <span className="text-[10px] font-mono text-slate-700 uppercase tracking-[0.2em] shrink-0 hidden sm:block">
            {status.replace(/_/g, ' ')}
          </span>
        </div>
      </div>
    </div>
  );
};
