import React, { useState, useEffect } from 'react';
import { useComplaints } from '../context/ComplaintsContext';
import { useAuth } from '../context/AuthContext';
import {
   Users, FileText, CheckSquare, PlusCircle, TrendingUp,
   AlertCircle, Wrench, X, Shield, Settings, MapPin,
   Trash2, ShieldCheck, ShieldAlert, UserPlus, Activity,
   RefreshCw, Lock, Unlock, Mail, Phone, User as UserIcon, ArrowRight,
   Download, FileSpreadsheet, File as FilePDF, Folder, ChevronRight, ChevronDown,
   Info, Edit2, Trash, Pencil, Clock, CheckCircle2, PlayCircle, XCircle, Search, Eye, Filter, Bell, EyeOff
} from 'lucide-react';
import LOCATIONS from '../data/locations.json';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ALL_ROLES = [
   { value: 'cm', label: 'STATE ADMIN (CM)', color: '#625AFF' },
   { value: 'dc', label: 'DISTRICT ADMIN (DC)', color: '#38C9FF' },
   { value: 'contractor', label: 'CONTRACTOR', color: '#43E97B' },
   { value: 'worker', label: 'FIELD WORKER', color: '#FF8A00' },
   { value: 'others', label: 'OTHER ROLE', color: '#A0A3B1' }
];

const MODULES = [
   { id: 'complaints', label: 'Complaints' },
   { id: 'assignments', label: 'Assignments' },
   { id: 'analytics', label: 'Analytics' },
   { id: 'archives', label: 'Archives' },
   { id: 'hierarchy', label: 'Hierarchy' },
   { id: 'regional_data', label: 'Regional Data' },
   { id: 'system_logs', label: 'System Logs' }
];

const DEFAULT_PERMISSIONS = {
   cm: {
      complaints_view: true, complaints_update: true, complaints_delete: true,
      assignments_view: true, assignments_update: true,
      analytics_view: true, archives_view: true, hierarchy_view: true,
      system_logs_view: true, system_logs_excel: true, system_logs_pdf: true
   },
   dc: {
      complaints_view: true, complaints_update: true,
      assignments_create: true, assignments_view: true, assignments_update: true,
      analytics_view: true, archives_view: true,
      system_logs_view: true, system_logs_excel: true, system_logs_pdf: true
   },
   contractor: { complaints_view: true, assignments_view: true, assignments_update: true },
   worker: { complaints_view: true, assignments_view: true, assignments_update: true }
};

// Institutional Example Members
const MOCK_MEMBERS = [
   { id: 'mock-1', name: 'Arvind Singh', email: 'cm.delhi@gov.in', role: 'cm', state: 'Delhi', status: 'Active', createdAt: Date.now() - 86400000 * 10 },
   { id: 'mock-2', name: 'Manish Sisodia', email: 'dc.central@gov.in', role: 'dc', state: 'Delhi', district: 'Central Delhi', status: 'Active', createdAt: Date.now() - 86400000 * 5 },
   { id: 'mock-3', name: 'Manohar Khattar', email: 'cm.haryana@gov.in', role: 'cm', state: 'Haryana', status: 'Active', createdAt: Date.now() - 86400000 * 12 },
   { id: 'mock-4', name: 'Amit Shah (DC)', email: 'dc.gurgaon@gov.in', role: 'dc', state: 'Haryana', district: 'Gurgaon', status: 'Active', createdAt: Date.now() - 86400000 * 8 }
];

