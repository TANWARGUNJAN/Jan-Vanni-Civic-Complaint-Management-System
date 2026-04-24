import React, { useState, useCallback, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getComplaintCoords } from '../data/coordinates';
import { X, MapPin, RefreshCw } from 'lucide-react';

// ─── Status config ───────────────────────────────────────────
const STATUS_CONFIG = {
  pending:         { color: '#FF4D4D', fill: '#FF4D4D', label: 'Pending',  radius: 9 },
  verified:        { color: '#38C9FF', fill: '#38C9FF', label: 'Verified', radius: 8 },
  assigned:        { color: '#FFB800', fill: '#FFB800', label: 'Assigned', radius: 8 },
  worker_assigned: { color: '#FF8A00', fill: '#FF8A00', label: 'In Progress', radius: 8 },
  resolved:        { color: '#43E97B', fill: '#43E97B', label: 'Resolved', radius: 7 },
  rejected:        { color: '#94A3B8', fill: '#94A3B8', label: 'Rejected', radius: 6 },
};

const getStatusCfg = (status) => STATUS_CONFIG[status] || STATUS_CONFIG.pending;

// ─── Small helper to slightly jitter overlapping markers ─────
function jitter(coord, idx) {
  const offset = 0.012 * (idx % 5);
  const angle = (idx * 137.5 * Math.PI) / 180;
  return [
    coord[0] + offset * Math.cos(angle),
    coord[1] + offset * Math.sin(angle),
  ];
}

