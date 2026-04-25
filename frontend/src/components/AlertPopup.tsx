import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Info, X } from "lucide-react";

// ==================================================================
// TYPES
// ==================================================================

interface AlertItem {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

interface AlertPopupProps {
  message: string;
  type?: "success" | "error" | "info";
  duration?: number;
  onClose?: () => void;
}

// ==================================================================
// ALERT POPUP COMPONENT
// ==================================================================

export function AlertPopup({
  message,
  type = "info",
  duration = 3000,
  onClose,
}: AlertPopupProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setIsVisible(true), 10);

    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, duration - 300);

    const closeTimer = setTimeout(() => {
      if (onClose) onClose();
    }, duration);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(exitTimer);
      clearTimeout(closeTimer);
    };
  }, [duration, onClose]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      if (onClose) onClose();
    }, 300);
  };

  const config = {
    success: {
      bgColor: "#22c55e",
      borderColor: "#4ade80",
      icon: CheckCircle,
    },
    error: {
      bgColor: "#ef4444",
      borderColor: "#f87171",
      icon: XCircle,
    },
    info: {
      bgColor: "#3b82f6",
      borderColor: "#60a5fa",
      icon: Info,
    },
  };

  const { bgColor, borderColor, icon: Icon } = config[type];

  return (
    <>
      <style>{`
        @keyframes shrink {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      `}</style>

      <div
        role="alert"
        style={{
          position: "relative",
          padding: "16px 24px",
          minWidth: "320px",
          maxWidth: "420px",
          borderRadius: "12px",
          color: "white",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          border: `2px solid ${borderColor}`,
          backgroundColor: bgColor,
          transition: "opacity 0.3s ease, transform 0.3s ease",
          opacity: isVisible && !isExiting ? 1 : 0,
          transform: isVisible && !isExiting ? "translateY(0)" : "translateY(-16px)",
        }}
      >
        {/* Content Row */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Icon style={{ width: 22, height: 22, flexShrink: 0 }} />

          <p style={{ flex: 1, fontSize: "14px", fontWeight: 500, lineHeight: 1.5, margin: 0, color: "white" }}>
            {message}
          </p>

          <button
            onClick={handleClose}
            aria-label="Close alert"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              opacity: 0.8,
              transition: "opacity 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "1")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "0.8")}
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        {/* Progress Bar */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "3px",
            backgroundColor: "rgba(255,255,255,0.2)",
            borderRadius: "0 0 12px 12px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              backgroundColor: "rgba(255,255,255,0.5)",
              transformOrigin: "left",
              animation: `shrink ${duration}ms linear forwards`,
            }}
          />
        </div>
      </div>
    </>
  );
}

// ==================================================================
// HOOK — use this in any component
// ==================================================================

export function useAlerts() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  const showAlert = (
    message: string,
    type: "success" | "error" | "info" = "info",
    duration = 3000
  ) => {
    const id = Date.now();
    setAlerts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setAlerts(prev => prev.filter(a => a.id !== id));
    }, duration + 100);
  };

  const removeAlert = (id: number) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const AlertContainer = () => (
    <div
      style={{
        position: "fixed",
        top: "24px",
        right: "24px",
        zIndex: 99999,
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        pointerEvents: "none",
      }}
    >
      {alerts.map(alert => (
        <div key={alert.id} style={{ pointerEvents: "auto" }}>
          <AlertPopup
            message={alert.message}
            type={alert.type}
            onClose={() => removeAlert(alert.id)}
          />
        </div>
      ))}
    </div>
  );

  return { showAlert, AlertContainer };
}

// ==================================================================
// DEMO — shows how to use the hook
// ==================================================================

export default function AlertDemo() {
  const { showAlert, AlertContainer } = useAlerts();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px",
      }}
    >
      <p style={{ color: "white", marginBottom: "8px", fontSize: "18px", fontWeight: 600 }}>
        Alert Popup Demo
      </p>

      <div style={{ display: "flex", gap: "12px" }}>
        <button
          onClick={() => showAlert("Operation completed successfully!", "success")}
          style={{ background: "#22c55e", color: "white", padding: "10px 20px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: 600 }}
        >
          Success
        </button>

        <button
          onClick={() => showAlert("Invalid credentials. Please try again.", "error")}
          style={{ background: "#ef4444", color: "white", padding: "10px 20px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: 600 }}
        >
          Error
        </button>

        <button
          onClick={() => showAlert("Here's some important information.", "info")}
          style={{ background: "#3b82f6", color: "white", padding: "10px 20px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: 600 }}
        >
          Info
        </button>
      </div>

      {/* Render alerts — place this once near the bottom of your component */}
      <AlertContainer />
    </div>
  );
}