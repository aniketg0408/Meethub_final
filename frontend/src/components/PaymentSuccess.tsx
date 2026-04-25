import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { CheckCircle2, Download, ArrowRight, Mail, Calendar, CreditCard, FileText } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { getTransactionDetails, downloadInvoice } from "../api/payment";
import { useNavigate } from "react-router-dom";

interface Transaction {
  plan: string;
  amount: number;
  status: string;
  createdAt: string;
  transactionId: string;
}

const animations = `
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes ping { 75%,100% { transform: scale(2); opacity: 0; } }
`;

const styles = {
  container: (gradient: string) => ({
    minHeight: '100vh',
    background: gradient,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem'
  }),
  card: (borderColor?: string) => ({
    maxWidth: '28rem',
    width: '100%',
    borderColor: borderColor || 'transparent',
    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)'
  }),
  heading: {
    h1: { fontSize: 'clamp(1.5rem, 5vw, 1.875rem)', fontWeight: 'bold' },
    h2: { fontSize: '1.5rem', fontWeight: 'bold' },
    h3: { fontSize: '1.125rem', fontWeight: 600 }
  },
  flex: {
    between: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    center: { display: 'flex', alignItems: 'center', gap: '0.5rem' }
  }
};

export function PaymentSuccess() {
  const [params] = useSearchParams();
  const transactionId = params.get("txn");
  const [loading, setLoading] = useState(true);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!transactionId) return;
    
    const fetchTransaction = async () => {
      try {
        const data = await getTransactionDetails(transactionId);
        setTransaction(data);
        
        // ✅ CRITICAL FIX: Unlock the header instantly upon verifying the transaction!
        window.dispatchEvent(new Event("licenseActivated"));

      } catch (err) {
        console.error("Failed to load transaction", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTransaction();
  }, [transactionId]);

  const handleDownloadInvoice = () => {
    if (!transactionId) return alert("Transaction ID not found");
    downloadInvoice(transactionId);
  };

  if (loading) {
    return (
      <div style={styles.container('linear-gradient(to bottom right, #eff6ff, #ffffff, #f0fdf4)')}>
        <style>{animations}</style>
        <div style={{ textAlign: 'center' }}>
          <div style={{ position: 'relative' }}>
            <div style={{ animation: 'spin 1s linear infinite', borderRadius: '50%', height: '4rem', width: '4rem', border: '4px solid #e5e7eb', borderTopColor: '#2563eb', margin: '0 auto' }} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ height: '2rem', width: '2rem', backgroundColor: '#dbeafe', borderRadius: '50%', animation: 'pulse 2s infinite' }} />
            </div>
          </div>
          <p style={{ color: '#6b7280', marginTop: '1rem', fontWeight: 500 }}>Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div style={styles.container('linear-gradient(to bottom right, #fef2f2, #ffffff, #fff7ed)')}>
        <Card style={styles.card('#fecaca')}>
          <CardContent style={{ padding: '2rem 1.5rem', textAlign: 'center' }}>
            <div style={{ backgroundColor: '#fee2e2', borderRadius: '50%', width: '5rem', height: '5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
              <svg style={{ height: '2.5rem', width: '2.5rem', color: '#dc2626' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 style={styles.heading.h2}>Transaction Not Found</h2>
            <p style={{ color: '#6b7280', margin: '1rem auto', maxWidth: '20rem' }}>
              We couldn't find the transaction details. Please contact support if you've made a payment.
            </p>
            <Button onClick={() => navigate("/")} style={{ background: 'linear-gradient(to right, #2563eb, #1d4ed8)', color: 'white', padding: '0 2rem', border: 'none' }}>
              Return to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatDate = (date: string) => 
    new Date(date).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div style={styles.container('linear-gradient(to bottom right, #f0fdf4, #ffffff, #eff6ff)')}>
      <style>{animations}</style>
      <div style={{ width: '100%', maxWidth: '48rem', margin: '0 auto' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '1.5rem', animation: 'fadeIn 0.6s ease-out' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundColor: '#4ade80', borderRadius: '50%', animation: 'ping 1s infinite', opacity: 0.2 }} />
            <div style={{ position: 'relative', background: 'linear-gradient(to bottom right, #4ade80, #16a34a)', borderRadius: '50%', padding: '1rem', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
              <CheckCircle2 style={{ height: '3rem', width: '3rem', color: 'white' }} />
            </div>
          </div>
        </div>

        <Card style={{ border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
          
          <div style={{ background: 'linear-gradient(to right, #16a34a, #15803d)', padding: '2rem 1.5rem', textAlign: 'center' }}>
            <h1 style={{ ...styles.heading.h1, color: 'white', marginBottom: '0.5rem' }}>Payment Successful! 🎉</h1>
            <p style={{ color: '#dcfce7', fontSize: 'clamp(1rem, 4vw, 1.125rem)' }}>Your subscription is now active</p>
          </div>

          <CardContent style={{ padding: 'clamp(1.5rem, 5vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            <div style={{ backgroundColor: '#eff6ff', border: '1px solid #dbeafe', borderRadius: '0.75rem', padding: '1rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <div style={{ backgroundColor: '#3b82f6', borderRadius: '50%', padding: '0.5rem', flexShrink: 0 }}>
                <Mail style={{ height: '1rem', width: '1rem', color: 'white' }} />
              </div>
              <p style={{ color: '#1e40af', fontSize: 'clamp(0.875rem, 3vw, 1rem)' }}>
                🎉 Welcome to MeetHub! Check your email for login credentials and next steps.
              </p>
            </div>

            <div style={{ backgroundColor: '#f9fafb', borderRadius: '0.75rem', padding: '1.5rem', border: '1px solid #e5e7eb' }}>
              <h3 style={{ ...styles.heading.h3, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText style={{ height: '1.25rem', width: '1.25rem', color: '#2563eb' }} />
                Order Details
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {[
                  { icon: CreditCard, label: 'Plan', value: transaction.plan },
                  { icon: () => <span style={{ fontWeight: 500 }}>₹</span>, label: 'Amount', value: `₹${transaction.amount.toFixed(2)}`, highlight: true },
                  { label: 'Status', value: transaction.status, badge: true },
                  { icon: Calendar, label: 'Date', value: formatDate(transaction.createdAt) }
                ].map((item, idx) => (
                  <div key={idx} style={{ ...styles.flex.between, padding: '0.5rem 0', borderBottom: idx < 3 ? '1px solid #e5e7eb' : 'none' }}>
                    <div style={styles.flex.center}>
                      {item.icon && <item.icon style={{ height: '1rem', width: '1rem', color: '#6b7280' }} />}
                      <span style={{ color: '#6b7280' }}>{item.label}</span>
                    </div>
                    {item.badge ? (
                      <span style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.875rem', fontWeight: 600 }}>
                        {item.value}
                      </span>
                    ) : (
                      <span style={{ fontWeight: item.highlight ? 'bold' : 500, fontSize: item.highlight ? '1.25rem' : 'inherit' }}>
                        {item.value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <Button
                variant="outline"
                style={{ height: '3rem', border: '2px solid #e5e7eb', transition: 'all 0.3s', cursor: 'pointer' }}
                onClick={handleDownloadInvoice}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <Download style={{ height: '1rem', width: '1rem', marginRight: '0.5rem' }} />
                Download Invoice
              </Button>

              <Button
                size="lg"
                style={{ height: '3rem', background: 'linear-gradient(to right, #2563eb, #1d4ed8)', color: 'white', border: 'none', transition: 'all 0.3s', cursor: 'pointer' }}
                onClick={() => navigate("/tutorials")}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.currentTarget.style.background = 'linear-gradient(to right, #1d4ed8, #1e40af)';
                  e.currentTarget.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.currentTarget.style.background = 'linear-gradient(to right, #2563eb, #1d4ed8)';
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                Start Tutorial
                <ArrowRight style={{ height: '1rem', width: '1rem', marginLeft: '0.5rem' }} />
              </Button>
            </div>

            <div style={{ paddingTop: '1.5rem', borderTop: '1px solid #e5e7eb' }}>
              <div style={{ backgroundColor: '#f9fafb', borderRadius: '0.5rem', padding: '0.75rem', textAlign: 'center', marginBottom: '0.75rem' }}>
                <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Transaction ID</p>
                <p style={{ fontSize: '0.875rem', fontFamily: 'monospace', color: '#374151', wordBreak: 'break-all' }}>
                  {transaction.transactionId}
                </p>
              </div>
              
              <p style={{ fontSize: '0.875rem', textAlign: 'center', color: '#6b7280' }}>
                Questions? Email <a href="mailto:support@trackon.com" style={{ color: '#2563eb', textDecoration: 'underline', fontWeight: 500 }}>support@trackon.com</a>
              </p>
            </div>
          </CardContent>
        </Card>

        <p style={{ textAlign: 'center', fontSize: '0.75rem', color: '#6b7280', marginTop: '1.5rem' }}>
          © 2026 MeetHub. All rights reserved. Powered by Averlon.
        </p>
      </div>
    </div>
  );
}