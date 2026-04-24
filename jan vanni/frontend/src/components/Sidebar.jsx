import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useComplaints } from '../context/ComplaintsContext';
import {
  LayoutDashboard, FileText, PlusCircle, CheckSquare, Users, Settings,
  LogOut, Bell, Search, ChevronDown, TrendingUp, Shield, Wrench, Menu, X, Play,
  HelpCircle
} from 'lucide-react';

const ROLE_CONFIG = {
  citizen: {
    color: 'var(--citizen)',
    gradient: 'linear-gradient(135deg, #38C9FF22, #38C9FF08)',
    border: 'rgba(56,201,255,0.3)',
    label: 'Citizen',
    emoji: '👤',
  },
  cm: {
    color: '#FF6584',
    gradient: 'linear-gradient(135deg, #FF658422, #FF658408)',
    border: 'rgba(255,101,132,0.3)',
    label: 'State Admin (CM)',
    emoji: '🏢',
  },
  dc: {
    color: '#38C9FF',
    gradient: 'linear-gradient(135deg, #38C9FF22, #38C9FF08)',
    border: 'rgba(56,201,255,0.3)',
    label: 'District Admin (DC)',
    emoji: '🏛️',
  },
  contractor: {
    color: '#43E97B',
    gradient: 'linear-gradient(135deg, #43E97B22, #43E97B08)',
    border: 'rgba(67,233,123,0.3)',
    label: 'Contractor',
    emoji: '🏗️',
  },
  worker: {
    color: '#FFB800',
    gradient: 'linear-gradient(135deg, #FFB80022, #FFB80008)',
    border: 'rgba(255,184,0,0.3)',
    label: 'Field Worker',
    emoji: '🏃',
  },
  master: {
    color: '#A78BFA',
    gradient: 'linear-gradient(135deg, #A78BFA22, #A78BFA08)',
    border: 'rgba(167,139,250,0.3)',
    label: 'Master Admin',
    emoji: '👑',
  },
};

const NAV_ITEMS = {
  citizen: [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'submit', icon: PlusCircle, label: 'Report Issue' },
    { id: 'mycomplaints', icon: FileText, label: 'My activity' },
  ],
  cm: [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Governance' },
    { id: 'verify', icon: CheckSquare, label: 'State Queue', badge: 'pending' },
    { id: 'allcomplaints', icon: FileText, label: 'State Archives' },
    { id: 'analytics', icon: TrendingUp, label: 'State Analytics' },
  ],
  dc: [
    { id: 'dashboard', icon: LayoutDashboard, label: 'District Hub' },
    { id: 'verify', icon: CheckSquare, label: 'Verify & Assign', badge: 'pending' },
    { id: 'allcomplaints', icon: FileText, label: 'District Records' },
    { id: 'analytics', icon: TrendingUp, label: 'District Analysis' },
  ],
  contractor: [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Operations' },
    { id: 'assigned', icon: Wrench, label: 'Field Execution', badge: 'assigned' },
  ],
  worker: [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Duty Portal' },
    { id: 'tasks', icon: Play, label: 'Execution List', badge: 'worker' },
  ],
  master: [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Command Center' },
    { id: 'groupmembers', icon: Users, label: 'Hierarchy & Team' },
    { id: 'submit', icon: PlusCircle, label: 'Global Entry' },
  ],
};

