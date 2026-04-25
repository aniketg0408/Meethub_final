import { Check, Zap, Star, Crown, Sparkles, DollarSign } from "lucide-react";
import { useEffect, useState } from "react";

interface PricingPlan {
  id: string;
  licenseTypeId: string;
  name: string;
  description: string;
  price: number;
  features: string[];
  highlighted: boolean;
  discountConfig: {
    monthly: number;
    quarterly: number;
    "half-yearly": number;
    yearly: number;
  };
}

type BillingPeriod = "monthly" | "quarterly" | "halfyearly" | "yearly";

const billingOptions: { key: BillingPeriod; label: string; discount?: string }[] = [
  { key: "monthly",    label: "Monthly" },
  { key: "quarterly",  label: "Quarterly",   discount: "-5%"  },
  { key: "halfyearly", label: "Half Yearly",  discount: "-10%" },
  { key: "yearly",     label: "Yearly",       discount: "-20%" },
];

const billingCycleMap: Record<BillingPeriod, "monthly" | "quarterly" | "half-yearly" | "yearly"> = {
  monthly:    "monthly",
  quarterly:  "quarterly",
  halfyearly: "half-yearly",
  yearly:     "yearly",
};

const periodLabels: Record<BillingPeriod, string> = {
  monthly:    "/user/month",
  quarterly:  "/user/quarter",
  halfyearly: "/user/6 months",
  yearly:     "/user/year",
};

const monthsMap: Record<BillingPeriod, number> = {
  monthly:    1,
  quarterly:  3,
  halfyearly: 6,
  yearly:     12,
};

/* Per-plan theme config — keyed by plan name (lowercase) */
const PLAN_THEMES: Record<string, {
  cardBg: string;
  iconBg: string;
  iconColor: string;
  badgeBg: string;
  badgeColor: string;
  btnBg: string;
  btnColor: string;
  checkBg: string;
  checkColor: string;
}> = {
  starter: {
    cardBg:     "#ffffff",
    iconBg:     "#3d3d4e",
    iconColor:  "#ffffff",
    badgeBg:    "#3d3d4e",
    badgeColor: "#ffffff",
    btnBg:      "#3d3d4e",
    btnColor:   "#ffffff",
    checkBg:    "#e8f5e9",
    checkColor: "#43a047",
  },
  professional: {
    cardBg:     "#f3f0ff",
    iconBg:     "#7c3aed",
    iconColor:  "#ffffff",
    badgeBg:    "#7c3aed",
    badgeColor: "#ffffff",
    btnBg:      "#7c3aed",
    btnColor:   "#ffffff",
    checkBg:    "#ede9fe",
    checkColor: "#7c3aed",
  },
  pro: {
    cardBg:     "#f3f0ff",
    iconBg:     "#7c3aed",
    iconColor:  "#ffffff",
    badgeBg:    "#7c3aed",
    badgeColor: "#ffffff",
    btnBg:      "#7c3aed",
    btnColor:   "#ffffff",
    checkBg:    "#ede9fe",
    checkColor: "#7c3aed",
  },
  business: {
    cardBg:     "#fffbeb",
    iconBg:     "#f59e0b",
    iconColor:  "#ffffff",
    badgeBg:    "#f59e0b",
    badgeColor: "#ffffff",
    btnBg:      "#f59e0b",
    btnColor:   "#ffffff",
    checkBg:    "#fef3c7",
    checkColor: "#d97706",
  },
  enterprise: {
    cardBg:     "#f0fdfa",
    iconBg:     "#0891b2",
    iconColor:  "#ffffff",
    badgeBg:    "#0891b2",
    badgeColor: "#ffffff",
    btnBg:      "#0891b2",
    btnColor:   "#ffffff",
    checkBg:    "#cffafe",
    checkColor: "#0891b2",
  },
};

const DEFAULT_THEME = PLAN_THEMES.enterprise;

function getPlanTheme(name: string) {
  return PLAN_THEMES[name.toLowerCase()] ?? DEFAULT_THEME;
}

function PlanIcon({ name, theme }: { name: string; theme: typeof DEFAULT_THEME }) {
  const key = name.toLowerCase();
  if (key === "starter") return <Star size={18} color={theme.iconColor} fill={theme.iconColor} />;
  if (key === "professional" || key === "pro") return <Zap size={18} color={theme.iconColor} fill={theme.iconColor} />;
  if (key === "business") return <Sparkles size={18} color={theme.iconColor} fill={theme.iconColor} />;
  return <Crown size={18} color={theme.iconColor} fill={theme.iconColor} />;
}

