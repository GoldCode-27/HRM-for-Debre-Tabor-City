import React, { useRef, useState, useEffect } from 'react';
import { Camera, UserPlus, ShieldCheck, Loader2, Users, CheckCircle2, Circle, XCircle, RefreshCw, Fingerprint, Building2, Briefcase } from 'lucide-react';
import { loadModels, getFaceDescriptor } from '../../../services/faceApi.js';
import { api } from '../../../services/api.js';
import { cn } from '../../../utils/cn.js';
import { motion, AnimatePresence } from 'motion/react';
import { useNotifications } from '../../../context/NotificationContext.jsx';

// ── Roster card ────────────────────────────────────────────────
const EmployeeRosterCard = ({ emp, isSelected, onClick }) => (
  <button
    onClick={onClick}
    className={cn(
      'w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center gap-3',
      isSelected
        ? 'border-blue-500 bg-blue-50 shadow-sm'
        : 'border-slate-100 bg-white hover:border-slate-300'
    )}
  >
    <div className={cn(
      'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
      emp.isEnrolled ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400'
    )}>
      {emp.isEnrolled ? <ShieldCheck className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
    </div>
    <div className="min-w-0">
      <p className="text-sm font-bold text-slate-800 truncate">{emp.name}</p>
      <p className="text-xs text-slate-400 truncate">{emp.email}</p>
    </div>
    {emp.isEnrolled && (
      <span className="ml-auto text-[10px] font-black uppercase tracking-widest text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full shrink-0">
        Enrolled
      </span>
    )}
  </button>
);

// ── Sample dot indicator ────────────────────────────────────────
const SampleDot = ({ state }) => (
  <div className={cn(
    'w-4 h-4 rounded-full border-2 transition-all',
    state === 'done'    ? 'bg-green-500 border-green-500' :
    state === 'active'  ? 'bg-blue-500 border-blue-500 animate-pulse' :
                          'bg-slate-200 border-slate-300'
  )} />
);

// ── Main component ──────────────────────────────────────────────
export const AdminEnrollment = () => {
  const videoRef    = useRef(null);
  const { showToast } = useNotifications();

  const [employees,    setEmployees]    = useState([]);
  const [departments,  setDepartments]  = useState([]);
  const [selectedUser, setSelectedUser] = useState(null); // full user object
  const [departmentId, setDepartmentId] = useState('');
  const [position,     setPosition]     = useState('');
  const [search,       setSearch]       = useState('');

  const [status,      setStatus]      = useState('IDLE');   // IDLE | LOADING | SCANNING | SAMPLING | SAVING | SUCCESS | ERROR
  const [samples,     setSamples]     = useState([]);       // collected descriptors
  const [sampleStep,  setSampleStep]  = useState(0);        // 0-2
  const [errMsg,      setErrMsg]      = useState('');

  const TOTAL_SAMPLES = 3;

  // ── Fetch data ─────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const [users, depts] = await Promise.all([api.get('/users'), api.get('/departments')]);
        setEmployees(users.filter(u => u.role === 'EMPLOYEE'));
        setDepartments(depts);
      } catch (err) { console.error(err); }
    })();
  }, []);

  // Auto-fill dept/position when employee selected
  useEffect(() => {
    if (selectedUser) {
      setDepartmentId(selectedUser.departmentId?._id || selectedUser.departmentId || '');
      setPosition(selectedUser.position || '');
    }
  }, [selectedUser]);

  // Attach stream to video element
  useEffect(() => {
    if (status === 'SCANNING' && videoRef.current && videoRef.current._stream) {
      videoRef.current.srcObject = videoRef.current._stream;
    }
  }, [status]);

  // ── Camera start ───────────────────────────────────────────
  const startEnrollment = async () => {
    if (!selectedUser) return;
    setStatus('LOADING');
    setSamples([]);
    setSampleStep(0);
    setErrMsg('');
    try {
      await loadModels();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
      });
      videoRef.current._stream = stream;
      videoRef.current.srcObject = stream;
      setStatus('SCANNING');
    } catch (err) {
      setErrMsg('Camera access denied or unavailable.');
      setStatus('ERROR');
    }
  };

  // ── Stop camera ────────────────────────────────────────────
  const stopCamera = () => {
    const stream = videoRef.current?._stream || videoRef.current?.srcObject;
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  // ── Capture one sample ─────────────────────────────────────
  const captureSample = async () => {
    if (!videoRef.current) return;
    setStatus('SAMPLING');
    try {
      const descriptor = await getFaceDescriptor(videoRef.current);
      if (!descriptor) {
        showToast('No face detected. Please centre your face and try again.', 'error');
        setStatus('SCANNING');
        return;
      }
      const next = [...samples, descriptor];
      setSamples(next);
      setSampleStep(next.length);

      if (next.length < TOTAL_SAMPLES) {
        showToast(`Sample ${next.length}/${TOTAL_SAMPLES} captured. Hold still for next.`, 'success');
        setStatus('SCANNING');
      } else {
        // All samples collected — average and save
        await saveDescriptor(next);
      }
    } catch (err) {
      showToast('Detection failed: ' + err.message, 'error');
      setStatus('SCANNING');
    }
  };

  // ── Average samples and save ───────────────────────────────
  const saveDescriptor = async (allSamples) => {
    setStatus('SAVING');
    try {
      // Average the descriptors element-wise for better accuracy
      const len = allSamples[0].length;
      const averaged = Array.from({ length: len }, (_, i) =>
        allSamples.reduce((sum, d) => sum + d[i], 0) / allSamples.length
      );

      // Send raw array — backend encrypts via encryptDescriptor() before saving
      await api.patch(`/users/${selectedUser._id}`, {
        faceDescriptor: averaged,
        departmentId:   departmentId || null,
        position:       position     || null,
        status:         'ACTIVE',
      });

      stopCamera();
      setStatus('SUCCESS');
      showToast(`${selectedUser.name} enrolled successfully!`, 'success');

      // Refresh employee list to update enrolled status
      const users = await api.get('/users');
      setEmployees(users.filter(u => u.role === 'EMPLOYEE'));
    } catch (err) {
      setErrMsg('Failed to save biometric data: ' + err.message);
      setStatus('ERROR');
    }
  };

  // ── Reset ──────────────────────────────────────────────────
  const reset = () => {
    stopCamera();
    setStatus('IDLE');
    setSamples([]);
    setSampleStep(0);
    setErrMsg('');
  };

  // ── Filtered employee list ─────────────────────────────────
  const filteredEmployees = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase())
  );
  const enrolledCount = employees.filter(e => e.isEnrolled).length;

  const isScanning = status === 'SCANNING' || status === 'SAMPLING';
  const isBusy     = status === 'LOADING' || status === 'SAVING' || status === 'SAMPLING';

  return (
    <div className="space-y-8 max-w-6xl mx-auto">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Fingerprint className="w-7 h-7 text-blue-600" />
            Biometric Enrollment
          </h2>
          <p className="text-slate-500 mt-1">
            Capture facial descriptors for attendance verification. Data is AES-256 encrypted at rest.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <div className="px-4 py-2 bg-green-50 border border-green-200 rounded-xl text-green-700 font-bold">
            {enrolledCount} / {employees.length} enrolled
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-8">

        {/* ── Left: Employee roster + form ── */}
        <div className="space-y-6">

          {/* Search */}
          <input
            type="text"
            placeholder="Search employees..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
          />

          {/* Roster */}
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {filteredEmployees.length === 0 && (
              <p className="text-slate-400 text-sm text-center py-6">No employees found.</p>
            )}
            {filteredEmployees.map(emp => (
              <EmployeeRosterCard
                key={emp._id}
                emp={emp}
                isSelected={selectedUser?._id === emp._id}
                onClick={() => { setSelectedUser(emp); if (status !== 'IDLE') reset(); }}
              />
            ))}
          </div>

          {/* Dept + Position (shown when employee selected) */}
          <AnimatePresence>
            {selectedUser && (
              <motion.div
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                className="bg-white border border-slate-100 rounded-2xl p-5 space-y-4 shadow-sm"
              >
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Assign Profile</p>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
                    <Building2 className="w-3.5 h-3.5" /> Department
                  </label>
                  <select
                    value={departmentId}
                    onChange={e => setDepartmentId(e.target.value)}
                    disabled={isBusy}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">— No Department —</option>
                    {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
                    <Briefcase className="w-3.5 h-3.5" /> Position
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Administrative Officer"
                    value={position}
                    onChange={e => setPosition(e.target.value)}
                    disabled={isBusy}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Right: Camera + controls ── */}
        <div className="space-y-6">

          {/* Camera viewport */}
          <div className="relative bg-slate-900 rounded-3xl overflow-hidden shadow-2xl aspect-video border border-slate-800">

            {/* Video */}
            <video
              ref={videoRef}
              autoPlay muted playsInline
              className={cn(
                'w-full h-full object-cover -scale-x-100 transition-opacity duration-300',
                isScanning ? 'opacity-100' : 'opacity-0 absolute'
              )}
            />

            {/* Face guide overlay */}
            {isScanning && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                {/* Oval guide */}
                <motion.div
                  className={cn(
                    'w-52 h-64 rounded-full border-4 transition-colors duration-500',
                    status === 'SAMPLING' ? 'border-green-400 shadow-[0_0_30px_rgba(74,222,128,0.3)]' : 'border-blue-400/60'
                  )}
                  animate={{ scale: status === 'SAMPLING' ? [1, 1.02, 1] : 1 }}
                  transition={{ duration: 0.5, repeat: status === 'SAMPLING' ? Infinity : 0 }}
                />
                {/* Scan line */}
                <motion.div
                  className="absolute inset-x-1/4 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_10px_rgba(96,165,250,0.6)]"
                  animate={{ top: ['20%', '80%', '20%'] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                />
                {/* Corner brackets */}
                {['tl','tr','bl','br'].map(pos => (
                  <div key={pos} className={cn(
                    'absolute w-8 h-8 border-blue-400',
                    pos === 'tl' ? 'top-8 left-8 border-t-2 border-l-2 rounded-tl-lg' :
                    pos === 'tr' ? 'top-8 right-8 border-t-2 border-r-2 rounded-tr-lg' :
                    pos === 'bl' ? 'bottom-8 left-8 border-b-2 border-l-2 rounded-bl-lg' :
                                   'bottom-8 right-8 border-b-2 border-r-2 rounded-br-lg'
                  )} />
                ))}
                {/* Sample progress dots */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3 bg-slate-900/80 px-4 py-2 rounded-full backdrop-blur-sm">
                  {Array.from({ length: TOTAL_SAMPLES }).map((_, i) => (
                    <SampleDot
                      key={i}
                      state={i < samples.length ? 'done' : i === samples.length && status === 'SAMPLING' ? 'active' : 'idle'}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Idle / Loading states */}
            {!isScanning && status !== 'SUCCESS' && status !== 'ERROR' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-12 text-center gap-4">
                <div className="w-20 h-20 bg-slate-800 rounded-2xl flex items-center justify-center">
                  {status === 'LOADING'
                    ? <Loader2 className="w-10 h-10 opacity-40 animate-spin" />
                    : <Camera className="w-10 h-10 opacity-20" />}
                </div>
                <p className="text-base font-medium">
                  {status === 'LOADING'
                    ? 'Loading biometric models — please wait...'
                    : selectedUser
                      ? `Ready to enroll ${selectedUser.name}`
                      : 'Select an employee from the roster to begin.'}
                </p>
              </div>
            )}

            {/* Success overlay */}
            <AnimatePresence>
              {status === 'SUCCESS' && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-center p-8 gap-4"
                >
                  <motion.div
                    initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }}
                    className="w-20 h-20 bg-green-500/20 border border-green-500/30 rounded-full flex items-center justify-center"
                  >
                    <ShieldCheck className="w-10 h-10 text-green-400" />
                  </motion.div>
                  <h3 className="text-2xl font-bold text-white">Enrollment Complete</h3>
                  <p className="text-slate-400 text-sm">
                    {selectedUser?.name}'s biometric descriptor averaged from {TOTAL_SAMPLES} samples and saved.
                  </p>
                  <p className="text-[11px] text-slate-600 font-mono uppercase tracking-widest">
                    AES-256 encrypted at rest
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error overlay */}
            <AnimatePresence>
              {status === 'ERROR' && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-center p-8 gap-4"
                >
                  <XCircle className="w-12 h-12 text-red-400" />
                  <p className="text-white font-bold">Enrollment Failed</p>
                  <p className="text-red-400 text-sm font-mono">{errMsg}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Action controls */}
          <div className="flex gap-3">
            {(status === 'IDLE' || status === 'ERROR') && (
              <button
                disabled={!selectedUser || status === 'LOADING'}
                onClick={startEnrollment}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-blue-500/20 transition-all"
              >
                <Camera className="w-5 h-5" />
                {status === 'ERROR' ? 'Retry Enrollment' : 'Initialize Scanner'}
              </button>
            )}

            {status === 'LOADING' && (
              <button disabled className="flex-1 py-4 bg-slate-100 text-slate-400 font-bold rounded-2xl flex items-center justify-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin" />
                Loading AI Models...
              </button>
            )}

            {isScanning && (
              <>
                <button
                  onClick={captureSample}
                  disabled={status === 'SAMPLING' || status === 'SAVING'}
                  className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-blue-500/20 transition-all"
                >
                  {status === 'SAMPLING' || status === 'SAVING'
                    ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                    : <><UserPlus className="w-5 h-5" /> Capture Sample {sampleStep + 1}/{TOTAL_SAMPLES}</>}
                </button>
                <button
                  onClick={reset}
                  className="px-5 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all"
                  title="Cancel enrollment"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </>
            )}

            {status === 'SUCCESS' && (
              <button
                onClick={() => { reset(); setSelectedUser(null); setSearch(''); }}
                className="flex-1 py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl flex items-center justify-center gap-3 transition-all"
              >
                <RefreshCw className="w-5 h-5" />
                Enroll Another Employee
              </button>
            )}
          </div>

          {/* Guidance tips */}
          {isScanning && (
            <motion.div
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-3 gap-3 text-center"
            >
              {[
                { icon: '💡', tip: 'Good lighting on your face' },
                { icon: '👤', tip: 'Centre face in the oval' },
                { icon: '📸', tip: `Capture ${TOTAL_SAMPLES} samples` },
              ].map(({ icon, tip }) => (
                <div key={tip} className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <p className="text-xl mb-1">{icon}</p>
                  <p className="text-[11px] text-slate-500 font-medium">{tip}</p>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Security note ── */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-800 p-8 rounded-2xl text-white relative overflow-hidden">
        <div className="relative z-10">
          <h3 className="text-lg font-bold mb-2">Security Architecture</h3>
          <p className="text-blue-200 text-sm max-w-2xl leading-relaxed">
            Facial descriptors are 128-float vectors computed client-side via face-api.js. This system averages <strong>{TOTAL_SAMPLES} independent samples</strong> for improved accuracy before transmission. The server encrypts descriptors with <strong>AES-256-CBC</strong> before persistence — raw vectors are never stored at rest.
          </p>
        </div>
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <ShieldCheck className="w-32 h-32" />
        </div>
      </div>
    </div>
  );
};
