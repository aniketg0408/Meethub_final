import { useEffect, useState } from "react";
import { AlertTriangle, LogOut, X, UserX, ShieldOff, Trash2, Download } from "lucide-react";

type PopupType = "end" | "leave" | "block" | "remove" | "unblock" | "delete_recording" | "download_recording";
type Severity = "danger" | "warning" | "info";

interface MeetingConfirmPopupProps {
  type: PopupType;
  onConfirm: () => void;
  onCancel: () => void;
}

// ─── Severity → colors ───────────────────────────────────────────────────────
const SEVERITY_COLORS: Record<Severity, {
  iconBg: string;
  iconColor: string;
  btnBg: string;
  btnHover: string;
}> = {
  danger: {
    iconBg: "#fee2e2",
    iconColor: "#dc2626",
    btnBg: "#dc2626",
    btnHover: "#b91c1c",
  },
  warning: {
    iconBg: "#ffedd5",
    iconColor: "#ea580c",
    btnBg: "#ea580c",
    btnHover: "#c2410c",
  },
  info: {
    iconBg: "#dbeafe",
    iconColor: "#2563eb",
    btnBg: "#2563eb",
    btnHover: "#1d4ed8",
  },
};

// ─── Type config — only unique data per type ─────────────────────────────────
const CONFIG: Record<PopupType, {
  title: string;
  description: string;
  icon: React.ElementType;
  confirmText: string;
  cancelText: string;
  severity: Severity;
}> = {
  end: {
    title: "End Meeting for Everyone?",
    description: "This will permanently end the meeting for all participants and generate an AI summary.",
    icon: AlertTriangle,
    confirmText: "End Meeting",
    cancelText: "Cancel",
    severity: "danger",
  },
  leave: {
    title: "Leave Meeting?",
    description: "You will leave this meeting. The meeting will continue for other participants.",
    icon: LogOut,
    confirmText: "Leave Meeting",
    cancelText: "Stay",
    severity: "warning",
  },
  block: {
    title: "Block Staff Member?",
    description: "This staff member will be blocked from logging in. You can unblock them anytime.",
    icon: ShieldOff,
    confirmText: "Block Staff",
    cancelText: "Cancel",
    severity: "warning",
  },
  unblock: {
    title: "Unblock Staff Member?",
    description: "This staff member will regain access to the system and can log in again.",
    icon: ShieldOff,
    confirmText: "Unblock Staff",
    cancelText: "Cancel",
    severity: "info",
  },
  remove: {
    title: "Remove Staff Member?",
    description: "This staff member will be removed from your team. Their meeting data will be preserved.",
    icon: UserX,
    confirmText: "Remove Staff",
    cancelText: "Cancel",
    severity: "danger",
  },
  delete_recording: {
    title: "Delete Recording?",
    description: "This will permanently delete the recording from storage and cannot be undone.",
    icon: Trash2,
    confirmText: "Delete Recording",
    cancelText: "Cancel",
    severity: "danger",
  },
    download_recording: {
    title: "Download Recording?",
    description: "The recording will be downloaded to your device.",
    icon: Download,
    confirmText: "Download",
    cancelText: "Cancel",
    severity: "info",
  },
};

// ─── Component ────────────────────────────────────────────────────────────────
export function MeetingConfirmPopup({ type, onConfirm, onCancel }: MeetingConfirmPopupProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => { setTimeout(() => setIsVisible(true), 10); }, []);

  const handleCancel = () => { setIsVisible(false); setTimeout(onCancel, 300); };
  const handleConfirm = () => { setIsVisible(false); setTimeout(onConfirm, 300); };

  const { title, description, icon: Icon, confirmText, cancelText, severity } = CONFIG[type];
  const colors = SEVERITY_COLORS[severity];

  return (
    <div
      onClick={handleCancel}
      style={{
        position: "fixed", inset: "0", zIndex: 9999,
        display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem",
        transition: "all 300ms ease-out",
        backgroundColor: isVisible ? "rgba(0,0,0,0.6)" : "transparent",
        backdropFilter: isVisible ? "blur(4px)" : "none",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative", width: "100%", maxWidth: "28rem",
          backgroundColor: "white", borderRadius: "1rem",
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
          transform: isVisible ? "translateY(0) scale(1)" : "translateY(1rem) scale(0.95)",
          opacity: isVisible ? 1 : 0,
          transition: "all 300ms ease-out",
        }}
      >
        {/* Body */}
        <div style={{ padding: "1.5rem", paddingBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
            {/* Icon */}
            <div style={{
              flexShrink: 0, width: "3rem", height: "3rem", borderRadius: "50%",
              backgroundColor: colors.iconBg,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon style={{ width: "1.5rem", height: "1.5rem", color: colors.iconColor }} />
            </div>

            {/* Text */}
            <div style={{ flex: 1, paddingTop: "0.25rem" }}>
              <h3 style={{ fontSize: "1.25rem", fontWeight: "bold", color: "#111827", marginBottom: "0.5rem", lineHeight: "1.25" }}>
                {title}
              </h3>
              <p style={{ fontSize: "0.875rem", color: "#4b5563", lineHeight: "1.5" }}>
                {description}
              </p>
            </div>

            {/* Close */}
            <button
              onClick={handleCancel}
              style={{ flexShrink: 0, padding: "0.375rem", borderRadius: "0.5rem", border: "none", backgroundColor: "transparent", cursor: "pointer", color: "#9ca3af" }}
              onMouseOver={(e) => { e.currentTarget.style.backgroundColor = "#f3f4f6"; e.currentTarget.style.color = "#4b5563"; }}
              onMouseOut={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "#9ca3af"; }}
              aria-label="Close"
            >
              <X style={{ width: "1.25rem", height: "1.25rem" }} />
            </button>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: "1px", background: "linear-gradient(to right, transparent, #e5e7eb, transparent)", margin: "0 1.5rem" }} />

        {/* Buttons */}
        <div style={{ padding: "1.5rem", paddingTop: "1rem", display: "flex", gap: "0.75rem" }}>
          <button
            onClick={handleCancel}
            style={{ flex: 1, padding: "0.75rem 1.25rem", borderRadius: "0.75rem", fontWeight: 600, border: "none", cursor: "pointer", backgroundColor: "#f3f4f6", color: "#374151" }}
            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = "#e5e7eb"; }}
            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = "#f3f4f6"; }}
            onMouseDown={(e) => { e.currentTarget.style.transform = "scale(0.95)"; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
          >
            {cancelText}
          </button>
          <button
            onClick={handleConfirm}
            style={{ flex: 1, padding: "0.75rem 1.25rem", borderRadius: "0.75rem", fontWeight: 600, border: "none", cursor: "pointer", color: "#ffffff", backgroundColor: colors.btnBg, boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = colors.btnHover; }}
            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = colors.btnBg; }}
            onMouseDown={(e) => { e.currentTarget.style.transform = "scale(0.95)"; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}