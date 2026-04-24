import { useState } from 'react';
import { LoginPage, SignupPage } from '../components/AuthForms';

const FEATURES = [
  { icon: '🏛️', title: 'Report Issues', desc: 'Submit civic complaints about infrastructure, sanitation, roads and more.' },
  { icon: '🔍', title: 'Track Progress', desc: 'Monitor complaint status in real-time from submission to resolution.' },
  { icon: '✅', title: 'Get Results', desc: 'Authorities are held accountable with a transparent resolution workflow.' },
];

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'


  return (
    <div className="auth-page">
      {/* Left illustration panel */}
      <div className="auth-left">
        <div className="auth-illustration">

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, justifyContent: 'center', marginBottom: 28 }}>
            <div style={{
              width: 52, height: 52,
              background: 'linear-gradient(135deg, #6C63FF, #4B44D6)',
              borderRadius: 14,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, boxShadow: '0 8px 32px rgba(108,99,255,0.5)',
            }}>🏛️</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, lineHeight: 1 }}>Jan Vanni</div>
              <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.45)', letterSpacing: '0.1em' }}>CIVIC COMPLAINT SYSTEM</div>
            </div>
          </div>

          {/* Headline */}
          <h1 style={{ fontSize: '2rem', fontWeight: 900, lineHeight: 1.2, marginBottom: 10, textAlign: 'center' }}>
            Your Voice,{' '}
            <span className="gradient-text">Our Action.</span>
          </h1>

          {/* Subtitle */}
          <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.55)', marginBottom: 28, lineHeight: 1.7, textAlign: 'center' }}>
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
                <div style={{ fontSize: '1.3rem', flexShrink: 0 }}>{f.icon}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: 2 }}>{f.title}</div>
                  <div style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.45)', lineHeight: 1.4 }}>{f.desc}</div>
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
