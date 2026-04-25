import React, { useState } from 'react';
import { Mail, Phone, MapPin, Clock, MessageCircle, HeadphonesIcon, ArrowLeft, Send, CheckCircle } from 'lucide-react';
import { createCustomerSupport } from "../../api/customerSupport";

interface ContactSupportPageProps {
  onBack: () => void;
}

export function Support({ onBack }: ContactSupportPageProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    subject: '',
    message: '',
    type: 'support'
  });

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const mapInquiryType = (type: string) => {
    switch (type) {
      case "support": return "TECHNICAL_SUPPORT";
      case "sales": return "SALES_INQUIRY";
      case "billing": return "BILLING_QUESTION";
      case "demo": return "DEMO_REQUEST";
      case "feature": return "FEATURE_REQUEST";
      case "bug": return "BUG_REPORT";
      default: return "OTHER";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const payload = {
      fullName: formData.name,
      email: formData.email,
      phoneNumber: formData.phone,
      companyName: formData.company,
      inquiryType: mapInquiryType(formData.type),
      subject: formData.subject,
      message: formData.message,
      source: "MEETHUB" as const,
    };
    try {
      await createCustomerSupport(payload);
      setSubmitted(true);
      setFormData({ name: "", email: "", phone: "", company: "", subject: "", message: "", type: "support" });
    } catch (error) {
      console.error(error);
      alert("Failed to submit support request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const inquiryTypes = [
    { value: "support", label: "Technical" },
    { value: "sales", label: "Sales" },
    { value: "billing", label: "Billing" },
    { value: "demo", label: "Demo" },
    { value: "feature", label: "Feature" },
    { value: "bug", label: "Bug" },
    { value: "other", label: "Other" },
  ];

  return (
    <div className="sp-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@600;700;800&display=swap');

        :root {
          --navy: #0a1628;
          --navy-mid: #132040;
          --accent: #00c2cb;
          --accent-dim: rgba(0,194,203,0.12);
          --accent-glow: rgba(0,194,203,0.25);
          --surface: #ffffff;
          --surface-2: #f6f8fb;
          --border: #e8ecf2;
          --text-primary: #0a1628;
          --text-secondary: #5a6478;
          --text-muted: #9aa3b2;
          --radius-sm: 8px;
          --radius-md: 12px;
          --radius-lg: 18px;
          --shadow-sm: 0 1px 3px rgba(10,22,40,0.06), 0 2px 8px rgba(10,22,40,0.04);
          --shadow-md: 0 4px 16px rgba(10,22,40,0.08), 0 1px 3px rgba(10,22,40,0.05);
        }

        .sp-root {
          min-height: 100vh;
          background: #f2f5fa;
          font-family: 'DM Sans', system-ui, sans-serif;
          color: var(--text-primary);
        }

        /* ── Header ── */
        .sp-header {
          background: var(--navy);
          padding: 20px 0 32px;
          position: relative;
          overflow: hidden;
        }
        .sp-header::before {
          content: '';
          position: absolute;
          top: -60px; right: -60px;
          width: 260px; height: 260px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(0,194,203,0.18) 0%, transparent 70%);
          pointer-events: none;
        }
        .sp-header::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0; right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--accent), transparent);
          opacity: 0.4;
        }
        .sp-container {
          max-width: 1080px;
          margin: 0 auto;
          padding: 0 20px;
        }

        .sp-back {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: rgba(255,255,255,0.6);
          background: none;
          border: none;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          padding: 0;
          margin-bottom: 16px;
          font-family: inherit;
          transition: color 0.15s;
          letter-spacing: 0.02em;
        }
        .sp-back:hover { color: var(--accent); }

        .sp-header-content {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        .sp-title {
          font-family: 'Syne', sans-serif;
          font-size: 26px;
          font-weight: 800;
          color: #fff;
          margin: 0 0 4px;
          letter-spacing: -0.02em;
          line-height: 1.1;
        }
        .sp-title span {
          color: var(--accent);
        }
        .sp-subtitle {
          font-size: 12px;
          color: rgba(255,255,255,0.55);
          margin: 0;
          line-height: 1.5;
          font-weight: 400;
        }

        .sp-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: var(--accent-dim);
          border: 1px solid rgba(0,194,203,0.3);
          border-radius: 20px;
          padding: 4px 10px;
          font-size: 11px;
          color: var(--accent);
          font-weight: 600;
          letter-spacing: 0.03em;
          white-space: nowrap;
        }
        .sp-badge-dot {
          width: 5px; height: 5px;
          border-radius: 50%;
          background: var(--accent);
          animation: blink 1.8s infinite;
        }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }

        /* ── Body ── */
        .sp-body {
          padding: 20px 0 48px;
        }

        .sp-grid {
          display: grid;
          grid-template-columns: 240px 1fr;
          gap: 16px;
          align-items: start;
        }
        @media (max-width: 820px) {
          .sp-grid { grid-template-columns: 1fr; }
        }

        /* ── Info Column ── */
        .sp-info-col {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .sp-card {
          background: var(--surface);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border);
          padding: 16px;
          box-shadow: var(--shadow-sm);
          transition: box-shadow 0.2s, transform 0.2s, border-color 0.2s;
          animation: fadeUp 0.4s ease both;
        }
        .sp-card:nth-child(1) { animation-delay: 0.05s; }
        .sp-card:nth-child(2) { animation-delay: 0.1s; }
        .sp-card:nth-child(3) { animation-delay: 0.15s; }
        .sp-card:hover {
          box-shadow: var(--shadow-md);
          transform: translateY(-1px);
          border-color: rgba(0,194,203,0.2);
        }

        .sp-card-label {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.07em;
          margin-bottom: 12px;
        }
        .sp-card-label-icon {
          width: 26px; height: 26px;
          border-radius: 7px;
          background: var(--accent-dim);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .sp-contact-row {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 8px 0;
          border-bottom: 1px solid var(--border);
        }
        .sp-contact-row:last-child { border-bottom: none; padding-bottom: 0; }
        .sp-contact-row:first-child { padding-top: 0; }

        .sp-contact-icon {
          width: 26px; height: 26px;
          border-radius: 6px;
          background: var(--surface-2);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 1px;
        }

        .sp-contact-key {
          font-size: 10px;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.06em;
          margin: 0 0 2px;
        }
        .sp-contact-val {
          font-size: 12px;
          color: var(--text-primary);
          font-weight: 500;
          margin: 0;
          text-decoration: none;
          line-height: 1.5;
          display: block;
          transition: color 0.15s;
        }
        a.sp-contact-val:hover { color: var(--accent); }

        /* ── Form Card ── */
        .sp-form-card {
          background: var(--surface);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border);
          box-shadow: var(--shadow-sm);
          overflow: hidden;
          animation: fadeUp 0.4s ease 0.08s both;
        }

        .sp-form-header {
          padding: 16px 20px 14px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .sp-form-title {
          font-family: 'Syne', sans-serif;
          font-size: 16px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0 0 2px;
          letter-spacing: -0.01em;
        }
        .sp-form-sub {
          font-size: 11.5px;
          color: var(--text-muted);
          margin: 0;
        }

        .sp-form-body {
          padding: 16px 20px 20px;
        }

        /* Form layout */
        .sp-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 12px;
        }
        @media (max-width: 560px) { .sp-row { grid-template-columns: 1fr; } }

        .sp-field {
          margin-bottom: 12px;
        }
        .sp-field:last-child { margin-bottom: 0; }
        .sp-row .sp-field { margin-bottom: 0; }

        .sp-label {
          display: block;
          font-size: 11.5px;
          font-weight: 600;
          color: var(--text-secondary);
          margin-bottom: 5px;
          letter-spacing: 0.01em;
        }
        .sp-label .req { color: var(--accent); }

        .sp-input {
          width: 100%;
          height: 36px;
          padding: 0 11px;
          border-radius: var(--radius-sm);
          border: 1.5px solid var(--border);
          font-size: 12.5px;
          color: var(--text-primary);
          background: var(--surface-2);
          transition: all 0.18s;
          outline: none;
          font-family: inherit;
          box-sizing: border-box;
        }
        .sp-input:hover { border-color: #c8d0dc; background: #fff; }
        .sp-input:focus {
          border-color: var(--accent);
          background: #fff;
          box-shadow: 0 0 0 3px var(--accent-glow);
        }
        .sp-input::placeholder { color: var(--text-muted); }

        .sp-textarea {
          width: 100%;
          min-height: 100px;
          padding: 9px 11px;
          border-radius: var(--radius-sm);
          border: 1.5px solid var(--border);
          font-size: 12.5px;
          color: var(--text-primary);
          background: var(--surface-2);
          transition: all 0.18s;
          outline: none;
          font-family: inherit;
          resize: vertical;
          line-height: 1.55;
          box-sizing: border-box;
        }
        .sp-textarea:hover { border-color: #c8d0dc; background: #fff; }
        .sp-textarea:focus {
          border-color: var(--accent);
          background: #fff;
          box-shadow: 0 0 0 3px var(--accent-glow);
        }
        .sp-textarea::placeholder { color: var(--text-muted); }

        /* Chips */
        .sp-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .sp-chip {
          padding: 4px 10px;
          border-radius: 20px;
          border: 1.5px solid var(--border);
          background: var(--surface-2);
          font-size: 11.5px;
          font-weight: 500;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.15s;
          font-family: inherit;
          user-select: none;
        }
        .sp-chip:hover { border-color: var(--accent); color: var(--accent); }
        .sp-chip.active {
          border-color: var(--accent);
          background: var(--accent-dim);
          color: #007a85;
          font-weight: 600;
        }

        .sp-divider {
          height: 1px;
          background: var(--border);
          margin: 14px 0;
        }

        /* Submit */
        .sp-submit {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          width: 100%;
          height: 40px;
          border-radius: var(--radius-md);
          border: none;
          background: linear-gradient(135deg, var(--navy-mid) 0%, var(--navy) 100%);
          color: #fff;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-family: inherit;
          letter-spacing: 0.01em;
          position: relative;
          overflow: hidden;
        }
        .sp-submit::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, var(--accent), #00a0af);
          opacity: 0;
          transition: opacity 0.25s;
        }
        .sp-submit:hover:not(:disabled)::before { opacity: 1; }
        .sp-submit span, .sp-submit svg { position: relative; z-index: 1; }
        .sp-submit:disabled { opacity: 0.6; cursor: not-allowed; }

        .sp-cancel {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 36px;
          border-radius: var(--radius-sm);
          border: 1.5px solid var(--border);
          background: transparent;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          font-family: inherit;
          margin-top: 8px;
        }
        .sp-cancel:hover { border-color: #c8d0dc; color: var(--text-secondary); background: var(--surface-2); }

        /* Loading dots */
        .dot { width: 4px; height: 4px; background: white; border-radius: 50%; display: inline-block;
          animation: dotPulse 1.2s infinite ease-in-out; }
        .dot:nth-child(2) { animation-delay: 0.2s; }
        .dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes dotPulse { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }

        /* Success */
        .sp-success {
          text-align: center;
          padding: 24px 16px;
          animation: fadeUp 0.35s ease;
        }
        .sp-success-icon {
          width: 52px; height: 52px;
          border-radius: 50%;
          background: #ecfdf5;
          border: 2px solid #6ee7b7;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 12px;
        }
        .sp-success h3 {
          font-family: 'Syne', sans-serif;
          font-size: 17px;
          font-weight: 700;
          color: #065f46;
          margin: 0 0 6px;
        }
        .sp-success p {
          font-size: 12.5px;
          color: #047857;
          margin: 0 0 18px;
          line-height: 1.6;
        }
        .sp-success-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 20px;
          border-radius: var(--radius-sm);
          border: none;
          background: linear-gradient(135deg, #059669, #047857);
          color: #fff;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          transition: opacity 0.2s;
        }
        .sp-success-btn:hover { opacity: 0.88; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* ── Header ── */}
      <div className="sp-header">
        <div className="sp-container">
          <button className="sp-back" onClick={onBack}>
            <ArrowLeft size={13} /> Back to Home
          </button>
          <div className="sp-header-content">
            <div>
              <h1 className="sp-title">Contact <span>Support</span></h1>
              <p className="sp-subtitle">We typically respond within 24 hours.</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="sp-body">
        <div className="sp-container">
          <div className="sp-grid">

            {/* ── Info Column ── */}
            <div className="sp-info-col">

              {/* Customer Support */}
              <div className="sp-card">
                <div className="sp-card-label">
                  <div className="sp-card-label-icon">
                    <MessageCircle size={13} color="#00c2cb" />
                  </div>
                  Customer Support
                </div>
                <div className="sp-contact-row">
                  <div className="sp-contact-icon"><Mail size={12} color="#00c2cb" /></div>
                  <div>
                    <p className="sp-contact-key">Email</p>
                    <a className="sp-contact-val">info@averlonworld.com</a>
                  </div>
                </div>
                <div className="sp-contact-row">
                  <div className="sp-contact-icon"><Phone size={12} color="#00c2cb" /></div>
                  <div>
                    <p className="sp-contact-key">Phone</p>
                    <a className="sp-contact-val">+91 98924 40788</a>
                  </div>
                </div>
                <div className="sp-contact-row">
                  <div className="sp-contact-icon"><Clock size={12} color="#00c2cb" /></div>
                  <div>
                    <p className="sp-contact-key">Availability</p>
                    <p className="sp-contact-val">24 / 7 Support</p>
                  </div>
                </div>
              </div>

              {/* Sales */}
              <div className="sp-card">
                <div className="sp-card-label">
                  <div className="sp-card-label-icon">
                    <HeadphonesIcon size={13} color="#00c2cb" />
                  </div>
                  Sales Inquiries
                </div>
                <div className="sp-contact-row">
                  <div className="sp-contact-icon"><Mail size={12} color="#00c2cb" /></div>
                  <div>
                    <p className="sp-contact-key">Email</p>
                    <a className="sp-contact-val">info@averlonworld.com</a>
                  </div>
                </div>
                <div className="sp-contact-row">
                  <div className="sp-contact-icon"><Phone size={12} color="#00c2cb" /></div>
                  <div>
                    <p className="sp-contact-key">Phone</p>
                    <a className="sp-contact-val">+91 98924 40788</a>
                  </div>
                </div>
                <div className="sp-contact-row">
                  <div className="sp-contact-icon"><Clock size={12} color="#00c2cb" /></div>
                  <div>
                    <p className="sp-contact-key">Hours</p>
                    <p className="sp-contact-val">Mon - Sat, 9.30AM - 6.30PM IST</p>
                  </div>
                </div>
              </div>

              {/* Office */}
              <div className="sp-card">
                <div className="sp-card-label">
                  <div className="sp-card-label-icon">
                    <MapPin size={13} color="#00c2cb" />
                  </div>
                  Office
                </div>
                <div className="sp-contact-row" style={{ border: 'none', padding: 0 }}>
                  <div>
                    <p className="sp-contact-key">Address</p>
                    <p className="sp-contact-val" style={{ lineHeight: 1.7 }}>
                      5th Floor, Lodha Supremus - II,<br />
                      Phase - II, Unit No. A-533/A-515<br />
                      Road No. 22, Wagle Industrial Estate
                      Thane West, Maharashtra - 400604,
                      India
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* ── Form Card ── */}
            <div className="sp-form-card">
              <div className="sp-form-header">
                <div>
                  <h2 className="sp-form-title">Send us a Message</h2>
                  <p className="sp-form-sub">We'll get back to you within 24 hours.</p>
                </div>
              </div>

              <div className="sp-form-body">
                {submitted ? (
                  <div className="sp-success">
                    <div className="sp-success-icon">
                      <CheckCircle size={24} color="#059669" />
                    </div>
                    <h3>Message Sent!</h3>
                    <p>Thank you for reaching out. Our support team will get back to you within 24 hours.</p>
                    <button className="sp-success-btn" onClick={() => setSubmitted(false)}>
                      <Send size={13} /> Send Another
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>

                    {/* Row 1 */}
                    <div className="sp-row">
                      <div className="sp-field">
                        <label className="sp-label" htmlFor="name">Full Name <span className="req">*</span></label>
                        <input id="name" name="name" type="text" className="sp-input" placeholder="John Doe" value={formData.name} onChange={handleChange} required />
                      </div>
                      <div className="sp-field">
                        <label className="sp-label" htmlFor="email">Email <span className="req">*</span></label>
                        <input id="email" name="email" type="email" className="sp-input" placeholder="john@company.com" value={formData.email} onChange={handleChange} required />
                      </div>
                    </div>

                    {/* Row 2 */}
                    <div className="sp-row">
                      <div className="sp-field">
                        <label className="sp-label" htmlFor="phone">Phone</label>
                        <input id="phone" name="phone" type="tel" className="sp-input" placeholder="+1 (555) 123-4567" value={formData.phone} onChange={handleChange} />
                      </div>
                      <div className="sp-field">
                        <label className="sp-label" htmlFor="company">Company</label>
                        <input id="company" name="company" type="text" className="sp-input" placeholder="Acme Corporation" value={formData.company} onChange={handleChange} />
                      </div>
                    </div>

                    {/* Inquiry type */}
                    <div className="sp-field">
                      <label className="sp-label">Inquiry Type <span className="req">*</span></label>
                      <div className="sp-chips">
                        {inquiryTypes.map(t => (
                          <button
                            key={t.value}
                            type="button"
                            className={`sp-chip ${formData.type === t.value ? 'active' : ''}`}
                            onClick={() => setFormData({ ...formData, type: t.value })}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="sp-divider" />

                    {/* Subject */}
                    <div className="sp-field">
                      <label className="sp-label" htmlFor="subject">Subject <span className="req">*</span></label>
                      <input id="subject" name="subject" type="text" className="sp-input" placeholder="How can we help you?" value={formData.subject} onChange={handleChange} required />
                    </div>

                    {/* Message */}
                    <div className="sp-field">
                      <label className="sp-label" htmlFor="message">Message <span className="req">*</span></label>
                      <textarea id="message" name="message" className="sp-textarea" placeholder="Please describe your inquiry in detail..." value={formData.message} onChange={handleChange} required />
                    </div>

                    {/* Actions */}
                    <div style={{ marginTop: '14px' }}>
                      <button type="submit" className="sp-submit" disabled={loading}>
                        {loading ? (
                          <>
                            <span>Sending</span>
                            <span style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
                              <span className="dot" /><span className="dot" /><span className="dot" />
                            </span>
                          </>
                        ) : (
                          <>
                            <Send size={14} />
                            <span>Send Message</span>
                          </>
                        )}
                      </button>
                      <button type="button" className="sp-cancel" onClick={onBack}>Cancel</button>
                    </div>

                  </form>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}