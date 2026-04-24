import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Shield, CheckCircle, UserCheck, Phone, MapPin, Building2 } from 'lucide-react';

const GOOGLE_ICON = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const STATES_DISTRICTS = {
  'Haryana': ['Gurgaon', 'Faridabad', 'Panipat', 'Ambala', 'Hisar', 'Karnal', 'Rohtak', 'Sonipat'],
  'Uttar Pradesh': ['Noida', 'Lucknow', 'Meerut', 'Kanpur', 'Agra', 'Ghaziabad', 'Varanasi', 'Prayagraj'],
  'Delhi': ['New Delhi', 'North Delhi', 'South Delhi', 'East Delhi', 'West Delhi', 'Central Delhi'],
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Aurangabad', 'Solapur'],
  'Karnataka': ['Bangalore', 'Mysore', 'Hubli', 'Mangalore', 'Belgaum'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy'],
  'Punjab': ['Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala', 'Bathinda'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Kota', 'Ajmer', 'Bikaner']
};

const STATES = Object.keys(STATES_DISTRICTS);

export function SignupPage({ onToggle }) {
  const { signup, googleSignIn, loading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');

  const availableDistricts = state ? STATES_DISTRICTS[state] : [];

  const handleStateChange = (e) => {
    setState(e.target.value);
    setDistrict(''); // Reset district when state changes
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!agree) {
      setError('Please agree to the Terms of Service and Privacy Policy');
      return;
    }
    setError('');
    const res = await signup({ email, password, name, phone, state, district });
    if (!res.success) setError(res.error);
  };

  const onGoogleClick = async () => {
    setError('');
    const res = await googleSignIn();
    if (!res?.success) {
      setError(res?.error || 'Google Sign-Up Failed');
    }
  };

  return (
    <div className="auth-form animate-fadeIn">
      {/* Branding Logo */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
        <div style={{
          width: 60, height: 60,
          background: 'linear-gradient(135deg, #6C63FF, #4B44D6)',
          borderRadius: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, boxShadow: '0 8px 24px rgba(108,99,255,0.3)',
          marginBottom: 12
        }}>🏛️</div>
        <h2 className="auth-title" style={{ fontSize: '1.6rem', marginBottom: 4 }}>Create your account.</h2>
        <p className="auth-subtitle" style={{ fontSize: '0.85rem' }}>Join the Jan Vanni civic network today.</p>
      </div>

      {error && (
        <div className="toast toast-error" style={{ marginBottom: 20 }}>
          <Shield size={15} /> {error}
        </div>
      )}

      <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="form-group">
          <label className="form-label">Full Name <span style={{ color: '#FF6584' }}>*</span></label>
          <div className="form-input-icon">
            <UserCheck className="icon" size={16} />
            <input className="form-input" placeholder="Enter your full name" value={name} onChange={e => setName(e.target.value)} required />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Email Address <span style={{ color: '#FF6584' }}>*</span></label>
          <div className="form-input-icon">
            <Mail className="icon" size={16} />
            <input className="form-input" type="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Phone Number <span style={{ color: '#FF6584' }}>*</span></label>
          <div className="form-input-icon">
            <Phone className="icon" size={16} />
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{
                background: 'var(--bg-elevated)', border: '1.5px solid var(--border)', 
                borderRadius: 'var(--radius-md)', padding: '0 12px', display: 'flex', 
                alignItems: 'center', fontSize: '0.9rem', color: 'var(--text-muted)'
              }}>+91</div>
              <input className="form-input" style={{ flex: 1 }} placeholder="Enter your phone number" value={phone} onChange={e => setPhone(e.target.value)} required />
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ gap: 12 }}>
          <div className="form-group">
            <label className="form-label">State <span style={{ color: '#FF6584' }}>*</span></label>
            <div className="form-input-icon">
              <Building2 className="icon" size={16} />
              <select className="form-input" style={{ paddingLeft: 44 }} value={state} onChange={handleStateChange} required>
                <option value="">Select State</option>
                {STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">District <span style={{ color: '#FF6584' }}>*</span></label>
            <div className="form-input-icon">
              <MapPin className="icon" size={16} />
              <select className="form-input" style={{ paddingLeft: 44 }} value={district} onChange={e => setDistrict(e.target.value)} required disabled={!availableDistricts.length}>
                <option value="">{state ? "Select District" : "Wait..."}</option>
                {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Password <span style={{ color: '#FF6584' }}>*</span></label>
          <div className="form-input-icon">
            <Lock className="icon" size={16} />
            <input 
              className="form-input" 
              type={showPw ? 'text' : 'password'} 
              placeholder="Min 6 characters" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required minLength={6} 
            />
            <span className="icon-right" onClick={() => setShowPw(p => !p)}>
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <input 
            type="checkbox" 
            checked={agree} 
            onChange={e => setAgree(e.target.checked)}
            style={{ width: 16, height: 16, cursor: 'pointer', accentColor: 'var(--primary)' }}
          />
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            I agree to the <span className="text-primary hover-underline">Terms of Service</span> and <span className="text-primary hover-underline">Privacy Policy</span>
          </label>
        </div>

        <button type="submit" className="btn btn-primary btn-full btn-lg" style={{ marginTop: 8 }} disabled={loading}>
          {loading ? <span className="spinner" /> : <>Sign Up <ArrowRight size={18} /></>}
        </button>

        <div className="divider" style={{ margin: '8px 0' }}>OR</div>

        <button type="button" className="btn btn-secondary btn-full" onClick={onGoogleClick} style={{ justifyContent: 'center', gap: 10 }}>
          <GOOGLE_ICON /> Sign Up with Google
        </button>

        <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Already have an account? <button type="button" className="btn" style={{ background: 'none', color: 'var(--primary-light)', padding: 0, fontSize: 'inherit', fontWeight: 600 }} onClick={onToggle}>Log In</button>
        </p>
      </form>
    </div>
  );
}

export function LoginPage({ onToggle }) {
  const { login, googleSignIn, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const res = await login({ email, password });
    if (!res.success) setError(res.error);
  };

  const onGoogleClick = async () => {
    setError('');
    const res = await googleSignIn();
    if (!res?.success) {
      setError(res?.error || 'Google Sign-In Failed');
    }
  };

  if (forgotMode) {
    return (
      <div className="auth-form animate-fadeIn">
        <div style={{ marginBottom: 12 }}>
          <button className="btn btn-sm" style={{ background: 'none', color: 'var(--text-secondary)', padding: '4px 0', fontSize: '0.85rem' }}
            onClick={() => { setForgotMode(false); setForgotSent(false); }}>
            ← Back to Login
          </button>
        </div>
        <h2 className="auth-title">Reset Password</h2>
        <p className="auth-subtitle">We'll send you a link to reset your password.</p>
        
        {forgotSent ? (
          <div className="toast toast-success" style={{ marginTop: 20 }}>
            <CheckCircle size={16} /> Check your inbox for reset instructions!
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); setForgotSent(true); }} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 20 }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="form-input-icon">
                <Mail className="icon" size={16} />
                <input className="form-input" type="email" placeholder="name@example.com" required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-full btn-lg">
              Send Reset Link <ArrowRight size={16} />
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="auth-form animate-fadeIn">
      {/* Branding Logo */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 28 }}>
        <div style={{
          width: 60, height: 60,
          background: 'linear-gradient(135deg, #6C63FF, #4B44D6)',
          borderRadius: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, boxShadow: '0 8px 24px rgba(108,99,255,0.3)',
          marginBottom: 12
        }}>🏛️</div>
        <h2 className="auth-title" style={{ fontSize: '1.6rem', marginBottom: 4 }}>Welcome back.</h2>
        <p className="auth-subtitle" style={{ fontSize: '0.85rem' }}>Log in to your Jan Vanni account.</p>
      </div>

      {error && (
        <div className="toast toast-error" style={{ marginBottom: 20 }}>
          <Shield size={15} /> {error}
        </div>
      )}

      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <div className="form-input-icon">
            <Mail className="icon" size={16} />
            <input 
              className="form-input" 
              type="email" 
              placeholder="Enter your email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
            />
          </div>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label">Password</label>
            <button type="button" className="btn" style={{ background: 'none', color: 'var(--text-muted)', fontSize: '0.78rem', padding: 0 }}
              onClick={() => setForgotMode(true)}>
              Forgot password?
            </button>
          </div>
          <div className="form-input-icon">
            <Lock className="icon" size={16} />
            <input 
              className="form-input" 
              type={showPw ? 'text' : 'password'} 
              placeholder="Enter your password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
            />
            <span className="icon-right" onClick={() => setShowPw(p => !p)}>
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </span>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-full btn-lg" style={{ marginTop: 8 }} disabled={loading}>
          {loading ? <span className="spinner" /> : <>Log In <ArrowRight size={18} /></>}
        </button>

        <div className="divider" style={{ margin: '8px 0' }}>OR</div>

        <button type="button" className="btn btn-secondary btn-full" onClick={onGoogleClick} style={{ justifyContent: 'center', gap: 10 }}>
          <GOOGLE_ICON /> Continue with Google
        </button>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          New to Jan Vanni? <button type="button" className="btn" style={{ background: 'none', color: 'var(--primary-light)', padding: 0, fontSize: 'inherit', fontWeight: 600 }} onClick={onToggle}>Create Account</button>
        </p>
      </form>
    </div>
  );
}
