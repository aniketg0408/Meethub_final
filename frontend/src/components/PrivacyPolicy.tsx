import {
  Shield,
  ArrowLeft,
  Lock,
  Eye,
  Database,
  Users,
  FileText,
  RefreshCw,
} from "lucide-react";
import { useEffect } from "react";

interface PrivacyPolicyProps {
  onBack: () => void;
}

const sections = [
  {
    icon: Lock,
    number: "01",
    title: "Data Collection",
    intro:
      "Meethub is a cloud-based meeting management platform. We collect and process data necessary to provide AI-powered transcription, meeting summaries, and collaboration features securely:",
    items: [
      "Meeting audio is processed using the Whisper speech recognition model",
      "Transcriptions are generated in real time and stored securely in our database",
      "AI summaries are generated via Perplexity AI using meeting transcripts",
      "Meeting recordings are stored securely in Cloudinary cloud storage",
      "Account information including name, email, and company details are stored in our PostgreSQL database",
    ],
  },
  {
    icon: Database,
    number: "02",
    title: "Data Storage",
    intro: "Your data is stored securely across our platform infrastructure:",
    items: [
      "Meeting recordings are stored in Cloudinary cloud storage",
      "Transcripts, summaries, and key points are stored in our PostgreSQL database",
      "Account and company data is securely maintained with encrypted passwords using bcrypt",
      "You can delete your meeting recordings and data through the platform interface",
    ],
  },
  {
    icon: Eye,
    number: "03",
    title: "Third-Party Services",
    intro: "Meethub uses the following third-party services:",
    items: [
      "Perplexity AI: Used for generating meeting summaries, key points, and action items. Only transcript text is sent to Perplexity AI, not audio recordings.",
      "Cloudinary: Used for secure cloud storage of meeting audio recordings.",
    ],
  },
  {
    icon: Users,
    number: "04",
    title: "Your Rights",
    intro: "As a Meethub user, you have the following rights:",
    items: [
      "Access all your meeting data and history through the platform dashboard",
      "Export your meeting reports as PDF documents with selectable sections",
      "Delete any meeting recordings from cloud storage through the platform",
      "Request deletion of your account and associated data",
    ],
  },
];

const simplesections = [
  {
    icon: FileText,
    number: "05",
    title: "Updates to This Policy",
    body: "We may update this privacy policy from time to time. Any changes will be reflected in the application and on this page with an updated “Last updated” date. Continued use of Meethub after changes constitutes acceptance of the updated policy.",
  },
  {
    icon: RefreshCw,
    number: "06",
    title: "Policy Acceptance",
    body: "By using Meethub, you agree to the terms of this Privacy Policy. If you do not agree with any part of this policy, please discontinue use of the platform and contact us to request deletion of your data.",
  },
];

