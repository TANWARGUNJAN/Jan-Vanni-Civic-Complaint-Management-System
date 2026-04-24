import React, { useState } from 'react';
import { HelpCircle, MessageSquare, Book, Shield, Send, CheckCircle, AlertOctagon } from 'lucide-react';

const FAQ_DATA = [
   { q: 'How do I verify a new report?', a: 'As a CM or DC, go to the "Verify & Assign" tab. Review the image evidence and location. If accurate, click "Verify" and then assign it to a Contractor for execution.' },
   { q: 'Can I change my jurisdiction?', a: 'Jurisdictional boundaries (State/District) are locked by the Master Admin. Please contact the Central Command if you need to be moved to a different region.' },
   { q: 'What happens if a worker rejects a task?', a: 'If a worker cannot complete a task, the contractor must re-assign it to another field agent within the "Operations" dashboard.' },
   { q: 'How do I download regional data?', a: 'Go to your Archives or Analytics tab. Click the "Export" button to get a full Excel or PDF report of your jurisdiction\'s activity.' }
];

export default function HelpPage() {
   const [feedback, setFeedback] = useState({ category: 'Technical Issue', message: '' });
   const [submitted, setSubmitted] = useState(false);

   const handleSubmit = (e) => {
      e.preventDefault();
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
      setFeedback({ category: 'Technical Issue', message: '' });
   };

   return (
      <div className="page-wrapper animate-fadeIn">
         <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
               <h1 className="page-title">Help & Feedback Centre</h1>
               <p className="page-subtitle">Guidance and support for the Jan Vanni Governance Team.</p>
            </div>
            <div className="badge badge-verified" style={{ padding: '8px 20px', gap: 10 }}>
               <CheckCircle size={14} /> SYSTEM: FULLY OPERATIONAL
            </div>
         </div>

         <div className="grid-2" style={{ gap: 32, alignItems: 'flex-start' }}>
            {/* FAQ Area */}
            <div className="flex-col gap-6">
               <div className="card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 24 }}>
                  <div className="flex items-center gap-4 mb-6">
                     <div style={{ background: 'rgba(56,201,255,0.1)', padding: 12, borderRadius: 12 }}>
                        <Book size={24} color="#38C9FF" />
                     </div>
                     <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Institutional FAQ</h3>
                  </div>
                  <div className="flex-col gap-4">
                     {FAQ_DATA.map((item, i) => (
                        <div key={i} style={{ paddingBottom: 16, borderBottom: i < FAQ_DATA.length - 1 ? '1px solid var(--border)' : 'none' }}>
                           <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8, fontSize: '0.95rem' }}>{item.q}</div>
                           <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.6 }}>{item.a}</div>
                        </div>
                     ))}
                  </div>
               </div>

               <div className="card" style={{ background: 'rgba(108,99,255,0.05)', border: '1px solid rgba(108,99,255,0.1)', borderRadius: 24 }}>
                  <div className="flex items-center gap-3">
                     <Shield size={20} color="#8B85FF" />
                     <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Emergency Support: +91 1800-JAN-VANNI (Official Line)</div>
                  </div>
               </div>
            </div>

            {/* Feedback Form */}
            <div className="card" style={{ padding: '40px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 32 }}>
               <div className="flex items-center gap-4 mb-8">
                  <div style={{ background: 'rgba(255,101,132,0.1)', padding: 12, borderRadius: 12 }}>
                     <MessageSquare size={24} color="#FF6584" />
                  </div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Submit Feedback</h3>
               </div>

               {submitted ? (
                  <div className="animate-scaleIn text-center" style={{ padding: '60px 0' }}>
                     <div style={{ background: 'rgba(67,233,123,0.1)', width: 64, height: 64, borderRadius: '50%', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <CheckCircle size={32} color="#43E97B" />
                     </div>
                     <h4 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>Feedback Sent!</h4>
                     <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Thank you for helping us improve the governance portal.</p>
                  </div>
               ) : (
                  <form onSubmit={handleSubmit} className="flex-col gap-6">
                     <div className="flex-col gap-2">
                        <label className="form-label">Feedback Category</label>
                        <select 
                           className="form-input" 
                           style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}
                           value={feedback.category}
                           onChange={e => setFeedback({...feedback, category: e.target.value})}
                        >
                           <option>Technical Issue</option>
                           <option>Feature Request</option>
                           <option>Jurisdiction Query</option>
                           <option>General Feedback</option>
                        </select>
                     </div>
                     
                     <div className="flex-col gap-2">
                        <label className="form-label">Detailed Message</label>
                        <textarea 
                           className="form-input" 
                           style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', minHeight: 180 }}
                           placeholder="Describe your issue or suggestion here..."
                           value={feedback.message}
                           onChange={e => setFeedback({...feedback, message: e.target.value})}
                           required
                        />
                     </div>

                     <button className="btn btn-primary btn-full btn-lg" style={{ height: 60, borderRadius: 20 }}>
                        <Send size={18} /> Submit Formal Report
                     </button>
                  </form>
               )}
            </div>
         </div>
      </div>
   );
}
