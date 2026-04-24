import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User, Bell, FileText, Shield, LogOut, CheckCircle,
  Trash2, ArrowRight, Eye, EyeOff, ShieldCheck, Mail, Phone,
  Lock, Building2, MapPin, Activity, Sun, Moon
} from 'lucide-react';

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [district] = useState(user?.district || '');
  const [state] = useState(user?.state || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [success, setSuccess] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('jan_vanni_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('jan_vanni_theme', theme);
  }, [theme]);

  const [notifs, setNotifs] = useState({
    emailAlerts: true,
    systemAlerts: true,
    activityUpdates: false,
    securityAlerts: true
  });

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    await updateUser(user._id, { name, email, phone, district, state, newPassword });
    setSuccess('Profile updated successfully!');
    setNewPassword('');
    setIsUpdating(false);
    setTimeout(() => setSuccess(''), 3000);
  };

  const TABS = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'appearance', label: 'Appearance', icon: theme === 'dark' ? Moon : Sun },
    { id: 'notifications', label: 'Notification Settings', icon: Bell },
    ...(user?.role === 'master' ? [{ id: 'logs', label: 'System Audit Logs', icon: FileText }] : []),
  ];

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">Account Settings</h1>
        <p className="page-subtitle">Manage your personal profile, security, and notification preferences.</p>
      </div>

      <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start' }}>
        {/* Sidebar Tabs */}
        <div className="card" style={{ width: 260, padding: 8, flexShrink: 0, position: 'sticky', top: 100 }}>
          {TABS.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`btn btn-full`}
                style={{
                  justifyContent: 'flex-start',
                  background: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                  color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
                  padding: '12px 16px', borderRadius: 12, marginBottom: 4,
                  border: 'none', transition: 'all 0.2s ease'
                }}
              >
                <Icon size={18} style={{ marginRight: 12 }} />
                {tab.label}
              </button>
            );
          })}
          <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 8 }}>
            <button className="btn btn-full btn-danger" onClick={logout} style={{ justifyContent: 'flex-start', background: 'none', color: '#FF4D4D', padding: '12px 16px' }}>
              <LogOut size={18} style={{ marginRight: 12 }} /> Logout
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="card" style={{ flex: 1, padding: 32, minHeight: 600 }}>
          {activeTab === 'profile' && (
            <div className="animate-fadeIn">
              <section style={{ marginBottom: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, borderBottom: '1px solid var(--border)', pb: 16 }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, mb: 4 }}>CHANGE NAME</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Update your display name to personalize your account.</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div className="avatar avatar-lg" style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}>
                      {user?.avatar || user?.name?.[0]}
                    </div>
                    <input className="form-input" value={name} onChange={e => setName(e.target.value)} style={{ width: 280 }} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, borderBottom: '1px solid var(--border)', paddingBottom: 24 }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, mb: 4 }}>CHANGE EMAIL</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Update your primary email address for login and alerts.</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div className="form-input-icon" style={{ width: 280 }}>
                      <Mail className="icon" size={16} />
                      <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, borderBottom: '1px solid var(--border)', paddingBottom: 24 }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, mb: 4 }}>CHANGE PASSWORD</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Strengthen your security by setting a new password.</p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Current Password: <span style={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: '2px', marginLeft: 6 }}>••••••••</span>
                      <span className="badge badge-verified" style={{ marginLeft: 8, fontSize: '0.65rem' }}>ENCRYPTED</span>
                    </div>
                    <div className="form-input-icon" style={{ width: 340 }}>
                      <Lock className="icon" size={16} />
                      <input 
                        className="form-input" 
                        style={{ paddingLeft: 44, paddingRight: 40 }}
                        type={showPw ? 'text' : 'password'} 
                        placeholder="Type new password..." 
                        value={newPassword} 
                        onChange={e => setNewPassword(e.target.value)} 
                      />
                      <div 
                        className="icon-right" 
                        onClick={() => setShowPw(p => !p)} 
                        style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', zIndex: 10 }}
                      >
                        {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                      </div>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, borderBottom: '1px solid var(--border)', paddingBottom: 24 }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, mb: 4 }}>ORGANIZATION</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Jurisdiction: {user?.state} / {user?.district}</p>
                  </div>
                  <div className="form-input" style={{ width: 340, opacity: 0.7, background: 'var(--bg-elevated)', border: '1px dashed var(--border)' }}>
                    Jan Vanni Civic Center
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, borderBottom: '1px solid var(--border)', paddingBottom: 24 }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, mb: 4 }}>CHANGE PHONE</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Secure access through mobile verification.</p>
                  </div>
                  <div style={{ display: 'flex', gap: 12, width: 340 }}>
                    <div style={{ background: 'var(--bg-elevated)', padding: '0 12px', borderRadius: 8, display: 'flex', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>+91</div>
                    <input className="form-input" value={phone} onChange={e => setPhone(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, mb: 4 }}>2FA SECURITY</h3>
                    <div className="badge badge-rejected" style={{ fontSize: '0.65rem' }}>DISABLED</div>
                  </div>
                  <button className="btn btn-secondary">Enable Protection</button>
                </div>
              </section>

              {success && <div className="toast toast-success" style={{ marginBottom: 20 }}>{success}</div>}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 40 }}>
                <button className="btn btn-secondary">Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdate} disabled={isUpdating}>
                  {isUpdating ? <span className="spinner" /> : 'Save Profile Changes'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="animate-fadeIn">
               <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>Interface Appearance</h3>
               <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 28 }}>Choose how Jan Vanni looks on your device.</p>
               
               <div className="grid-2" style={{ gap: 20 }}>
                  <div 
                    onClick={() => setTheme('dark')}
                    className={`card ${theme === 'dark' ? 'card-glow' : ''}`}
                    style={{ 
                      padding: 24, cursor: 'pointer', 
                      borderColor: theme === 'dark' ? 'var(--primary)' : 'var(--border)',
                      background: theme === 'dark' ? 'rgba(108,99,255,0.05)' : 'var(--bg-elevated)',
                      textAlign: 'center'
                    }}
                  >
                     <div style={{ width: 48, height: 48, borderRadius: 12, background: '#1A1D2E', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                        <Moon size={24} color="#6C63FF" />
                     </div>
                     <div style={{ fontWeight: 700, marginBottom: 4 }}>Dynamic Dark</div>
                     <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Midnight surface with vibrant primary highlights.</p>
                  </div>

                  <div 
                    onClick={() => setTheme('light')}
                    className={`card ${theme === 'light' ? 'card-glow' : ''}`}
                    style={{ 
                      padding: 24, cursor: 'pointer', 
                      borderColor: theme === 'light' ? 'var(--primary)' : 'var(--border)',
                      background: theme === 'light' ? 'rgba(108,99,255,0.05)' : '#F1F3F9',
                      textAlign: 'center'
                    }}
                  >
                     <div style={{ width: 48, height: 48, borderRadius: 12, background: '#FFF', border: '1px solid rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                        <Sun size={24} color="#6C63FF" />
                     </div>
                     <div style={{ fontWeight: 700, marginBottom: 4 }}>Classic Light</div>
                     <p style={{ fontSize: '0.75rem', color: '#585B73' }}>High-clarity mode for day-time administrative focus.</p>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="animate-fadeIn">
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 24 }}>Notification Preferences</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {Object.entries(notifs).map(([key, val]) => (
                  <div key={key} className="glass" style={{ padding: 20, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1')}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Receive alerts about {key.toLowerCase()} instantly.</div>
                    </div>
                    <Toggle checked={val} onChange={() => setNotifs(prev => ({ ...prev, [key]: !prev[key] }))} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'logs' && <MasterLogs />}
        </div>
      </div>
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <div
      onClick={onChange}
      style={{
        width: 44, height: 24, borderRadius: 12,
        background: checked ? 'var(--primary)' : 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        position: 'relative', cursor: 'pointer',
        transition: 'all 0.3s ease'
      }}
    >
      <div style={{
        position: 'absolute', top: 3,
        left: checked ? 23 : 3,
        width: 16, height: 16, borderRadius: '50%',
        background: '#fff', transition: 'all 0.3s ease',
        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
      }} />
    </div>
  );
}

function MasterLogs() {
  const { logs, fetchLogs } = useAuth();

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const exportToCSV = () => {
    if (logs.length === 0) return alert("No logs to export!");
    const headers = ["Date", "Category", "Message", "User"];
    const rows = logs.map(l => [
      new Date(l.date).toLocaleString(),
      l.category,
      l.message.replace(/,/g, ';'), // Sanitize for CSV
      l.user
    ]);
    
    let csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n"
      + rows.map(r => r.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `jan_vanni_audit_logs.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="animate-fadeIn">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>AUDIT LOGS</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Records Tracks: {logs.length}</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
           <button className="btn btn-primary btn-sm" onClick={exportToCSV}>
              Download Logs (Excel/CSV) <ArrowRight size={14} style={{ marginLeft: 6 }} />
           </button>
        </div>
      </div>
      
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: 180 }}>DATE</th>
              <th>CATEGORY</th>
              <th>MESSAGE</th>
              <th>USER</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
               <tr><td colSpan="4" style={{ textAlign: 'center', padding: 40, opacity: 0.5 }}>Syncing logs from database...</td></tr>
            ) : logs.map((log, i) => (
              <tr key={i}>
                <td style={{ fontSize: '0.75rem' }}>{new Date(log.date).toLocaleString()}</td>
                <td>
                   <span className={`badge badge-${(log.category || 'info').toLowerCase() === 'danger' ? 'rejected' : 'verified'}`} style={{ fontSize: '0.6rem' }}>
                      {log.category || 'Info'}
                   </span>
                </td>
                <td style={{ fontSize: '0.85rem' }}>{log.message}</td>
                <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{log.user}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
