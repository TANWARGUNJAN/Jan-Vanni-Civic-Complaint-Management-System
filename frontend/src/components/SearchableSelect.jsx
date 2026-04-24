import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export default function SearchableSelect({ 
  options, 
  value, 
  onChange, 
  placeholder = "Select...", 
  disabled = false, 
  className = "", 
  id,
  style = {}
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => 
    opt.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedLabel = options.find(opt => String(opt.value) === String(value))?.label || '';

  return (
    <div ref={ref} className={`searchable-select ${className}`} style={{ position: 'relative', ...style }} id={id}>
      <div 
        className="form-input"
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          height: '100%' 
        }}
        onClick={() => {
          if (!disabled) {
            setIsOpen(!isOpen);
            setSearchTerm('');
          }
        }}
      >
        <span style={{ color: selectedLabel ? 'inherit' : 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedLabel || placeholder}
        </span>
        <ChevronDown size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
      </div>
      
      {isOpen && (
        <div style={{ 
          position: 'absolute', 
          top: 'calc(100% + 4px)', 
          left: 0, 
          right: 0, 
          zIndex: 9999, 
          background: '#1f2937', 
          border: '1px solid var(--border)', 
          borderRadius: 12, 
          maxHeight: 300, 
          display: 'flex', 
          flexDirection: 'column', 
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)' 
        }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={14} color="var(--text-muted)" />
            <input 
              autoFocus
              type="text" 
              placeholder="Type to search..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              style={{ background: 'transparent', border: 'none', color: '#fff', outline: 'none', width: '100%', fontSize: '0.85rem' }} 
            />
          </div>
          <div style={{ overflowY: 'auto', padding: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filteredOptions.length === 0 ? (
              <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>No options found</div>
            ) : (
              filteredOptions.map(opt => (
                <div 
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearchTerm('');
                  }}
                  style={{ 
                    padding: '8px 12px', 
                    borderRadius: 8, 
                    cursor: 'pointer', 
                    background: String(value) === String(opt.value) ? 'rgba(108,99,255,0.15)' : 'transparent', 
                    color: String(value) === String(opt.value) ? '#6C63FF' : '#e5e7eb', 
                    fontSize: '0.85rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={e => { if (String(value) !== String(opt.value)) e.currentTarget.style.background = 'rgba(255,255,255,0.06)' }}
                  onMouseLeave={e => { if (String(value) !== String(opt.value)) e.currentTarget.style.background = 'transparent' }}
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