export function PrivacyPolicy({ onBack }: PrivacyPolicyProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f0f4f8",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { font-family: 'Inter', sans-serif !important; box-sizing: border-box; }
        
        /* Interactive Back Button */
        .back-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #bae6fd;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 0.9rem;
          font-weight: 500;
          padding: 0;
          margin-bottom: 24px;
          transition: color 0.2s ease;
        }
        .back-btn:hover { color: #ffffff; }

        /* Responsive Utility Classes */
        .sec-indent { padding-left: 58px; }
        .sec-list { margin: 0; padding: 0; padding-left: 58px; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .contact-card { padding: 28px 32px; flex-direction: row; }
        
        @media (max-width: 640px) {
          .sec-indent { padding-left: 0; margin-top: 16px; }
          .sec-list { padding-left: 0; margin-top: 16px; }
          .sec-card { padding: 20px 16px !important; }
          .contact-card { padding: 24px 20px !important; flex-direction: column; align-items: flex-start !important; }
          .contact-icon-wrapper { display: none !important; }
        }
      `}</style>

      {/* ── Hero banner ── */}
      <div
        style={{
          backgroundColor: "#1e3a6e",
          width: "100%",
          paddingTop: "120px",
          paddingBottom: "48px",
        }}
      >
        <div style={{ maxWidth: "860px", margin: "0 auto", padding: "0 20px", display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <button onClick={onBack} className="back-btn">
            <ArrowLeft size={18} /> Back to Home
          </button>

          <h1
            style={{
              color: "#ffffff",
              fontSize: "clamp(2rem, 4vw, 2.5rem)",
              fontWeight: 800,
              margin: 0,
              letterSpacing: "-0.5px",
            }}
          >
            Privacy Policy
          </h1>
          <p
            style={{
              color: "#a8c8f0",
              fontSize: "0.85rem",
              marginTop: "8px",
              marginBottom: 0,
            }}
          >
            Last updated: December 4, 2025
          </p>
        </div>
      </div>

      {/* ── Main content ── */}
      <main
        style={{
          maxWidth: "860px",
          margin: "0 auto",
          padding: "28px 20px 52px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        {/* Intro banner */}
        <div
          className="sec-card"
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            padding: "16px 20px",
            boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "0.85rem",
              color: "#374151",
              lineHeight: 1.65,
            }}
          >
            At <strong>Meethub</strong>, we take your privacy seriously. This
            policy outlines how we handle your data when you use our AI-powered
            meeting management platform.
          </p>
        </div>

        {/* ── Numbered sections ── */}
        {sections.map(({ icon: Icon, number, title, intro, items }) => (
          <div
            key={number}
            className="sec-card"
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              padding: "22px 24px",
              boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "16px",
                marginBottom: "12px",
              }}
            >
              <div
                style={{
                  flexShrink: 0,
                  width: "42px",
                  height: "42px",
                  borderRadius: "50%",
                  backgroundColor: "#e0f7fa",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon style={{ width: 18, height: 18, color: "#0891b2" }} />
              </div>

              <div>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: "#0891b2",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase" as const,
                    display: "block",
                    marginBottom: "3px",
                  }}
                >
                  {number}
                </span>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "1.05rem",
                    fontWeight: 700,
                    color: "#111827",
                    lineHeight: 1.3,
                  }}
                >
                  {title}
                </h2>
              </div>
            </div>

            <p
              className="sec-indent"
              style={{
                margin: "0 0 14px 0",
                fontSize: "0.82rem",
                color: "#6b7280",
                lineHeight: 1.65,
              }}
            >
              {intro}
            </p>

            <ul className="sec-list">
              {items.map((item) => (
                <li
                  key={item}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                    fontSize: "0.82rem",
                    color: "#374151",
                    lineHeight: 1.6,
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0,
                      marginTop: "7px",
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      backgroundColor: "#22d3ee",
                      display: "inline-block",
                    }}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* ── Simple 2-col sections ── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "20px",
          }}
        >
          {simplesections.map(({ icon: Icon, number, title, body }) => (
            <div
              key={number}
              className="sec-card"
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                padding: "22px",
                boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
                display: "flex",
                flexDirection: "column" as const,
                gap: "12px",
              }}
            >
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "50%",
                  backgroundColor: "#e0f7fa",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon style={{ width: 18, height: 18, color: "#0891b2" }} />
              </div>
              <div>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: "#0891b2",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase" as const,
                    display: "block",
                    marginBottom: "3px",
                  }}
                >
                  {number}
                </span>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    color: "#111827",
                  }}
                >
                  {title}
                </h2>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.82rem",
                  color: "#6b7280",
                  lineHeight: 1.65,
                }}
              >
                {body}
              </p>
            </div>
          ))}
        </div>

        {/* ── Contact card ── */}
        <div
          className="contact-card"
          style={{
            background: "linear-gradient(135deg, #0891b2 0%, #1d4ed8 100%)",
            borderRadius: "12px",
            display: "flex",
            alignItems: "center",
            gap: "28px",
          }}
        >
          <div style={{ flex: 1, minWidth: "200px" }}>
            <h3
              style={{
                margin: "0 0 6px 0",
                color: "#ffffff",
                fontSize: "1rem",
                fontWeight: 700,
              }}
            >
              Have Questions?
            </h3>
            <p
              style={{
                margin: "0 0 12px 0",
                color: "#bae6fd",
                fontSize: "0.82rem",
                lineHeight: 1.6,
              }}
            >
              If you have any questions about this privacy policy or how your
              data is handled, reach out to us:
            </p>
            <p
              style={{
                margin: "0 0 4px 0",
                fontSize: "0.82rem",
                color: "#ffffff",
              }}
            >
              <span style={{ color: "rgba(255,255,255,0.7)", fontWeight: 600 }}>
                Email:{" "}
              </span>
              <a href="mailto:info@averlonworld.com" style={{ color: "#ffffff", textDecoration: "none" }}>
                info@averlonworld.com
              </a>
            </p>
            <p
              style={{
                margin: 0,
                fontSize: "0.82rem",
                color: "#bae6fd",
                lineHeight: 1.5,
              }}
            >
              5th Floor, Lodha Supremus II, Unit No. A-533/A-515, Wagle
              Industrial Estate, Thane West, Maharashtra 400604
            </p>
          </div>
          <div
            className="contact-icon-wrapper"
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              backgroundColor: "rgba(255,255,255,0.15)",
              border: "1px solid rgba(255,255,255,0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Shield style={{ width: 26, height: 26, color: "#ffffff" }} />
          </div>
        </div>

        {/* Footer */}
        <p
          style={{
            textAlign: "center",
            fontSize: "0.72rem",
            color: "#9ca3af",
            margin: 0,
            paddingBottom: "8px",
          }}
        >
          © 2025 Meethub. Powered by Averlon. All rights reserved. · Last
          updated December 4, 2025.
        </p>
      </main>
    </div>
  );
}