export default function Sidebar({ activePage, onNavigate }) {
  const { user, logout } = useAuth();
  const { getVisibleComplaints } = useComplaints();
  const [collapsed, setCollapsed] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  if (!user) return null;

  const cfg = ROLE_CONFIG[user.role] || ROLE_CONFIG.citizen;
  const navItems = NAV_ITEMS[user.role] || NAV_ITEMS.citizen;
  const visibleComplaints = getVisibleComplaints(user);

  const pendingCount = visibleComplaints.filter(c => c.status === 'pending').length;
  const assignedCount = visibleComplaints.filter(c => c.status === 'assigned').length;
  const workerCount = visibleComplaints.filter(c => c.status === 'worker_assigned').length;

  const getBadge = (badge) => {
    if (badge === 'pending') return pendingCount;
    if (badge === 'assigned') return assignedCount;
    if (badge === 'worker') return workerCount;
    return 0;
  };

  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}
      style={{ width: collapsed ? 64 : 260, transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1)' }}>

      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🏛️</div>
        {!collapsed && (
          <div>
            <div className="sidebar-logo-text">Jan Vanni</div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>CIVIC SYSTEM</div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', flexShrink: 0 }}>
          {collapsed ? <Menu size={18} /> : <X size={18} />}
        </button>
      </div>

      {/* Role badge */}
      {!collapsed && (
        <div style={{ padding: '12px 16px 12px' }}>
          <div style={{
            background: cfg.gradient, border: `1px solid ${cfg.border}`,
            borderRadius: 12, padding: '14px',
            display: 'flex', alignItems: 'center', gap: 12,
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
          }}>
            <span style={{ fontSize: '1.4rem' }}>{cfg.emoji}</span>
            <div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>Active Session</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: cfg.color }}>{cfg.label}</div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="sidebar-nav">
        {!collapsed && <div className="sidebar-section-label">Navigation</div>}
        {navItems.map(item => {
          const Icon = item.icon;
          const badgeCount = item.badge ? getBadge(item.badge) : 0;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              className={`nav-item${activePage === item.id ? ' active' : ''}`}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              style={{ width: '100%', textAlign: 'left', justifyContent: collapsed ? 'center' : 'flex-start' }}>
              <Icon className="nav-icon" size={18} />
              {!collapsed && <span style={{ flex: 1 }}>{item.label}</span>}
              {!collapsed && badgeCount > 0 && <span className="nav-badge">{badgeCount}</span>}
            </button>
          );
        })}

        {!collapsed && <div className="sidebar-section-label" style={{ marginTop: 12 }}>System</div>}
        <button
          className={`nav-item${activePage === 'settings' ? ' active' : ''}`}
          onClick={() => onNavigate('settings')}
          title={collapsed ? 'Account' : undefined}
          style={{ width: '100%', textAlign: 'left', justifyContent: collapsed ? 'center' : 'flex-start' }}>
          <Settings className="nav-icon" size={18} />
          {!collapsed && 'Account Settings'}
        </button>
        <button
          className={`nav-item${activePage === 'help' ? ' active' : ''}`}
          onClick={() => onNavigate('help')}
          title={collapsed ? 'Help & Feedback' : undefined}
          style={{ width: '100%', textAlign: 'left', justifyContent: collapsed ? 'center' : 'flex-start' }}>
          <HelpCircle className="nav-icon" size={18} />
          {!collapsed && 'Help & Feedback'}
        </button>
      </nav>

      {/* User profile footer */}
      <div className="sidebar-footer">
        <div style={{ position: 'relative' }}>
          <button
            className="nav-item"
            style={{ width: '100%', justifyContent: collapsed ? 'center' : 'flex-start', border: '1px solid var(--border)', borderRadius: 12 }}
            onClick={() => setShowProfile(p => !p)}>
            <div className="avatar avatar-sm" style={{ background: cfg.color, color: '#000', fontWeight: 700, fontSize: '0.75rem', flexShrink: 0 }}>
              {user.avatar || user.name?.[0]?.toUpperCase()}
            </div>
            {!collapsed && (
              <>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.name}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.email}
                  </div>
                </div>
                <ChevronDown size={14} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
              </>
            )}
          </button>

          {showProfile && (
            <div style={{
              position: 'absolute', bottom: '100%', left: 0, right: 0, marginBottom: 8,
              background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12,
              overflow: 'hidden', animation: 'slideDown 0.2s ease',
            }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{user.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</div>
                <span className={`badge badge-${user.role}`} style={{ marginTop: 6 }}>{user.role}</span>
              </div>
              <button
                onClick={logout}
                style={{ width: '100%', padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, color: '#FF6B6B', fontSize: '0.85rem', fontWeight: 500 }}>
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
