import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, MapPin, Save, RotateCcw, ShieldCheck } from 'lucide-react';
import { api } from '../../../services/api.js';
import { useNotifications } from '../../../context/NotificationContext.jsx';

export const AdminSettings = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useNotifications();
  const [formData, setFormData] = useState({
    lat: '',
    lng: '',
    radiusKm: '',
    systemName: ''
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await api.get('/settings');
      if (data && data.officeLocation) {
        setSettings(data);
        setFormData({
          lat: data.officeLocation.lat,
          lng: data.officeLocation.lng,
          radiusKm: data.officeLocation.radiusKm,
          systemName: data.systemName || 'Debre Tabor HRM',
          kioskStartTime: data.kioskStartTime || '00:00',
          kioskEndTime: data.kioskEndTime || '23:59'
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/settings', {
        officeLocation: {
          lat: parseFloat(formData.lat),
          lng: parseFloat(formData.lng),
          radiusKm: parseFloat(formData.radiusKm)
        },
        systemName: formData.systemName,
        kioskStartTime: formData.kioskStartTime,
        kioskEndTime: formData.kioskEndTime
      });
      showToast('System configuration updated successfully!', 'success');
      fetchSettings();
    } catch (err) {
      showToast('Failed to update settings: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading system configuration...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">System Settings</h2>
          <p className="text-slate-500">Manage global configurations, office geofencing, and system identity.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <MapPin className="text-blue-600 w-5 h-5" />
              <h3 className="font-bold text-slate-800">Office Location & Geofencing</h3>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-tight">Latitude</label>
                  <input 
                    type="number" 
                    step="0.000001"
                    value={formData.lat}
                    onChange={(e) => setFormData({...formData, lat: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-tight">Longitude</label>
                  <input 
                    type="number" 
                    step="0.000001"
                    value={formData.lng}
                    onChange={(e) => setFormData({...formData, lng: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 uppercase tracking-tight">Geofence Radius (Kilometers)</label>
                <div className="flex items-center gap-4">
                  <input 
                    type="number" 
                    step="0.001"
                    value={formData.radiusKm}
                    onChange={(e) => setFormData({...formData, radiusKm: e.target.value})}
                    className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono"
                    required
                  />
                  <span className="text-slate-400 font-medium">{(formData.radiusKm * 1000).toFixed(0)} meters</span>
                </div>
                <p className="text-xs text-slate-400">Attendance will only be allowed when the employee is within this radius of the office coordinates.</p>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-tight">Kiosk Start Time</label>
                  <input 
                    type="time" 
                    value={formData.kioskStartTime}
                    onChange={(e) => setFormData({...formData, kioskStartTime: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-tight">Kiosk End Time</label>
                  <input 
                    type="time" 
                    value={formData.kioskEndTime}
                    onChange={(e) => setFormData({...formData, kioskEndTime: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <label className="text-sm font-bold text-slate-700 uppercase tracking-tight">System Display Name</label>
                <input 
                  type="text" 
                  value={formData.systemName}
                  onChange={(e) => setFormData({...formData, systemName: e.target.value})}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <button 
                type="button"
                onClick={fetchSettings}
                className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-700 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Changes
              </button>
              <button 
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
              >
                {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                Save Configuration
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="text-green-400 w-5 h-5" />
                <h4 className="font-bold text-sm uppercase tracking-widest text-slate-400">Security Protocol</h4>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-4">
                Office coordinates are used for high-precision GPS verification. Any changes here will immediately affect the <strong>Attendance Kiosk</strong> geofence checks for all employees.
              </p>
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-2">
                <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Active Geofence</p>
                <div className="text-xs font-mono text-slate-400">
                  {settings?.officeLocation ? `${settings.officeLocation.lat}, ${settings.officeLocation.lng}` : 'Not configured'}
                </div>
              </div>
            </div>
            <div className="absolute top-0 right-0 p-6 opacity-10">
               <MapPin className="w-24 h-24" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
