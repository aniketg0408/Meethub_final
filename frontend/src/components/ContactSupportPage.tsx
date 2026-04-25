import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';
import {
  Mail, Phone, MapPin, Clock, MessageCircle, HeadphonesIcon,
  CheckCircle, AlertCircle, X, Send, ArrowLeft, Sparkles
} from 'lucide-react';

// ── TOAST ─────────────────────────────────────────────────────────────────────
type ToastType = 'success' | 'error';
interface Toast { id: number; message: string; type: ToastType; }

function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: number) => void }) {
  return createPortal(
    <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none' }}>
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            style={{
              pointerEvents: 'auto', position: 'relative', display: 'flex', alignItems: 'flex-start',
              gap: 10, background: 'white', border: '1px solid #F1F5F9', borderRadius: 12,
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)', padding: '12px 14px',
              minWidth: 260, maxWidth: 320, overflow: 'hidden',
            }}
          >
            {toast.type === 'success'
              ? <CheckCircle style={{ width: 16, height: 16, color: '#10B981', flexShrink: 0, marginTop: 2 }} />
              : <AlertCircle style={{ width: 16, height: 16, color: '#EF4444', flexShrink: 0, marginTop: 2 }} />
            }
            <p style={{ fontSize: 13, color: '#1E293B', fontWeight: 500, flex: 1, lineHeight: 1.4, margin: 0 }}>{toast.message}</p>
            <button onClick={() => onRemove(toast.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#CBD5E1', padding: 0, flexShrink: 0 }}>
              <X style={{ width: 14, height: 14 }} />
            </button>
            <motion.div
              initial={{ scaleX: 1 }} animate={{ scaleX: 0 }}
              transition={{ duration: 4, ease: 'linear' }}
              style={{ transformOrigin: 'left', position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, borderRadius: 2, background: toast.type === 'success' ? '#10B981' : '#EF4444' }}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

// ── PROPS ─────────────────────────────────────────────────────────────────────
interface ContactSupportPageProps {
  onBack: () => void;
  initialType?: 'support' | 'sales';
}

export function ContactSupportPage({ onBack, initialType = 'support' }: ContactSupportPageProps) {
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', company: '', subject: '', message: '', type: initialType as string,
  });
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const showToast = useCallback((message: string, type: ToastType) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const mapInquiryType = (type: string) => {
    switch (type) {
      case 'support': return 'Technical Support';
      case 'sales':   return 'Sales Inquiry';
      case 'billing': return 'Billing Question';
      case 'demo':    return 'Demo Request';
      case 'feature': return 'Feature Request';
      case 'bug':     return 'Bug Report';
      default:        return 'Other';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create a clean HTML template for the support team
      const htmlContent = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #1e1b4b; border-bottom: 2px solid #e0e7ff; padding-bottom: 10px;">New Contact Form Submission</h2>
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <tr><td style="padding: 8px 0; color: #64748b; width: 120px;"><strong>Name:</strong></td><td style="padding: 8px 0; color: #0f172a;">${formData.name}</td></tr>
            <tr><td style="padding: 8px 0; color: #64748b;"><strong>Email:</strong></td><td style="padding: 8px 0; color: #0f172a;"><a href="mailto:${formData.email}">${formData.email}</a></td></tr>
            <tr><td style="padding: 8px 0; color: #64748b;"><strong>Phone:</strong></td><td style="padding: 8px 0; color: #0f172a;">${formData.phone}</td></tr>
            <tr><td style="padding: 8px 0; color: #64748b;"><strong>Company:</strong></td><td style="padding: 8px 0; color: #0f172a;">${formData.company || 'N/A'}</td></tr>
            <tr><td style="padding: 8px 0; color: #64748b;"><strong>Inquiry Type:</strong></td><td style="padding: 8px 0; color: #0f172a;"><span style="background: #eef2ff; color: #4338ca; padding: 4px 10px; border-radius: 100px; font-size: 12px; font-weight: 600;">${mapInquiryType(formData.type)}</span></td></tr>
            <tr><td style="padding: 8px 0; color: #64748b;"><strong>Subject:</strong></td><td style="padding: 8px 0; color: #0f172a;">${formData.subject}</td></tr>
          </table>
          <h3 style="color: #1e1b4b; margin-top: 30px;">Message:</h3>
          <div style="background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; color: #334155; white-space: pre-wrap;">${formData.message}</div>
        </div>
      `;

      const sendMail = async (to: string, subject: string, html: string) => {
        let res: Response;
        try {
          res = await fetch("https://email-middleware-qyrt.onrender.com/send-email", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-API-Key": "averlon-mail-2026!"
            },
            body: JSON.stringify({ to, subject, html })
          });
        } catch {
          throw new Error("Unable to reach mail server. Please contact us directly at info@averlonworld.com");
        }
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          throw new Error(errData?.message || `Mail server error (${res.status})`);
        }
      };

      // 1️⃣ Notify your support team
      await sendMail(
        "info@averlonworld.com",
        `Meethub Inquiry [${mapInquiryType(formData.type)}]: ${formData.subject}`,
        htmlContent
      );

      // 2️⃣ Send confirmation to the user who submitted the form
      const confirmationHtml = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #1e1b4b; margin-bottom: 8px;">We've received your message!</h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
            Hi ${formData.name}, thank you for reaching out. Our team will review your message and get back to you shortly.
          </p>
          <div style="background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 20px;">
            <p style="margin: 0 0 6px; font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">Your message</p>
            <p style="margin: 0; font-size: 13px; color: #334155; white-space: pre-wrap;">${formData.message}</p>
          </div>
          <p style="color: #94a3b8; font-size: 12px; margin: 0;">
            If you need urgent help, call us at <strong>+91 98924 40788</strong> or reply to this email.
          </p>
        </div>
      `;
      await sendMail(
        formData.email,
        "We received your message — Meethub Support",
        confirmationHtml
      );

      showToast('Message sent! Check your inbox for a confirmation email.', 'success');
      setFormData({ name: '', email: '', phone: '', company: '', subject: '', message: '', type: initialType });

    } catch (error) {
      console.error('Failed to submit support request:', error);
      const message = error instanceof Error ? error.message : 'Failed to submit. Please try again.';
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const getInputStyle = (name: string): React.CSSProperties => ({
    width: '100%',
    padding: '10px 14px',
    fontSize: 13,
    border: `1.5px solid ${focusedField === name ? '#6366F1' : '#E2E8F0'}`,
    borderRadius: 10,
    outline: 'none',
    background: focusedField === name ? '#F5F3FF' : '#FAFBFC',
    color: '#0F172A',
    transition: 'all 0.2s ease',
    boxShadow: focusedField === name ? '0 0 0 3px rgba(99,102,241,0.12)' : 'none',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  });

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 6,
    letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B',
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* ── RESPONSIVE CSS ── */}
      <style>{`
        @keyframes pulse-dot { 0%,100%{opacity:1}50%{opacity:.4} }
        .pulse-dot { animation: pulse-dot 2s ease-in-out infinite; }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        
        .contact-grid {
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: 28px;
          align-items: start;
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 18px;
        }
        .action-buttons {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .faq-card {
          display: flex;
          align-items: flex-start;
          gap: 16px;
        }

        /* Tablet Layout */
        @media (max-width: 900px) {
          .contact-grid {
            grid-template-columns: 1fr;
          }
        }
        
        /* Mobile Layout */
        @media (max-width: 640px) {
          .form-row {
            grid-template-columns: 1fr;
            gap: 18px;
          }
          .action-buttons {
            flex-direction: column-reverse;
            align-items: stretch;
          }
          .action-buttons button {
            width: 100%;
            justify-content: center;
          }
          .faq-card {
            flex-direction: column;
            align-items: center;
            text-align: center;
          }
        }
      `}</style>

      <div style={{ minHeight: '100vh', background: '#F4F8FF' }}>

        {/* ── HERO ── */}
        <section style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #4338CA 0%, #4F46E5 30%, #6366F1 65%, #818CF8 100%)',
          paddingTop: 120,
          paddingBottom: 0,
        }}>
          {/* decorative blobs */}
          <div style={{ position: 'absolute', top: 0, left: '25%', width: 288, height: 288, borderRadius: '50%', pointerEvents: 'none', background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)', filter: 'blur(40px)' }} />
          <div style={{ position: 'absolute', bottom: 0, right: '25%', width: 384, height: 384, borderRadius: '50%', pointerEvents: 'none', background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)', filter: 'blur(50px)' }} />
          <div style={{ position: 'absolute', inset: 0, opacity: 0.08, pointerEvents: 'none', backgroundImage: 'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

          <div style={{ position: 'relative', maxWidth: 1152, margin: '0 auto', padding: '0 24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              style={{ textAlign: 'center', paddingBottom: 32 }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8, borderRadius: 100,
                  padding: '6px 16px', marginBottom: 16,
                  background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)',
                }}
              >
                <div style={{ width: 6, height: 6, background: '#A5F3FC', borderRadius: '50%' }} className="pulse-dot" />
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>Dedicated Support Available</span>
              </motion.div>

              <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.8rem)', fontWeight: 800, color: 'white', margin: '0 0 12px', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
                Contact{' '}
                <span style={{ backgroundImage: 'linear-gradient(90deg, #E0F2FE, #BAE6FD)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  Us
                </span>
              </h1>
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.55)', maxWidth: 440, margin: '0 auto', lineHeight: 1.6 }}>
                Our support team is ready to help with questions, technical issues, or sales inquiries
              </p>
            </motion.div>
          </div>

          {/* fade to page bg */}
          <div style={{ height: 32, background: 'linear-gradient(to bottom, rgba(99,102,241,0), #F4F8FF)' }} />
        </section>

        {/* ── MAIN CONTENT ── */}
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px 80px' }}>
          
          {/* Apply Responsive CSS Class here */}
          <div className="contact-grid">

            {/* ── LEFT: FORM ── */}
            <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>

              {/* Form header */}
              <div style={{
                borderRadius: '16px 16px 0 0', padding: '20px 28px',
                display: 'flex', alignItems: 'center', gap: 12,
                background: 'linear-gradient(135deg, #312E81 0%, #4338CA 60%, #6366F1 100%)',
                boxShadow: '0 4px 24px rgba(49,46,129,0.2)',
              }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: 'rgba(165,243,252,0.15)', border: '1.5px solid rgba(165,243,252,0.3)' }}>
                  <MessageCircle style={{ width: 15, height: 15, color: '#A5F3FC' }} />
                </div>
                <div>
                  <p style={{ color: 'white', fontWeight: 700, fontSize: 14, margin: 0, lineHeight: 1.3 }}>Send us a Message</p>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                </div>
              </div>

              {/* Form body */}
              <div style={{
                borderRadius: '0 0 16px 16px',
                padding: '28px 28px 32px',
                background: 'white',
                boxShadow: '0 8px 40px rgba(49,46,129,0.08), 0 1px 4px rgba(0,0,0,0.04)',
                border: '1.5px solid #E0E7FF', borderTop: 'none',
              }}>
                <form onSubmit={handleSubmit}>

                  {/* Inquiry type pills */}
                  <div style={{ marginBottom: 24 }}>
                    <label style={labelStyle}>Inquiry Type *</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                      {[
                        { value: 'demo',    label: 'Demo Request' },
                        { value: 'sales',   label: 'Sales' },
                        { value: 'support', label: 'Tech Support' },
                        { value: 'billing', label: 'Billing' },
                        { value: 'feature', label: 'Feature Request' },
                        { value: 'bug',     label: 'Bug Report' },
                        { value: 'other',   label: 'Other' },
                      ].map((opt) => (
                        <button
                          key={opt.value} type="button"
                          onClick={() => setFormData({ ...formData, type: opt.value })}
                          style={formData.type === opt.value ? {
                            background: 'linear-gradient(90deg, #6366F1, #4338CA)',
                            color: 'white', border: '1.5px solid transparent',
                            boxShadow: '0 2px 10px rgba(99,102,241,0.3)',
                            transform: 'translateY(-1px)',
                            padding: '6px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                          } : {
                            background: '#EEF2FF', color: '#6366F1',
                            border: '1.5px solid #C7D2FE',
                            padding: '6px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ height: 1, background: 'linear-gradient(90deg, #E0E7FF, transparent)', marginBottom: 24 }} />

                  {/* Responsive Row 1 */}
                  <div className="form-row">
                    <div>
                      <label style={labelStyle}>Full Name *</label>
                      <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder="John Doe"
                        style={getInputStyle('name')} onFocus={() => setFocusedField('name')} onBlur={() => setFocusedField(null)} />
                    </div>
                    <div>
                      <label style={labelStyle}>Email Address *</label>
                      <input type="email" name="email" required value={formData.email} onChange={handleChange} placeholder="john@example.com"
                        style={getInputStyle('email')} onFocus={() => setFocusedField('email')} onBlur={() => setFocusedField(null)} />
                    </div>
                  </div>

                  {/* Responsive Row 2 */}
                  <div className="form-row">
                    <div>
                      <label style={labelStyle}>Phone Number *</label>
                      <input type="tel" name="phone" required value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210"
                        style={getInputStyle('phone')} onFocus={() => setFocusedField('phone')} onBlur={() => setFocusedField(null)} />
                    </div>
                    <div>
                      <label style={labelStyle}>Company Name</label>
                      <input type="text" name="company" value={formData.company} onChange={handleChange} placeholder="Acme Corporation"
                        style={getInputStyle('company')} onFocus={() => setFocusedField('company')} onBlur={() => setFocusedField(null)} />
                    </div>
                  </div>

                  {/* Subject */}
                  <div style={{ marginBottom: 18 }}>
                    <label style={labelStyle}>Subject *</label>
                    <input type="text" name="subject" required value={formData.subject} onChange={handleChange} placeholder="How can we help you?"
                      style={getInputStyle('subject')} onFocus={() => setFocusedField('subject')} onBlur={() => setFocusedField(null)} />
                  </div>

                  {/* Message */}
                  <div style={{ marginBottom: 28 }}>
                    <label style={labelStyle}>Message *</label>
                    <textarea name="message" required rows={5} value={formData.message} onChange={handleChange}
                      placeholder="Tell us more about your inquiry..."
                      style={{ ...getInputStyle('message'), resize: 'none' }}
                      onFocus={() => setFocusedField('message')} onBlur={() => setFocusedField(null)} />
                  </div>

                  {/* Responsive Actions */}
                  <div className="action-buttons">
                    <button type="button" onClick={onBack}
                      style={{ padding: '10px 20px', borderRadius: 10, fontSize: 13, fontWeight: 600, background: '#F1F5F9', color: '#374151', border: '1.5px solid #E2E8F0', cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'inherit' }}>
                      Cancel
                    </button>
                    <button type="submit" disabled={loading}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, padding: '10px 28px',
                        borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
                        border: 'none', fontFamily: 'inherit',
                        background: loading ? '#94A3B8' : 'linear-gradient(90deg, #6366F1 0%, #4338CA 100%)',
                        color: 'white', boxShadow: loading ? 'none' : '0 4px 18px rgba(99,102,241,0.35)',
                        transition: 'all 0.2s', opacity: loading ? 0.7 : 1,
                      }}
                    >
                      {loading ? (
                        <>
                          <svg style={{ width: 14, height: 14, animation: 'spin 1s linear infinite' }} fill="none" viewBox="0 0 24 24">
                            <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Submitting…
                        </>
                      ) : (
                        <>
                          <Send style={{ width: 13, height: 13 }} />
                          Send Message
                        </>
                      )}
                    </button>
                  </div>

                </form>
              </div>

              {/* FAQ CTA below form - Responsive */}
              <div className="faq-card" style={{ marginTop: 24, borderRadius: 16, padding: 24, background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)', border: '1.5px solid #C7D2FE' }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #6366F1, #4338CA)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Sparkles style={{ width: 20, height: 20, color: 'white' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1E1B4B', margin: '0 0 4px' }}>Looking for Quick Answers?</h3>
                  <p style={{ fontSize: 13, color: '#6366F1', margin: '0 0 14px', lineHeight: 1.5 }}>
                    Check out our FAQ section for instant answers to common questions about our services, pricing, and features.
                  </p>
                  <button onClick={onBack}
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600, background: 'white', color: '#4338CA', border: '1.5px solid #C7D2FE', cursor: 'pointer', transition: 'all 0.2s' }}>
                    Visit FAQ Section
                    <ArrowLeft style={{ width: 13, height: 13, transform: 'rotate(180deg)' }} />
                  </button>
                </div>
              </div>
            </motion.div>

            {/* ── RIGHT: info cards ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Sales card */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.25 }}
                style={{ borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 24px rgba(49,46,129,0.09)', border: '1.5px solid #E0E7FF' }}>
                <div style={{ padding: '16px 20px', background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <HeadphonesIcon style={{ width: 14, height: 14, color: '#4338CA' }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#1E1B4B' }}>Sales Inquiries</span>
                </div>
                <div style={{ background: 'white', padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {[
                    { icon: Mail,  label: 'Email', value: 'info@averlonworld.com', href: 'mailto:info@averlonworld.com' },
                    { icon: Phone, label: 'Phone', value: '+91 98924 40788',        href: 'tel:+919892440788' },
                    { icon: Clock, label: 'Hours', value: 'Mon-Sat: 9:30 AM – 6:30 PM IST', href: null },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: '#EEF2FF', border: '1px solid #C7D2FE' }}>
                        <item.icon style={{ width: 12, height: 12, color: '#4338CA' }} />
                      </div>
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94A3B8', margin: 0 }}>{item.label}</p>
                        {item.href
                          ? <a href={item.href} style={{ fontSize: 12, fontWeight: 600, color: '#1E1B4B', textDecoration: 'none' }}>{item.value}</a>
                          : <p style={{ fontSize: 12, fontWeight: 500, color: '#374151', margin: 0 }}>{item.value}</p>
                        }
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Support card */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.33 }}
                style={{ borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 24px rgba(49,46,129,0.09)', border: '1.5px solid #D1FAE5' }}>
                <div style={{ padding: '16px 20px', background: 'linear-gradient(135deg, #ECFDF5, #D1FAE5)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MessageCircle style={{ width: 14, height: 14, color: '#059669' }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#064E3B' }}>Customer Support</span>
                </div>
                <div style={{ background: 'white', padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {[
                    { icon: Mail,  label: 'Email',        value: 'info@averlonworld.com', href: 'mailto:info@averlonworld.com' },
                    { icon: Phone, label: 'Phone',        value: '+91 98924 40788',        href: 'tel:+919892440788' },
                    { icon: Clock, label: 'Availability', value: '24/7 Support',           href: null },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: '#ECFDF5', border: '1px solid #A7F3D0' }}>
                        <item.icon style={{ width: 12, height: 12, color: '#059669' }} />
                      </div>
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94A3B8', margin: 0 }}>{item.label}</p>
                        {item.href
                          ? <a href={item.href} style={{ fontSize: 12, fontWeight: 600, color: '#1E1B4B', textDecoration: 'none' }}>{item.value}</a>
                          : <p style={{ fontSize: 12, fontWeight: 500, color: '#374151', margin: 0 }}>{item.value}</p>
                        }
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Location card */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.4 }}
                style={{ borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 24px rgba(49,46,129,0.09)', border: '1.5px solid #FECDD3' }}>
                <div style={{ padding: '16px 20px', background: 'linear-gradient(135deg, #FFF1F2, #FFE4E6)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MapPin style={{ width: 14, height: 14, color: '#E11D48' }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#4C0519' }}>Location</span>
                </div>
                <div style={{ background: 'white', padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <p style={{ fontSize: 12, color: '#374151', lineHeight: 1.7, margin: 0 }}>
                      5th Floor, Lodha Supremus - II, Phase - II, Unit No. A-515,<br />
                      Road No. 22, Wagle Industrial Estate,<br />
                      Thane West, Maharashtra - 400604, India
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* What happens next */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.47 }}
                style={{ borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 24px rgba(49,46,129,0.09)', border: '1.5px solid #E0E7FF' }}>
                <div style={{ padding: '16px 20px', background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle style={{ width: 13, height: 13, color: '#4338CA' }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#1E1B4B' }}>What happens next?</span>
                </div>
                <div style={{ background: 'white', padding: '20px' }}>
                  {[
                    { step: '01', title: 'We receive your message' },
                    { step: '02', title: 'Team reviews your case' },
                    { step: '03', title: 'Solution delivered to your inbox' },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12, marginBottom: i < 2 ? 16 : 0 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 10, fontWeight: 700, color: 'white', background: 'linear-gradient(135deg, #6366F1, #4338CA)' }}>
                          {item.step}
                        </div>
                        {i < 2 && <div style={{ width: 1, flex: 1, marginTop: 4, background: '#E0E7FF', minHeight: 16 }} />}
                      </div>
                      <div style={{ paddingBottom: 4 }}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: '#1E1B4B', margin: 0 }}>{item.title}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

            </div>
          </div>
        </section>
      </div>
    </>
  );
}