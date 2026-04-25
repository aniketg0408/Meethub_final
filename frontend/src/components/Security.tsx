import {
  Shield,
  Lock,
  Server,
  Key,
  AlertTriangle,
  CheckCircle,
  ArrowLeft,
} from "lucide-react";
import { useEffect } from "react";

interface SecurityProps {
  onBack: () => void;
}

const sections = [
  {
    icon: Server,
    number: "01",
    title: "Platform Security Architecture",
    intro: "Meethub's platform is built with security at every layer:",
    content: "grid",
    gridItems: [
      {
        title: "Secure Authentication",
        body: "JWT-based authentication protects all API endpoints, ensuring only verified users can access meeting data and company resources.",
      },
      {
        title: "Encrypted Passwords",
        body: "All passwords are hashed using bcrypt before storage. Plain text passwords are never saved in our database.",
      },
      {
        title: "Role-Based Access",
        body: "Access to meetings, recordings, and company data is controlled through role-based permissions for admins, hosts, and participants.",
      },
      {
        title: "Cloud Storage Security",
        body: "Meeting recordings are securely stored in Cloudinary with unique public IDs, and deleted safely using a two-step deletion process.",
      },
    ],
  },
  {
    icon: Lock,
    number: "02",
    title: "Data Encryption",
    intro: "Meethub implements multiple layers of data protection:",
    content: "bullets",
    items: [
      {
        label: "In-Transit:",
        detail: "All communication with Perplexity AI API uses HTTPS encryption",
      },
      {
        label: "At-Rest:",
        detail: "Meeting data, transcripts, and summaries are stored securely in our PostgreSQL database",
      },
      {
        label: "Session Security:",
        detail: "User sessions are secured with encrypted JWT tokens",
      },
      {
        label: "Secrets Management:",
        detail: "API keys and credentials are stored in environment variables, never hardcoded in source code",
      },
    ],
  },
  {
    icon: Key,
    number: "03",
    title: "API Key Security",
    intro: "Protecting your API credentials and secrets is crucial:",
    content: "warning",
    warningItems: [
      "Never share your API key with others",
      "Store API keys in the application's secure configuration",
      "Rotate API keys regularly if exposed",
      "Monitor API usage for unusual activity",
    ],
  },
  {
    icon: Shield,
    number: "04",
    title: "Network Security",
    intro: "Meethub's platform enforces strict network-level security controls:",
    content: "bullets",
    items: [
      {
        label: "CORS Policies:",
        detail: "Only trusted client domains are permitted to communicate with the backend API",
      },
      {
        label: "Rate Limiting:",
        detail: "API endpoints are rate limited to protect against abuse and denial-of-service attempts",
      },
      {
        label: "Input Validation:",
        detail: "All user inputs are validated and sanitized before processing to prevent injection attacks",
      },
      {
        label: "WebSocket Security:",
        detail: "WebSocket connections are validated against allowed origins before being established",
      },
    ],
  },
  {
    icon: Lock,
    number: "05",
    title: "User Authentication",
    intro: "Meethub includes robust user authentication features:",
    content: "plain-bullets",
    plainItems: [
      "Meeting access is controlled by unique meeting codes",
      "Company admins can manage staff access including blocking and removing users",
      "Waiting room controls ensure only approved participants enter meetings",
      "Blocked or deleted accounts are immediately denied access across all platform endpoints",
    ],
  },
  {
    icon: AlertTriangle,
    number: "06",
    title: "Your Responsibilities",
    intro: "As a Meethub user, you are responsible for:",
    content: "bullets",
    items: [
      {
        label: "Account Security:",
        detail: "Keeping your login credentials and JWT tokens secure",
      },
      {
        label: "Access Control:",
        detail: "Managing who has access to meeting codes and recordings",
      },
      {
        label: "Recording Consent:",
        detail: "Ensuring proper consent before recording meetings in your jurisdiction",
      },
      {
        label: "Legal Compliance:",
        detail: "Using the platform in accordance with applicable laws and regulations",
      },
      {
        label: "Staff Management:",
        detail: "Managing your team's access levels and promptly removing staff who should no longer have access",
      },
    ],
  },
  {
    icon: Shield,
    number: "07",
    title: "Reporting Security Issues",
    intro: "If you discover a security vulnerability in Meethub:",
    content: "report",
  },
];

const simplesections = [
  {
    icon: CheckCircle,
    number: "08",
    title: "Security Updates",
    body: "We regularly review and update our security practices. Check this page periodically for updates, and ensure you're using the latest version of Meethub to benefit from security improvements and bug fixes.",
  },
];

