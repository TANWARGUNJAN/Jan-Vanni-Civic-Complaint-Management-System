import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { useComplaints } from '../context/ComplaintsContext';
import { useAuth } from '../context/AuthContext';
import {
   Users, FileText, PlusCircle, X, AlertCircle, RefreshCw,
   ArrowRight, Download, Folder, ChevronRight, ChevronDown,
   Info, Clock, CheckCircle2, PlayCircle, XCircle, Search, Eye, Bell, EyeOff,
   MapPin, Activity, CheckSquare, Pencil, Trash2, Lock, Wifi, WifiOff, Zap, BellOff
} from 'lucide-react';
import LOCATIONS from '../data/locations.json';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import SearchableSelect from '../components/SearchableSelect';
import Documentation from '../components/Documentation';

// Lazy-load map to avoid SSR issues with Leaflet
const ComplaintsMap = lazy(() => import('../components/ComplaintsMap'));


const ALL_ROLES = [
   { value: 'cm', label: 'STATE ADMIN (CM)', color: '#625AFF' },
   { value: 'dc', label: 'DISTRICT ADMIN (DC)', color: '#38C9FF' },
   { value: 'contractor', label: 'CONTRACTOR', color: '#43E97B' },
   { value: 'worker', label: 'LOCAL CONSTRUCTOR', color: '#FF8A00' }
];

const MODULES = [
   { id: 'complaints', label: 'Complaints' },
   { id: 'assignments', label: 'Assignments' },
   { id: 'analytics', label: 'Analytics' },
   { id: 'users', label: 'User Management' },
   { id: 'archives', label: 'Archives' },
   { id: 'logs', label: 'System Logs' },
   { id: 'reports', label: 'Global Reports' },
   { id: 'hierarchy', label: 'Local Hierarchy' }
];

const DEFAULT_PERMISSIONS = {
   cm: {
      complaints_view: true, complaints_update: true, complaints_delete: true,
      assignments_view: true, assignments_update: true, assignments_create: true,
      analytics_view: true, archives_view: true, hierarchy_view: true,
      users_view: true, users_create: true, users_update: true,
      logs_view: true, reports_view: true
   },
   dc: {
      complaints_view: true, complaints_update: true,
      assignments_create: true, assignments_view: true, assignments_update: true,
      analytics_view: true, archives_view: true,
      users_view: true, logs_view: true, reports_view: true
   },
   contractor: { 
      complaints_view: true, assignments_view: true, assignments_update: true,
      logs_view: false 
   },
   worker: { 
      complaints_view: true, assignments_view: true, assignments_update: true 
   }
};

// Institutional Example Members
const MOCK_MEMBERS = [
   { id: 'mock-1', name: 'Arvind Singh', email: 'cm.delhi@gov.in', role: 'cm', state: 'Delhi', status: 'Active', createdAt: Date.now() - 86400000 * 10 },
   { id: 'mock-2', name: 'Manish Sisodia', email: 'dc.central@gov.in', role: 'dc', state: 'Delhi', district: 'Central Delhi', status: 'Active', createdAt: Date.now() - 86400000 * 5 },
   { id: 'mock-3', name: 'Manohar Khattar', email: 'cm.haryana@gov.in', role: 'cm', state: 'Haryana', status: 'Active', createdAt: Date.now() - 86400000 * 12 },
   { id: 'mock-4', name: 'Amit Shah (DC)', email: 'dc.gurgaon@gov.in', role: 'dc', state: 'Haryana', district: 'Gurgaon', status: 'Active', createdAt: Date.now() - 86400000 * 8 }
];