export default function MasterDashboard({ onNavigate }) {
   const { complaints } = useComplaints();
   const { getAllUsers, isMaintenance, toggleStopAccess, fetchUsers, fetchLogs, notifications, fetchNotifications, deleteNotification } = useAuth();
   const [userCount, setUserCount] = useState(0);
   const [selectedReportState, setSelectedReportState] = useState(null);
   const [showNotifModal, setShowNotifModal] = useState(false);

   const reportComplaints = selectedReportState ?
      complaints.filter(c => (c.state || 'Unknown').toLowerCase() === selectedReportState.toLowerCase()) : [];

   useEffect(() => {
      fetchUsers();
      fetchLogs();
      fetchNotifications();
   }, [fetchUsers, fetchLogs, fetchNotifications]);

   useEffect(() => {
      setUserCount(getAllUsers().length);
   }, [getAllUsers]);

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

      // Track categories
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
         d.total,
         d.p,
         d.w,
         d.d,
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
         c.id?.slice(-8).toUpperCase() || 'N/A',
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

   return (
      <div className="page-wrapper animate-fadeIn">
         <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
               <h1 className="page-title">Central Command 👑</h1>
               <p className="page-subtitle">Master oversight of all jurisdictional activity across India.</p>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
               <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowNotifModal(true)}>
                  <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, padding: '8px 12px', display: 'flex' }}>
                     <Bell size={20} color={notifications.length > 0 ? 'var(--primary-light)' : 'var(--text-muted)'} />
                  </div>
                  {notifications.length > 0 && <span className="notif-dot" style={{ top: -2, right: -2 }} />}
               </div>
               <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.02)', padding: '6px 12px', borderRadius: 20, border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: isMaintenance ? '#ef4444' : '#43E97B' }}>
                     {isMaintenance ? 'ACCESS PAUSED' : 'ACCESS LIVE'}
                  </span>
                  <ToggleSync checked={isMaintenance} onChange={() => toggleStopAccess(!isMaintenance)} />
               </div>
               <button className="btn btn-primary" onClick={() => onNavigate('submit')}><PlusCircle size={18} /> Raise Complaint</button>
            </div>
         </div>

         <div className="grid-4 mb-8">
            {[
               { label: 'Pending Review', value: pending, icon: <Clock size={20} color="#FFB800" />, bg: 'rgba(255,184,0,0.1)' },
               { label: 'Working / Active', value: working, icon: <PlayCircle size={20} color="#38C9FF" />, bg: 'rgba(56,201,255,0.1)' },
               { label: 'Total Resolved', value: resolved, icon: <CheckCircle2 size={20} color="#43E97B" />, bg: 'rgba(67,233,123,0.1)' },
               { label: 'Total Rejected', value: rejected, icon: <XCircle size={20} color="#FF4D4D" />, bg: 'rgba(255,77,77,0.1)' },
            ].map((s, i) => (
               <div key={i} className="stat-card">
                  <div className="stat-icon" style={{ background: s.bg }}>{s.icon}</div>
                  <div className="stat-info"><div className="stat-value">{s.value}</div><div className="stat-label">{s.label}</div></div>
               </div>
            ))}
         </div>

         <div className="card animate-fadeIn" style={{ borderRadius: '24px' }}>
            <div className="justify-between flex mb-6">
               <h3 className="font-bold" style={{ color: '#fff' }}>Jurisdictional Status Matrix</h3>
               <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <button className="btn btn-sm btn-outline" onClick={generateFullReport} style={{ padding: '6px 16px', borderRadius: 20 }}>
                     <Download size={14} style={{ marginRight: 8 }} /> Print Full State Report
                  </button>
                  <div className="badge badge-verified">REAL-TIME SYNC</div>
               </div>
            </div>
            <div className="table-wrap">
               <table className="wilyer-table">
                  <thead style={{ background: 'rgba(255,255,255,0.01)' }}>
                     <tr><th>STATE</th><th>TOP ISSUE</th><th>TOTAL</th><th>PENDING</th><th>WORKING</th><th>HEALTH</th><th>ACTION</th></tr>
                  </thead>
                  <tbody>
                     {Object.entries(stateData).sort().map(([state, d]) => (
                        <tr key={state}>
                           <td className="td-primary" style={{ fontWeight: 800 }}>{state.toUpperCase()}</td>
                           <td style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-light)' }}>{getTopIssue(d.categories).toUpperCase()}</td>
                           <td>{d.total}</td><td style={{ color: '#FFB800' }}>{d.p}</td><td style={{ color: '#38C9FF' }}>{d.w}</td>
                           <td><div className="progress" style={{ width: 60 }}><div className="progress-bar" style={{ width: `${d.total > 0 ? (d.d / d.total) * 100 : 0}%`, background: '#43E97B' }} /></div></td>
                           <td><button className="btn btn-sm" style={{ background: 'rgba(108,99,255,0.1)', color: '#6C63FF', border: '1px solid rgba(108,99,255,0.2)', fontSize: '0.7rem' }} onClick={() => setSelectedReportState(state)}>Show Report <ArrowRight size={11} style={{ marginLeft: 4 }} /></button></td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>

         {/* Report Modal */}
         {selectedReportState && (
            <div className="modal-overlay" style={{ zIndex: 1100 }}>
               <div className="modal animate-scaleIn" style={{ maxWidth: 900, width: '95%' }}>
                  <div className="modal-header">
                     <div>
                        <div className="modal-title">Regional Intelligence: {selectedReportState.toUpperCase()}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{reportComplaints.length} Global submissions identified in this jurisdiction.</div>
                     </div>
                     <button className="modal-close" onClick={() => setSelectedReportState(null)}><X size={18} /></button>
                  </div>
                  <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto', background: 'rgba(0,0,0,0.1)' }}>
                     <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {reportComplaints.map(c => (
                           <div key={c.id} className="card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', padding: 0, overflow: 'hidden' }}>
                              <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
                                 <div style={{ flex: 1, padding: 20 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                                       <div>
                                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--primary-light)', letterSpacing: '0.1em', marginBottom: 4 }}>CASE #{c.id?.slice(-8).toUpperCase()}</div>
                                          <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fff' }}>{c.title}</h4>
                                       </div>
                                       <span className={`badge badge-${c.status}`} style={{ padding: '6px 12px' }}>{c.status.toUpperCase()}</span>
                                    </div>

                                    <div className="grid-4" style={{ gap: 12, marginBottom: 20 }}>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Category</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{c.category?.toUpperCase() || 'N/A'}</div>
                                       </div>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Priority</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: c.priority === 'high' ? '#FF4D4D' : c.priority === 'medium' ? '#FFB800' : '#43E97B' }}>
                                             {c.priority?.toUpperCase() || 'MEDIUM'}
                                          </div>
                                       </div>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>District</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{c.district}</div>
                                       </div>
                                       <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
                                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Submission</div>
                                          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{new Date(c.createdAt).toLocaleDateString()}</div>
                                       </div>
                                    </div>

                                    <div style={{ marginBottom: 20 }}>
                                       <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                          <MapPin size={14} color="#6C63FF" /> LANDMARK / PRECISE ADDRESS
                                       </div>
                                       <div style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.85)', background: 'rgba(108,99,255,0.05)', padding: '12px 16px', borderRadius: 12, border: '1px dashed rgba(108,99,255,0.2)' }}>
                                          {c.location || 'No precise location details provided.'}
                                       </div>
                                    </div>

                                    <div>
                                       <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>DESCRIPTION</div>
                                       <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{c.description}</p>
                                    </div>
                                 </div>

                                 {/* Evidence Side Panel */}
                                 {c.image && (
                                    <div style={{ width: 280, borderLeft: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)', padding: 16 }}>
                                       <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 12, letterSpacing: '0.05em' }}>Photo Evidence</div>
                                       <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', aspectRatio: '3/4' }}>
                                          <img src={c.image} alt="Evidence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                          <button
                                             onClick={() => window.open(c.image, '_blank')}
                                             style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 20, fontSize: '0.7rem', cursor: 'pointer', backdropFilter: 'blur(4px)' }}
                                          >
                                             Enlarge View
                                          </button>
                                       </div>
                                    </div>
                                 )}
                              </div>
                           </div>
                        ))}
                        {reportComplaints.length === 0 && (
                           <div style={{ textAlign: 'center', padding: '80px 40px', background: 'var(--bg-elevated)', borderRadius: 20, border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: '3rem', marginBottom: 20 }}>📁</div>
                              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>No Jurisdiction Records</h3>
                              <p style={{ color: 'var(--text-muted)' }}>There are currently no active civic complaints logged for {selectedReportState}.</p>
                           </div>
                        )}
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