interface PricingSectionProps {
  onPlanSelect?: (licenseTypeId: string, billingCycle: "monthly" | "quarterly" | "half-yearly" | "yearly") => void;
  onBuyNow?: (licenseTypeId: string, billingCycle: "monthly" | "quarterly" | "half-yearly" | "yearly") => void;
  onContactSales?: () => void;
}

export function PricingSection({ onPlanSelect, onBuyNow, onContactSales }: PricingSectionProps) {
  const isLoggedIn = Boolean(localStorage.getItem("token"));

  const [billing, setBilling]           = useState<BillingPeriod>("monthly");
  const [pricingPlans, setPricingPlans] = useState<PricingPlan[]>([]);
  const [loading, setLoading]           = useState(true);

  const getPrice = (plan: PricingPlan): number => {
    if (plan.price === 0) return 0;
    const apiCycle    = billingCycleMap[billing];
    const discountPct = plan.discountConfig?.[apiCycle] ?? 0;
    return plan.price * monthsMap[billing] * (1 - discountPct / 100);
  };

  const getSaving = (plan: PricingPlan): string | null => {
    if (plan.price === 0) return null;
    const pct = plan.discountConfig?.[billingCycleMap[billing]] ?? 0;
    return pct > 0 ? `Save ${pct}%` : null;
  };

  const handlePlanClick = (plan: PricingPlan) => {
    const cycle = billingCycleMap[billing];
    if (!isLoggedIn) {
      localStorage.setItem("pendingCheckout", JSON.stringify({ licenseType: plan.id, billingCycle: cycle }));
      localStorage.setItem("pendingRoute", "/checkout");
      onPlanSelect?.(plan.id, cycle);
      return;
    }
    onBuyNow?.(plan.id, cycle);
  };

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const res = await fetch(
          "https://license-system-v6ht.onrender.com/api/license/public/licenses-by-product/69589df2e70228ef3c25f26a",
          { headers: { "x-api-key": "my-secret-key-123" } }
        );
        const data = await res.json();

        const mapped: PricingPlan[] = (data.licenses || data.data || [])
          .filter((lic: any) => lic?.licenseType?.name)
          .map((lic: any) => {
            const name  = lic.licenseType.name;
            const key   = name.toLowerCase();
            const isPro = key === "pro" || key === "professional";
            return {
              id:            lic._id,
              licenseTypeId: lic.licenseType._id,
              name,
              description:   lic.licenseType.description || "Flexible plan for your organization",
              price:         lic.licenseType.price?.amount ?? 0,
              features:      Array.isArray(lic.licenseType.features)
                ? lic.licenseType.features.map((f: any) => f.uiLabel || f.displayName || f.featureSlug)
                : [],
              highlighted:   isPro,
              discountConfig: lic.licenseType.discountConfig || {
                monthly: 0, quarterly: 5, "half-yearly": 10, yearly: 20,
              },
            };
          });

        setPricingPlans(mapped);
      } catch (error) {
        console.error("Failed to load pricing plans", error);
      } finally {
        setLoading(false);
      }
    };

    loadPlans();
  }, []);

  if (loading) {
    return (
      <section className="ps-wrap" style={{ textAlign: "center", color: "#64748b", padding: "80px 0" }}>
        Loading pricing plans...
      </section>
    );
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

        .ps-wrap {
          font-family: 'Inter', sans-serif;
          background: #eaf6fb;
          padding: 60px 0 80px;
          min-height: 100vh;
        }
        .ps-inner {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 24px;
        }

        /* ── Header ── */
        .ps-header { text-align: center; margin-bottom: 36px; }

        .ps-eyebrow-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 100px;
          padding: 5px 14px;
          font-size: 12px;
          font-weight: 600;
          color: #334155;
          margin-bottom: 16px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .ps-title {
          font-size: 40px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.02em;
          line-height: 1.15;
          margin: 0 0 8px 0;
        }
        .ps-title-blue { color: #0ea5e9; }

        .ps-subtitle {
          font-size: 14px;
          color: #64748b;
          font-weight: 400;
          margin: 0;
        }

        /* ── Billing 2×2 grid ── */
        .ps-billing-wrap { margin-bottom: 40px; display: flex; justify-content: center; }
        .ps-billing {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0;
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 16px;
          padding: 6px;
          width: 400px;
          max-width: 100%;
        }
        .ps-bill-btn {
          padding: 10px 16px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          border: none;
          background: transparent;
          color: #64748b;
          font-family: 'Inter', sans-serif;
          transition: all 0.18s ease;
          white-space: nowrap;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }
        .ps-bill-btn.active {
          background: #0ea5e9;
          color: #ffffff;
          font-weight: 700;
        }
        .ps-bill-discount {
          font-size: 11px;
          font-weight: 600;
          color: #10b981;
        }
        .ps-bill-btn.active .ps-bill-discount { color: #ffffff; }

        /* ── 4-col Grid ── */
        .ps-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;
          align-items: start;
        }

        /* ── Card ── */
        .ps-card {
          border-radius: 20px;
          padding: 22px 20px 20px;
          border: 1.5px solid rgba(0,0,0,0.06);
          position: relative;
          display: flex;
          flex-direction: column;
          width: 100%;
          box-sizing: border-box;
        }

        .ps-popular-badge {
          position: absolute;
          top: -14px;
          left: 50%;
          transform: translateX(-50%);
          background: #7c3aed;
          color: #fff;
          font-size: 11px;
          font-weight: 700;
          padding: 4px 14px;
          border-radius: 100px;
          white-space: nowrap;
          letter-spacing: 0.02em;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .ps-popular-badge svg { width: 11px; height: 11px; fill: #fff; color: #fff; }

        .ps-plan-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-bottom: 12px;
        }

        .ps-plan-badge {
          display: inline-flex;
          align-items: center;
          width: fit-content;
          max-width: 100%;
          font-size: 13px;
          font-weight: 700;
          padding: 5px 14px;
          border-radius: 100px;
          margin-bottom: 10px;
          letter-spacing: 0.01em;
          text-align: left;
          box-sizing: border-box;
        }

        .ps-plan-desc {
          font-size: 12.5px;
          color: #94a3b8;
          margin: 0 0 14px 0;
          font-weight: 400;
          line-height: 1.5;
        }

        .ps-price-row { margin-bottom: 4px; display: flex; align-items: baseline; gap: 0; }
        .ps-price-free { font-size: 42px; font-weight: 800; color: #0f172a; }
        .ps-price-amount { font-size: 42px; font-weight: 800; color: #0f172a; line-height: 1; }
        .ps-price-currency { font-size: 22px; font-weight: 700; color: #0f172a; align-self: flex-start; margin-top: 8px; }
        .ps-price-period { font-size: 12px; color: #94a3b8; font-weight: 400; margin-left: 5px; align-self: flex-end; margin-bottom: 4px; }

        .ps-saving {
          font-size: 11px;
          color: #10b981;
          font-weight: 600;
          margin-bottom: 14px;
          min-height: 0;
          height: 16px;
        }

        .ps-btn {
          width: 100%;
          padding: 11px 0;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          border: none;
          font-family: 'Inter', sans-serif;
          margin-bottom: 18px;
          transition: opacity 0.18s ease, transform 0.18s ease;
          letter-spacing: 0.01em;
        }
        .ps-btn:hover { opacity: 0.88; transform: translateY(-1px); }

        .ps-includes-label {
          font-size: 10px;
          font-weight: 700;
          color: #94a3b8;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 10px;
        }

        .ps-features-scroll {
          max-height: 200px;
          overflow-y: auto;
          padding-right: 2px;
        }
        .ps-features-scroll::-webkit-scrollbar { width: 3px; }
        .ps-features-scroll::-webkit-scrollbar-track { background: transparent; }
        .ps-features-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }

        .ps-features { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 9px; }
        .ps-feature-item { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; color: #475569; font-weight: 400; line-height: 1.5; }
        .ps-check { width: 16px; height: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }
        .ps-check svg { width: 9px; height: 9px; stroke-width: 3; }

        .ps-bottom {
          text-align: center;
          margin-top: 32px;
          font-size: 13px;
          color: #94a3b8;
        }
        .ps-bottom a { color: #0ea5e9; font-weight: 600; text-decoration: none; cursor: pointer; }
        .ps-bottom a:hover { text-decoration: underline; }

        /* ── Responsive ── */
        @media (max-width: 1024px) {
          .ps-grid { grid-template-columns: repeat(2, 1fr); justify-items: stretch; }
          .ps-card { max-width: 100%; }
        }
        @media (max-width: 768px) {
          .ps-wrap { padding: 40px 0 60px; }
          .ps-inner { padding: 0 16px; }
          .ps-grid { grid-template-columns: 1fr; justify-items: stretch; gap: 20px; }
          .ps-card { max-width: 100%; margin: 0; }
          .ps-title { font-size: 30px; }
          .ps-billing { width: 100%; }
        }
        @media (max-width: 600px) {
          .ps-title { font-size: 26px; }
          .ps-billing { width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
          .ps-bill-btn { width: 100%; }
          .ps-price-amount { font-size: 36px; }
          .ps-price-free { font-size: 36px; }
          .ps-price-currency { font-size: 18px; }
        }
      `}</style>

      <section id="pricing" className="ps-wrap">
        <div className="ps-inner">

          {/* Header */}
          <div className="ps-header">
            <div className="ps-eyebrow-pill">
              <DollarSign size={12} />
              Pricing
            </div>
            <h2 className="ps-title">
              Simple, <span className="ps-title-blue">Transparent Pricing</span>
            </h2>
            <p className="ps-subtitle">Choose the Perfect Plan for Your Business</p>
          </div>

          {/* Billing 2×2 grid */}
          <div className="ps-billing-wrap">
            <div className="ps-billing">
              {billingOptions.map((opt) => (
                <button
                  key={opt.key}
                  className={`ps-bill-btn ${billing === opt.key ? "active" : ""}`}
                  onClick={() => setBilling(opt.key)}
                >
                  {opt.label}
                  {opt.discount && <span className="ps-bill-discount">{opt.discount}</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Plan cards */}
          <div className="ps-grid">
            {pricingPlans.map((plan) => {
              const isStarter  = plan.price === 0;
              const finalPrice = getPrice(plan);
              const saving     = getSaving(plan);
              const theme      = getPlanTheme(plan.name);

              return (
                <div
                  key={plan.id}
                  className="ps-card"
                  style={{ background: theme.cardBg }}
                >
                  {plan.highlighted && (
                    <div className="ps-popular-badge">
                      <Star size={11} />
                      Most Popular
                    </div>
                  )}

                  {/* Icon */}
                  <div className="ps-plan-icon" style={{ background: theme.iconBg }}>
                    <PlanIcon name={plan.name} theme={theme} />
                  </div>

                  {/* Name badge — full-width bar */}
                  <div
                    className="ps-plan-badge"
                    style={{ background: theme.badgeBg, color: theme.badgeColor }}
                  >
                    {plan.name}
                  </div>

                  {/* Description */}
                  <p className="ps-plan-desc">{plan.description}</p>

                  {/* Price */}
                  <div className="ps-price-row">
                    {isStarter ? (
                      <span className="ps-price-free">Free</span>
                    ) : (
                      <>
                        <span className="ps-price-currency">₹</span>
                        <span className="ps-price-amount">
                          {finalPrice % 1 === 0
                            ? finalPrice.toLocaleString("en-IN")
                            : finalPrice.toFixed(1)}
                        </span>
                        <span className="ps-price-period">{periodLabels[billing]}</span>
                      </>
                    )}
                  </div>

                  <div className="ps-saving">{saving || <>&nbsp;</>}</div>

                  {/* CTA Button */}
                  <button
                    className="ps-btn"
                    style={{ background: theme.btnBg, color: theme.btnColor }}
                    onClick={() => handlePlanClick(plan)}
                  >
                    {isStarter ? "Start Free Trial" : "Buy Now"}
                  </button>

                  {/* Features */}
                  <div className="ps-includes-label">Includes:</div>
                  <div className="ps-features-scroll">
                    <ul className="ps-features">
                      {plan.features.map((f, i) => (
                        <li key={i} className="ps-feature-item">
                          <span className="ps-check" style={{ background: theme.checkBg }}>
                            <Check color={theme.checkColor} />
                          </span>
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="ps-bottom">
            Need a custom solution?{" "}
            <a href="#" onClick={(e) => { e.preventDefault(); onContactSales?.(); }}>
              Contact our sales team
            </a>
          </div>

        </div>
      </section>
    </>
  );
}

export default PricingSection;