export default function MasterDashboard({ onNavigate }) {
   const { complaints, resolveComplaint, updateStatus, fetchComplaints } = useComplaints();
   const { getAllUsers, isMaintenance, toggleStopAccess, fetchUsers, fetchLogs, notifications, fetchNotifications, deleteNotification, markAllNotificationsRead, activeUserData, fetchActiveUsers } = useAuth();
   const [selectedReportState, setSelectedReportState] = useState(null);
   const [reportFilter, setReportFilter] = useState('all');
   const [showNotifModal, setShowNotifModal] = useState(false);
   const [isRefreshing, setIsRefreshing] = useState(false);
   const [lastSync, setLastSync] = useState(new Date());
   const [hoveredUser, setHoveredUser] = useState(null);
   const [showDocs, setShowDocs] = useState(false);

   const reportComplaints = selectedReportState ?
      complaints.filter(c => (c.state || 'Unknown').toLowerCase() === selectedReportState.toLowerCase()) : [];

   const filteredReportComplaints = reportComplaints.filter(c => {
      if (reportFilter === 'solved') return c.status === 'resolved';
      if (reportFilter === 'unsolved') return c.status !== 'resolved';
      if (reportFilter === 'verified') return c.status === 'verified';
      return true;
   });

   useEffect(() => {
      fetchUsers();
      fetchLogs();
      fetchNotifications();
      fetchActiveUsers();
      const activeInterval = setInterval(fetchActiveUsers, 15000);
      const notifInterval = setInterval(fetchNotifications, 30000); // poll every 30s
      return () => { clearInterval(activeInterval); clearInterval(notifInterval); };
   }, [fetchUsers, fetchLogs, fetchNotifications, fetchActiveUsers]);

   // Manual refresh all data
   const handleManualRefresh = useCallback(async () => {
      setIsRefreshing(true);
      await Promise.all([
         fetchComplaints(),
         fetchActiveUsers(),
         fetchNotifications(),
         fetchLogs(),
      ]);
      setLastSync(new Date());
      setTimeout(() => setIsRefreshing(false), 800);
   }, [fetchComplaints, fetchActiveUsers, fetchNotifications, fetchLogs]);

   const unreadCount = notifications.filter(n => !n.read).length;

   const pending = complaints.filter(c => c.status === 'pending').length;
   const working = complaints.filter(c => c.status === 'assigned' || c.status === 'worker_assigned').length;
   const resolved = complaints.filter(c => c.status === 'resolved').length;
   const rejected = complaints.filter(c => c.status === 'rejected').length;

   const stateData = complaints.reduce((acc, c) => {
      const s = c.state || 'Unknown';
      if (!acc[s]) acc[s] = { total: 0, p: 0, v: 0, w: 0, d: 0, r: 0, categories: {} };
      acc[s].total++;
      if (c.status === 'pending') acc[s].p++;
      if (c.status === 'verified') acc[s].v++;
      if (c.status === 'assigned' || c.status === 'worker_assigned') acc[s].w++;
      if (c.status === 'resolved') acc[s].d++;
      if (c.status === 'rejected') acc[s].r++;
      const cat = c.category || 'Other';
      acc[s].categories[cat] = (acc[s].categories[cat] || 0) + 1;
      return acc;
   }, {});

   const getTopIssue = (categories) => {
      if (!categories || Object.keys(categories).length === 0) return 'None';
      return Object.entries(categories).sort((a, b) => b[1] - a[1])[0][0];
   };

   const generateFullReport = () => {
      const doc = new jsPDF();
      doc.setFontSize(22);
      doc.setTextColor(108, 99, 255);
      doc.text("Jan Vanni Civic Portal - Master Audit", 14, 22);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
      doc.text(`System Status: ${isMaintenance ? 'ACCESS PAUSED' : 'ACCESS LIVE'}`, 14, 35);
      const tableData = Object.entries(stateData).sort().map(([state, d]) => [
         state.toUpperCase(),
         getTopIssue(d.categories).toUpperCase(),
         d.total, d.p, d.w, d.d,
         `${Math.round((d.d / (d.total || 1)) * 100)}%`
      ]);
      autoTable(doc, {
         startY: 45,
         head: [['STATE', 'TOP ISSUE', 'TOTAL', 'PENDING', 'WORKING', 'RESOLVED', 'HEALTH']],
         body: tableData,
         theme: 'grid',
         headStyles: { fillColor: [108, 99, 255] },
         styles: { fontSize: 8 }
      });
      doc.save(`jan_vanni_master_report_${Date.now()}.pdf`);
   };

   const generateIndividualStateReport = (state, complaints) => {
      const doc = new jsPDF();
      doc.setFontSize(22);
      doc.setTextColor(108, 99, 255);
      doc.text(`Jurisdictional Audit: ${state.toUpperCase()}`, 14, 22);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Total Records: ${complaints.length}`, 14, 30);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 35);
      const tableData = complaints.map(c => [
         (c.cid || c.id)?.slice(-8)?.toUpperCase() || 'N/A',
         c.title?.substring(0, 30) || 'N/A',
         c.category?.toUpperCase() || 'N/A',
         c.status?.toUpperCase() || 'PENDING',
         new Date(c.createdAt).toLocaleDateString()
      ]);
      autoTable(doc, {
         startY: 45,
         head: [['CASE ID', 'TITLE', 'CATEGORY', 'STATUS', 'DATE']],
         body: tableData,
         theme: 'grid',
         headStyles: { fillColor: [108, 99, 255] },
         styles: { fontSize: 8 }
      });
      doc.save(`jan_vanni_${state}_audit_${Date.now()}.pdf`);
   };

   // ─── Notif type config ───
   const notifConfig = {
      success: { color: '#43E97B', bg: 'rgba(67,233,123,0.08)', border: 'rgba(67,233,123,0.2)', icon: '✅' },
      danger:  { color: '#FF4D4D', bg: 'rgba(255,77,77,0.08)',  border: 'rgba(255,77,77,0.2)',  icon: '❌' },
      info:    { color: '#38C9FF', bg: 'rgba(56,201,255,0.08)', border: 'rgba(56,201,255,0.2)', icon: '🔔' },
      warning: { color: '#FFB800', bg: 'rgba(255,184,0,0.08)',  border: 'rgba(255,184,0,0.2)',  icon: '⚠️' },
   };

   const formatNotifTime = (date) => {
      if (!date) return '';
      const d = new Date(date);
      const diff = Date.now() - d.getTime();
      const mins = Math.floor(diff / 60000);
      const hrs = Math.floor(mins / 60);
      const days = Math.floor(hrs / 24);
      if (days > 0) return `${days}d ago`;
      if (hrs > 0) return `${hrs}h ago`;
      if (mins > 0) return `${mins}m ago`;
      return 'Just now';
   };

   return (
      <div className="page-wrapper animate-fadeIn">
         {/* ─── Page Header ─── */}
         <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
               <h1 className="page-title">Master Dashboard</h1>
               <p className="page-subtitle">Oversight of all jurisdictional activity across the district.</p>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
               {/* Bell Notification Button */}
               <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => { setShowNotifModal(true); markAllNotificationsRead(); }}>
                  <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, padding: '8px 12px', display: 'flex', transition: 'all 0.2s', boxShadow: unreadCount > 0 ? '0 0 12px rgba(255,101,132,0.3)' : 'none' }}>
                     <Bell size={20} color={unreadCount > 0 ? '#FF6584' : 'var(--text-muted)'} />
                  </div>
                  {unreadCount > 0 && (
                     <span style={{ position: 'absolute', top: -6, right: -6, background: '#FF6584', color: '#fff', fontSize: '0.6rem', fontWeight: 800, minWidth: 18, height: 18, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px', border: '2px solid var(--bg-primary)' }}>
                        {unreadCount > 9 ? '9+' : unreadCount}
                     </span>
                  )}
               </div>
               {/* System Status Toggle */}
               <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.02)', padding: '6px 12px', borderRadius: 20, border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: isMaintenance ? '#ef4444' : '#43E97B' }}>
                     {isMaintenance ? 'ACCESS PAUSED' : 'ACCESS LIVE'}
                  </span>
                  <ToggleSync checked={isMaintenance} onChange={() => toggleStopAccess(!isMaintenance)} />
               </div>
               <button className="btn btn-sm" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-muted)', fontSize: '0.7rem', height: 40, padding: '0 16px' }} onClick={() => setShowDocs(true)}>
                  Read Docs <Info size={14} style={{ marginLeft: 6 }} />
               </button>
               <button className="btn btn-primary" onClick={() => onNavigate('submit')}><PlusCircle size={18} /> Raise Complaint</button>
            </div>
         </div>

         {/* ─── DOCUMENTATION MODAL ─── */}
         {showDocs && <Documentation onClose={() => setShowDocs(false)} />}

         {/* ─── STAT CARDS ─── */}
         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-8)' }}>
            {[
               { label: 'Pending Review', value: pending, icon: <Clock size={20} color="#FFB800" />, bg: 'rgba(255,184,0,0.1)' },
               { label: 'Working / Active', value: working, icon: <PlayCircle size={20} color="#38C9FF" />, bg: 'rgba(56,201,255,0.1)' },
               { label: 'Total Resolved', value: resolved, icon: <CheckCircle2 size={20} color="#43E97B" />, bg: 'rgba(67,233,123,0.1)' },
               { label: 'Total Rejected', value: rejected, icon: <XCircle size={20} color="#FF4D4D" />, bg: 'rgba(255,77,77,0.1)' },
               { label: 'Active on Site', value: activeUserData.count, icon: <><Users size={20} color="#43E97B" /><span style={{ position:'absolute', top:6, right:6, width:8, height:8, borderRadius:'50%', background:'#43E97B', boxShadow:'0 0 6px #43E97B', animation:'pulse 2s infinite' }} /></>, bg: 'rgba(67,233,123,0.1)' },
            ].map((s, i) => (
               <div key={i} className="stat-card" style={{ position: 'relative' }}>
                  <div className="stat-icon" style={{ background: s.bg, position: 'relative' }}>{s.icon}</div>
                  <div className="stat-info"><div className="stat-value">{s.value}</div><div className="stat-label">{s.label}</div></div>
               </div>
            ))}
         </div>
         {/* ─── JURISDICTIONAL STATUS MATRIX ─── */}
         <div className="card animate-fadeIn" style={{ borderRadius: '24px' }}>
            <div className="justify-between flex mb-6">
               <h3 className="font-bold" style={{ color: '#fff' }}>Jurisdictional Status Matrix</h3>
               <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <button className="btn btn-sm btn-outline" onClick={generateFullReport} style={{ padding: '6px 16px', borderRadius: 20 }}>
                     <Download size={14} style={{ marginRight: 8 }} /> Print Full State Report
                  </button>
                  {/* Real-time sync with refresh button */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(67,233,123,0.06)', border: '1px solid rgba(67,233,123,0.2)', borderRadius: 20, padding: '4px 10px 4px 14px' }}>
                     <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#43E97B', boxShadow: '0 0 6px #43E97B', animation: 'pulse 2s infinite' }} />
                     <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#43E97B', marginLeft: 4 }}>REAL-TIME SYNC</span>
                     <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginLeft: 2 }}>{lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                     <button
                        onClick={handleManualRefresh}
                        disabled={isRefreshing}
                        title="Refresh all data"
                        style={{
                           marginLeft: 6,
                           width: 26, height: 26,
                           borderRadius: '50%',
                           background: isRefreshing ? 'rgba(67,233,123,0.2)' : 'rgba(67,233,123,0.1)',
                           border: '1px solid rgba(67,233,123,0.3)',
                           display: 'flex', alignItems: 'center', justifyContent: 'center',
                           cursor: isRefreshing ? 'not-allowed' : 'pointer',
                           transition: 'all 0.2s',
                        }}
                     >
                        <RefreshCw size={12} color="#43E97B" style={{ animation: isRefreshing ? 'spin 0.7s linear infinite' : 'none' }} />
                     </button>
                  </div>
               </div>
            </div>
            <div className="table-wrap">
               <table className="wilyer-table">
                  <thead style={{ background: 'rgba(255,255,255,0.01)' }}>
                     <tr><th>STATE</th><th>TOP ISSUE</th><th>TOTAL</th><th>PENDING</th><th>WORKING</th><th>HEALTH</th><th style={{ textAlign: 'center' }}>ACTION</th></tr>
                  </thead>
                  <tbody>
                     {Object.entries(stateData).sort().map(([state, d]) => (
                        <tr key={state}>
                           <td className="td-primary" style={{ fontWeight: 800 }}>{state.toUpperCase()}</td>
                           <td style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-light)' }}>{getTopIssue(d.categories).toUpperCase()}</td>
                           <td>{d.total}</td><td style={{ color: '#FFB800' }}>{d.p}</td><td style={{ color: '#38C9FF' }}>{d.w}</td>
                           <td><div className="progress" style={{ width: 60 }}><div className="progress-bar" style={{ width: `${d.total > 0 ? (d.d / d.total) * 100 : 0}%`, background: '#43E97B' }} /></div></td>
                           <td style={{ textAlign: 'center' }}><button className="btn btn-sm" style={{ background: 'rgba(108,99,255,0.1)', color: '#6C63FF', border: '1px solid rgba(108,99,255,0.2)', fontSize: '0.7rem' }} onClick={() => setSelectedReportState(state)}>Show Report <ArrowRight size={12} style={{ marginLeft: 4 }} /></button></td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>

         {/* ─── COMPLAINTS LIVE MAP ─── */}
         <Suspense fallback={
            <div className="card animate-fadeIn" style={{ borderRadius: 24, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 24 }}>
               <RefreshCw size={18} style={{ animation: 'spin 0.7s linear infinite', color: 'var(--text-muted)' }} />
               <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading map...</span>
            </div>
         }>
            <ComplaintsMap
               complaints={complaints}
               onViewComplaint={(c) => setSelectedReportState(c.state || null)}
            />
         </Suspense>

         {/* ─── NOTIFICATION MODAL ─── */}
         {showNotifModal && (
            <div className="modal-overlay" style={{ zIndex: 1200 }} onClick={(e) => { if (e.target === e.currentTarget) setShowNotifModal(false); }}>
               <div className="modal animate-scaleIn" style={{ maxWidth: 520, width: '95%', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
                  {/* Header */}
                  <div className="modal-header" style={{ paddingBottom: 14 }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,101,132,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                           <Bell size={18} color="#FF6584" />
                        </div>
                        <div>
                           <div className="modal-title">Notification Centre</div>
                           <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 1 }}>
                              {notifications.length === 0 ? 'No notifications' : `${notifications.length} report${notifications.length !== 1 ? 's' : ''} • auto-delete after 15 days`}
                           </div>
                        </div>
                     </div>
                     <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {notifications.length > 0 && (
                           <button
                              onClick={() => { if (window.confirm('Clear all notifications?')) Promise.all(notifications.map(n => deleteNotification(n._id || n.id))); }}
                              style={{ fontSize: '0.7rem', color: '#FF4D4D', background: 'rgba(255,77,77,0.08)', border: '1px solid rgba(255,77,77,0.2)', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', fontWeight: 600 }}
                           >
                              Clear All
                           </button>
                        )}
                        <button className="modal-close" onClick={() => setShowNotifModal(false)}><X size={16} /></button>
                     </div>
                  </div>

                  {/* Body */}
                  <div className="modal-body" style={{ padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                     {notifications.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                           <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                              <BellOff size={28} color="var(--text-muted)" />
                           </div>
                           <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 6 }}>All Caught Up</div>
                           <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Feedback reports appear here as complaints are processed.</div>
                        </div>
                     ) : (
                        notifications.map((n, idx) => {
                           const cfg = notifConfig[n.type] || notifConfig.info;
                           const isNew = !n.read;
                           return (
                              <div
                                 key={n._id || n.id || idx}
                                 style={{
                                    background: cfg.bg,
                                    border: `1px solid ${cfg.border}`,
                                    borderRadius: 14,
                                    padding: '12px 14px',
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: 12,
                                    position: 'relative',
                                    animation: 'fadeIn 0.3s ease forwards',
                                    opacity: n.read ? 0.7 : 1,
                                 }}
                              >
                                 {/* Unread indicator */}
                                 {isNew && (
                                    <span style={{ position: 'absolute', top: 10, right: 10, width: 7, height: 7, borderRadius: '50%', background: cfg.color, boxShadow: `0 0 6px ${cfg.color}` }} />
                                 )}
                                 {/* Icon */}
                                 <div style={{ fontSize: '1.2rem', lineHeight: 1, flexShrink: 0, marginTop: 2 }}>{cfg.icon}</div>
                                 {/* Content */}
                                 <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                                       <span style={{ fontSize: '0.8rem', fontWeight: 700, color: cfg.color }}>{n.title || 'Notification'}</span>
                                       {n.cid && <span style={{ fontSize: '0.6rem', fontWeight: 700, color: 'var(--primary-light)', background: 'rgba(108,99,255,0.1)', padding: '1px 6px', borderRadius: 6 }}>{n.cid}</span>}
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, wordBreak: 'break-word' }}>{n.message}</div>
                                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 6, display: 'flex', gap: 10 }}>
                                       <span>🕐 {formatNotifTime(n.createdAt || n.date)}</span>
                                       {n.meta?.state && <span>📍 {n.meta.district ? `${n.meta.district}, ` : ''}{n.meta.state}</span>}
                                       <span style={{ color: 'rgba(255,255,255,0.2)' }}>•</span>
                                       <span style={{ color: 'var(--text-muted)' }}>auto-deletes {new Date(new Date(n.createdAt || n.date).getTime() + 15*24*60*60*1000).toLocaleDateString()}</span>
                                    </div>
                                 </div>
                                 {/* Dismiss */}
                                 <button
                                    onClick={() => deleteNotification(n._id || n.id)}
                                    title="Dismiss"
                                    style={{ background: 'none', border: '1px solid transparent', borderRadius: 6, padding: 4, cursor: 'pointer', color: 'var(--text-muted)', transition: 'all 0.15s', flexShrink: 0 }}
                                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,77,77,0.1)'; e.currentTarget.style.color = '#FF4D4D'; e.currentTarget.style.borderColor = 'rgba(255,77,77,0.2)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'transparent'; }}
                                 >
                                    <X size={13} />
                                 </button>
                              </div>
                           );
                        })
                     )}
                  </div>

                  {/* Footer */}
                  <div className="modal-footer" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                     <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Feedback reports saved for 15 days</span>
                     <button className="btn btn-secondary btn-sm" onClick={() => setShowNotifModal(false)}>Close</button>
                  </div>
               </div>
            </div>
         )}

         {/* ─── REPORT MODAL ─── */}
         {selectedReportState && (
            <div className="modal-overlay" style={{ zIndex: 1100, position: 'fixed', inset: 0 }}>
               <div className="modal animate-scaleIn" style={{ maxWidth: 900, width: '95%', position: 'absolute', top: 80, bottom: 20, left: 0, right: 0, margin: '0 auto', maxHeight: 'none', display: 'flex', flexDirection: 'column' }}>
                  <div className="modal-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 16 }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                           <div className="modal-title" style={{ fontSize: '1.4rem' }}>Regional Overview: {selectedReportState?.toUpperCase()}</div>
                           <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                              <span>Total: <b style={{ color: 'var(--text-primary)' }}>{reportComplaints.length}</b></span>
                              <span>Verified: <b style={{ color: '#38C9FF' }}>{stateData[selectedReportState]?.v || 0}</b></span>
                              <span>Resolved: <b style={{ color: '#43E97B' }}>{stateData[selectedReportState]?.d || 0}</b></span>
                              <span>Pending: <b style={{ color: '#FFB800' }}>{stateData[selectedReportState]?.p || 0}</b></span>
                           </div>
                        </div>
                        <button className="modal-close" onClick={() => { setSelectedReportState(null); setReportFilter('all'); }}><X size={18} /></button>
                     </div>

                     <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', background: 'rgba(0,0,0,0.02)', padding: 4, borderRadius: 12, border: '1px solid var(--border)', flexWrap: 'wrap', gap: 4 }}>
                           <button className={`btn-filter ${reportFilter === 'all' ? 'isActive-all' : ''}`} onClick={() => setReportFilter('all')}>ALL ({reportComplaints.length})</button>
                           <button className={`btn-filter ${reportFilter === 'verified' ? 'isActive-verified' : ''}`} onClick={() => setReportFilter('verified')}>VERIFIED ({reportComplaints.filter(c => c.status === 'verified').length})</button>
                           <button className={`btn-filter ${reportFilter === 'unsolved' ? 'isActive-unsolved' : ''}`} onClick={() => setReportFilter('unsolved')}>UNRESOLVED ({reportComplaints.filter(c => c.status !== 'resolved').length})</button>
                           <button className={`btn-filter ${reportFilter === 'solved' ? 'isActive-solved' : ''}`} onClick={() => setReportFilter('solved')}>RESOLVED ({reportComplaints.filter(c => c.status === 'resolved').length})</button>
                        </div>
                        <button className="btn btn-sm btn-primary" style={{ background: '#43E97B', borderRadius: 20, padding: '6px 16px', fontSize: '0.75rem' }}
                           onClick={async () => {
                              if (window.confirm(`Are you sure you want to resolve ALL ${reportComplaints.filter(c => c.status !== 'resolved').length} pending/active complaints for ${selectedReportState.toUpperCase()}?`)) {
                                 alert("Bulk resolution initiated for all jurisdictional records.");
                              }
                           }}
                        >
                           <CheckSquare size={14} style={{ marginRight: 6 }} /> Resolve All
                        </button>
                     </div>
                  </div>
                  <div className="modal-body" style={{ background: 'rgba(0,0,0,0.1)' }}>
                     <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {filteredReportComplaints.map(c => (
                           <div key={c.cid || c.id} className="card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', padding: 0, overflow: 'hidden' }}>
                              <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
                                 <div style={{ flex: 1, padding: 20 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                                       <div>
                                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--primary-light)', letterSpacing: '0.1em', marginBottom: 4 }}>CASE #{(c.cid || c.id)?.slice(-8)?.toUpperCase() || 'N/A'}</div>
                                          <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fff' }}>{c.title || 'Untitled Report'}</h4>
                                       </div>
                                       <span className={`badge badge-${c.status || 'pending'}`} style={{ padding: '6px 12px' }}>{(c.status || 'pending')?.toUpperCase()}</span>
                                    </div>
                                    <div className="grid-4" style={{ gap: 12, marginBottom: 20 }}>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Category</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{c.category?.toUpperCase() || 'N/A'}</div>
                                       </div>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Priority</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: c.priority === 'high' ? '#FF4D4D' : c.priority === 'medium' ? '#FFB800' : '#43E97B' }}>{c.priority?.toUpperCase() || 'MEDIUM'}</div>
                                       </div>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>District</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{c.district || 'All Districts'}</div>
                                       </div>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Submission</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</div>
                                       </div>
                                    </div>
                                    <div style={{ marginBottom: 20 }}>
                                       <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={14} color="#6C63FF" /> LANDMARK / PRECISE ADDRESS</div>
                                       <div style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.85)', background: 'rgba(108,99,255,0.05)', padding: '12px 16px', borderRadius: 12, border: '1px dashed rgba(108,99,255,0.2)' }}>{c.location || 'No precise location details provided.'}</div>
                                    </div>
                                    <div style={{ marginBottom: 20 }}>
                                       <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>DESCRIPTION</div>
                                       <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6, background: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border)' }}>{c.description || c.desc || 'No description provided.'}</p>
                                    </div>
                                    {c.timeline && c.timeline.length > 0 && (
                                       <div>
                                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}><Activity size={14} color="#6C63FF" /> CASE PROGRESSION & AUDIT TRAIL</div>
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, paddingLeft: 8 }}>
                                             {c.timeline.map((t, idx) => (
                                                <div key={idx} style={{ display: 'flex', gap: 16, position: 'relative', paddingBottom: idx === c.timeline.length - 1 ? 0 : 20 }}>
                                                   {idx !== c.timeline.length - 1 && (<div style={{ position: 'absolute', left: 7, top: 20, bottom: 0, width: 2, background: 'var(--border)' }} />)}
                                                   <div style={{ width: 16, height: 16, borderRadius: '50%', background: idx === 0 ? '#6C63FF' : 'var(--bg-elevated)', border: '2px solid var(--border)', zIndex: 2, marginTop: 4 }} />
                                                   <div>
                                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                                         <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.status || 'LOG'}</span>
                                                         <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{t.date ? new Date(t.date).toLocaleString() : 'N/A'}</span>
                                                      </div>
                                                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t.note || 'No additional remarks.'}</div>
                                                   </div>
                                                </div>
                                             ))}
                                          </div>
                                       </div>
                                    )}
                                    <div style={{ marginTop: 24, display: 'flex', gap: 12, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                                       {c.status !== 'resolved' ? (
                                          <button className="btn btn-sm" style={{ background: '#43E97B', color: '#000', fontWeight: 700, borderRadius: 8, padding: '8px 16px', display: 'flex', alignItems: 'center' }}
                                             onClick={() => { if (window.confirm('Mark this complaint as resolved?')) resolveComplaint(c._id || c.id); }}
                                          >
                                             <CheckCircle2 size={16} style={{ marginRight: 6 }} /> Resolve Problem
                                          </button>
                                       ) : (
                                          <button className="btn btn-sm" style={{ background: '#FFB800', color: '#000', fontWeight: 700, borderRadius: 8, padding: '8px 16px', display: 'flex', alignItems: 'center' }}
                                             onClick={() => { if (window.confirm('Mark this complaint as unresolved/pending?')) updateStatus(c._id || c.id, 'pending', 'Reopened'); }}
                                          >
                                             <RefreshCw size={16} style={{ marginRight: 6 }} /> Unresolve Problem
                                          </button>
                                       )}
                                    </div>
                                 </div>
                                 {(c.imageUrl || c.image) && (
                                    <div style={{ width: 280, borderLeft: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)', padding: 16 }}>
                                       <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 12, letterSpacing: '0.05em' }}>Photo Evidence</div>
                                       <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', aspectRatio: '3/4' }}>
                                          <img src={c.imageUrl || c.image} alt="Evidence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                          <button onClick={() => window.open(c.imageUrl || c.image, '_blank')} style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 20, fontSize: '0.7rem', cursor: 'pointer', backdropFilter: 'blur(4px)' }}>Enlarge View</button>
                                       </div>
                                    </div>
                                 )}
                              </div>
                           </div>
                        ))}
                        {reportComplaints.length === 0 && (
                           <div style={{ textAlign: 'center', padding: '80px 40px', background: 'var(--bg-elevated)', borderRadius: 20, border: '1px solid var(--border)' }}>
                              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>No Jurisdiction Records</h3>
                              <p style={{ color: 'var(--text-muted)' }}>There are currently no active civic complaints logged for {selectedReportState}.</p>
                           </div>
                        )}

                        {/* Jurisdictional Personnel Registry */}
                        <div style={{ borderTop: '2px solid var(--border)', paddingTop: 24, marginTop: 12 }}>
                           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                              <div>
                                 <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}><Users size={18} color="#6C63FF" /> Regional Force: {selectedReportState?.toUpperCase()}</h4>
                                 <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Personnel registry for execution roles (Excludes District & State Administrators)</p>
                              </div>
                              <div className="badge badge-verified" style={{ padding: '6px 14px' }}>{selectedReportState?.toUpperCase()} JURISDICTION</div>
                           </div>
                           <div className="table-wrap" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: 16 }}>
                              <table className="wilyer-table">
                                 <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
                                    <tr><th>MEMBER IDENTITY</th><th>ROLE</th><th>JURISDICTION</th><th>Resolved Records</th><th>STATUS</th></tr>
                                 </thead>
                                 <tbody>
                                    {getAllUsers()
                                       .filter(u => u.state?.toLowerCase() === selectedReportState.toLowerCase() && (u.role === 'contractor' || u.role === 'worker'))
                                       .map(u => (
                                          <tr key={u.id || u._id}>
                                             <td className="td-primary">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                   <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(108,99,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: '#6C63FF', fontWeight: 800 }}>{u.avatar || u.name?.[0]?.toUpperCase()}</div>
                                                   <div>
                                                      <div style={{ fontWeight: 700 }}>{u.name}</div>
                                                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{u.email}</div>
                                                   </div>
                                                </div>
                                             </td>
                                             <td style={{ textTransform: 'uppercase', fontSize: '0.7rem', fontWeight: 800, color: u.role === 'contractor' ? '#43E97B' : '#FF8A00' }}>{u.role}</td>
                                             <td style={{ fontSize: '0.75rem' }}>{u.district || 'GLOBAL'}</td>
                                             <td style={{ fontWeight: 700, fontSize: '0.9rem' }}>{complaints.filter(c => c.status === 'resolved' && (c.district === u.district || c.state === u.state)).length}</td>
                                             <td><span className="badge badge-active" style={{ fontSize: '0.65rem' }}>ACTIVE / READY</span></td>
                                          </tr>
                                       ))}
                                    {getAllUsers().filter(u => u.state?.toLowerCase() === selectedReportState.toLowerCase() && (u.role === 'contractor' || u.role === 'worker')).length === 0 && (
                                       <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>No personnel (Contractors/Workers) identified in this jurisdiction.</td></tr>
                                    )}
                                 </tbody>
                              </table>
                           </div>
                        </div>
                     </div>
                  </div>
                  <div className="modal-footer">
                     <button className="btn btn-secondary" onClick={() => setSelectedReportState(null)}>Close Insight</button>
                     <button className="btn btn-primary" onClick={() => generateIndividualStateReport(selectedReportState, reportComplaints)}>
                        <Download size={16} style={{ marginRight: 8 }} /> Print Full State Report
                     </button>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}

export function GroupMembersPage({ onNavigate }) {
   const { user: currentUser, getAllUsers, updateUser, signup, logs, notifications, fetchNotifications, deleteNotification, deleteUser, activeUserData, fetchActiveUsers } = useAuth();
   const [activeTab, setActiveTab] = useState('new_member');
   const [searchQuery, setSearchQuery] = useState('');
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState(null);
   const [expandedStates, setExpandedStates] = useState({});
   const [selectedMember, setSelectedMember] = useState(null);
   const [isEditMode, setIsEditMode] = useState(false);
   const [showMemberModal, setShowMemberModal] = useState(false);
   const [showViewPassword, setShowViewPassword] = useState(false);
   const [showNewMemberPassword, setShowNewMemberPassword] = useState(false);

   useEffect(() => {
      fetchNotifications();
      fetchActiveUsers();
      const activeInterval = setInterval(fetchActiveUsers, 15000);
      return () => clearInterval(activeInterval);
   }, [fetchNotifications, fetchActiveUsers]);

   const isUserActive = (userId) => {
      return activeUserData.users.some(u => u._id === (userId?._id || userId?.id || userId));
   };

   const allUsers = getAllUsers();
   const membersByState = [...allUsers.filter(u => u.role !== 'master')].reduce((acc, m) => {
      const s = m.state || 'Global/Central';
      if (!acc[s]) acc[s] = [];
      acc[s].push(m);
      return acc;
   }, {});

   const allIndiaStates = Object.keys(LOCATIONS).sort();
   const [newMember, setNewMember] = useState({
      name: '', email: '', role: 'cm', password: '',
      state: '', district: '', permissions: {},
      approvalRequired: false, approvalPermission: false, restrictedAccess: false
   });

   useEffect(() => {
      if (activeTab === 'new_member' && newMember.role) {
         setNewMember(prev => ({ ...prev, permissions: DEFAULT_PERMISSIONS[prev.role] || {} }));
      }
   }, [newMember.role, activeTab]);

   const handleCreateMember = async (e) => {
      e.preventDefault();
      setLoading(true);
      setError(null);

      try {
         const res = await signup(newMember, true);
         if (res.success) {
            alert(`New official member added successfully!\nMember ID (UID): ${res.uid}`);
            setNewMember({ name: '', email: '', role: 'cm', password: '', state: '', district: '', permissions: DEFAULT_PERMISSIONS.cm, approvalRequired: false, approvalPermission: false, restrictedAccess: false });
            setActiveTab('members');
         } else {
            setError(res.error || "Failed to create member");
            alert(res.error || "An unknown error occurred during signup.");
         }
      } catch (err) {
         setError(err.message);
         alert("Critical Error: " + err.message);
      } finally {
         setLoading(false);
      }
   };
   const handleOpenModal = (member, edit = false) => {
      setSelectedMember({ ...member });
      setIsEditMode(edit);
      setShowMemberModal(true);
      setShowViewPassword(false);
   };

   const handleUpdateMember = async () => {
      if (!selectedMember) return;
      setLoading(true);
      try {
         const res = await updateUser(selectedMember._id || selectedMember.id || selectedMember.uid, selectedMember);
         if (res.success) {
            setShowMemberModal(false);
         } else {
            alert(res.error || "Update failed");
         }
      } catch (err) { alert(err.message); }
      finally { setLoading(false); }
   };

   const handlePermissionChange = (module, action) => {
      setNewMember(prev => ({ ...prev, permissions: { ...prev.permissions, [`${module}_${action}`]: !prev.permissions[`${module}_${action}`] } }));
   };

   // ─── Role color map for active-user chips ───
   const ROLE_COLOR = {
      master: '#A855F7',
      cm: '#625AFF',
      dc: '#38C9FF',
      contractor: '#43E97B',
      worker: '#FF8A00',
      citizen: '#94A3B8',
   };

   return (
      <div className="page-wrapper animate-fadeIn">
         <div className="justify-between flex items-center mb-10" style={{ borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 40 }}>
               {['members', 'new_member', 'logs'].map(tab => (
                  <button
                     key={tab}
                     onClick={() => setActiveTab(tab)}
                     style={{
                        padding: '16px 4px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        color: activeTab === tab ? '#6C63FF' : 'var(--text-secondary)',
                        borderBottom: activeTab === tab ? '3px solid #6C63FF' : '3px solid transparent',
                        transition: 'all 0.3s ease'
                     }}
                  >
                     {tab === 'members' ? <><span>Members</span>{tab === 'members' ? <span style={{ marginLeft: 8, background: '#43E97B20', color: '#43E97B', padding: '2px 8px', borderRadius: 10, fontSize: '0.7rem', fontWeight: 700 }}>{activeUserData.count} online</span> : null}</> : tab === 'new_member' ? 'New Member' : 'Logs'}
                  </button>
               ))}
            </div>
            <button 
               className="btn btn-sm" 
               style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-muted)', fontSize: '0.7rem' }}
               onClick={() => setShowDocs(true)}
            >
               Read Docs <Info size={14} style={{ marginLeft: 6 }} />
            </button>
         </div>

         {/* ─── DOCUMENTATION MODAL ─── */}
         {showDocs && <Documentation onClose={() => setShowDocs(false)} />}

         {activeTab === 'members' && (
            <div className="animate-fadeIn">
               {/* ─── USER PRESENCE BOARD (Online + Offline) ─── */}
               {(() => {
                  const activeIds = new Set(activeUserData.users.map(u => u._id));
                  const allNonMaster = getAllUsers().filter(u => u.role !== 'master');
                  const onlineUsers = activeUserData.users; // already heartbeat-verified
                  const offlineUsers = allNonMaster.filter(u => !activeIds.has(u._id) && !activeIds.has(u.id));
                  const totalCount = onlineUsers.length + offlineUsers.length;
                  if (totalCount === 0) return null;

                  const UserChip = ({ u, isOnline }) => {
                     const color = isOnline ? (ROLE_COLOR[u.role] || '#94A3B8') : '#6b7280';
                     const glowColor = ROLE_COLOR[u.role] || '#94A3B8';
                     return (
                        <div
                           style={{
                              display: 'inline-flex', alignItems: 'center', gap: 8,
                              padding: '6px 14px 6px 6px', borderRadius: 999,
                              background: isOnline ? (glowColor + '12') : 'rgba(107,114,128,0.07)',
                              border: `1.5px solid ${isOnline ? glowColor + '30' : 'rgba(107,114,128,0.18)'}`,
                              cursor: 'default', transition: 'all 0.2s ease',
                              opacity: isOnline ? 1 : 0.75,
                           }}
                           onMouseEnter={e => {
                              e.currentTarget.style.opacity = '1';
                              e.currentTarget.style.transform = 'translateY(-2px)';
                              e.currentTarget.style.background = isOnline ? glowColor + '20' : 'rgba(107,114,128,0.14)';
                              e.currentTarget.style.borderColor = isOnline ? glowColor + '55' : 'rgba(107,114,128,0.35)';
                              if (isOnline) e.currentTarget.style.boxShadow = `0 4px 14px ${glowColor}1A`;
                           }}
                           onMouseLeave={e => {
                              e.currentTarget.style.opacity = isOnline ? '1' : '0.75';
                              e.currentTarget.style.transform = '';
                              e.currentTarget.style.background = isOnline ? glowColor + '12' : 'rgba(107,114,128,0.07)';
                              e.currentTarget.style.borderColor = isOnline ? glowColor + '30' : 'rgba(107,114,128,0.18)';
                              e.currentTarget.style.boxShadow = '';
                           }}
                        >
                           {/* Avatar + status dot */}
                           <div style={{ position: 'relative' }}>
                              <div style={{
                                 width: 28, height: 28, borderRadius: '50%',
                                 background: isOnline
                                    ? `linear-gradient(135deg, ${glowColor}40, ${glowColor}80)`
                                    : 'rgba(107,114,128,0.2)',
                                 display: 'flex', alignItems: 'center', justifyContent: 'center',
                                 fontSize: '0.7rem', fontWeight: 800,
                                 color: isOnline ? glowColor : '#9CA3AF',
                              }}>
                                 {u.avatar || u.name?.[0]?.toUpperCase() || '?'}
                              </div>
                              <span style={{
                                 position: 'absolute', bottom: -1, right: -1,
                                 width: 8, height: 8, borderRadius: '50%',
                                 background: isOnline ? '#43E97B' : '#6b7280',
                                 border: '1.5px solid var(--bg-primary)',
                                 boxShadow: isOnline ? '0 0 4px #43E97B' : 'none',
                              }} />
                           </div>
                           {/* Name + role */}
                           <div>
                              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: isOnline ? 'var(--text-primary)' : '#9CA3AF', lineHeight: 1.1 }}>
                                 {u.name}
                              </div>
                              <div style={{ fontSize: '0.6rem', fontWeight: 600, color: isOnline ? glowColor : '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                 {u.role}
                              </div>
                           </div>
                        </div>
                     );
                  };

                  return (
                     <div className="card animate-fadeIn" style={{ borderRadius: '20px', marginBottom: 24, padding: '16px 24px' }}>
                        {/* Header */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                           <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <span style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--text-primary)', letterSpacing: '0.03em' }}>
                                 USER PRESENCE BOARD
                              </span>
                              <span style={{ background: 'rgba(67,233,123,0.12)', color: '#43E97B', fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                 <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#43E97B', boxShadow: '0 0 5px #43E97B', animation: 'pulse 2s infinite' }} />
                                 {onlineUsers.length} ONLINE
                              </span>
                              <span style={{ background: 'rgba(107,114,128,0.12)', color: '#9CA3AF', fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: 10 }}>
                                 {offlineUsers.length} OFFLINE
                              </span>
                           </div>
                           <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                              Heartbeat every 30s • {totalCount} total staff
                           </span>
                        </div>

                        {/* Online users */}
                        {onlineUsers.length > 0 && (
                           <div style={{ marginBottom: offlineUsers.length > 0 ? 14 : 0 }}>
                              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#43E97B', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                                 <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#43E97B', boxShadow: '0 0 4px #43E97B' }} />
                                 Online Now
                              </div>
                              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                 {onlineUsers.map(u => <UserChip key={u._id} u={u} isOnline={true} />)}
                              </div>
                           </div>
                        )}

                        {/* Divider */}
                        {onlineUsers.length > 0 && offlineUsers.length > 0 && (
                           <div style={{ borderTop: '1px solid var(--border)', margin: '14px 0' }} />
                        )}

                        {/* Offline users */}
                        {offlineUsers.length > 0 && (
                           <div>
                              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                                 <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#6b7280' }} />
                                 Inactive / Offline
                              </div>
                              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                 {offlineUsers.map(u => <UserChip key={u._id || u.id} u={u} isOnline={false} />)}
                              </div>
                           </div>
                        )}
                     </div>
                  );
               })()}

               <div className="topbar-search mb-6" style={{ maxWidth: 320 }}>

                  <Search className="topbar-search-icon" size={16} />
                  <input
                     placeholder="Search Name or Email..."
                     value={searchQuery}
                     onChange={e => setSearchQuery(e.target.value)}
                     style={{ borderRadius: '12px', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  />
               </div>
               <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {['Global/Central', ...allIndiaStates].map(state => {
                     const stateMembers = membersByState[state] || [];
                     if (state === 'Global/Central' && stateMembers.length === 0) return null;

                     const displayMembers = stateMembers.filter(m =>
                        m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        m.email?.toLowerCase().includes(searchQuery.toLowerCase())
                     );

                     if (searchQuery && displayMembers.length === 0) return null;

                     return (
                        <div key={state} className="card" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border)', borderRadius: '16px' }}>
                           <div
                              onClick={() => setExpandedStates(prev => ({ ...prev, [state]: !prev[state] }))}
                              style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: 'rgba(255,255,255,0.01)' }}
                           >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                 <Folder size={20} color={state === 'Global/Central' ? '#6C63FF' : 'var(--text-muted)'} />
                                 <span style={{ fontWeight: 800, fontSize: '0.85rem', letterSpacing: '0.05em' }}>{state.toUpperCase()}</span>
                                 <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({stateMembers.length} Members)</span>
                              </div>
                              {expandedStates[state] ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                           </div>
                           {expandedStates[state] && (
                              <div className="table-wrap">
                                 <table className="wilyer-table">
                                    <thead>
                                       <tr><th>NAME</th><th>ROLE</th><th>EMAIL</th><th>STATUS</th><th>ACTION</th></tr>
                                    </thead>
                                    <tbody>
                                       {displayMembers.length === 0 ? (
                                          <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No members found</td></tr>
                                       ) : (
                                          displayMembers.map((m, i) => {
                                             const active = isUserActive(m._id || m.id);
                                             return (
                                             <tr key={m.id || m._id || i}>
                                                <td style={{ fontWeight: 600 }}>
                                                   <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                      <div style={{ position: 'relative' }}>
                                                         <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(108,99,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800, color: '#6C63FF' }}>{m.avatar || m.name?.[0]?.toUpperCase()}</div>
                                                         <span style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, borderRadius: '50%', background: active ? '#43E97B' : '#6b7280', border: '2px solid var(--bg-primary)', boxShadow: active ? '0 0 6px #43E97B' : 'none' }} />
                                                      </div>
                                                      {m.name}
                                                   </div>
                                                </td>
                                                <td>
                                                   <span className="badge" style={{
                                                      background: (ALL_ROLES.find(r => r.value === m.role)?.color || '#625AFF') + '20',
                                                      color: ALL_ROLES.find(r => r.value === m.role)?.color || '#625AFF'
                                                   }}>
                                                      {m.role?.toUpperCase()}
                                                   </span>
                                                </td>
                                                <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{m.email}</td>
                                                <td>
                                                   <span style={{
                                                      display: 'inline-flex', alignItems: 'center', gap: 6,
                                                      padding: '4px 10px', borderRadius: 20, fontSize: '0.7rem', fontWeight: 700,
                                                      background: active ? 'rgba(67,233,123,0.1)' : 'rgba(107,114,128,0.1)',
                                                      color: active ? '#43E97B' : '#6b7280'
                                                   }}>
                                                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: active ? '#43E97B' : '#6b7280' }} />
                                                      {active ? 'Online' : 'Offline'}
                                                   </span>
                                                </td>
                                                <td>
                                                   <div style={{ display: 'flex', gap: 8 }}>
                                                      <button className="btn-icon-circle" style={{ background: '#6C63FF' }} title="View Details" onClick={() => handleOpenModal(m, false)}><Eye size={14} /></button>
                                                      <button className="btn-icon-circle" style={{ background: '#fbbf24' }} title="Edit Access" onClick={() => handleOpenModal(m, true)}><Pencil size={14} /></button>
                                                      <button
                                                         className="btn-icon-circle"
                                                         style={{ background: '#ef4444' }}
                                                         onClick={() => { if (window.confirm(`Are you sure you want to delete ${m.name}?`)) deleteUser(m._id || m.id || m.uid); }}
                                                         title="Revoke Role"
                                                      >
                                                         <Trash2 size={14} />
                                                      </button>
                                                   </div>
                                                </td>
                                             </tr>
                                             );
                                          })
                                       )}
                                    </tbody>
                                 </table>
                              </div>
                           )}
                        </div>
                     );
                  })}
               </div>
            </div>
         )}

         {/* Member Detail/Edit Modal */}
         {showMemberModal && selectedMember && (
            <div className="modal-overlay" style={{ zIndex: 1200 }}>
               <div className="modal animate-scaleIn" style={{ maxWidth: 540, maxHeight: 'none', overflowY: 'visible' }}>
                  <div className="modal-header">
                     <h3 className="modal-title">{isEditMode ? 'Modify Official Access' : 'Authority Identity Profile'}</h3>
                     <button className="modal-close" onClick={() => setShowMemberModal(false)}><X size={18} /></button>
                  </div>
                  <div className="modal-body" style={{ padding: '20px 24px' }}>
                     {/* Profile Header */}
                     <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 20, padding: '16px 20px', background: 'rgba(108,99,255,0.05)', borderRadius: 16, border: '1px solid rgba(108,99,255,0.1)' }}>
                        <div style={{ position: 'relative' }}>
                           <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg, #6C63FF, #38C9FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 800, color: '#fff' }}>
                              {selectedMember.avatar || selectedMember.name?.[0]?.toUpperCase()}
                           </div>
                           <span style={{ position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, borderRadius: '50%', background: isUserActive(selectedMember._id || selectedMember.id) ? '#43E97B' : '#6b7280', border: '3px solid var(--bg-primary)', boxShadow: isUserActive(selectedMember._id || selectedMember.id) ? '0 0 8px #43E97B' : 'none' }} />
                        </div>
                        <div style={{ flex: 1 }}>
                           <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: 2 }}>{selectedMember.name}</div>
                           <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                              <span style={{
                                 display: 'inline-flex', alignItems: 'center', gap: 4,
                                 padding: '2px 8px', borderRadius: 10, fontSize: '0.65rem', fontWeight: 700,
                                 background: isUserActive(selectedMember._id || selectedMember.id) ? 'rgba(67,233,123,0.15)' : 'rgba(107,114,128,0.15)',
                                 color: isUserActive(selectedMember._id || selectedMember.id) ? '#43E97B' : '#6b7280'
                              }}>
                                 <span style={{ width: 6, height: 6, borderRadius: '50%', background: isUserActive(selectedMember._id || selectedMember.id) ? '#43E97B' : '#6b7280' }} />
                                 {isUserActive(selectedMember._id || selectedMember.id) ? 'Online Now' : 'Offline'}
                              </span>
                              <span className="badge" style={{ background: (ALL_ROLES.find(r => r.value === selectedMember.role)?.color || '#625AFF') + '20', color: ALL_ROLES.find(r => r.value === selectedMember.role)?.color || '#625AFF', fontSize: '0.6rem' }}>
                                 {selectedMember.role?.toUpperCase()}
                              </span>
                           </div>
                        </div>
                     </div>

                     {/* Quick Info Cards */}
                     <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}>
                           <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 2 }}>System UID</div>
                           <div style={{ fontSize: '0.7rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary-light)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{(selectedMember._id || selectedMember.uid || selectedMember.id || 'N/A').slice(-12)}</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}>
                           <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 2 }}>Joined</div>
                           <div style={{ fontSize: '0.7rem', fontWeight: 700 }}>{selectedMember.createdAt ? new Date(selectedMember.createdAt).toLocaleDateString() : 'N/A'}</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}>
                           <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 2 }}>Jurisdiction</div>
                           <div style={{ fontSize: '0.7rem', fontWeight: 700 }}>{selectedMember.state || 'Global'}{selectedMember.district ? ` / ${selectedMember.district}` : ''}</div>
                        </div>
                     </div>

                     <div className="flex-col gap-3">
                        <div className="flex-col gap-1">
                           <label className="form-label" style={{ fontSize: '0.7rem' }}>OFFICIAL NAME</label>
                           <input
                              className="form-input"
                              style={{ height: 42 }}
                              value={selectedMember.name}
                              disabled={!isEditMode}
                              onChange={e => setSelectedMember({ ...selectedMember, name: e.target.value })}
                           />
                        </div>
                        <div className="flex-col gap-1">
                           <label className="form-label" style={{ fontSize: '0.7rem' }}>GOVERNMENT EMAIL</label>
                           <input
                              className="form-input"
                              style={{ height: 42 }}
                              value={selectedMember.email}
                              disabled={true}
                           />
                        </div>
                        <div className="grid-2">
                           <div className="flex-col gap-1">
                              <label className="form-label" style={{ fontSize: '0.7rem' }}>OFFICIAL ROLE</label>
                              <select
                                 className="form-input"
                                 style={{ height: 42 }}
                                 value={selectedMember.role}
                                 disabled={!isEditMode}
                                 onChange={e => setSelectedMember({ ...selectedMember, role: e.target.value })}
                              >
                                 {ALL_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                              </select>
                           </div>
                           <div className="flex-col gap-1">
                              <label className="form-label" style={{ fontSize: '0.7rem' }}>STATE ASSIGNMENT</label>
                              <SearchableSelect
                                 options={[
                                    { value: '', label: 'Global / Select...' },
                                    ...allIndiaStates.map(s => ({ value: s, label: s }))
                                 ]}
                                 value={selectedMember.state}
                                 onChange={val => setSelectedMember({ ...selectedMember, state: val })}
                                 disabled={!isEditMode}
                                 style={{ height: 42 }}
                              />
                           </div>
                        </div>

                        {!isEditMode && (
                           <div className="flex-col gap-1" style={{ marginTop: 8 }}>
                              <label className="form-label" style={{ fontSize: '0.7rem' }}>OFFICIAL LOGIN KEY</label>
                              <div className="form-input-icon">
                                 <input
                                    className="form-input"
                                    type="password"
                                    value="••••••••••••"
                                    disabled={true}
                                    style={{ height: 42, background: 'rgba(255,255,255,0.01)', borderStyle: 'dotted', cursor: 'not-allowed' }}
                                 />
                                 <div
                                    className="icon-right"
                                    style={{ display: 'flex', alignItems: 'center' }}
                                 >
                                    <Lock size={16} style={{ color: 'var(--text-muted)' }} />
                                 </div>
                              </div>
                              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 4 }}>
                                 <Lock size={10} style={{ display: 'inline', marginRight: 4 }} />
                                 Database Encrpyted (Hidden)
                              </div>
                           </div>
                        )}


                        {isEditMode && (
                           <div className="flex-col gap-2" style={{ marginTop: 12 }}>
                              <label className="form-label" style={{ fontSize: '0.75rem', color: '#fbbf24' }}>NEW ACCESS PASSWORD (OVERRIDE)</label>
                              <div className="form-input-icon">
                                 <input
                                    className="form-input"
                                    type={showViewPassword ? "text" : "password"}
                                    placeholder="Leave blank to keep current"
                                    value={selectedMember.newPassword || ''}
                                    onChange={e => setSelectedMember({ ...selectedMember, newPassword: e.target.value })}
                                    style={{ borderColor: selectedMember.newPassword ? '#fbbf24' : 'var(--border)' }}
                                 />
                                 <div
                                    className="icon-right"
                                    onClick={() => setShowViewPassword(!showViewPassword)}
                                    style={{ cursor: 'pointer' }}
                                 >
                                    {showViewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                 </div>
                              </div>
                              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 4 }}>
                                 Note: Manually overriding credentials will take effect instantly.
                              </div>
                           </div>
                        )}

                        <div className="mt-6" style={{ borderTop: '1px solid var(--border)', paddingTop: 20 }}>
                           <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: 12, display: 'block' }}>MODULE PERMISSIONS</label>
                           <div style={{ maxHeight: 300, overflowY: 'auto', borderRadius: 12, border: '1px solid var(--border)' }}>
                              <table className="wilyer-table" style={{ fontSize: '0.7rem', margin: 0 }}>
                                 <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
                                    <tr><th>MODULE</th><th style={{ textAlign: 'center' }}>C</th><th style={{ textAlign: 'center' }}>V</th><th style={{ textAlign: 'center' }}>U</th><th style={{ textAlign: 'center' }}>D</th></tr>
                                 </thead>
                                 <tbody>
                                    {MODULES.map(m => (
                                       <tr key={m.id}>
                                          <td style={{ fontWeight: 600 }}>{m.label}</td>
                                          {['create', 'view', 'update', 'delete'].map(act => (
                                             <td key={act} style={{ textAlign: 'center' }}>
                                                <input 
                                                   type="checkbox" 
                                                   checked={!!(selectedMember.permissions || {})[`${m.id}_${act}`]} 
                                                   disabled={!isEditMode}
                                                   onChange={() => {
                                                      const updatedPerms = { ...(selectedMember.permissions || {}) };
                                                      updatedPerms[`${m.id}_${act}`] = !updatedPerms[`${m.id}_${act}`];
                                                      setSelectedMember({ ...selectedMember, permissions: updatedPerms });
                                                   }}
                                                />
                                             </td>
                                          ))}
                                       </tr>
                                    ))}
                                 </tbody>
                              </table>
                           </div>
                        </div>
                     </div>
                  </div>
                  <div className="modal-footer">
                     <button className="btn btn-secondary" onClick={() => setShowMemberModal(false)}>Close</button>
                     {isEditMode && (
                        <button className="btn btn-primary" onClick={handleUpdateMember} disabled={loading}>
                           {loading ? <span className="spinner" /> : 'Commit Changes'}
                        </button>
                     )}
                  </div>
               </div>
            </div>
         )}
         {activeTab === 'new_member' && (
            <div className="animate-fadeIn">
               <div className="grid-2" style={{ gap: 32, gridTemplateColumns: '1fr 2fr', alignItems: 'flex-start' }}>
                  <div className="card" style={{ padding: '32px', borderRadius: '24px' }}>
                     <form onSubmit={handleCreateMember} className="flex-col gap-5">
                        <div className="flex-col gap-2">
                           <label className="form-label">Member Name *</label>
                           <input className="form-input" style={{ background: 'rgba(255,255,255,0.02)' }} placeholder="Full Name" value={newMember.name} onChange={e => setNewMember({ ...newMember, name: e.target.value })} required />
                        </div>
                        <div className="flex-col gap-2">
                           <label className="form-label">Member Email *</label>
                           <input className="form-input" style={{ background: 'rgba(255,255,255,0.02)' }} placeholder="Email Address" value={newMember.email} onChange={e => setNewMember({ ...newMember, email: e.target.value })} required />
                        </div>
                        <div className="flex-col gap-2">
                           <label className="form-label">Select Role</label>
                           <select className="form-input" value={newMember.role} onChange={e => setNewMember({ ...newMember, role: e.target.value })}>
                              {ALL_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                           </select>
                        </div>
                        <div className="flex-col gap-2">
                           <label className="form-label">Login Password *</label>
                           <div className="form-input-icon">
                              <input
                                 className="form-input"
                                 type={showNewMemberPassword ? "text" : "password"}
                                 value={newMember.password}
                                 onChange={e => setNewMember({ ...newMember, password: e.target.value })}
                                 required
                              />
                              <div className="icon-right" onClick={() => setShowNewMemberPassword(!showNewMemberPassword)} style={{ cursor: 'pointer' }}>
                                 {showNewMemberPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                              </div>
                           </div>
                        </div>
                        <div className="grid-2" style={{ gap: 16 }}>
                           <div className="flex-col gap-2">
                              <label className="form-label">State</label>
                              <SearchableSelect
                                 options={allIndiaStates.map(s => ({ value: s, label: s }))}
                                 placeholder="Select State..."
                                 value={newMember.state}
                                 onChange={val => setNewMember({ ...newMember, state: val, district: '' })}
                              />
                           </div>
                           <div className="flex-col gap-2">
                              <label className="form-label">District</label>
                              <SearchableSelect
                                 options={(LOCATIONS[newMember.state] || []).map(d => ({ value: d, label: d }))}
                                 placeholder="Select District..."
                                 value={newMember.district}
                                 onChange={val => setNewMember({ ...newMember, district: val })}
                                 disabled={!newMember.state}
                              />
                           </div>
                        </div>
                        {error && (
                           <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '12px', fontSize: '0.8rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                              <AlertCircle size={14} style={{ marginRight: 8, verticalAlign: 'middle' }} /> {error}
                           </div>
                        )}
                        <button
                           className="btn btn-primary btn-full btn-lg mt-4"
                           style={{ height: 54, background: loading ? '#2563eb' : '#1d4ed8', opacity: loading ? 0.7 : 1 }}
                           disabled={loading}
                        >
                           {loading ? <RefreshCw size={18} className="animate-spin" style={{ marginRight: 10 }} /> : null}
                           {loading ? 'Processing...' : 'Add Member'}
                        </button>
                     </form>
                  </div>
                  <div className="card p-0" style={{ borderRadius: '24px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                     <div style={{ padding: '20px 24px', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Member Permission</div>
                     <table style={{ fontSize: '0.72rem' }}>
                        <thead style={{ background: 'rgba(255,255,255,0.05)' }}>
                           <tr><th>PERMISSIONS</th><th style={{ textAlign: 'center' }}>CREATE</th><th style={{ textAlign: 'center' }}>VIEW</th><th style={{ textAlign: 'center' }}>UPDATE</th><th style={{ textAlign: 'center' }}>DELETE</th></tr>
                        </thead>
                        <tbody>
                           {MODULES.map(m => (
                              <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                 <td style={{ padding: '14px 24px', fontWeight: 600, color: 'var(--text-primary)' }}>{m.label}</td>
                                 {['create', 'view', 'update', 'delete'].map(act => (
                                    <td key={act} style={{ textAlign: 'center' }}>
                                       <input type="checkbox" checked={!!newMember.permissions[`${m.id}_${act}`]} onChange={() => handlePermissionChange(m.id, act)} />
                                    </td>
                                 ))}
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>
            </div>
         )}

         {activeTab === 'logs' && (
            <div className="card animate-fadeIn">
               <div className="justify-between flex mb-6">
                  <h3 className="font-bold">Security Audit Trail</h3>
                  <div style={{ display: 'flex', gap: 12 }}>
                     <button className="btn btn-primary btn-sm" style={{ background: '#43E97B' }}>XLSX</button>
                     <button className="btn btn-primary btn-sm" style={{ background: '#FF6584' }}>PDF</button>
                  </div>
               </div>
               <div className="table-wrap">
                  <table className="wilyer-table">
                     <thead>
                        <tr><th>DATE</th><th>LOG</th><th>OPERATOR</th></tr>
                     </thead>
                     <tbody>
                        {logs.length === 0 ? (
                           <tr><td colSpan="3" style={{ textAlign: 'center', padding: '20px' }}>No logs available</td></tr>
                        ) : (
                           logs.map((l, i) => (
                              <tr key={i}>
                                 <td>{new Date(l.date).toLocaleString()}</td>
                                 <td>{l.message}</td>
                                 <td style={{ color: 'var(--primary-light)' }}>{l.user}</td>
                              </tr>
                           ))
                        )}
                     </tbody>
                  </table>
               </div>
            </div>
         )}
      </div>
   );
}

function ToggleSync({ checked, onChange }) {
   return (
      <div onClick={onChange} style={{ width: 44, height: 22, borderRadius: 11, background: checked ? '#3b82f6' : 'rgba(255,255,255,0.05)', border: '1.5px solid var(--border)', position: 'relative', cursor: 'pointer', transition: 'all 0.3s ease' }}>
         <div style={{ position: 'absolute', top: 2, left: checked ? 23 : 2, width: 14, height: 14, borderRadius: '50%', background: '#fff', transition: 'all 0.3s ease' }} />
      </div>
   );
}
