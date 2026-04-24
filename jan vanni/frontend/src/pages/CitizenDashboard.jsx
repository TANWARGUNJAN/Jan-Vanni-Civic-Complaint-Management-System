import { useAuth } from '../context/AuthContext';
import { useComplaints } from '../context/ComplaintsContext';
import { FileText, Clock, CheckCircle, TrendingUp, PlusCircle, MapPin, ArrowRight } from 'lucide-react';
import { ComplaintCard, STATUS_CONFIG } from '../components/ComplaintComponents';

export default function CitizenDashboard({ onNavigate }) {
  const { user } = useAuth();
  const { getVisibleComplaints, getStatsForUser } = useComplaints();
  const myComplaints = getVisibleComplaints(user);
  const myStats = getStatsForUser(user);

  return (
    <div className="page-wrapper animate-fadeIn">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">
          Welcome back, <span className="gradient-text">{user.name.split(' ')[0]}</span> 👋
        </h1>
        <p className="page-subtitle">Track your civic complaints and their resolution status.</p>
      </div>

      {/* Quick action */}
      <div style={{
        background: 'linear-gradient(135deg, #6C63FF 0%, #4B44D6 60%, #FF6584 100%)',
        borderRadius: 20, padding: '24px 28px', marginBottom: 28,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20,
        boxShadow: '0 8px 32px rgba(108,99,255,0.4)',
      }}>
        <div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 6 }}>Report a Civic Issue</div>
          <div style={{ fontSize: '0.85rem', opacity: 0.85 }}>
            Submit a complaint about road damage, garbage, water supply, and more.
          </div>
        </div>
        <button id="quick-submit-btn" className="btn btn-lg" onClick={() => onNavigate('submit')}
          style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)', color: '#fff', whiteSpace: 'nowrap', flexShrink: 0 }}>
          <PlusCircle size={18} /> New Complaint
        </button>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { label: 'Total Submitted', value: myStats.total, icon: FileText, color: '#6C63FF', bg: 'rgba(108,99,255,0.15)' },
          { label: 'Pending Review', value: myStats.pending, icon: Clock, color: '#FFB800', bg: 'rgba(255,184,0,0.15)' },
          { label: 'Under Execution', value: (myStats.verified || 0) + (myStats.assigned || 0) + (myStats.workerAssigned || 0) + (myStats.inProgress || 0), icon: TrendingUp, color: '#38C9FF', bg: 'rgba(56,201,255,0.15)' },
          { label: 'Resolved Cases', value: myStats.resolved, icon: CheckCircle, color: '#43E97B', bg: 'rgba(67,233,123,0.15)' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="stat-card" style={{ animationDelay: `${i * 0.08}s` }}>
              <div className="stat-icon" style={{ background: s.bg }}>
                <Icon size={22} style={{ color: s.color }} />
              </div>
              <div className="stat-info">
                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* My Recent Complaints */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>My Recent Complaints</h2>
        <button className="btn btn-sm btn-outline" onClick={() => onNavigate('mycomplaints')}>
          View All <ArrowRight size={14} />
        </button>
      </div>

      {myComplaints.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>📭</div>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>No complaints yet</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 20 }}>
            Submit your first civic complaint to get started.
          </p>
          <button className="btn btn-primary" onClick={() => onNavigate('submit')}>
            <PlusCircle size={16} /> Submit a Complaint
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {myComplaints.slice(0, 3).map(c => (
            <ComplaintCard key={c.id} complaint={c} onClick={() => onNavigate('mycomplaints')} />
          ))}
          {myComplaints.length > 3 && (
            <button className="btn btn-secondary btn-full" onClick={() => onNavigate('mycomplaints')}>
              View {myComplaints.length - 3} more complaints <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}

      {/* Footer support text */}
       <div className="card" style={{ marginTop: 24, padding: '24px', background: 'rgba(108,99,255,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
         <div>
            <div style={{ fontWeight: 700, marginBottom: 8, fontSize: '0.9rem' }}>Citizen Support & Privacy</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: 400 }}>
              Your account security is our priority. If you need to update your access credentials, please submit a request to the Master administration.
            </p>
         </div>
         <button 
           className="btn btn-primary btn-sm" 
           onClick={() => {
             requestPasswordChange();
             alert('Password change request sent! Please check your email.');
           }}
           style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
         >
            Request Password Change
         </button>
       </div>
    </div>
  );
}
