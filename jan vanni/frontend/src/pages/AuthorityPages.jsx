import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useComplaints } from '../context/ComplaintsContext';
import { ComplaintCard, ComplaintModal } from '../components/ComplaintComponents';
import { Wrench, CheckCircle, Clock, TrendingUp, UserPlus, ArrowRight, MapPin } from 'lucide-react';

export default function AuthorityDashboard({ onNavigate }) {
  const { user } = useAuth();
  const { getVisibleComplaints } = useComplaints();
  const myTasks = getVisibleComplaints(user);

  const isWorker = user.role === 'worker';
  const dashboardTitle = isWorker ? 'Field Worker Portal 🏃' : 'Contractor Dashboard 🛠️';

  const myStats = {
    new:        myTasks.filter(c => c.status === 'assigned' || c.status === 'worker_assigned').length,
    fieldWork:  myTasks.filter(c => c.status === 'in_progress').length,
    resolved:   myTasks.filter(c => c.status === 'resolved').length,
    total:      myTasks.length,
  };

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">{dashboardTitle}</h1>
          <p className="page-subtitle">Managed tasks for <strong style={{ color: 'var(--primary-light)' }}>{user.district || user.state}</strong></p>
        </div>
        <div className="badge badge-medium" style={{ padding: '8px 16px', borderRadius: 12 }}>
          <MapPin size={14} style={{ marginRight: 6 }} /> {user.district || user.state}
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { label: 'Total Volume',      value: myStats.total,      icon: Wrench,       color: '#6C63FF', bg: 'rgba(108,99,255,0.15)' },
          { label: isWorker ? 'Assigned to Me' : 'Pending Delegation', value: myStats.new, icon: UserPlus, color: '#FFB800', bg: 'rgba(255,184,0,0.15)' },
          { label: 'Under Execution',  value: myStats.fieldWork,  icon: TrendingUp,   color: '#FF8A00', bg: 'rgba(255,138,0,0.15)' },
          { label: 'Resolved Tasks',     value: myStats.resolved,   icon: CheckCircle,  color: '#43E97B', bg: 'rgba(67,233,123,0.15)' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="stat-card">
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

      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>Immediate Actions</h2>
      {myTasks.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📋</div>
          <div style={{ fontWeight: 600 }}>No active assignments</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Waiting for district authority to assign new work.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {myTasks.slice(0, 3).map(c => (
            <ComplaintCard key={c.id} complaint={c} onClick={() => onNavigate('assigned')} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AssignedTasksPage() {
  const { user, getAllUsers } = useAuth();
  const { getVisibleComplaints, assignWorker, updateStatus, checkPermission } = useComplaints();
  const [tab, setTab] = useState('new');
  const [selected, setSelected] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [loading, setLoading] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [showResolveModal, setShowResolveModal] = useState(null);

  const allTasks = getVisibleComplaints(user);
  const canAssign = checkPermission(user, 'assign');
  const canUpdate = checkPermission(user, 'update');
  
  // Workers in this contractor's area
  const areaWorkers = getAllUsers().filter(u => 
    u.role === 'worker' && u.state === user.state && (user.role === 'dc' || u.district === user.district)
  );

  const displayed = allTasks.filter(c =>
    tab === 'new' ? (c.status === 'assigned' || c.status === 'worker_assigned') :
    tab === 'field' ? (c.status === 'in_progress') :
    c.status === 'resolved'
  );

  const handleAssignWorker = async (complaintId, worker) => {
    if (!canAssign) return;
    setLoading(complaintId + '-worker');
    await assignWorker(complaintId, worker.id, worker.name);
    setAssigning(null);
    setLoading('');
  };

  const handleStartWork = async (complaintId) => {
    if (!canUpdate) return;
    setLoading(complaintId + '-start');
    await updateStatus(complaintId, 'in_progress', 'Field worker started the execution.');
    setLoading('');
  };

  const handleResolve = async (id) => {
    if (!canUpdate || !resolutionNote.trim()) return;
    setLoading(id + '-resolve');
    await updateStatus(id, 'resolved', resolutionNote);
    setShowResolveModal(null);
    setResolutionNote('');
    setLoading('');
  };

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">{user.role === 'worker' ? 'Task List' : 'Execution Queue'}</h1>
        <p className="page-subtitle">Track and manage service requests in <strong style={{color: 'var(--white)'}}>{user.district || user.state}</strong>.</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[
          { key: 'new',    label: '📋 Orders', count: allTasks.filter(c => c.status === 'assigned' || c.status === 'worker_assigned').length },
          { key: 'field',  label: '🏗️ Active',   count: allTasks.filter(c => c.status === 'in_progress').length },
          { key: 'resolved', label: '✅ Done',     count: allTasks.filter(c => c.status === 'resolved').length },
        ].map(t => (
          <button key={t.key} className={`btn btn-sm${tab === t.key ? ' btn-primary' : ' btn-secondary'}`}
            onClick={() => setTab(t.key)}>
            {t.label} {t.count > 0 && <span style={{ background: 'rgba(255,255,255,0.2)', padding: '1px 6px', borderRadius: 99, fontSize: '0.7rem' }}>{t.count}</span>}
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📭</div>
          <div style={{ fontWeight: 600 }}>No tasks here</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {displayed.map(c => (
            <ComplaintCard
              key={c.id}
              complaint={c}
              onClick={() => setSelected(c)}
              actions={
                tab === 'new' ? (
                  <>
                    {c.status === 'assigned' && canAssign && (
                      <button className="btn btn-sm btn-primary" onClick={() => setAssigning(c)} disabled={!!loading}>
                        <UserPlus size={13} /> Delegate Worker
                      </button>
                    )}
                    {(c.status === 'worker_assigned' || (c.status === 'assigned' && !canAssign)) && canUpdate && (
                      <button className="btn btn-sm btn-outline" onClick={() => handleStartWork(c.id)} disabled={!!loading}>
                        {loading === c.id + '-start' ? <span className="spinner" /> : <><TrendingUp size={13} /> Start Work</>}
                      </button>
                    )}
                    {c.status === 'worker_assigned' && !canUpdate && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--primary-light)', fontWeight: 600 }}>Delegated to: {c.workerName}</div>
                    )}
                  </>
                ) : tab === 'field' && canUpdate ? (
                  <button className="btn btn-sm btn-success" onClick={() => setShowResolveModal(c)} disabled={!!loading}>
                    <CheckCircle size={13} /> Complete & Resolve
                  </button>
                ) : null
              }
            />
          ))}
        </div>
      )}

      {/* Assign Worker Modal */}
      {assigning && (
        <div className="modal-overlay" onClick={() => setAssigning(null)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Delegate to Field Staff</span>
              <button className="modal-close" onClick={() => setAssigning(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
                Listing registered workers in <strong style={{color: 'var(--primary-light)'}}>{user.district || user.state}</strong>.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {areaWorkers.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', opacity: 0.6 }}>No workers registered for this area yet.</div>
                ) : areaWorkers.map(worker => (
                  <button key={worker.id}
                    className="btn btn-secondary"
                    style={{ justifyContent: 'space-between', padding: '14px 18px' }}
                    onClick={() => handleAssignWorker(assigning.id, worker)}
                    disabled={!!loading}>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: 600 }}>{worker.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{worker.email}</div>
                    </div>
                    {loading === assigning.id + '-worker' ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <ArrowRight size={16} />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resolve modal */}
      {showResolveModal && (
        <div className="modal-overlay" onClick={() => setShowResolveModal(null)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">✅ Close Execution</span>
              <button className="modal-close" onClick={() => setShowResolveModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Work Completion Report *</label>
                <textarea className="form-input" placeholder="Summarize the work completed..."
                  value={resolutionNote} onChange={e => setResolutionNote(e.target.value)} style={{ minHeight: 100 }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResolveModal(null)}>Cancel</button>
              <button className="btn btn-success" onClick={() => handleResolve(showResolveModal.id)}
                disabled={!resolutionNote.trim() || loading === showResolveModal.id + '-resolve'}>
                {loading === showResolveModal.id + '-resolve' ? <span className="spinner" /> : 'Confirm Completion'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selected && <ComplaintModal complaint={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
