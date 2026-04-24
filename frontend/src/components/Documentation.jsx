import React from 'react';
import { X, Book, Shield, Zap, Search, Users, MapPin, CheckCircle, Download, FileText } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function Documentation({ onClose }) {
  // Use absolute paths for the generated images
  const images = {
    overview: '/Users/subhamtewatia/.gemini/antigravity/brain/fc21d059-61c2-446f-87e4-2352fa402f2b/jan_vanni_platform_overview_1776191979218.png',
    complaint: '/Users/subhamtewatia/.gemini/antigravity/brain/fc21d059-61c2-446f-87e4-2352fa402f2b/jan_vanni_complaint_submission_1776191994742.png',
    admin: '/Users/subhamtewatia/.gemini/antigravity/brain/fc21d059-61c2-446f-87e4-2352fa402f2b/jan_vanni_admin_dashboard_1776192010183.png'
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.setTextColor(108, 99, 255);
    doc.text("Jan Vanni — Platform Documentation", 14, 22);
    
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text("System Guide & Feature Overview", 14, 30);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 35);

    const bodyData = [
      ["Platform Purpose", "Comprehensive civic management portal for citizens & administration."],
      ["Smart Search", "Search across 778+ districts with real-time sync."],
      ["Global Mapping", "GIS integration for precise issue reporting."],
      ["Presence Board", "Monitor 24/7 active jurisdictional personnel."],
      ["Audit Trail", "Transparent logs for every civic complaint action."],
      ["PDF Reports", "Automated audit-ready document generation."]
    ];

    autoTable(doc, {
      startY: 45,
      head: [['Category', 'Feature Details']],
      body: bodyData,
      theme: 'grid',
      headStyles: { fillColor: [108, 99, 255] },
      styles: { fontSize: 10 }
    });

    const workFlows = [
      ["Citizen", "Report issues, upload photos, track to resolution."],
      ["Administrator", "Verify complaints, monitor staff, manage roles."],
      ["Field Work", "Execute tasks, update status, provide audit notes."]
    ];

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 15,
      head: [['Stakeholder Role', 'Workflow Responsibilities']],
      body: workFlows,
      theme: 'grid',
      headStyles: { fillColor: [67, 233, 123] },
      styles: { fontSize: 10 }
    });

    doc.save(`jan_vanni_documentation_${Date.now()}.pdf`);
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 2000 }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal animate-scaleIn" style={{ maxWidth: 1000, width: '95%', height: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div className="modal-header" style={{ borderBottom: '1px solid var(--border)', background: 'rgba(108,99,255,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, #6C63FF, #38C9FF)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Book size={20} color="#fff" />
            </div>
            <div>
              <h2 className="modal-title" style={{ fontSize: '1.4rem' }}>Platform Documentation</h2>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Everything you need to know about Jan Vanni Civic System</p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ flex: 1, overflowY: 'auto', padding: '40px' }}>
          
          {/* Welcome Section */}
          <section style={{ marginBottom: 60 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6C63FF', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Welcome to Jan Vanni</span>
                <h1 style={{ fontSize: '2.4rem', fontWeight: 900, marginBottom: 20, lineHeight: 1.1 }}>One Platform. <br/><span style={{ color: 'var(--primary-light)' }}>Zero Friction.</span></h1>
                <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 24 }}>
                  Jan Vanni is a state-of-the-art civic management portal designed 2026 to bridge the gap between citizens and administration. From local issues to state-level governance, we ensure every voice is heard and every problem is tracked to resolution.
                </p>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ background: 'rgba(108,99,255,0.1)', padding: '12px 20px', borderRadius: 12, border: '1px solid rgba(108,99,255,0.2)' }}>
                    <div style={{ fontWeight: 800, color: '#6C63FF', fontSize: '1.2rem' }}>28+</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>STATES SUPPORTED</div>
                  </div>
                  <div style={{ background: 'rgba(67,233,123,0.1)', padding: '12px 20px', borderRadius: 12, border: '1px solid rgba(67,233,123,0.2)' }}>
                    <div style={{ fontWeight: 800, color: '#43E97B', fontSize: '1.2rem' }}>778+</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>DISTRICTS LIVE</div>
                  </div>
                </div>
              </div>
              <div style={{ position: 'relative' }}>
                <img src={images.overview} alt="Overview" style={{ width: '100%', borderRadius: 24, boxShadow: '0 20px 50px rgba(108,99,255,0.2)', border: '1px solid var(--border)' }} />
                <div style={{ position: 'absolute', top: -15, right: -15, background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 16, padding: '10px 15px', display: 'flex', gap: 10, alignItems: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
                  < Zap size={18} color="#FFB800" fill="#FFB800" />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Real-time Monitoring</span>
                </div>
              </div>
            </div>
          </section>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', marginBottom: 60 }} />

          {/* Features Grid */}
          <section style={{ marginBottom: 60 }}>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, textAlign: 'center', marginBottom: 40 }}>Core Platform Capabilities</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
              {[
                { title: 'Smart Search', icon: <Search/>, desc: 'Advanced search across all 778+ districts with real-time filtering.', color: '#38C9FF' },
                { title: 'Global Presence', icon: <MapPin/>, desc: 'Interactive geographic maps showing grievance density and hotspots.', color: '#6C63FF' },
                { title: 'Audit Trail', icon: <Zap/>, desc: 'Complete transparent history of every case from report to resolution.', color: '#FFB800' },
                { title: 'Admin Controls', icon: <Shield/>, desc: 'Powerful master admin tools for state and district-level oversight.', color: '#FF4D4D' },
                { title: 'User Presence', icon: <Users/>, desc: 'Monitor active officials and staff availability in real-time.', color: '#43E97B' },
                { title: 'Smart Reports', icon: <CheckCircle/>, desc: 'Automated PDF generation for audit-ready compliance reports.', color: '#A78BFA' },
              ].map((f, i) => (
                <div key={i} className="card" style={{ padding: 24, borderRadius: 20, transition: 'transform 0.3s ease' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `${f.color}15`, border: `1px solid ${f.color}33`, color: f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                    {f.icon}
                  </div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 }}>{f.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{f.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Workflow Sections */}
          <section style={{ marginBottom: 60 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center', marginBottom: 60 }}>
              <img src={images.complaint} alt="Complaint Flow" style={{ width: '100%', borderRadius: 24, border: '1px solid var(--border)' }} />
              <div>
                <h3 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 16 }}>For Citizens: Report Anytime</h3>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {[
                    'Dynamic Search for your specific state and district.',
                    'Precise Address auto-detection using GIS system.',
                    'Photo Evidence upload for faster verification.',
                    'Direct Tracking of status from "Pending" to "Resolved".'
                  ].map((item, i) => (
                    <li key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <CheckCircle size={18} color="#43E97B" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 16 }}>For Administrators: Total Oversight</h3>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {[
                    'Master Matrix to view performance across multiple states.',
                    'Presence Board monitoring active officials in the field.',
                    'Role Management to assign District Admins and Constructors.',
                    'Audit Logs recording every action for 100% transparency.'
                  ].map((item, i) => (
                    <li key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <CheckCircle size={18} color="#6C63FF" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <img src={images.admin} alt="Admin Flow" style={{ width: '100%', borderRadius: 24, border: '1px solid var(--border)' }} />
            </div>
          </section>

          {/* Call to Action */}
          <section style={{ background: 'linear-gradient(135deg, #6C63FF, #38C9FF)', borderRadius: 24, padding: '60px', textAlign: 'center', color: '#fff' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 900, marginBottom: 12 }}>Ready to transform your city?</h2>
            <p style={{ fontSize: '1.1rem', marginBottom: 32, opacity: 0.9 }}>Start exploring the Command Center or raise your first civic complaint.</p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
              <button className="btn btn-lg" style={{ background: '#fff', color: '#6C63FF', fontWeight: 700, padding: '12px 32px' }} onClick={onClose}>Open Command Center</button>
              <button className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.3)', color: '#fff', fontWeight: 700, padding: '12px 32px', display: 'flex', alignItems: 'center', gap: 10 }} onClick={handleDownloadPDF}>
                <Download size={20} /> Download PDF Guide
              </button>
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', justifyContent: 'center' }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            © 2026 Jan Vanni Civic Portal — Version 2.4.0 — All systems active.
          </p>
        </div>
      </div>
    </div>
  );
}
