import { motion } from "motion/react";
import { useState } from "react";
import { CheckCircle2, Globe, TrendingUp, Award, Users, Target, ArrowLeft } from "lucide-react";
import { submitPartnerApplication } from "../api/partnerProgram";

interface BecomePartnerProps {
  onBack: () => void;
  onPartnersClick: () => void;
}

export function BecomePartner({ onBack, onPartnersClick }: BecomePartnerProps) {
  const [formData, setFormData] = useState({
    companyName: "", contactName: "", email: "", phone: "",
    country: "", city: "", website: "", companySize: "",
    partnerType: "", experience: "", message: ""
  });
  const [submitted, setSubmitted] = useState(false);

  const mapPartnerType = (type: string) => type === "distributor" ? "distributor" : "channel_partner";

  const mapExperience = (exp: string) => {
    const map: Record<string, string> = { "0-1": "0-1", "1-3": "1-3", "3-5": "3-5", "5-10": "5-10", "10+": "10+" };
    return map[exp] ?? "0-1";
  };

  const mapBusinessType = (partnerType: string) => {
    const map: Record<string, string> = { technology: "Technology", reseller: "Reseller", implementation: "Consulting", referral: "Other" };
    return map[partnerType] ?? "Other";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { companyName, contactName, email, phone, country, city, companySize, partnerType, experience } = formData;
    if (!companyName || !contactName || !email || !phone || !country || !city || !companySize || !partnerType || !experience) {
      alert("Please fill in all required fields");
      return;
    }
    try {
      await submitPartnerApplication({
        contactInformation: { fullName: formData.contactName, email: formData.email, phone: formData.phone },
        companyInformation: { companyName: formData.companyName, website: formData.website || "", country: formData.country, city: formData.city },
        businessDetails: { businessType: mapBusinessType(formData.partnerType), yearsInBusiness: mapExperience(formData.experience), numberOfEmployees: formData.companySize, existingClients: 0 },
        partnershipDetails: { joinAs: mapPartnerType(formData.partnerType), motivation: formData.message || "No additional information provided" },
        source: "meethub",
      });
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setFormData({ companyName: "", contactName: "", email: "", phone: "", country: "", city: "", website: "", companySize: "", partnerType: "", experience: "", message: "" });
      }, 3000);
    } catch (error: any) {
      alert(`Submission failed: ${error.response?.data?.message || error.message || "Something went wrong. Please try again."}`);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "11px 14px", fontSize: 13.5,
    border: "1.5px solid #E0E7FF", borderRadius: 10, outline: "none",
    background: "#FAFBFF", color: "#1E1B4B", fontFamily: "inherit",
    transition: "all 0.2s", boxSizing: "border-box" as const,
  };

  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 11, fontWeight: 700,
    letterSpacing: "0.06em", textTransform: "uppercase" as const,
    color: "#6B7280", marginBottom: 6,
  };

  const benefitItems = [
    { icon: TrendingUp,   title: "Revenue Growth",           desc: "Expand your service portfolio and generate new revenue streams with our cutting-edge transcription technology",                                                         iconBg: "#EEF2FF", iconColor: "#6366F1", accent: "#818CF8" },
    { icon: Award,        title: "Training & Certification", desc: "Get trained on Meethub's meeting system, real-time transcription pipeline, and company account management to better serve your clients",                               iconBg: "#ECFDF5", iconColor: "#059669", accent: "#34D399" },
    { icon: Users,        title: "Technical Support",        desc: "Access technical support for Meethub's FastAPI backend, WebSocket communication, and AI processing pipeline",                                                         iconBg: "#FFF7ED", iconColor: "#EA580C", accent: "#FB923C" },
    { icon: Target,       title: "Marketing Resources",      desc: "Get guidance on deploying and configuring Meethub for your clients, including company account setup, staff management, and meeting workflows",                         iconBg: "#F0FDF4", iconColor: "#16A34A", accent: "#4ADE80" },
    { icon: Globe,        title: "Integration Opportunities",desc: "Collaborate on integrating Meethub with third-party services such as cloud storage, AI models, and enterprise communication tools",                                   iconBg: "#F5F3FF", iconColor: "#7C3AED", accent: "#A78BFA" },
    { icon: CheckCircle2, title: "Exclusive Benefits",       desc: "Get early access to new Meethub features including transcription improvements, AI summarization updates, and recording management enhancements",                      iconBg: "#FFF7ED", iconColor: "#D97706", accent: "#FCD34D" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#F8F8FC", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500&display=swap');
        @keyframes bp-pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .bp-back:hover { background: rgba(255,255,255,0.15) !important; }
        .bp-tab-inactive:hover { color: #374151 !important; background: #E2E2EF !important; }
        .bp-benefit:hover { transform: translateY(-3px) !important; box-shadow: 0 10px 28px rgba(99,102,241,0.1) !important; }
        .bp-input:focus { border-color: #6366F1 !important; background: #F5F3FF !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.1) !important; }
        .bp-submit:hover { background: #4F46E5 !important; transform: translateY(-1px) !important; box-shadow: 0 12px 28px rgba(99,102,241,0.35) !important; }
        
        /* ── RESPONSIVE CSS CLASSES ── */
        .bp-container { padding: 0 40px; }
        .bp-benefits-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 72px; }
        .bp-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
        .bp-form-body { padding: 36px 36px 40px; }
        .bp-questions-card { display: grid; grid-template-columns: 70% 30%; border-radius: 20px; overflow: hidden; border: 1.5px solid #E0E7FF; min-height: 160px; margin-top: 48px; }
        .bp-questions-right { border-left: 1.5px solid #E0E7FF; padding: 28px 20px; display: flex; flex-direction: column; justify-content: center; gap: 12px; background: #fff; }

        @media (max-width: 1024px) {
          .bp-benefits-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 768px) {
          .bp-questions-card { grid-template-columns: 1fr; }
          .bp-questions-right { border-left: none; border-top: 1.5px solid #E0E7FF; padding: 24px; }
        }
        @media (max-width: 640px) {
          .bp-container { padding: 0 20px; }
          .bp-benefits-grid { grid-template-columns: 1fr; gap: 12px; margin-bottom: 48px; }
          .bp-form-row { grid-template-columns: 1fr; gap: 16px; margin-bottom: 16px; }
          .bp-form-body { padding: 24px 20px; }
        }
      `}</style>

      {/* ── HERO ── */}
      <section style={{ background: "linear-gradient(135deg, #1E1B4B 0%, #312E81 60%, #4338CA 100%)", padding: "136px 0 0", position: "relative", overflow: "hidden" }}>        
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(ellipse 60% 80% at 80% 20%, rgba(129,140,248,0.25) 0%, transparent 60%), radial-gradient(ellipse 40% 50% at 10% 80%, rgba(167,139,250,0.2) 0%, transparent 55%)" }} />
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(rgba(255,255,255,0.12) 1.2px, transparent 1.2px)", backgroundSize: "28px 28px" }} />

        <div className="bp-container" style={{ maxWidth: 1080, margin: "0 auto", position: "relative" }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase" as const, color: "#C7D2FE", background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.2)", borderRadius: 100, padding: "5px 14px", marginBottom: 18 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#A5B4FC", animation: "bp-pulse 2s ease-in-out infinite", display: "inline-block" }} />
              Partner Program
            </div>

            <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(2rem, 4vw, 3.2rem)", fontWeight: 800, lineHeight: 1.1, color: "white", marginBottom: 16, letterSpacing: "-0.02em" }}>
              Become a MeetHub <span style={{ color: "#A5B4FC" }}>Partner</span>
            </h1>
            <p style={{ fontSize: 15, color: "rgba(255,255,255,0.65)", lineHeight: 1.75, maxWidth: 560, marginBottom: 0 }}>
              Join our network of certified partners and help businesses automate their meeting documentation, transcription, and collaboration using Meethub's AI-powered platform
            </p>
          </motion.div>
        </div>

        <svg viewBox="0 0 1440 48" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", marginTop: 40, marginBottom: -2 }}>
          <path d="M0 48 C360 0 1080 0 1440 48 L1440 48 L0 48Z" fill="#F8F8FC" />
        </svg>
      </section>

      {/* ── TABS ── */}
      <div style={{ display: "flex", justifyContent: "center", paddingTop: 20, paddingBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "inline-flex", background: "#F0F0FA", borderRadius: 10, padding: 4, gap: 2 }}>
            <button style={{ padding: "7px 20px", fontSize: 13, fontWeight: 600, fontFamily: "inherit", color: "white", background: "#6366F1", border: "none", borderRadius: 7, cursor: "default", boxShadow: "0 2px 8px rgba(99,102,241,0.3)" }}>
              Become a partner
            </button>
            <button onClick={onPartnersClick} className="bp-tab-inactive" style={{ padding: "7px 20px", fontSize: 13, fontWeight: 600, fontFamily: "inherit", color: "#6B7280", background: "transparent", border: "none", borderRadius: 7, cursor: "pointer", transition: "all 0.2s" }}>
              Partner directory
            </button>
          </div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div style={{ padding: "64px 0 80px" }}>
        <div className="bp-container" style={{ maxWidth: 1080, margin: "0 auto" }}>

          {/* Why Become section */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            style={{ textAlign: "center" as const, marginBottom: 48 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" as const, color: "#6366F1", background: "white", border: "1.5px solid #C7D2FE", borderRadius: 100, padding: "5px 14px", marginBottom: 14 }}>
              <TrendingUp style={{ width: 12, height: 12 }} />
              Partner Benefits
            </div>
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(1.5rem, 2.5vw, 2.1rem)", fontWeight: 800, color: "#1E1B4B", lineHeight: 1.2 }}>
              Why Become a Partner?
            </h2>
          </motion.div>

          <div className="bp-benefits-grid">
            {benefitItems.map((item, i) => (
              <motion.div key={i} className="bp-benefit"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 + i * 0.07 }}
                style={{ background: "white", borderRadius: 18, border: "1.5px solid #E0E7FF", padding: "24px 22px", position: "relative" as const, overflow: "hidden", transition: "all 0.2s" }}>
                <div style={{ position: "absolute" as const, top: 0, left: 0, width: 4, height: "100%", background: item.accent }} />
                <div style={{ width: 44, height: 44, borderRadius: 12, background: item.iconBg, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                  <item.icon style={{ width: 20, height: 20, color: item.iconColor }} />
                </div>
                <h3 style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, fontWeight: 700, color: "#1E1B4B", marginBottom: 6 }}>{item.title}</h3>
                <p style={{ fontSize: 13, color: "#6B7280", lineHeight: 1.65 }}>{item.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* Application Form */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.5 }}>

            {/* Form header */}
            <div style={{ background: "linear-gradient(135deg, #1E1B4B 0%, #4338CA 100%)", borderRadius: "20px 20px 0 0", padding: "28px 36px", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 44, height: 44, background: "rgba(255,255,255,0.15)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Users style={{ width: 20, height: 20, color: "white" }} />
              </div>
              <div>
                <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 20, fontWeight: 800, color: "white", marginBottom: 2 }}>Partner Application Form</h2>
                <p style={{ fontSize: 13, color: "rgba(255,255,255,0.65)" }}>Fill out the form below and our partner team will get back to you within 2-3 business days</p>
              </div>
            </div>

            {/* Form body */}
            <div className="bp-form-body" style={{ background: "white", border: "1.5px solid #E0E7FF", borderTop: "none", borderRadius: "0 0 20px 20px" }}>
              <form onSubmit={handleSubmit}>

                <div className="bp-form-row">
                  <div>
                    <label style={labelStyle}>Company Name *</label>
                    <input className="bp-input" type="text" name="companyName" value={formData.companyName} onChange={handleChange} required placeholder="Your Company Ltd." style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Contact Name *</label>
                    <input className="bp-input" type="text" name="contactName" value={formData.contactName} onChange={handleChange} required placeholder="John Doe" style={inputStyle} />
                  </div>
                </div>

                <div className="bp-form-row">
                  <div>
                    <label style={labelStyle}>Email Address *</label>
                    <input className="bp-input" type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="contact@company.com" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Phone Number *</label>
                    <input className="bp-input" type="tel" name="phone" value={formData.phone} onChange={handleChange} required placeholder="+1 (555) 123-4567" style={inputStyle} />
                  </div>
                </div>

                <div className="bp-form-row">
                  <div>
                    <label style={labelStyle}>Country *</label>
                    <input className="bp-input" type="text" name="country" value={formData.country} onChange={handleChange} required placeholder="United States" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>City *</label>
                    <input className="bp-input" type="text" name="city" value={formData.city} onChange={handleChange} required placeholder="Mumbai" style={inputStyle} />
                  </div>
                </div>

                <div className="bp-form-row">
                  <div>
                    <label style={labelStyle}>Company Website</label>
                    <input className="bp-input" type="url" name="website" value={formData.website} onChange={handleChange} placeholder="https://www.company.com" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Company Size *</label>
                    <select className="bp-input" name="companySize" value={formData.companySize} onChange={handleChange} required style={inputStyle}>
                      <option value="">Select size</option>
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="51-200">51-200 employees</option>
                      <option value="201-500">201-500 employees</option>
                      <option value="500+">500+ employees</option>
                    </select>
                  </div>
                </div>

                <div className="bp-form-row">
                  <div>
                    <label style={labelStyle}>Partner Type *</label>
                    <select className="bp-input" name="partnerType" value={formData.partnerType} onChange={handleChange} required style={inputStyle}>
                      <option value="">Select type</option>
                      <option value="reseller">Reseller Partner</option>
                      <option value="distributor">Distributor</option>
                      <option value="implementation">Implementation Partner</option>
                      <option value="technology">Technology Partner</option>
                      <option value="referral">Referral Partner</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Years of Experience in Related Field *</label>
                    <select className="bp-input" name="experience" value={formData.experience} onChange={handleChange} required style={inputStyle}>
                      <option value="">Select experience</option>
                      <option value="0-1">0-1 years</option>
                      <option value="1-3">1-3 years</option>
                      <option value="3-5">3-5 years</option>
                      <option value="5-10">5-10 years</option>
                      <option value="10+">10+ years</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: 32 }}>
                  <label style={labelStyle}>Tell us about your company and why you want to become a partner</label>
                  <textarea className="bp-input" name="message" value={formData.message} onChange={handleChange} rows={5}
                    placeholder="Share your company's background, expertise, and goals..."
                    style={{ ...inputStyle, resize: "none" as const }} />
                </div>

                <div style={{ display: "flex", justifyContent: "center" as const }}>
                  {submitted ? (
                    <div style={{ background: "#ECFDF5", border: "1.5px solid #A7F3D0", borderRadius: 12, padding: "14px 24px", display: "inline-flex", alignItems: "center", gap: 10 }}>
                      <CheckCircle2 style={{ width: 20, height: 20, color: "#059669" }} />
                      <span style={{ color: "#059669", fontWeight: 600, fontSize: 14 }}>Application submitted successfully! We'll contact you soon.</span>
                    </div>
                  ) : (
                    <button type="submit" className="bp-submit"
                      style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "#6366F1", color: "white", padding: "14px 40px", borderRadius: 12, fontSize: 14, fontWeight: 700, border: "none", cursor: "pointer", fontFamily: "inherit", boxShadow: "0 8px 24px rgba(99,102,241,0.3)", transition: "all 0.2s" }}>
                      Submit Application
                      <CheckCircle2 style={{ width: 16, height: 16 }} />
                    </button>
                  )}
                </div>
              </form>
            </div>
          </motion.div>

          {/* Have Questions */}
          <motion.div className="bp-questions-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
          >
            {/* Left — message */}
            <div style={{ background: "#dde5fc", padding: "36px 36px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <h3 style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, color: "#191640", margin: "0 0 8px" }}>
                Have Questions?
              </h3>
              <p style={{ fontSize: 13, color: "#6B7280", margin: 0, lineHeight: 1.6 }}>
                Our support team is here to help you get started
              </p>
            </div>

            {/* Right — actions */}
            <div className="bp-questions-right">
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, color: "#6366F1", background: "#EEF2FF", border: "1.5px solid #C7D2FE", borderRadius: 100, padding: "9px 14px", whiteSpace: "nowrap" as const, overflow: "hidden", textOverflow: "ellipsis" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                info@averlonworld.com
              </div>

              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, color: "#6366F1", background: "#EEF2FF", border: "1.5px solid #C7D2FE", borderRadius: 100, padding: "9px 14px", whiteSpace: "nowrap" as const }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.16 6.16l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                +91 9892440788
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </div>
  );
}