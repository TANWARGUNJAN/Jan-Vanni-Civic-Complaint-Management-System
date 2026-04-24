import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Shield, UserCheck, Phone, MapPin, Building2 } from 'lucide-react';
import SearchableSelect from './SearchableSelect';
import LOCATIONS from '../data/locations.json';

const STATES = Object.keys(LOCATIONS);

// ─── Google Sign-In Wrapper ──────────────────────────
function GoogleSignInWrapper({ onError }) {
  const { googleLogin } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSuccess = async (credentialResponse) => {
    setLoading(true);
    const result = await googleLogin(credentialResponse.credential);
    setLoading(false);
    if (!result.success) {
      onError && onError(result.error || 'Google login failed');
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => onError && onError('Google sign-in was cancelled or failed.')}
        theme="filled_black"
        shape="pill"
        width="100%"
        text="continue_with"
      />
      {loading && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.7)', borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span className="spinner" style={{ width: 18, height: 18 }} />
        </div>
      )}
    </div>
  );
}

// ─── OR divider ─────────────────────────────────────
function OrDivider() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0' }}>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.06em' }}>
        OR CONTINUE WITH EMAIL
      </span>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
    </div>
  );
}


// ─── Signup Form ─────────────────────────────────────
export function SignupPage({ onToggle }) {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const availableDistricts = state ? LOCATIONS[state] : [];

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!agree) { setError('Please agree to the Terms of Service and Privacy Policy'); return; }
    setError('');
    setLoading(true);
    const res = await signup({ email, password, name, phone, state, district, role: 'citizen' });
    setLoading(false);
    if (!res.success) setError(res.error);
  };

  return (
    <div className="auth-form animate-fadeIn">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 }}>
        <div style={{
          width: 60, height: 60,
          background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
          borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(139,92,246,0.3)', marginBottom: 12, color: '#fff'
        }}><Building2 size={32} /></div>
        <h2 className="auth-title" style={{ fontSize: '1.6rem', marginBottom: 4 }}>Create your account.</h2>
        <p className="auth-subtitle" style={{ fontSize: '0.85rem' }}>Join the Jan Vanni civic network today.</p>
      </div>

      {error && (
        <div className="toast toast-error" style={{ marginBottom: 14 }}>
          <Shield size={15} /> {error}
        </div>
      )}

      <GoogleSignInWrapper onError={setError} />
      <OrDivider />

      <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="form-group">
          <label className="form-label">Full Name <span style={{ color: '#8B5CF6' }}>*</span></label>
          <div className="form-input-icon">
            <UserCheck className="icon" size={16} />
            <input className="form-input" placeholder="Enter your full name" value={name} onChange={e => setName(e.target.value)} required />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Email Address <span style={{ color: '#8B5CF6' }}>*</span></label>
          <div className="form-input-icon">
            <Mail className="icon" size={16} />
            <input className="form-input" type="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Phone Number <span style={{ color: '#8B5CF6' }}>*</span></label>
          <div className="form-input-icon">
            <Phone className="icon" size={16} />
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ background: 'var(--bg-elevated)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '0 12px', display: 'flex', alignItems: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>+91</div>
              <input className="form-input" style={{ flex: 1 }} placeholder="Enter your phone number" value={phone} onChange={e => setPhone(e.target.value)} required />
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ gap: 12 }}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
               <Building2 size={14} color="#8B5CF6" /> State <span style={{ color: '#8B5CF6' }}>*</span>
            </label>
            <SearchableSelect
              options={STATES.map(s => ({ value: s, label: s }))}
              placeholder="Select State"
              value={state}
              onChange={val => { setState(val); setDistrict(''); }}
            />
          </div>
          <div className="form-group">
             <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
               <MapPin size={14} color="#8B5CF6" /> District <span style={{ color: '#8B5CF6' }}>*</span>
            </label>
            <SearchableSelect
              options={availableDistricts.map(d => ({ value: d, label: d }))}
              placeholder={state ? 'Select District' : 'Select State first'}
              value={district}
              onChange={val => setDistrict(val)}
              disabled={!availableDistricts.length}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Password <span style={{ color: '#8B5CF6' }}>*</span></label>
          <div className="form-input-icon">
            <Lock className="icon" size={16} />
            <input className="form-input" type={showPw ? 'text' : 'password'} placeholder="Min 6 characters" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
            <span className="icon-right" onClick={() => setShowPw(p => !p)}>
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} style={{ width: 16, height: 16, cursor: 'pointer', accentColor: 'var(--primary)' }} />
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            I agree to the <span className="text-primary">Terms of Service</span> and <span className="text-primary">Privacy Policy</span>
          </label>
        </div>

        <button type="submit" className="btn btn-primary btn-full btn-lg" style={{ marginTop: 8 }} disabled={loading}>
          {loading ? <span className="spinner" /> : <>Sign Up <ArrowRight size={18} /></>}
        </button>

        <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Already have an account? <button type="button" className="btn" style={{ background: 'none', color: 'var(--primary)', padding: 0, fontSize: 'inherit', fontWeight: 600 }} onClick={onToggle}>Log In</button>
        </p>
      </form>
    </div>
  );
}

