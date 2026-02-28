import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import OperatorDashboard from './pages/OperatorDashboard';
import ManagementDashboard from './pages/ManagementDashboard';
import { fetchSchedule, fetchHighRisk, fetchHealth, exportCSV } from './api';
import { runScheduler } from './scheduler';
import './index.css';

import MACHINES_RAW from './data/machines_data';
import JOBS_RAW from './data/jobs_data';
import PREDS_RAW from './data/predictions_data';

const NAV = [
  { path: '/',           icon: '🖥️',  label: 'Operator View' },
  { path: '/management', icon: '📊',  label: 'Management View' },
];

export default function App() {
  const [weights, setWeights]             = useState({ w1: 0.5, w2: 0.3, w3: 0.2 });
  const [schedule, setSchedule]           = useState([]);
  const [deferred, setDeferred]           = useState([]);
  const [metrics,  setMetrics]            = useState({});
  const [highRisk, setHighRisk]           = useState([]);
  const [loading,  setLoading]            = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [lastUpdated, setLastUpdated]     = useState(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    fetchHealth()
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));
  }, []);

  const loadData = useCallback(async (w) => {
    setLoading(true);
    try {
      const [res, hr] = await Promise.all([fetchSchedule(w), fetchHighRisk(0.5)]);
      setSchedule(res.schedule || []);
      setDeferred(res.deferred || []);
      setMetrics(res.metrics   || {});
      setHighRisk(hr);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
      const res = runScheduler(JOBS_RAW, MACHINES_RAW, PREDS_RAW, w);
      setSchedule(res.schedule || []);
      setDeferred(res.deferred || []);
      setMetrics(res.metrics   || {});
      setHighRisk(PREDS_RAW.filter(p => p.Failure_Prob > 0.5));
    }
    setLoading(false);
    setLastUpdated(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => loadData(weights), 350);
    return () => clearTimeout(debounceRef.current);
  }, [weights, loadData]);

  const handleExport = () => exportCSV(weights).catch(() => alert('Export unavailable in offline mode'));
  const sharedProps  = { weights, setWeights, schedule, deferred, metrics, highRisk, loading, backendOnline, onRefresh: () => loadData(weights), onExport: handleExport, onUpload: () => loadData(weights), lastUpdated };

  return (
    <Router>
      <div className="flex min-h-screen" style={{ background: 'var(--bg-app)' }}>

        {/* ── Sidebar ──────────────────────────────────────────────────── */}
        <aside className="sidebar-bg w-60 flex-shrink-0 flex flex-col sticky top-0 h-screen">

          {/* Logo */}
          <div className="px-5 py-5 border-b" style={{ borderColor: 'rgba(37,99,235,0.12)' }}>
            <div className="flex items-center gap-3">
              <div style={{ background: 'linear-gradient(135deg, #1d4ed8, #0891b2)', boxShadow: '0 0 20px rgba(29,78,216,0.35)' }}
                   className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                M
              </div>
              <div>
                <p className="text-sm font-bold tracking-wide" style={{ color: '#e2eeff' }}>MECON</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Phase 5 · AI Scheduling</p>
              </div>
            </div>
          </div>

          {/* Version strip */}
          <div className="px-5 py-2.5 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(37,99,235,0.04)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>Dashboards</span>
              <span className="text-xs px-2 py-0.5 rounded font-mono" style={{ background: 'rgba(37,99,235,0.15)', color: '#93c5fd' }}>v5.0</span>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-3 space-y-0.5">
            {NAV.map(({ path, icon, label }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <span className="text-base">{icon}</span>
                <span>{label}</span>
              </NavLink>
            ))}

            {/* Divider */}
            <div className="section-divider my-3" />

            {/* Quick info block */}
            <div className="px-1 py-2 space-y-2.5">
              {[
                { label: 'Total Jobs',  val: schedule.length + deferred.length, color: 'var(--text-primary)' },
                { label: 'Scheduled',   val: schedule.length,                   color: '#4ade80' },
                { label: 'Deferred',    val: deferred.length,                   color: '#fbbf24' },
              ].map(({ label, val, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span className="text-xs font-bold font-mono" style={{ color }}>{val}</span>
                </div>
              ))}
            </div>
          </nav>

          {/* Footer */}
          <div className="px-3 pb-4 pt-2 space-y-2.5 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
            {/* Status */}
            <div className="glass px-3 py-2.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Backend</span>
                <span className="flex items-center gap-1.5 text-xs font-medium" style={{ color: backendOnline ? '#4ade80' : '#fbbf24' }}>
                  <span className={backendOnline ? 'status-dot-live' : 'status-dot-offline'} style={{ display:'inline-block' }} />
                  {backendOnline ? 'Live' : 'Offline'}
                </span>
              </div>
              {lastUpdated && (
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Updated</span>
                  <span className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>{lastUpdated}</span>
                </div>
              )}
            </div>

            {/* Export */}
            <button
              onClick={handleExport}
              className="w-full py-2 px-3 rounded-xl text-xs font-semibold transition-all"
              style={{ background: 'rgba(249,115,22,0.1)', color: '#fb923c', border: '1px solid rgba(249,115,22,0.25)' }}
              onMouseEnter={e => { e.target.style.background = 'rgba(249,115,22,0.2)'; }}
              onMouseLeave={e => { e.target.style.background = 'rgba(249,115,22,0.1)'; }}
            >
              ⬇️ Export Report
            </button>
          </div>
        </aside>

        {/* ── Main ─────────────────────────────────────────────────────── */}
        <main className="flex-1 overflow-auto">
          <Routes>
            <Route path="/"           element={<OperatorDashboard   {...sharedProps} />} />
            <Route path="/management" element={<ManagementDashboard {...sharedProps} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
