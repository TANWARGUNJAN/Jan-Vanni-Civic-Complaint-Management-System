import { useState } from 'react';
import { LoginPage, SignupPage } from '../components/AuthForms';
import { Building2, FileText, Clock, CheckCircle } from 'lucide-react';

const FEATURES = [
  { icon: <FileText size={20} />, title: 'Lodge Complaints', desc: 'Securely submit civic issues regarding district infrastructure and sanitation.' },
  { icon: <Clock size={20} />, title: 'Real-time Tracking', desc: 'Detailed status updates from initial submission to field completion.' },
  { icon: <CheckCircle size={20} />, title: 'Certified Resolution', desc: 'Official verification and accountability for every complaint filed.' },
];

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'


  return (
    <div className="auth-page">
      {/* Left illustration panel */}
      <div className="auth-left" style={{ background: 'var(--bg-base)' }}>
        <div className="auth-illustration">

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, justifyContent: 'center', marginBottom: 28 }}>
            <div style={{
              width: 52, height: 52,
              background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
              borderRadius: 14,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, boxShadow: '0 8px 32px rgba(139, 92, 246, 0.4)',
              color: '#fff'
            }}><Building2 size={26} /></div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, lineHeight: 1, color: 'var(--text-primary)' }}>Jan Vanni</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>CIVIC COMPLAINT SYSTEM</div>
            </div>
          </div>

          {/* Headline */}
          <h1 style={{ fontSize: '2rem', fontWeight: 900, lineHeight: 1.2, marginBottom: 10, textAlign: 'center', color: 'var(--text-primary)' }}>
            Your Voice,{' '}
            <span className="gradient-text">Our Action.</span>
          </h1>

          {/* Subtitle */}
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 28, lineHeight: 1.7, textAlign: 'center' }}>
            Jan Vanni transforms civic complaints into resolved issues — transparently, efficiently, and accountably.
          </p>

          {/* Feature cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {FEATURES.map((f, i) => (
              <div key={i} className="glass" style={{
                padding: '13px 16px', borderRadius: 14,
                display: 'flex', gap: 14, alignItems: 'center',
                animation: `fadeIn 0.5s ease ${i * 0.12}s both`,
              }}>
                <div style={{ color: 'var(--primary)', flexShrink: 0 }}>{f.icon}</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 2, color: 'var(--text-primary)' }}>{f.title}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-right">
        <div className="auth-form-container">
          {mode === 'login' ? (
            <LoginPage onToggle={() => setMode('signup')} />
          ) : (
            <SignupPage onToggle={() => setMode('login')} />
          )}
        </div>
      </div>
    </div>
  );
}
