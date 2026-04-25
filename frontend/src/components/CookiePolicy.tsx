import {
  ArrowLeft,
  Cookie,
  Settings,
  BarChart,
  Globe,
  Shield,
} from "lucide-react";
import { useEffect } from "react";

interface CookiePolicyProps {
  onBack: () => void;
}

const sections = [
  {
    icon: Cookie,
    number: "01",
    title: "What are cookies?",
    content: (
      <p
        style={{
          margin: 0,
          fontSize: "0.82rem",
          color: "#374151",
          lineHeight: 1.65,
        }}
      >
        Cookies are small text files stored on your device when you access a web
        application. They help the application remember your preferences and
        provide essential functionality. Cookies help Meethub maintain secure
        sessions and deliver a consistent experience across the platform.
      </p>
    ),
  },
  {
    icon: Settings,
    number: "02",
    title: "Essential cookies",
    content: (
      <>
        <p
          style={{
            margin: "0 0 14px 0",
            fontSize: "0.82rem",
            color: "#6b7280",
            lineHeight: 1.65,
          }}
        >
          Meethub uses the following essential cookies:
        </p>
        <div
          style={{
            borderRadius: "10px",
            overflowX: "auto", // <-- IMPORTANT: Prevents table from breaking mobile views
            border: "1px solid #e2e8f0",
          }}
        >
          <table
            style={{
              width: "100%",
              minWidth: "400px",
              fontSize: "0.82rem",
              borderCollapse: "collapse",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#f0f9ff" }}>
                <th
                  style={{
                    textAlign: "left",
                    padding: "10px 14px",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#0891b2",
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}
                >
                  Cookie name
                </th>
                <th
                  style={{
                    textAlign: "left",
                    padding: "10px 14px",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#0891b2",
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}
                >
                  Purpose
                </th>
                <th
                  style={{
                    textAlign: "left",
                    padding: "10px 14px",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#0891b2",
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}
                >
                  Duration
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  name: "session_id",
                  purpose: "Maintains your active session",
                  duration: "Session",
                },
                {
                  name: "user_preferences",
                  purpose: "Stores UI preferences and settings",
                  duration: "1 year",
                },
                {
                  name: "meeting_state",
                  purpose: "Preserves meeting state across page refreshes",
                  duration: "Session",
                },
              ].map((row, i) => (
                <tr
                  key={row.name}
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    backgroundColor: i % 2 === 0 ? "#ffffff" : "#f8fafc",
                  }}
                >
                  <td
                    style={{
                      padding: "10px 14px",
                      fontFamily: "monospace",
                      color: "#0891b2",
                      fontSize: "0.78rem",
                    }}
                  >
                    {row.name}
                  </td>
                  <td style={{ padding: "10px 14px", color: "#374151" }}>
                    {row.purpose}
                  </td>
                  <td style={{ padding: "10px 14px", color: "#374151" }}>
                    {row.duration}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    icon: BarChart,
    number: "03",
    title: "Analytics cookies",
    content: (
      <p
        style={{
          margin: 0,
          fontSize: "0.82rem",
          color: "#374151",
          lineHeight: 1.65,
        }}
      >
        <strong style={{ color: "#111827" }}>
          Meethub does NOT use any analytics cookies.
        </strong>{" "}
        As a self-hosted application, we do not track your usage, behavior, or
        any analytics data. All application functionality remains completely
        private and local to your machine.
      </p>
    ),
  },
  {
    icon: Globe,
    number: "04",
    title: "Third-party cookies",
    content: (
      <>
        <p
          style={{
            margin: "0 0 14px 0",
            fontSize: "0.82rem",
            color: "#6b7280",
            lineHeight: 1.65,
          }}
        >
          Meethub does not set any third-party cookies. The only external
          service interaction is with Perplexity AI for generating summaries,
          which:
        </p>
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {[
            "Does not set cookies in the Meethub application",
            "Only receives transcript text via API calls",
            "Operates independently with its own privacy and cookie policies",
          ].map((item) => (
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
      </>
    ),
  },
  {
    icon: Settings,
    number: "05",
    title: "Managing cookies",
    content: (
      <>
        <p
          style={{
            margin: "0 0 14px 0",
            fontSize: "0.82rem",
            color: "#6b7280",
            lineHeight: 1.65,
          }}
        >
          You can manage cookies through your browser settings:
        </p>
        <ul
          style={{
            margin: "0 0 16px 0",
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {[
            {
              label: "View cookies:",
              detail: "Access browser developer tools to inspect localhost cookies",
            },
            {
              label: "Delete cookies:",
              detail: "Clear cookies through your browser settings at any time",
            },
            {
              label: "Block cookies:",
              detail: "Configure your browser to block cookies (may affect functionality)",
            },
          ].map((item) => (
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
                <strong style={{ color: "#111827" }}>{item.label}</strong>{" "}
                {item.detail}
              </span>
            </li>
          ))}
        </ul>
        <div
          style={{
            backgroundColor: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderLeft: "3px solid #16a34a",
            borderRadius: "8px",
            padding: "12px 16px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "0.82rem",
              color: "#166534",
              lineHeight: 1.65,
            }}
          >
            <strong>Note:</strong> Disabling essential cookies may prevent
            Meethub from functioning properly. Session management and user
            preferences require cookie support.
          </p>
        </div>
      </>
    ),
  },
  {
    icon: Shield,
    number: "06",
    title: "Local storage",
    content: (
      <>
        <p
          style={{
            margin: "0 0 14px 0",
            fontSize: "0.82rem",
            color: "#6b7280",
            lineHeight: 1.65,
          }}
        >
          In addition to cookies, Meethub uses HTML5 Local Storage for:
        </p>
        <ul
          style={{
            margin: "0 0 14px 0",
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {[
            "Caching meeting transcripts for faster access",
            "Storing application settings and configurations",
            "Preserving draft meeting notes and annotations",
          ].map((item) => (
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
        <p
          style={{
            margin: 0,
            fontSize: "0.82rem",
            color: "#374151",
            lineHeight: 1.65,
          }}
        >
          All local storage data remains on your machine and can be cleared
          through your browser settings or the application's data management
          interface.
        </p>
      </>
    ),
  },
];

const simplesections = [
  {
    icon: Cookie,
    number: "07",
    title: "Updates to this policy",
    body: 'We may update this Cookie Policy to reflect changes in our cookie usage or legal requirements. Any updates will be posted on this page with a revised "Last updated" date.',
  },
  {
    icon: Shield,
    number: "08",
    title: "Contact us",
    body: (
      <p
        style={{
          margin: 0,
          fontSize: "0.82rem",
          color: "#6b7280",
          lineHeight: 1.65,
        }}
      >
        If you have questions about our use of cookies, please contact us at{" "}
        <a href="mailto:info@averlonworld.com" style={{ color: "#0891b2", fontWeight: 500, textDecoration: "none" }}>
          info@averlonworld.com
        </a>
      </p>
    ),
  },
];

export function CookiePolicy({ onBack }: CookiePolicyProps) {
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
        .contact-card { padding: 28px 32px; flex-direction: row; }
        
        @media (max-width: 640px) {
          .sec-indent { padding-left: 0; margin-top: 16px; }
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
            Cookie Policy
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
            This Cookie Policy explains how <strong>Meethub</strong> uses
            cookies and similar technologies to provide a secure and seamless
            experience across our AI-powered meeting management platform.
          </p>
        </div>

        {/* ── Numbered sections ── */}
        {sections.map(({ icon: Icon, number, title, content }) => (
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

            {/* Section content — indented to align with text after icon */}
            <div className="sec-indent">{content}</div>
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
              {typeof body === "string" ? (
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
              ) : (
                body
              )}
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
              If you have any questions about this cookie policy or how your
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