export function Security({ onBack }: SecurityProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const renderContent = (section: (typeof sections)[0]) => {
    if (section.content === "grid") {
      return (
        <div className="sec-indent sec-grid">
          {section.gridItems!.map((item) => (
            <div
              key={item.title}
              style={{
                backgroundColor: "#f0f9ff",
                borderRadius: "10px",
                padding: "14px 16px",
                border: "1px solid #e0f2fe",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "6px",
                }}
              >
                <CheckCircle style={{ width: 14, height: 14, color: "#0891b2", flexShrink: 0 }} />
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0c4a6e" }}>
                  {item.title}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "0.78rem", color: "#374151", lineHeight: 1.6 }}>
                {item.body}
              </p>
            </div>
          ))}
        </div>
      );
    }

    if (section.content === "bullets") {
      return (
        <ul className="sec-indent sec-list">
          {section.items!.map((item) => (
            <li
              key={item.label}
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
              <span>
                <strong style={{ color: "#111827" }}>{item.label}</strong> {item.detail}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (section.content === "plain-bullets") {
      return (
        <ul className="sec-indent sec-list">
          {section.plainItems!.map((item) => (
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
      );
    }

    if (section.content === "warning") {
      return (
        <div className="sec-indent">
          <div
            style={{
              backgroundColor: "#fffbeb",
              border: "1px solid #fde68a",
              borderLeft: "3px solid #f59e0b",
              borderRadius: "10px",
              padding: "14px 16px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "10px",
              }}
            >
              <AlertTriangle style={{ width: 15, height: 15, color: "#d97706", flexShrink: 0 }} />
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#92400e" }}>
                Best Practices
              </span>
            </div>
            <ul className="sec-list" style={{ gap: "8px" }}>
              {section.warningItems!.map((item) => (
                <li
                  key={item}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                    fontSize: "0.82rem",
                    color: "#92400e",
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
                      backgroundColor: "#f59e0b",
                      display: "inline-block",
                    }}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      );
    }

    if (section.content === "report") {
      return (
        <div className="sec-indent">
          <div
            style={{
              backgroundColor: "#f0f9ff",
              borderRadius: "10px",
              padding: "16px",
              border: "1px solid #e0f2fe",
            }}
          >
            <p style={{ margin: "0 0 8px 0", fontSize: "0.82rem", color: "#374151", lineHeight: 1.65 }}>
              Please report it immediately to our security team at{" "}
              <a href="mailto:info@averlonworld.com" style={{ color: "#0891b2", fontWeight: 600, textDecoration: "none" }}>
                info@averlonworld.com
              </a>
            </p>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "#6b7280", lineHeight: 1.65 }}>
              We take all security reports seriously and will investigate promptly. Please do not publicly disclose vulnerabilities until we have had time to address them.
            </p>
          </div>
        </div>
      );
    }

    return null;
  };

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
        .sec-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .sec-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
        .contact-card { padding: 28px 32px; flex-direction: row; }
        
        @media (max-width: 640px) {
          .sec-indent { padding-left: 0; margin-top: 16px; }
          .sec-grid { grid-template-columns: 1fr; }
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
            Security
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
            Security is at the core of <strong>Meethub</strong>. Our platform
            implements multiple layers of protection to ensure the safety of
            your meeting data, recordings, and account information. This page
            outlines our security practices and your responsibilities.
          </p>
        </div>

        {/* ── Numbered sections ── */}
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <div
              key={section.number}
              className="sec-card"
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                padding: "22px 24px",
                boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
              }}
            >
              {/* Header row */}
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
                    {section.number}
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
                    {section.title}
                  </h2>
                </div>
              </div>

              {/* Intro text */}
              <p
                className="sec-indent"
                style={{
                  margin: "0 0 14px 0",
                  fontSize: "0.82rem",
                  color: "#6b7280",
                  lineHeight: 1.65,
                }}
              >
                {section.intro}
              </p>

              {/* Dynamic content */}
              {renderContent(section)}
            </div>
          );
        })}

        {/* ── Simple bottom sections ── */}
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
              Found a Security Issue?
            </h3>
            <p
              style={{
                margin: "0 0 12px 0",
                color: "#bae6fd",
                fontSize: "0.82rem",
                lineHeight: 1.6,
              }}
            >
              Please report vulnerabilities responsibly. We take all security
              reports seriously and respond promptly.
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