import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { useComplaints } from './context/ComplaintsContext';

import AuthPage from './pages/AuthPage';
import Sidebar from './components/Sidebar';

// Citizen pages
import CitizenDashboard from './pages/CitizenDashboard';
import SubmitComplaint from './pages/SubmitComplaint';
import MyComplaints from './pages/MyComplaints';

// Admin / Governance pages
import AdminDashboard, { VerifyAssignPage, AllComplaintsPage, AdminAnalyticsPage } from './pages/AdminPages';

// Contractor pages
import AuthorityDashboard, { AssignedTasksPage } from './pages/AuthorityPages';

// Worker pages
import WorkerDashboard, { WorkerTasksPage } from './pages/WorkerPages';

// Master pages
import MasterDashboard, { GroupMembersPage } from './pages/MasterPages';

// Shared
import SettingsPage from './pages/SettingsPage';
import HelpPage from './pages/HelpPage';

import { Bell, Search } from 'lucide-react';

function Topbar({ activePage }) {
  const { user } = useAuth();
  const [search, setSearch] = useState('');

  const PAGE_TITLES = {
    dashboard:    'Jan Vanni Portal',
    submit:       'Report Civic Problem',
    mycomplaints: 'Personal Activity',
    allcomplaints:'District Archives',
    verify:       'Verification Queue',
    analytics:    'Area Intelligence',
    tasks:        'Execution List',
    assigned:     'Contract Deliverables',
    groupmembers: 'Hierarchy & Team',
    settings:     'Account Settings',
  };

  return (
    <div className="topbar">
      <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
        {PAGE_TITLES[activePage] || 'Portal Overview'}
      </div>
      <div className="topbar-search" style={{ marginLeft: 'auto' }}>
        <Search className="topbar-search-icon" size={15} />
        <input placeholder="Search ID or Keyword..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
           <div style={{ textAlign: 'right', display: 'none', md: 'block' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--white)' }}>{user?.name}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{user?.email}</div>
           </div>
           <button style={{ position: 'relative', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-secondary)' }}>
             <Bell size={17} />
             <span className="notif-dot" />
           </button>
           <div className="avatar avatar-sm" style={{ background: 'linear-gradient(135deg,#6C63FF,#FF6584)', color: '#fff', fontWeight: 700, fontSize: '0.75rem' }}>
             {user?.avatar || user?.name?.[0]}
           </div>
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const { user, loading, isMaintenance } = useAuth();
  const [page, setPage] = useState('dashboard');

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', background: 'var(--bg)', flexDirection: 'column', gap: 20 }}>
        <div className="sidebar-logo-icon animate-pulse" style={{ fontSize: '4rem' }}>🏛️</div>
        <div className="animate-fadeIn" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, letterSpacing: '0.1em' }}>JAN VANNI</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Civic Excellence • System Loading</div>
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;

  // Maintenance Check
  if (isMaintenance && user.role !== 'master') {
    return (
      <div className="flex-center" style={{ height: '100vh', background: 'var(--bg)', flexDirection: 'column', padding: 20, textAlign: 'center' }}>
         <div style={{ fontSize: '4rem', marginBottom: 20 }}>🚧</div>
         <h1 style={{ fontSize: '2rem', fontWeight: 900, marginBottom: 12 }}>Portal Sync Stopped</h1>
         <p style={{ color: 'var(--text-secondary)', maxWidth: 460 }}>
            The Master Administrator has temporarily paused site access for system updates. 
            Please check back later or contact your department head.
         </p>
         <button className="btn btn-primary" style={{ marginTop: 24, padding: '12px 32px' }} onClick={() => window.location.reload()}>
            Try Refreshing <RefreshCw size={18} style={{ marginLeft: 8 }} />
         </button>
      </div>
    );
  }

  const renderPage = () => {
    switch (page) {
      // Shared
      case 'settings':      return <SettingsPage />;
      case 'help':          return <HelpPage />;

      // Citizen
      case 'submit':       return <SubmitComplaint onNavigate={setPage} />;
      case 'mycomplaints': return <MyComplaints />;

      // Admin (CM / DC)
      case 'allcomplaints': return <AllComplaintsPage />;
      case 'verify':        return <VerifyAssignPage />;
      case 'analytics':     return <AdminAnalyticsPage />;

      // Contractor
      case 'assigned': return <AssignedTasksPage />;

      // Worker
      case 'tasks': return <WorkerTasksPage />;

      // Master 👑
      case 'groupmembers': return <GroupMembersPage onNavigate={setPage} />;

      // Dashboard Switch
      case 'dashboard':
      default:
        if (user.role === 'master')    return <MasterDashboard onNavigate={setPage} />;
        if (user.role === 'cm' || user.role === 'dc') return <AdminDashboard onNavigate={setPage} />;
        if (user.role === 'contractor') return <AuthorityDashboard onNavigate={setPage} />;
        if (user.role === 'worker')     return <WorkerDashboard onNavigate={setPage} />;
        return <CitizenDashboard onNavigate={setPage} />;
    }
  };

  return (
    <div className="app-layout">
      <div className="bg-mesh" />
      <Sidebar activePage={page} onNavigate={setPage} />
      <div className="main-content">
        <Topbar activePage={page} />
        {renderPage()}
      </div>
    </div>
  );
}

export default AppContent;