export function GroupMembersPage() {
   const { user: currentUser, getAllUsers, updateUser, signup, logs, deleteUser, notifications, fetchNotifications, deleteNotification } = useAuth();
   const [activeTab, setActiveTab] = useState('new_member');
   const [searchQuery, setSearchQuery] = useState('');
   const [userCount, setUserCount] = useState(0);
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
   }, [fetchNotifications]);

   const allUsers = getAllUsers();
   const membersByState = [...MOCK_MEMBERS, ...allUsers.filter(u => u.role !== 'master')].reduce((acc, m) => {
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
         const res = await signup(newMember);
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
         const res = await updateUser(selectedMember.id || selectedMember.uid, selectedMember);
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
                     {tab === 'members' ? 'Members' : tab === 'new_member' ? 'New Member' : 'Logs'}
                  </button>
               ))}
            </div>
            <button className="btn btn-sm" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-muted)', fontSize: '0.7rem' }}>
               Read Docs <Info size={14} style={{ marginLeft: 6 }} />
            </button>
         </div>

         {activeTab === 'members' && (
            <div className="animate-fadeIn">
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
                                       <tr><th>NAME</th><th>ROLE</th><th>EMAIL</th><th>ACTION</th></tr>
                                    </thead>
                                    <tbody>
                                       {displayMembers.length === 0 ? (
                                          <tr><td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No members found</td></tr>
                                       ) : (
                                          displayMembers.map((m, i) => (
                                             <tr key={m.id || i}>
                                                <td style={{ fontWeight: 600 }}>{m.name}</td>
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
                                                   <div style={{ display: 'flex', gap: 8 }}>
                                                      <button className="btn-icon-circle" style={{ background: '#6C63FF' }} title="View Details" onClick={() => handleOpenModal(m, false)}><Eye size={14} /></button>
                                                      <button className="btn-icon-circle" style={{ background: '#fbbf24' }} title="Edit Access" onClick={() => handleOpenModal(m, true)}><Pencil size={14} /></button>
                                                      <button
                                                         className="btn-icon-circle"
                                                         style={{ background: '#ef4444' }}
                                                         onClick={() => { if (window.confirm(`Are you sure you want to delete ${m.name}?`)) deleteUser(m.id || m.uid); }}
                                                         title="Revoke Role"
                                                      >
                                                         <Trash2 size={14} />
                                                      </button>
                                                   </div>
                                                </td>
                                             </tr>
                                          ))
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
                     <div style={{ marginBottom: 16, padding: '12px 16px', background: 'rgba(108,99,255,0.05)', borderRadius: 12, border: '1px solid rgba(108,99,255,0.1)' }}>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>System UID</div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary-light)' }}>{selectedMember.uid || selectedMember.id || 'N/A'}</div>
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
                              <select
                                 className="form-input"
                                 style={{ height: 42 }}
                                 value={selectedMember.state}
                                 disabled={!isEditMode}
                                 onChange={e => setSelectedMember({ ...selectedMember, state: e.target.value })}
                              >
                                 <option value="">Global / Select...</option>
                                 {allIndiaStates.map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                           </div>
                        </div>
                        {!isEditMode && (
                           <div className="flex-col gap-1" style={{ marginTop: 4 }}>
                              <label className="form-label" style={{ fontSize: '0.7rem' }}>OFFICIAL LOGIN KEY</label>
                              <div className="form-input-icon">
                                 <input 
                                    className="form-input" 
                                    type={showViewPassword ? "text" : "password"}
                                    value={selectedMember.password || selectedMember.id?.slice(0,8) || "••••••••"} 
                                    disabled={true}
                                    style={{ height: 42, background: 'rgba(255,255,255,0.01)', borderStyle: 'dotted' }}
                                 />
                                 <div 
                                    className="icon-right" 
                                    onClick={() => setShowViewPassword(!showViewPassword)}
                                    style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
                                 >
                                    {showViewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                 </div>
                                 <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: 4 }}>
                                    Security Protocols {showViewPassword ? 'Decrypted' : 'Active'}
                                 </div>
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
                              <select className="form-input" value={newMember.state} onChange={e => setNewMember({ ...newMember, state: e.target.value, district: '' })} required>
                                 <option value="">Select State...</option>
                                 {allIndiaStates.map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                           </div>
                           <div className="flex-col gap-2">
                              <label className="form-label">District</label>
                              <select className="form-input" value={newMember.district} onChange={e => setNewMember({ ...newMember, district: e.target.value })} disabled={!newMember.state}>
                                 <option value="">Select District...</option>
                                 {(LOCATIONS[newMember.state] || []).map(d => <option key={d} value={d}>{d}</option>)}
                              </select>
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
                                 <td style={{ padding: '14px 24px', fontWeight: 600, color: '#fff' }}>{m.label}</td>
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
               <div className="card mt-8" style={{ padding: '32px', borderRadius: '24px' }}>
                  <h4 className="mb-6 font-bold">Access Control Settings</h4>
                  <div className="grid-3" style={{ gap: 40 }}>
                     {[
                        { id: 'approvalRequired', label: 'File Approval Required', hint: 'Uploads need approval' },
                        { id: 'approvalPermission', label: 'File Approval Permission', hint: 'User can approve files' },
                        { id: 'restrictedAccess', label: 'Restricted Access', hint: 'Limit user content' }
                     ].map(s => (
                        <div key={s.id} className="flex gap-4 items-start">
                           <input type="checkbox" checked={newMember[s.id]} onChange={e => setNewMember({ ...newMember, [s.id]: e.target.checked })} />
                           <div>
                              <div style={{ fontWeight: 600 }}>{s.label}</div>
                              <div className="text-muted text-xs">{s.hint}</div>
                           </div>
                        </div>
                     ))}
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
