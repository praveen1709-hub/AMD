import React, { useState } from 'react';
import './Controls.css';
 
function InfoDisplayControl({ control, values = {} }) {
  const [copiedField, setCopiedField] = useState(null);
 
  const handleCopy = async (fieldId, value) => {
    if (!value || value === 'N/A') return;
 
    try {
      // Modern clipboard API (works on localhost / secure contexts)
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        // Fallback for HTTP / IP based access
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.top = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
 
      setCopiedField(fieldId);
      setTimeout(() => setCopiedField(null), 1500);
    } catch (error) {
      console.error('Copy failed:', error);
    }
  };
 
  if (!control) return null;
 
  return (
    <div className="info-display-wrap">
      <div className="info-fields">
        {control.fields.map((field) => {
          let displayValue = 'N/A';
 
          if (field.id === 'ip') {
            displayValue = values.ip || 'N/A';
          } else if (field.id === 'mac') {
            displayValue = values.mac || 'N/A';
          } else {
            displayValue = field.value || 'N/A';
          }
 
          return (
            <div key={field.id} className="info-field-row">
              <div className="info-field-label">
                {field.label}
              </div>
 
              <div className="info-field-value-wrap">
                <div className="info-field-value">
                  {displayValue}
                </div>
 
                <button
                  type="button"
                  className={`btn-copy ${copiedField === field.id ? 'copied' : ''}`}
                  onClick={() => handleCopy(field.id, displayValue)}
                  title={`Copy ${field.label}`}
                >
                  {copiedField === field.id ? (
                    <span>✔</span>
                  ) : (
                    <span>📋</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
 
export default InfoDisplayControl;