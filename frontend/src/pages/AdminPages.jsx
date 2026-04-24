import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useComplaints } from '../context/ComplaintsContext';
import { FileText, CheckSquare, TrendingUp, Shield, CheckCircle, XCircle, UserCheck, ArrowRight, MapPin, Trash2 } from 'lucide-react';
import { ComplaintCard, ComplaintModal } from '../components/ComplaintComponents';

export default function AdminDashboard({ onNavigate }) {
  const { user } = useAuth();
  const { getVisibleComplaints, getStatsForUser } = useComplaints();
  
  const complaints = getVisibleComplaints(user);
  const stats = getStatsForUser(user);

  const isAdminLabel = user.role === 'cm' ? 'State Admin (CM)' : 'District Admin (DC)';
  const areaLabel = user.role === 'cm' ? user.state : `${user.district}, ${user.state}`;

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">{isAdminLabel}</h1>
          <p className="page-subtitle">Managing oversight for <strong style={{ color: 'var(--primary-light)' }}>{areaLabel}</strong></p>
        </div>
        <div className="badge badge-medium" style={{ padding: '8px 16px', borderRadius: 12 }}>
          <MapPin size={14} style={{ marginRight: 6 }} /> {user.district || user.state}
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { label: 'Total in Area',    value: stats.total,    icon: FileText,    color: '#6C63FF', bg: 'rgba(108,99,255,0.15)' },
          { label: 'Pending Review',   value: stats.pending,  icon: Shield,      color: '#FFB800', bg: 'rgba(255,184,0,0.15)' },
          { label: 'Verified',         value: stats.verified, icon: CheckCircle, color: '#38C9FF', bg: 'rgba(56,201,255,0.15)' },
          { label: 'Resolved Cases',   value: stats.resolved, icon: TrendingUp,  color: '#43E97B', bg: 'rgba(67,233,123,0.15)' },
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

      {/* Second Row */}
      <div className="grid-3" style={{ marginBottom: 28 }}>
        {[
          { label: 'Assigned (In Field)', value: (stats.assigned || 0) + (stats.workerAssigned || 0), color: '#A78BFA' },
          { label: 'Under Execution', value: stats.inProgress, color: '#FF8A00' },
          { label: 'Rejected / Invalid', value: stats.rejected, color: '#FF4D4D' },
        ].map((s, i) => (
          <div key={i} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
          Pending in {user.district || user.state}
          {stats.pending > 0 && <span className="nav-badge" style={{ marginLeft: 8 }}>{stats.pending}</span>}
        </h2>
        <button className="btn btn-sm btn-outline" onClick={() => onNavigate('verify')}>
          Review All <CheckSquare size={14} />
        </button>
      </div>

      {complaints.filter(c => c.status === 'pending').length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <div style={{ fontWeight: 600 }}>All Good!</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No pending complaints for your jurisdiction.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {complaints.filter(c => c.status === 'pending').slice(0, 3).map(c => (
            <ComplaintCard key={c.id} complaint={c} onClick={() => onNavigate('verify')} />
          ))}
          {complaints.filter(c => c.status === 'pending').length > 3 && (
            <button className="btn btn-secondary btn-full" onClick={() => onNavigate('verify')}>
              View all {complaints.filter(c => c.status === 'pending').length} pending reports <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function VerifyAssignPage() {
  const { user, getAllUsers } = useAuth();
  const { getVisibleComplaints, verifyComplaint, rejectComplaint, assignComplaint, resolveComplaint, deleteComplaint, checkPermission } = useComplaints();
  const [tab, setTab] = useState('pending');
  const [selected, setSelected] = useState(null);
  const [assigning, setAssigning] = useState(null); 
  const [loading, setLoading] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const [resolveNote, setResolveNote] = useState('');
  const [showReject, setShowReject] = useState(null);
  const [showResolve, setShowResolve] = useState(null);

  const complaints = getVisibleComplaints(user);
  const canAssign = checkPermission(user, 'assign');
  const canRemove = checkPermission(user, 'remove');

  // Filter authorities available to this admin
  const availableContractors = getAllUsers().filter(u => {
    if (u.role !== 'contractor') return false;
    if (user.role === 'cm') return u.state === user.state;
    if (user.role === 'dc') return u.district === user.district && u.state === user.state;
    return false;
  });

  const displayed = complaints.filter(c =>
    tab === 'pending' ? c.status === 'pending' :
    tab === 'verified' ? c.status === 'verified' :
    c.status === 'assigned' || c.status === 'worker_assigned'
  );

  const handleVerify = async (id) => {
    if (!canAssign) return;
    setLoading(id + '-verify');
    await verifyComplaint(id, user.id);
    setLoading('');
  };

  const handleReject = async (id) => {
    setLoading(id + '-reject');
    await rejectComplaint(id, rejectNote || 'Ineligible for resolution in this area.');
    setShowReject(null);
    setRejectNote('');
    setLoading('');
  };

  const handleAssign = async (complaintId, contractor) => {
    if (!canAssign) return;
    setLoading(complaintId + '-assign');
    await assignComplaint(complaintId, contractor.id, contractor.name);
    setAssigning(null);
    setLoading('');
  };

  const handleResolve = async (id) => {
    setLoading(id + '-resolve');
    await resolveComplaint(id, resolveNote || 'The reported issue has been verified as resolved by authority.');
    setShowResolve(null);
    setResolveNote('');
    setLoading('');
  };

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">Complaint Review</h1>
        <p className="page-subtitle">Governance Portal for <strong style={{ color: 'var(--primary-light)' }}>{user.district || user.state}</strong></p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[
          { key: 'pending', label: 'Unverified', count: complaints.filter(c => c.status === 'pending').length },
          { key: 'verified', label: 'Verified', count: complaints.filter(c => c.status === 'verified').length },
          { key: 'assigned', label: 'In Field', count: complaints.filter(c => c.status === 'assigned' || c.status === 'worker_assigned').length },
        ].map(t => (
          <button key={t.key} className={`btn btn-sm${tab === t.key ? ' btn-primary' : ' btn-secondary'}`}
            onClick={() => setTab(t.key)}>
            {t.label} {t.count > 0 && <span style={{ background: 'rgba(255,255,255,0.2)', padding: '1px 6px', borderRadius: 99, fontSize: '0.7rem' }}>{t.count}</span>}
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontWeight: 600 }}>Empty Queue</div>
          <p style={{ color: 'var(--text-secondary)' }}>No complaints matches this filter for {user.district || user.state}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {displayed.map(c => (
            <ComplaintCard
              key={c.cid}
              complaint={c}
              onClick={() => setSelected(c)}
              actions={
                <div style={{ display: 'flex', gap: 8, width: '100%', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {tab === 'pending' ? (
                      <>
                        <button id={`verify-${c.cid}`} className="btn btn-sm btn-success"
                          onClick={() => handleVerify(c.cid)} disabled={loading === c.cid + '-verify'}>
                          {loading === c.cid + '-verify' ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <><CheckCircle size={13} /> Verify & Pass</>}
                        </button>
                        <button className="btn btn-sm btn-primary" style={{ background: '#43E97B' }}
                          onClick={() => setShowResolve(c.cid)} disabled={!!loading}>
                          <CheckCircle size={13} /> Resolved
                        </button>
                        <button className="btn btn-sm btn-danger"
                          onClick={() => setShowReject(c.cid)} disabled={!!loading}>
                          <XCircle size={13} /> Close Case
                        </button>
                      </>
                    ) : tab === 'verified' ? (
                      <>
                        <button id={`assign-${c.cid}`} className="btn btn-sm btn-primary"
                          onClick={() => setAssigning(c)} disabled={!!loading}>
                          <UserCheck size={13} /> Assign to Local Contractor
                        </button>
                        <button className="btn btn-sm btn-success"
                          onClick={() => setShowResolve(c.cid)} disabled={!!loading}>
                          <CheckCircle size={13} /> Mark Resolved
                        </button>
                      </>
                    ) : (
                      <button className="btn btn-sm btn-success"
                        onClick={() => setShowResolve(c.cid)} disabled={!!loading}>
                        <CheckCircle size={13} /> Mark as Resolved
                      </button>
                    )}
                  </div>
                  {canRemove && (
                    <button className="btn btn-sm btn-outline-danger" onClick={() => { if(confirm('Permanently remove this complaint?')) deleteComplaint(c.cid); }}>
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                </div>
              }
            />
          ))}
        </div>
      )}

      {/* Modals same as before but with context-aware text */}
      {showReject && (
        <div className="modal-overlay" onClick={() => setShowReject(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Close Citizen Request</span>
              <button className="modal-close" onClick={() => setShowReject(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Official Rejection Note</label>
                <textarea className="form-input" placeholder="Explain why this cannot be resolved..."
                  value={rejectNote} onChange={e => setRejectNote(e.target.value)} style={{ minHeight: 80 }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReject(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleReject(showReject)}
                disabled={loading === showReject + '-reject'}>
                {loading === showReject + '-reject' ? <span className="spinner" /> : 'Confirm Closure'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showResolve && (
        <div className="modal-overlay" onClick={() => setShowResolve(null)}>
          <div className="modal animate-scaleIn" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header" style={{ borderBottom: '1px solid rgba(67, 233, 123, 0.2)' }}>
              <span className="modal-title" style={{ color: '#43E97B' }}>Confirm Problem Resolution</span>
              <button className="modal-close" onClick={() => setShowResolve(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Resolution Summary / Proof</label>
                <textarea 
                  className="form-input" 
                  placeholder="Provide clarity on how the problem was resolved (e.g., area cleaned, road patched)..."
                  value={resolveNote} 
                  onChange={e => setResolveNote(e.target.value)} 
                  style={{ minHeight: 100, border: '1px solid rgba(67, 233, 123, 0.2)' }} 
                />
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
                  This note will be visible to the citizen and stored in system logs.
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResolve(null)}>Back</button>
              <button className="btn btn-success" onClick={() => handleResolve(showResolve)}
                disabled={loading === showResolve + '-resolve'}
                style={{ background: '#43E97B' }}>
                {loading === showResolve + '-resolve' ? <span className="spinner" /> : 'Confirm Resolution'}
              </button>
            </div>
          </div>
        </div>
      )}

      {assigning && (
        <div className="modal-overlay" onClick={() => setAssigning(null)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Select Area Contractor</span>
              <button className="modal-close" onClick={() => setAssigning(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
                Listing registered contractors for <strong style={{color: 'var(--primary-light)'}}>{user.district || user.state}</strong>.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {availableContractors.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', opacity: 0.6 }}>No contractors registered for this area yet.</div>
                ) : availableContractors.map(contractor => (
                  <button key={contractor.id}
                    className="btn btn-secondary"
                    style={{ justifyContent: 'space-between', padding: '14px 18px' }}
                    onClick={() => handleAssign(assigning.id, contractor)}
                    disabled={!!loading}>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: 600 }}>{contractor.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{contractor.email}</div>
                    </div>
                    {loading === assigning.id + '-assign' ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <ArrowRight size={16} />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {selected && <ComplaintModal complaint={selected} onClose={() => setSelected(null)} allUsers={getAllUsers()} />}
    </div>
  );
}

export function AllComplaintsPage() {
  const { user, getAllUsers } = useAuth();
  const { getVisibleComplaints, deleteComplaint, checkPermission } = useComplaints();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const complaints = getVisibleComplaints(user);
  const canRemove = checkPermission(user, 'remove');

  const filtered = complaints.filter(c => {
    const matchSearch = !search || c.title.toLowerCase().includes(search.toLowerCase())
      || c.userName.toLowerCase().includes(search.toLowerCase())
      || c.id.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">District Records</h1>
        <p className="page-subtitle">{complaints.length} localized complaints in <strong style={{color: 'var(--white)'}}>{user.district || user.state}</strong></p>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <input className="form-input" placeholder="Search records..." value={search}
          onChange={e => setSearch(e.target.value)} style={{ maxWidth: 320 }} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['all', 'pending', 'verified', 'assigned', 'in_progress', 'resolved', 'rejected'].map(s => (
            <button key={s} className={`btn btn-sm${statusFilter === s ? ' btn-primary' : ' btn-secondary'}`}
              onClick={() => setStatusFilter(s)}>
              {s === 'all' ? 'All' : s.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map(c => (
          <ComplaintCard key={c.id} complaint={c} onClick={() => setSelected(c)} actions={
            canRemove && (
              <button className="btn btn-sm btn-outline-danger" onClick={() => { if(confirm('Permanently remove this complaint record?')) deleteComplaint(c.id); }}>
                <Trash2 size={13} /> Remove Record
              </button>
            )
          } />
        ))}
      </div>

      {selected && <ComplaintModal complaint={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export function AdminAnalyticsPage() {
  const { user } = useAuth();
  const { getVisibleComplaints, getStatsForUser } = useComplaints();
  
  const complaints = getVisibleComplaints(user);
  const stats = getStatsForUser(user);
  
  const resolutionRate = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;

  const byCat = complaints.reduce((acc, c) => {
    acc[c.category] = (acc[c.category] || 0) + 1;
    return acc;
  }, {});

  const catItems = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const maxCat = catItems[0]?.[1] || 1;

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">Area Statistics <span style={{ opacity: 0.6 }}>- {user.district || user.state}</span></h1>
        <p className="page-subtitle">Governance benchmarks for your jurisdiction.</p>
      </div>

      <div className="card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, rgba(67,233,123,0.08), rgba(56,201,255,0.05)', borderColor: 'rgba(67,233,123,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>AREA RESOLUTION RATE</div>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#43E97B' }}>{resolutionRate}%</div>
          </div>
        </div>
        <div className="progress">
          <div className="progress-bar" style={{ width: `${resolutionRate}%`, background: 'linear-gradient(90deg, #43E97B, #38C9FF)' }} />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 20 }}>Categorical Distribution</div>
          {[
            { label: 'Pending',     val: stats.pending,    color: '#FFB800' },
            { label: 'Verified',    val: stats.verified,   color: '#38C9FF' },
            { label: 'Field Work',  val: (stats.assigned || 0) + (stats.workerAssigned || 0), color: '#A78BFA' },
            { label: 'Under Execution', val: stats.inProgress, color: '#FF8A00' },
            { label: 'Resolved',    val: stats.resolved,   color: '#43E97B' },
            { label: 'Rejected',    val: stats.rejected,   color: '#FF4D4D' },
          ].map((s, i) => (
            <div key={i} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{s.label}</span>
                <span style={{ fontWeight: 700, color: s.color }}>{s.val}</span>
              </div>
              <div className="progress">
                <div className="progress-bar"
                  style={{ width: `${stats.total ? (s.val / stats.total) * 100 : 0}%`, background: s.color }} />
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 20 }}>Issue Categories</div>
          {catItems.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No data for {user.district || user.state}</p>
          ) : catItems.map(([cat, count], i) => (
            <div key={i} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{cat}</span>
                <span style={{ fontWeight: 700, color: 'var(--primary-light)' }}>{count}</span>
              </div>
              <div className="progress">
                <div className="progress-bar" style={{ width: `${(count / maxCat) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
