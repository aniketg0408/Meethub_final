import { useEffect, useRef, useState } from "react";
import {
  X, Download, ExternalLink, AlertCircle,
  FileText, ZoomIn, ZoomOut, RotateCcw,
} from "lucide-react";
import { TransactionLoadingSpinner } from "./AuthLoadingSpinner";

interface Transaction {
  _id: string;
  plan: string;
  billingCycle: string;
  amount: number;
  status: string;
  createdAt: string;
}

interface InvoicePreviewModalProps {
  transaction: Transaction | null;
  isOpen: boolean;
  onClose: () => void;
}

const INVOICE_BASE_URL = "https://license-system-v6ht.onrender.com/api/payment/invoice";

export function InvoicePreviewModal({ transaction, isOpen, onClose }: InvoicePreviewModalProps) {
  const [loadState, setLoadState] = useState<"loading" | "loaded" | "error">("loading");
  const [blobUrl, setBlobUrl]     = useState<string | null>(null);
  const [zoom, setZoom]           = useState(100);
  const wrapperRef                = useRef<HTMLDivElement>(null);

  const invoiceUrl = transaction ? `${INVOICE_BASE_URL}/${transaction._id}` : "";

  // Fetch PDF blob
  useEffect(() => {
    if (!isOpen || !transaction) return;
    setBlobUrl(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    setLoadState("loading");
    setZoom(100);

    const controller = new AbortController();
    fetch(invoiceUrl, { signal: controller.signal })
      .then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.blob(); })
      .then(blob => {
        const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
        setBlobUrl(url);
        setLoadState("loaded");
      })
      .catch(err => { if (err.name !== "AbortError") setLoadState("error"); });

    return () => controller.abort();
  }, [isOpen, transaction?._id]);

  useEffect(() => {
    if (!isOpen && blobUrl) { URL.revokeObjectURL(blobUrl); setBlobUrl(null); }
  }, [isOpen]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (isOpen) window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [isOpen, onClose]);

  const handleDownload = () => {
    if (!blobUrl || !transaction) return;
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `Invoice-${transaction.plan}-${transaction._id.slice(-8).toUpperCase()}.pdf`;
    a.click();
  };

  const fmt       = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const fmtMoney  = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(n);

  if (!isOpen || !transaction) return null;

  const isPaid = transaction.status === "PAYMENT_VERIFIED";
  // #toolbar=0 hides browser PDF UI, zoom= sets initial zoom level
  const iframeSrc = blobUrl ? `${blobUrl}#toolbar=0&navpanes=0` : "";

  return (
    <>
      <style>{`
        .im-overlay {
          position: fixed; inset: 0; z-index: 9999;
          background: rgba(15,23,42,0.8); backdrop-filter: blur(8px);
          display: flex; align-items: center; justify-content: center; padding: 20px;
          animation: im-fade .2s ease;
        }
        @keyframes im-fade { from{opacity:0} to{opacity:1} }

        .im-modal {
          background: #ffffff; border-radius: 24px;
          box-shadow: 0 0 0 1px rgba(0,0,0,0.08), 0 40px 100px rgba(0,0,0,0.4);
          width: 100%; max-width: 1000px; height: 90vh;
          display: flex; flex-direction: column; overflow: hidden;
          animation: im-rise .25s cubic-bezier(.34,1.4,.64,1);
        }
        @keyframes im-rise {
          from { opacity:0; transform:translateY(20px) scale(.98); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }

        /* Header */
        .im-hd {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 20px; background: #fff;
          border-bottom: 1.5px solid #f1f5f9; flex-shrink: 0; gap: 12px; flex-wrap: wrap;
        }
        .im-hd-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
        .im-icon-box {
          width: 40px; height: 40px; border-radius: 12px; flex-shrink: 0;
          background: linear-gradient(135deg,#1d4ed8,#06b6d4);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 4px 10px rgba(37,99,235,.3);
        }
        .im-title  { font-size: 15px; font-weight: 700; color: #0f172a; white-space: nowrap; }
        .im-sub    { font-size: 12px; color: #94a3b8; margin-top: 1px; white-space: nowrap; }
        .im-pill {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; flex-shrink: 0;
        }
        .im-pill.paid    { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; }
        .im-pill.pending { background:#fffbeb; color:#d97706; border:1px solid #fde68a; }
        .im-dot { width:6px; height:6px; border-radius:50%; background:currentColor; }

        /* Toolbar */
        .im-tb  { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .im-sep { width: 1px; height: 24px; background: #e2e8f0; flex-shrink: 0; margin: 0 2px; }
        .im-zoom-lbl { font-size: 12px; font-weight: 700; color: #64748b; min-width: 40px; text-align: center; user-select: none; }

        .im-ib {
          width: 36px; height: 36px; border-radius: 10px; border: none;
          background: #f8fafc; color: #475569; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
          transition: background .15s, color .15s; flex-shrink: 0;
        }
        .im-ib:hover    { background: #f1f5f9; color: #0f172a; }
        .im-ib:disabled { opacity: .35; cursor: not-allowed; }
        .im-ib.close:hover { background: #fef2f2; color: #dc2626; }

        .im-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 8px 16px; border-radius: 12px; font-size: 13px; font-weight: 600;
          border: none; cursor: pointer; transition: all .18s; white-space: nowrap; flex-shrink: 0;
        }
        .im-btn:active  { transform: scale(.97); }
        .im-btn.outline { background: #fff; color: #2563eb; border: 1.5px solid #bfdbfe; }
        .im-btn.outline:hover { background: #eff6ff; border-color: #93c5fd; }
        .im-btn.primary {
          background: linear-gradient(135deg,#2563eb,#06b6d4); color: #fff;
          box-shadow: 0 4px 14px rgba(37,99,235,.3);
        }
        .im-btn.primary:hover { background: linear-gradient(135deg,#1d4ed8,#0891b2); }
        .im-btn.primary:disabled { opacity: .5; cursor: not-allowed; }
        .im-btn.ghost { background: #f8fafc; color: #64748b; }
        .im-btn.ghost:hover { background: #f1f5f9; color: #0f172a; }

        /* ── Preview area ── */
        /* White background — no dark borders */
        .im-preview {
          flex: 1; overflow: hidden; position: relative;
          background: #ffffff;               /* ← white, not dark grey */
        }

        /* Scrollable zoom container */
        .im-scroll {
          width: 100%; height: 100%;
          overflow: auto;
          display: flex;
          justify-content: center;
          align-items: flex-start;
          background: #f1f5f9;               /* light grey page backdrop */
          padding: 16px;
          box-sizing: border-box;
        }

        /*
          The iframe is given a fixed A4-ish base size (794px wide).
          We then CSS-scale the whole element so the PDF visually zooms in/out
          while the scroll container stays the same size.
          transform-origin: top center keeps it anchored at the top.
        */
        .im-frame-wrap {
          flex-shrink: 0;
          /* base A4 width at 100% */
          width: 794px;
          /* height is kept tall enough that single-page PDFs show fully */
          height: 1123px;
          transform-origin: top center;
          transition: transform .2s ease;
          /* frame itself */
          border-radius: 6px;
          overflow: hidden;
          box-shadow: 0 4px 30px rgba(0,0,0,0.18);
          background: #fff;
        }

        .im-frame {
          width: 100%; height: 100%;
          border: none; display: block;
        }

        /* State overlays */
        .im-state {
          position: absolute; inset: 0; background: #f8fafc;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 10px; padding: 24px; text-align: center;
        }
        .im-state.err { background: #fff5f5; }

        /* Footer */
        .im-ft {
          display: flex; align-items: center; justify-content: space-between;
          padding: 12px 20px; gap: 12px; flex-wrap: wrap;
          background: #f8fafc; border-top: 1.5px solid #f1f5f9; flex-shrink: 0;
        }
        .im-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .im-meta-item { font-size: 12px; color: #94a3b8; }
        .im-meta-item strong { color: #334155; font-weight: 600; }
        .im-meta-sep  { color: #cbd5e1; font-size: 14px; padding: 0 6px; }

        @media (max-width: 600px) {
          .im-modal { height: 96vh; border-radius: 16px; }
          .im-btn span, .im-meta { display: none; }
          .im-tb { gap: 4px; }
          .im-frame-wrap { width: 380px; height: 537px; }
        }
      `}</style>

      <div className="im-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="im-modal" role="dialog" aria-modal="true">

          {/* ══ HEADER ══ */}
          <div className="im-hd">
            <div className="im-hd-left">
              <div className="im-icon-box">
                <FileText style={{ width: 18, height: 18, color: "#fff" }} />
              </div>
              <div>
                <div className="im-title">Invoice — {transaction.plan} Plan</div>
                <div className="im-sub">{fmt(transaction.createdAt)}&nbsp;·&nbsp;{transaction._id.slice(-8).toUpperCase()}</div>
              </div>
              <span className={`im-pill ${isPaid ? "paid" : "pending"}`}>
                <span className="im-dot" />{isPaid ? "Paid" : transaction.status}
              </span>
            </div>

            <div className="im-tb">
              <button className="im-ib" onClick={() => setZoom(z => Math.max(40, z - 10))} disabled={zoom <= 40 || loadState !== "loaded"} title="Zoom out">
                <ZoomOut style={{ width: 15, height: 15 }} />
              </button>
              <span className="im-zoom-lbl">{zoom}%</span>
              <button className="im-ib" onClick={() => setZoom(z => Math.min(200, z + 10))} disabled={zoom >= 200 || loadState !== "loaded"} title="Zoom in">
                <ZoomIn style={{ width: 15, height: 15 }} />
              </button>
              <button className="im-ib" onClick={() => setZoom(100)} disabled={zoom === 100 || loadState !== "loaded"} title="Reset zoom">
                <RotateCcw style={{ width: 13, height: 13 }} />
              </button>

              <div className="im-sep" />

              <button className="im-btn outline" onClick={() => window.open(invoiceUrl, "_blank", "noopener,noreferrer")}>
                <ExternalLink style={{ width: 14, height: 14 }} /><span>Open</span>
              </button>
              <button className="im-btn primary" onClick={handleDownload} disabled={loadState !== "loaded"}>
                <Download style={{ width: 14, height: 14 }} /><span>Download</span>
              </button>

              <div className="im-sep" />

              <button className="im-ib close" onClick={onClose} title="Close (Esc)">
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>

          {/* ══ PREVIEW ══ */}
          <div className="im-preview">

            {loadState === "loading" && (
              <div className="im-state">
                <TransactionLoadingSpinner />
              </div>
            )}

            {loadState === "error" && (
              <div className="im-state err">
                <AlertCircle style={{ width: 40, height: 40, color: "#ef4444" }} />
                <p style={{ fontSize: 14, fontWeight: 700, color: "#dc2626", margin: 0 }}>Could not load invoice</p>
                <p style={{ fontSize: 12, color: "#f87171", margin: 0 }}>The server may be temporarily unavailable.</p>
                <button className="im-btn outline" onClick={() => window.open(invoiceUrl, "_blank")} style={{ marginTop: 8 }}>
                  <ExternalLink style={{ width: 13, height: 13 }} /> Open in new tab
                </button>
              </div>
            )}

            {loadState === "loaded" && iframeSrc && (
              <div className="im-scroll" ref={wrapperRef}>
                {/*
                  We scale the WRAPPER (not the iframe itself).
                  This is the only reliable way to zoom a cross-origin iframe content:
                  the outer div shrinks/grows visually while the iframe inside stays at
                  its natural 794×1123 size (so the PDF renders correctly).
                */}
                <div
                  className="im-frame-wrap"
                  style={{ transform: `scale(${zoom / 100})` }}
                >
                  <iframe
                    className="im-frame"
                    src={iframeSrc}
                    title={`Invoice — ${transaction.plan}`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ══ FOOTER ══ */}
          <div className="im-ft">
            <div className="im-meta">
              <span className="im-meta-item">Amount: <strong>{fmtMoney(transaction.amount)}</strong></span>
              <span className="im-meta-sep">|</span>
              <span className="im-meta-item">Billing: <strong style={{ textTransform: "capitalize" }}>{transaction.billingCycle}</strong></span>
              <span className="im-meta-sep">|</span>
              <span className="im-meta-item">Plan: <strong>{transaction.plan}</strong></span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="im-btn ghost" onClick={onClose}>Close</button>
              <button className="im-btn primary" onClick={handleDownload} disabled={loadState !== "loaded"}>
                <Download style={{ width: 14, height: 14 }} /> Download PDF
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}