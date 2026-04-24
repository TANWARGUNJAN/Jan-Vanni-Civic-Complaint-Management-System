import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useComplaints } from '../context/ComplaintsContext';
import { ComplaintCard, ComplaintModal, STATUS_CONFIG } from '../components/ComplaintComponents';
import { Filter } from 'lucide-react';

export default function MyComplaints() {
  const { user } = useAuth();
  const { getVisibleComplaints } = useComplaints();
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const all = getVisibleComplaints(user);
  const filtered = filter === 'all' ? all : all.filter(c => c.status === filter);

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">My Complaints</h1>
        <p className="page-subtitle">{all.length} complaint{all.length !== 1 ? 's' : ''} submitted</p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {['all', 'pending', 'verified', 'assigned', 'in_progress', 'resolved', 'rejected'].map(s => (
          <button key={s} className={`btn btn-sm${filter === s ? ' btn-primary' : ' btn-secondary'}`}
            onClick={() => setFilter(s)}>
            {s === 'all' ? 'All' : STATUS_CONFIG[s]?.label || s}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📭</div>
          <div style={{ fontWeight: 600 }}>No complaints found</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: 6 }}>
            {filter === 'all' ? 'You haven\'t submitted any complaints yet.' : `No complaints with status "${filter}".`}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(c => (
            <ComplaintCard key={c.id} complaint={c} onClick={() => setSelected(c)} />
          ))}
        </div>
      )}

      {selected && (
        <ComplaintModal complaint={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