// ─── Login Form ──────────────────────────────────────
export function LoginPage({ onToggle }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await login({ email, password });
    setLoading(false);
    if (!res.success) setError(res.error || 'Invalid email or password');
  };

  if (forgotMode) {
    return (
      <div className="auth-form animate-fadeIn">
        <button className="btn btn-sm" style={{ background: 'none', color: 'var(--text-secondary)', padding: '4px 0', fontSize: '0.85rem', marginBottom: 12 }} onClick={() => setForgotMode(false)}>
          ← Back to Login
        </button>
        <h2 className="auth-title">Reset Password</h2>
        <p className="auth-subtitle" style={{ marginBottom: 20 }}>Contact your system administrator to reset your password.</p>
        <div className="toast toast-error" style={{ marginTop: 12 }}>
          <Shield size={15} /> Password resets are managed by the system admin. Please contact them directly.
        </div>
      </div>
    );
  }

  return (
    <div className="auth-form animate-fadeIn">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
        <div style={{
          width: 60, height: 60,
          background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
          borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(139,92,246,0.3)', marginBottom: 12, color: '#fff'
        }}><Building2 size={32} /></div>
        <h2 className="auth-title" style={{ fontSize: '1.6rem', marginBottom: 4 }}>Welcome back.</h2>
        <p className="auth-subtitle" style={{ fontSize: '0.85rem' }}>Log in to your Jan Vanni account.</p>
      </div>

      {error && (
        <div className="toast toast-error" style={{ marginBottom: 16 }}>
          <Shield size={15} /> {error}
        </div>
      )}

      <GoogleSignInWrapper onError={setError} />

      <OrDivider />

      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <div className="form-input-icon">
            <Mail className="icon" size={16} />
            <input className="form-input" type="email" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label">Password</label>
            <button type="button" className="btn" style={{ background: 'none', color: 'var(--text-muted)', fontSize: '0.78rem', padding: 0 }} onClick={() => setForgotMode(true)}>
              Forgot password?
            </button>
          </div>
          <div className="form-input-icon">
            <Lock className="icon" size={16} />
            <input className="form-input" type={showPw ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required />
            <span className="icon-right" onClick={() => setShowPw(p => !p)}>
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </span>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-full btn-lg" style={{ marginTop: 8 }} disabled={loading}>
          {loading ? <span className="spinner" /> : <>Log In <ArrowRight size={18} /></>}
        </button>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          New to Jan Vanni? <button type="button" className="btn" style={{ background: 'none', color: 'var(--primary)', padding: 0, fontSize: 'inherit', fontWeight: 600 }} onClick={onToggle}>Create Account</button>
        </p>
      </form>
    </div>
  );
}
