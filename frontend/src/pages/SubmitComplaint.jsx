import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useComplaints } from '../context/ComplaintsContext';
import { AlertCircle, CheckCircle, MapPin, Image, PlusCircle, X } from 'lucide-react';
import LOCATIONS from '../data/locations.json';
import SearchableSelect from '../components/SearchableSelect';

const CATEGORIES = [
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'sanitation', label: 'Sanitation' },
  { value: 'roads', label: 'Roads & Potholes' },
  { value: 'water', label: 'Water Supply' },
  { value: 'electricity', label: 'Electricity' },
  { value: 'parks', label: 'Parks & Recreation' },
  { value: 'other', label: 'Other' },
];

const PRIORITIES = [
  { value: 'high', label: 'High — Safety/health risk' },
  { value: 'medium', label: 'Medium — Inconvenience' },
  { value: 'low', label: 'Low — Minor issue' },
];

export default function SubmitComplaint() {
  const { user } = useAuth();
  const { submitComplaint } = useComplaints();

  const [form, setForm] = useState({
    title: '', description: '', category: '', state: '', district: '', priority: 'medium', location: '',
    lat: null, lng: null, image: null, imageFile: null
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [detectingLoc, setDetectingLoc] = useState(false);

  const STATES = Object.keys(LOCATIONS);
  const districtsInState = form.state ? LOCATIONS[form.state] : [];

  const update = (field) => (e) => {
    const val = e.target.value;
    if (field === 'state') {
      setForm(f => ({ ...f, state: val, district: '' }));
    } else {
      setForm(f => ({ ...f, [field]: val }));
    }
    setErrors(errs => ({ ...errs, [field]: '' }));
  };

  const validate = () => {
    const err = {};
    if (!form.title.trim() || form.title.length < 10) err.title = 'Title must be at least 10 characters';
    if (!form.description.trim() || form.description.length < 20) err.description = 'Description must be at least 20 characters';
    if (!form.category) err.category = 'Please select a category';
    if (!form.state) err.state = 'Please select your state';
    if (!form.district) err.district = 'Please select your district';
    if (!form.location.trim()) err.location = 'Specific location is required';
    return err;
  };

  const detectLocation = () => {
    setDetectingLoc(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setForm(f => ({
            ...f,
            lat: latitude,
            lng: longitude,
            location: `GPS: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
          }));
          setDetectingLoc(false);
        },
        () => {
          setForm(f => ({ ...f, location: 'Location detection failed — please enter manually' }));
          setDetectingLoc(false);
        }
      );
    } else {
      setDetectingLoc(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, image: 'Image should be less than 5MB' }));
        return;
      }
      const imageUrl = URL.createObjectURL(file);
      setForm(f => ({ ...f, image: imageUrl, imageFile: file }));
      setErrors(prev => ({ ...prev, image: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (Object.keys(err).length > 0) { setErrors(err); return; }
    setLoading(true);
    const { imageFile, ...formData } = form;
    const res = await submitComplaint({
      userId: user?._id || user?.id || null,
      userName: user?.name || 'Citizen',
      desc: formData.description,
      ...formData,
      imageFile: imageFile, // Pass the actual file for storage upload
    });
    setLoading(false);
    if (res.success) {
      setSuccess(res.complaint);
      setForm({ title: '', description: '', category: '', state: '', district: '', priority: 'medium', location: '', lat: null, lng: null, image: null, imageFile: null });
    }
  };

  if (success) {
    return (
      <div className="page-wrapper animate-fadeIn">
        <div className="card" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', padding: 56 }}>
          <div style={{
            width: 80, height: 80, background: 'rgba(67,233,123,0.15)', border: '2px solid rgba(67,233,123,0.3)',
            borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2rem', margin: '0 auto 20px',
          }}><CheckCircle size={40} color="#43E97B" /></div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 8 }}>Complaint Submitted!</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>
            Your complaint <strong style={{ color: '#6C63FF' }}>#{success.id}</strong> has been submitted successfully.
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 32 }}>
            Routed to: <strong style={{ color: 'var(--primary-light)' }}>{success.state} ({success.district})</strong>. Track progress in "My Complaints".
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => setSuccess(null)}>
              <PlusCircle size={16} /> Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper animate-fadeIn">
      <div className="page-header">
        <h1 className="page-title">Submit a Grievance</h1>
        <p className="page-subtitle">File a complaint to be reviewed by district authorities.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Title */}
            <div className="form-group">
              <label className="form-label">Complaint Title *</label>
              <input id="complaint-title" className={`form-input${errors.title ? ' error' : ''}`}
                type="text" placeholder="e.g. Broken street light on Main Road"
                value={form.title} onChange={update('title')} />
              {errors.title && <span className="form-error"><AlertCircle size={12} /> {errors.title}</span>}
              <span className="form-hint">{form.title.length}/100 characters</span>
            </div>

            {/* Category + Priority */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select id="complaint-category" className={`form-input${errors.category ? ' error' : ''}`}
                  value={form.category} onChange={update('category')}>
                  <option value="">Select category...</option>
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                {errors.category && <span className="form-error"><AlertCircle size={12} /> {errors.category}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input" value={form.priority} onChange={update('priority')}>
                  {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
            </div>

            {/* State + District Selection */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">State *</label>
                <SearchableSelect
                  id="complaint-state"
                  className={errors.state ? 'error' : ''}
                  options={STATES.map(s => ({ value: s, label: s }))}
                  placeholder="Select State..."
                  value={form.state}
                  onChange={val => update('state')({ target: { value: val } })}
                />
                {errors.state && <span className="form-error"><AlertCircle size={12} /> {errors.state}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">District *</label>
                <SearchableSelect
                  id="complaint-district"
                  className={errors.district ? 'error' : ''}
                  options={districtsInState.map(d => ({ value: d, label: d }))}
                  placeholder="Select District..."
                  value={form.district}
                  onChange={val => update('district')({ target: { value: val } })}
                  disabled={!form.state}
                />
                {errors.district && <span className="form-error"><AlertCircle size={12} /> {errors.district}</span>}
              </div>
            </div>

            {/* Location */}
            <div className="form-group">
              <label className="form-label">Landmark / Precise Address *</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <input id="complaint-location" className={`form-input${errors.location ? ' error' : ''}`}
                  type="text" placeholder="Street name, landmark..."
                  value={form.location} onChange={update('location')} style={{ flex: 1 }} />
                <button type="button" className="btn btn-secondary btn-icon-only"
                  onClick={detectLocation} disabled={detectingLoc} title="Detect my location"
                  style={{ flexShrink: 0 }}>
                  {detectingLoc ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <MapPin size={18} />}
                </button>
              </div>
              {errors.location && <span className="form-error"><AlertCircle size={12} /> {errors.location}</span>}

              {/* Map Preview */}
              {(form.lat || form.location.trim().length > 3) && (
                <div style={{ marginTop: 16, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', height: 180, background: 'var(--bg-elevated)', position: 'relative' }} className="animate-fadeIn">
                  <iframe
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    scrolling="no"
                    marginHeight="0"
                    marginWidth="0"
                    src={form.lat && form.lng
                      ? `https://maps.google.com/maps?q=${form.lat},${form.lng}&t=&z=15&ie=UTF8&iwloc=&output=embed`
                      : `https://maps.google.com/maps?q=${encodeURIComponent(form.location + (form.district ? `, ${form.district}` : '') + (form.state ? `, ${form.state}` : '') + ', India')}&t=&z=15&ie=UTF8&iwloc=&output=embed`
                    }
                    style={{ filter: 'invert(90%) hue-rotate(180deg) brightness(95%) contrast(90%)' }}
                  />
                  <div style={{ position: 'absolute', bottom: 8, right: 8, background: 'rgba(0,0,0,0.6)', padding: '4px 8px', borderRadius: 4, fontSize: '0.65rem', color: '#fff' }}>
                    {form.lat ? 'GPS Active' : 'Address Search'} Pin
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea id="complaint-description" className={`form-input${errors.description ? ' error' : ''}`}
                placeholder="Provide a detailed description of the issue. Include when it started, how many people are affected, and any relevant observations..."
                value={form.description} onChange={update('description')}
                style={{ minHeight: 140 }} />
              {errors.description && <span className="form-error"><AlertCircle size={12} /> {errors.description}</span>}
              <span className="form-hint">{form.description.length} characters (min 20)</span>
            </div>

            {/* Image upload */}
            <div className="form-group">
              <label className="form-label">Photo Evidence (optional)</label>
              <input type="file" id="image-upload" hidden accept="image/*" onChange={handleImageUpload} />
              <div
                className="upload-area"
                onClick={() => document.getElementById('image-upload').click()}
                style={{ cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
              >
                {form.image ? (
                  <div style={{ position: 'relative', width: '100%', height: 160 }}>
                    <img src={form.image} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }} />
                    <button
                      type="button"
                      className="btn-icon-only"
                      onClick={(e) => { e.stopPropagation(); setForm(f => ({ ...f, image: null })); }}
                      style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,77,77,0.9)', color: '#fff', borderRadius: '50%', width: 24, height: 24, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <Image size={28} style={{ color: 'var(--text-muted)', margin: '0 auto 10px' }} />
                    <div style={{ fontWeight: 500, marginBottom: 4 }}>Click to upload or drag & drop</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>PNG, JPG up to 5MB</div>
                  </>
                )}
              </div>
              {errors.image && <span className="form-error"><AlertCircle size={12} /> {errors.image}</span>}
            </div>

            <button type="submit" id="submit-complaint-btn" className="btn btn-primary btn-full btn-lg" disabled={loading}>
              {loading ? <span className="spinner" /> : <><CheckCircle size={18} /> Submit Complaint</>}
            </button>
          </div>
        </form>

        {/* Sidebar tips */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div style={{ fontWeight: 700, marginBottom: 14, fontSize: '0.9rem' }}>Complaint Flow</div>
            {[
              { step: 1, label: 'You submit', desc: 'Complaint is logged with Pending status', color: '#6C63FF' },
              { step: 2, label: 'Admin reviews', desc: 'Admin verifies your complaint', color: '#38C9FF' },
              { step: 3, label: 'Assigned', desc: 'Assigned to a contractor/authority', color: '#A78BFA' },
              { step: 4, label: 'Work begins', desc: 'Authority works on the issue', color: '#FF8A00' },
              { step: 5, label: 'Resolved ✓', desc: 'Issue fixed & complaint closed', color: '#43E97B' },
            ].map((s, i, arr) => (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: i < arr.length - 1 ? 12 : 0 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                  background: `${s.color}22`, border: `1px solid ${s.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.7rem', fontWeight: 700, color: s.color,
                }}>{s.step}</div>
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: s.color }}>{s.label}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ background: 'rgba(108,99,255,0.08)', borderColor: 'rgba(108,99,255,0.25)' }}>
            <div style={{ fontWeight: 700, marginBottom: 10, fontSize: '0.9rem', color: 'var(--primary-light)' }}>Tips for Resolution</div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                'Be specific — mention street names, landmarks',
                'Include photos for evidence',
                'Mention how many people are affected',
                'Select the correct category for faster routing',
              ].map((tip, i) => (
                <li key={i} style={{ display: 'flex', gap: 8, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span style={{ color: '#6C63FF', flexShrink: 0 }}>→</span> {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
