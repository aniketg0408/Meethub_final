// src/pages/TimeOver.tsx
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

interface TimeOverProps {
  meetingCode?: string;
}

export function TimeOver({ meetingCode }: TimeOverProps) {
  const navigate = useNavigate();

  useEffect(() => {
    // Auto-redirect to recap after a few seconds (optional)
    const timer = setTimeout(() => {
      navigate(`/meeting/${meetingCode}/recap`, { replace: true });
    }, 5000); // 5s delay

    return () => clearTimeout(timer);
  }, [meetingCode, navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <h1 className="text-3xl font-bold text-red-600 mb-4">Time Over</h1>
      <p className="text-gray-700 mb-6 text-center">
        Your meeting time has expired. Redirecting you to the recap summary...
      </p>
      <button
        onClick={() => navigate(`/meeting/${meetingCode}/recap`)}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        Go to Recap Now
      </button>
    </div>
  );
}