// ─── Map reset view button ────────────────────────────────────
function ResetViewButton() {
  const map = useMap();
  return (
    <button
      onClick={() => map.setView([22.5, 80], 5)}
      title="Reset view to India"
      style={{
        position: 'absolute', bottom: 90, right: 12, zIndex: 1000,
        background: '#1E293B', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 8, padding: '6px 10px', color: '#94A3B8',
        cursor: 'pointer', fontSize: '0.7rem', fontWeight: 700,
        display: 'flex', alignItems: 'center', gap: 5,
        boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'; }}
      onMouseLeave={e => { e.currentTarget.style.color = '#94A3B8'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
    >
      <MapPin size={12} /> Reset View
    </button>
  );
}

// ─── Main map component ──────────────────────────────────────
export default function ComplaintsMap({ complaints = [], onViewComplaint }) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showMap, setShowMap] = useState(true);

  // Group complaints by district+status for clustering info
  const filtered = filterStatus === 'all'
    ? complaints
    : complaints.filter(c => c.status === filterStatus);

  // Deduplicate coords for jitter
  const coordCount = {};
  const markers = filtered.map(c => {
    const base = getComplaintCoords(c);
    const key = `${base[0]},${base[1]}`;
    coordCount[key] = (coordCount[key] || 0) + 1;
    const idx = coordCount[key] - 1;
    const pos = jitter(base, idx);
    return { complaint: c, pos };
  });

  const statusCounts = {};
  complaints.forEach(c => {
    statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
  });

  return (
    <div className="card animate-fadeIn" style={{ borderRadius: 24, overflow: 'hidden', padding: 0, marginTop: 24 }}>
      {/* ─── Map Header ─── */}
      <div style={{
        padding: '16px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(255,255,255,0.02)',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,77,77,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MapPin size={18} color="#FF4D4D" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
              Civic Complaints Live Map
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 1 }}>
              {filtered.length} complaint{filtered.length !== 1 ? 's' : ''} plotted • India jurisdiction view
            </div>
          </div>
        </div>

        {/* Legend chips */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
            statusCounts[key] > 0 && (
              <button
                key={key}
                onClick={() => setFilterStatus(filterStatus === key ? 'all' : key)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '4px 10px', borderRadius: 999, cursor: 'pointer',
                  background: filterStatus === key ? cfg.color + '22' : 'rgba(255,255,255,0.04)',
                  border: `1.5px solid ${filterStatus === key ? cfg.color + '80' : 'rgba(255,255,255,0.08)'}`,
                  color: filterStatus === key ? cfg.color : 'var(--text-muted)',
                  fontSize: '0.68rem', fontWeight: 700,
                  transition: 'all 0.2s',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.color, boxShadow: `0 0 5px ${cfg.color}60`, flexShrink: 0 }} />
                {cfg.label} ({statusCounts[key] || 0})
              </button>
            )
          ))}
          {filterStatus !== 'all' && (
            <button
              onClick={() => setFilterStatus('all')}
              style={{ padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--text-muted)', fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer' }}
            >
              All
            </button>
          )}
        </div>
      </div>

      {/* ─── Map ─── */}
      <div style={{ position: 'relative', height: 480 }}>
        <MapContainer
          center={[22.5, 80]}
          zoom={5}
          style={{ height: '100%', width: '100%', background: '#0F172A' }}
          zoomControl={true}
          attributionControl={false}
        >
          {/* Dark tile layer — free, no API key needed */}
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          />

          <ResetViewButton />

          {markers.map(({ complaint: c, pos }, idx) => {
            const cfg = getStatusCfg(c.status);
            const isPending = c.status === 'pending';
            return (
              <CircleMarker
                key={c._id || c.cid || idx}
                center={pos}
                radius={cfg.radius}
                pathOptions={{
                  color: cfg.color,
                  fillColor: cfg.fill,
                  fillOpacity: isPending ? 0.9 : 0.7,
                  weight: isPending ? 2.5 : 1.5,
                  opacity: 1,
                }}
                eventHandlers={{
                  click: () => setSelectedComplaint(c),
                  mouseover: (e) => {
                    e.target.setStyle({ fillOpacity: 1, weight: 3 });
                  },
                  mouseout: (e) => {
                    e.target.setStyle({ fillOpacity: isPending ? 0.9 : 0.7, weight: isPending ? 2.5 : 1.5 });
                  },
                }}
              >
                <Popup
                  className="jv-map-popup"
                  closeButton={false}
                >
                  <div style={{ minWidth: 200, fontFamily: 'Inter, sans-serif' }}>
                    <div style={{ fontSize: '0.6rem', fontWeight: 800, color: cfg.color, letterSpacing: '0.08em', marginBottom: 2 }}>
                      {cfg.label.toUpperCase()} • {c.cid}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#fff', marginBottom: 6 }}>
                      {c.title}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#94A3B8', display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span>📍 {c.district ? `${c.district}, ` : ''}{c.state}</span>
                      <span>🏷 {c.category?.toUpperCase()}</span>
                      <span style={{ color: c.priority === 'high' ? '#FF4D4D' : c.priority === 'medium' ? '#FFB800' : '#43E97B' }}>
                        ⚡ {(c.priority || 'medium').toUpperCase()} PRIORITY
                      </span>
                      <span>🕐 {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    {onViewComplaint && (
                      <button
                        onClick={() => { onViewComplaint(c); setSelectedComplaint(null); }}
                        style={{
                          marginTop: 10, width: '100%', padding: '6px', borderRadius: 6,
                          background: cfg.color + '22', color: cfg.color, border: `1px solid ${cfg.color}40`,
                          fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer',
                        }}
                      >
                        View Full Report →
                      </button>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>

        {/* ─── Floating stat badges ─── */}
        <div style={{
          position: 'absolute', top: 14, left: 14, zIndex: 900,
          display: 'flex', flexDirection: 'column', gap: 6,
        }}>
          {[
            { label: 'Total', value: complaints.length, color: '#fff' },
            { label: 'Critical', value: complaints.filter(c => c.status === 'pending' && c.priority === 'high').length, color: '#FF4D4D' },
          ].map(s => (
            <div key={s.label} style={{
              background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10,
              padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.value}</span>
              <span style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 600 }}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Map footer ─── */}
      <div style={{
        padding: '10px 20px',
        borderTop: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 16,
        background: 'rgba(255,255,255,0.01)',
        fontSize: '0.68rem', color: 'var(--text-muted)',
      }}>
        <span>🔴 Click any dot to view complaint details</span>
        <span>•</span>
        <span>📍 Markers placed at district / state level</span>
        <span>•</span>
        <span>🔍 Scroll to zoom · Drag to pan</span>
      </div>
    </div>
  );
}
