import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useComplaints } from '../context/ComplaintsContext';
import { ComplaintCard, ComplaintModal } from '../components/ComplaintComponents';
import { Wrench, CheckCircle, Clock, MapPin, Play, CheckSquare } from 'lucide-react';

export default function WorkerDashboard({ onNavigate }) {
  const { user } = useAuth();
  const { complaints } = useComplaints();
  
  // Tasks specifically assigned to this worker
  const myTasks = complaints.filter(c => c.workerId === user.id);

  const stats = {
    new: myTasks.filter(c => c.status === 'worker_assigned').length,
    active: myTasks.filter(c => c.status === 'in_progress').length,
    done: myTasks.filter(c => c.status === 'resolved').length
  };

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Field Worker Portal 🏃</h1>
          <p className="page-subtitle">Executing repairs in <strong style={{ color: 'var(--primary-light)' }}>{user.district}, {user.state}</strong></p>
        </div>
        <div className="badge badge-medium" style={{ padding: '8px 16px', borderRadius: 12 }}>
          <MapPin size={14} style={{ marginRight: 6 }} /> {user.district}
        </div>
      </div>

      <div className="grid-3 mb-8">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(56,201,255,0.1)' }}><Clock size={20} color="#38C9FF" /></div>
          <div className="stat-info">
            <div className="stat-value" style={{ color: '#38C9FF' }}>{stats.new}</div>
            <div className="stat-label">New Tasks</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(255,138,0,0.1)' }}><Wrench size={20} color="#FF8A00" /></div>
          <div className="stat-info">
            <div className="stat-value" style={{ color: '#FF8A00' }}>{stats.active}</div>
            <div className="stat-label">In Progress</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(67,233,123,0.1)' }}><CheckCircle size={20} color="#43E97B" /></div>
          <div className="stat-info">
            <div className="stat-value" style={{ color: '#43E97B' }}>{stats.done}</div>
            <div className="stat-label">Done</div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>Your Local Tasks</h2>
      {myTasks.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🧘</div>
          <div style={{ fontWeight: 600 }}>No tasks currently</div>
          <p style={{ color: 'var(--text-secondary)' }}>You'll see reports here when a contractor assigns them to you.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {myTasks.filter(c => c.status !== 'resolved').map(c => (
            <ComplaintCard key={c.id} complaint={c} onClick={() => onNavigate('tasks')} />
          ))}
        </div>
      )}
    </div>
  );
}

export function WorkerTasksPage() {
  const { user } = useAuth();
  const { complaints, updateStatus } = useComplaints();
  const [tab, setTab] = useState('new');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState('');

  const myTasks = complaints.filter(c => c.workerId === user.id);
  const displayed = myTasks.filter(c => 
    tab === 'new' ? c.status === 'worker_assigned' :
    tab === 'active' ? c.status === 'in_progress' :
    c.status === 'resolved'
  );

  const handleAction = async (id, status, note) => {
    setLoading(id);
    await updateStatus(id, status, note);
    setLoading('');
  };

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">Job Queue</h1>
        <p className="page-subtitle">Update progress of your assigned maintenance tasks.</p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[
          { key: 'new',    label: '📋 New', count: myTasks.filter(c => c.status === 'worker_assigned').length },
          { key: 'active', label: '🛠️ Active', count: myTasks.filter(c => c.status === 'in_progress').length },
          { key: 'done',   label: '✅ Finished', count: myTasks.filter(c => c.status === 'resolved').length },
        ].map(t => (
          <button key={t.key} className={`btn btn-sm${tab === t.key ? ' btn-primary' : ' btn-secondary'}`}
            onClick={() => setTab(t.key)}>
            {t.label} {t.count > 0 && <span style={{ background: 'rgba(255,255,255,0.2)', padding: '1px 6px', borderRadius: 99, fontSize: '0.7rem' }}>{t.count}</span>}
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🛌</div>
          <div style={{ fontWeight: 600 }}>Queue Empty</div>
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
                  <button className="btn btn-sm btn-primary"
                    onClick={() => handleAction(c.id, 'in_progress', 'Technician has arrived at the site.')}
                    disabled={!!loading}>
                    {loading === c.id ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <><Play size={13} /> Accept & Start</>}
                  </button>
                ) : tab === 'active' ? (
                  <div style={{ color: 'var(--primary-light)', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Wrench size={14} /> Execution in progress...
                  </div>
                ) : null
              }
            />
          ))}
        </div>
      )}

      {selected && <ComplaintModal complaint={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
