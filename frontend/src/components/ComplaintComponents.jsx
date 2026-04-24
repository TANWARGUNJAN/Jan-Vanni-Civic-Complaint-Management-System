import React, { useState } from 'react';
import { MapPin, Clock, User, CheckCircle, XCircle, Loader, PlayCircle, ShieldCheck, Activity, Building2, Camera, FileText } from 'lucide-react';
import { useComplaints } from '../context/ComplaintsContext';
import { useAuth } from '../context/AuthContext';

const STATUS_CONFIG = {
  pending:     { label: 'Pending',     cls: 'badge-pending',  icon: <Clock size={14} /> },
  verified:    { label: 'Verified',    cls: 'badge-verified',  icon: <CheckCircle size={14} /> },
  assigned:    { label: 'Assigned',    cls: 'badge-assigned',  icon: <MapPin size={14} /> },
  in_progress: { label: 'In Progress', cls: 'badge-progress',  icon: <Loader size={14} className="animate-spin" /> },
  resolved:    { label: 'Resolved',    cls: 'badge-resolved',  icon: <ShieldCheck size={14} /> },
  rejected:    { label: 'Rejected',    cls: 'badge-rejected',  icon: <XCircle size={14} /> },
};

const PRIORITY_CONFIG = {
  high:   { label: 'High',   color: '#6D28D9' },
  medium: { label: 'Medium', color: '#8B5CF6' },
  low:    { label: 'Low',    color: '#A78BFA' },
};

const CATEGORY_ICONS = {
  infrastructure: <Building2 size={16} />,
  sanitation:     <MapPin size={16} />,
  roads:          <Activity size={16} />,
  water:          <Activity size={16} />,
  electricity:    <Activity size={16} />,
  parks:          <Activity size={16} />,
  other:          <MapPin size={16} />,
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hrs  = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 60)  return `${mins}m ago`;
  if (hrs < 24)   return `${hrs}h ago`;
  return `${days}d ago`;
}

export function ComplaintCard({ complaint, onClick, actions }) {
  const status = STATUS_CONFIG[complaint.status] || STATUS_CONFIG.pending;
  const priority = PRIORITY_CONFIG[complaint.priority] || PRIORITY_CONFIG.medium;

  return (
    <div className="complaint-card" onClick={onClick} style={{ position: 'relative' }}>
      {/* Priority indicator */}
      <div style={{
        position: 'absolute', top: 0, left: 0, bottom: 0, width: 4,
        background: priority.color, borderRadius: '16px 0 0 16px',
      }} />
      <div style={{ paddingLeft: 8 }}>
        <div className="complaint-card-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ color: 'var(--primary-light)' }}>{CATEGORY_ICONS[complaint.category]}</span>
              <span className="complaint-title">{complaint.title}</span>
            </div>
            <span className="complaint-id" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
              #{complaint.cid}
            </span>
          </div>
          <span className={`badge ${status.cls}`}>
            {status.icon} {status.label}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <p style={{ flex: 1, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 10, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {complaint.description}
          </p>
          {complaint.image && (
            <div style={{ width: 64, height: 60, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', flexShrink: 0 }}>
              <img src={complaint.image} alt="Evidence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
        </div>

        <div className="complaint-meta">
          <span><User size={12} /> {complaint.userName}</span>
          <span style={{ fontWeight: 600 }}>
            <MapPin size={12} /> {complaint.location?.slice(0, 30)}{complaint.location?.length > 30 ? '…' : ''}
          </span>
          {complaint.image && (
            <span style={{ color: 'var(--primary-light)', fontWeight: 800, background: 'rgba(139, 92, 246, 0.1)', padding: '2px 8px', borderRadius: 6, fontSize: '0.65rem', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Camera size={10} /> Photo Evidence
            </span>
          )}
          <span><Clock size={12} /> {timeAgo(complaint.createdAt)}</span>
          {complaint.assignedToName && <span><User size={12} /> {complaint.assignedToName}</span>}
        </div>

        {actions && (
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export function ComplaintTimeline({ timeline }) {
  const dotColors = {
    submitted:   'rgba(139, 92, 246, 0.2)',
    verified:    'rgba(139, 92, 246, 0.3)',
    assigned:    'rgba(139, 92, 246, 0.4)',
    in_progress: 'rgba(139, 92, 246, 0.5)',
    resolved:    'rgba(139, 92, 246, 0.6)',
    rejected:    'rgba(139, 92, 246, 0.1)',
  };
  const dotIcons = {
    submitted: <FileText size={10} />, verified: <CheckCircle size={10} />, assigned: <MapPin size={10} />,
    in_progress: <Loader size={10} />, resolved: <ShieldCheck size={10} />, rejected: <XCircle size={10} />,
  };

  return (
    <div className="timeline">
      {[...timeline].reverse().map((item, i) => (
        <div key={i} className="timeline-item">
          <div className="timeline-dot" style={{ background: dotColors[item.status] || 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <span style={{ fontSize: '0.75rem' }}>{dotIcons[item.status] || '•'}</span>
          </div>
          <div className="timeline-content">
            <div className="timeline-title">{STATUS_CONFIG[item.status]?.label || item.status}</div>
            <div className="timeline-desc">{item.note}</div>
            <div className="timeline-time">{new Date(item.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ComplaintModal({ complaint, onClose, adminActions, authorityActions, allUsers = [] }) {
  const { user } = useAuth();
  const { updateStatus, checkPermission } = useComplaints();
  const [loading, setLoading] = useState(false);
  const [resNote, setResNote] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  if (!complaint) return null;
  
  const canUpdate = checkPermission(user, 'update');
  
  const handleStatusUpdate = async () => {
     if (!resNote) return;
     setLoading(true);
     await updateStatus(complaint.cid, 'resolved', resNote);
     setLoading(false);
     setIsResolving(false);
  };

  const handleSimpleStatusUpdate = async (status) => {
     setLoading(true);
     const notes = {
        in_progress: 'Administrative official started regional health field execution.',
        rejected: 'Case closed by governance review due to jurisdictional policy.',
        pending: 'Case reset to pending review.'
     };
     await updateStatus(complaint.cid, status, notes[status] || `Status set to ${status}`);
     setLoading(false);
  };

  const status = STATUS_CONFIG[complaint.status] || STATUS_CONFIG.pending;
  const priority = PRIORITY_CONFIG[complaint.priority] || PRIORITY_CONFIG.medium;
  
  const complainant = allUsers.find(u => String(u.id) === String(complaint.userId)) || { name: complaint.userName, avatar: 'U' };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">{complaint.title}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>#{complaint.cid}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className={`badge ${status.cls}`}>{status.icon} {status.label}</span>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Details grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {/* Citizen info */}
            <div style={{ background: 'rgba(139, 92, 246, 0.08)', padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(139, 92, 246, 0.15)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: '0.9rem', border: '2px solid rgba(255,255,255,0.1)' }}>
                  {complainant.avatar || complainant.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Registered Complainant</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--primary-light)' }}>
                    {complainant.name}
                  </div>
                </div>
            </div>
            
            {[
              { label: 'Category', value: complaint.category },
              { label: 'Location', value: complaint.location },
              { label: 'Priority', value: <span style={{ color: priority.color, fontWeight: 600 }}>{priority.label}</span> },
              { label: 'Created', value: new Date(complaint.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) },
              { label: 'Updated', value: new Date(complaint.updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) },
              complaint.verifiedBy && { label: 'Verified by', value: 'Admin' },
              complaint.assignedToName && { label: 'Assigned to', value: complaint.assignedToName },
            ].filter(Boolean).map((row, i) => (
              <div key={i} style={{ background: 'var(--bg-elevated)', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>{row.label}</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{row.value}</div>
              </div>
            ))}
          </div>

          {/* Description */}
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Description</div>
            <p style={{ fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>{complaint.description}</p>
          </div>

          {/* Photo Evidence */}
          {complaint.image && (
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Photo Evidence</div>
              <div style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', maxWidth: '100%', height: 260, background: 'var(--bg-elevated)' }}>
                <img src={complaint.image} alt="Citizen Evidence" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
            </div>
          )}

          {/* Resolution note */}
          {complaint.resolutionNote && (
            <div style={{ background: 'rgba(139, 92, 246, 0.08)', border: '1px solid rgba(139, 92, 246, 0.25)', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ fontSize: '0.75rem', color: '#8B5CF6', marginBottom: 6, fontWeight: 600 }}>Resolution Note</div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{complaint.resolutionNote}</p>
            </div>
          )}

          {/* Timeline */}
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Timeline</div>
            <ComplaintTimeline timeline={complaint.timeline || []} />
          </div>

          {/* Action panels */}
          {adminActions}
          {authorityActions}

          {/* Core Life-cycle Engine (Visible to Admins/Contractors) */}
          {canUpdate && complaint.status !== 'resolved' && complaint.status !== 'rejected' && (
              <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 20 }}>
                 <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--primary-light)', marginBottom: 16 }}>GOVERNANCE LIFECYCLE CONTROLS</div>
                 
                 {isResolving ? (
                    <div className="animate-fadeIn">
                       <textarea 
                          className="form-input" 
                          placeholder="Please provide an official resolution note for the citizen..."
                          value={resNote}
                          onChange={e => setResNote(e.target.value)}
                          style={{ minHeight: 100, marginBottom: 12, border: '1px solid rgba(67,233,123,0.3)', background: 'rgba(67,233,123,0.02)' }}
                       />
                       <div style={{ display: 'flex', gap: 10 }}>
                          <button className="btn btn-primary btn-success" onClick={handleStatusUpdate} disabled={!resNote || loading}>
                             {loading ? <Loader className="animate-spin" size={16} /> : <CheckCircle size={16} style={{ marginRight: 8 }} />} Confirm Resolution
                          </button>
                          <button className="btn btn-secondary" onClick={() => setIsResolving(false)} disabled={loading}>Cancel</button>
                       </div>
                    </div>
                 ) : (
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                       {complaint.status !== 'in_progress' && (
                          <button className="btn btn-primary" style={{ background: '#7C3AED' }} onClick={() => handleSimpleStatusUpdate('in_progress')} disabled={loading}>
                             {loading ? <Loader className="animate-spin" size={16} /> : <PlayCircle size={16} style={{ marginRight: 8 }} />} Start Field Execution
                          </button>
                       )}
                       <button className="btn btn-primary btn-success" onClick={() => setIsResolving(true)} disabled={loading}>
                          <CheckCircle size={16} style={{ marginRight: 8 }} /> Mark as Resolved
                       </button>
                       <button className="btn btn-danger" style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#6D28D9', border: '1px solid rgba(139, 92, 246, 0.2)' }} onClick={() => handleSimpleStatusUpdate('rejected')} disabled={loading}>
                          <XCircle size={16} style={{ marginRight: 8 }} /> Reject Case
                       </button>
                    </div>
                 )}
              </div>
           )}
        </div>
      </div>
    </div>
  );
}

export { STATUS_CONFIG, PRIORITY_CONFIG, CATEGORY_ICONS, timeAgo };
