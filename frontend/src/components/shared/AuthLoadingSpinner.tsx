import React, { useState, useEffect } from "react";

const AuthLoadingSpinner = () => {

  const randomNumber = Math.floor(Math.random() * tips.length) + 1;
  const [currentTip, setCurrentTip] = useState(randomNumber);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
  const interval = setInterval(() => {
    setIsTransitioning(true);

    setTimeout(() => {
      setCurrentTip((prev) =>
        prev < tips.length - 1 ? prev + 1 : 0
      );
      setIsTransitioning(false);
    }, 300);

  }, 2000);

  return () => clearInterval(interval);
}, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      
      <div className="text-center relative">
        {/* Animated background circles */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-64 h-64 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
          <div className="w-64 h-64 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="w-64 h-64 bg-cyan-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>

        {/* Main loader content */}
        <div className="relative z-10">
          {/* Logo with pulse animation */}
          <div className="relative w-32 h-32 mx-auto mb-8">
            {/* Outer rotating ring - adjusted to not overflow */}
            <div className="absolute inset-0 rounded-full border-4 border-blue-200 animate-ping opacity-20"></div>
            
            {/* Inner rotating gradient ring */}
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-600 border-r-blue-400 border-b-blue-300 border-l-blue-500 animate-spin"></div>
            
            {/* Logo container with transform-origin to keep it centered */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-20 h-20 bg-white rounded-2xl shadow-xl flex items-center justify-center overflow-hidden transform-gpu animate-logo-bounce">
                <img
                  src="https://averlonworld.com/wp-content/uploads/2025/12/image-1-3.png"
                  alt="MeetHub Logo"
                  className="w-12 h-12 object-contain rounded-2xl"
                />
              </div>
            </div>

            {/* Floating dots around the logo - positioned relative to the container */}
            <div className="absolute top-0 right-0 w-3 h-3 bg-blue-500 rounded-full animate-ping transform translate-x-1 -translate-y-1"></div>
            <div className="absolute bottom-0 left-0 w-3 h-3 bg-purple-500 rounded-full animate-ping animation-delay-300 transform -translate-x-1 translate-y-1"></div>
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-cyan-500 rounded-full animate-ping animation-delay-700 transform translate-x-1 translate-y-1"></div>
          </div>

          {/* Animated text */}
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-cyan-600 bg-clip-text text-transparent mb-3 animate-gradient">
            MeetHub
          </h2>
          
          {/* Loading message with animated dots */}
          <div className="flex items-center justify-center gap-1 text-gray-600 mb-4">
            <span className="text-lg">Loading</span>
            <span className="text-lg animate-bounce [animation-delay:-0.3s]">.</span>
            <span className="text-lg animate-bounce [animation-delay:-0.15s]">.</span>
            <span className="text-lg animate-bounce">.</span>
          </div>

          {/* Progress bar */}
          <div className="w-64 h-2 bg-gray-200 rounded-full mx-auto overflow-hidden">
            <div className="h-full bg-gradient-to-r from-blue-600 via-purple-600 to-cyan-600 rounded-full animate-progress"></div>
          </div>

          {/* Random tip with fade transition */}
          <div className="h-16 flex items-center justify-center mt-6">
            <p 
              className={`text-sm text-gray-500 transition-all duration-300 ${
                isTransitioning 
                  ? 'opacity-0 transform -translate-y-2' 
                  : 'opacity-100 transform translate-y-0'
              }`}
            >
              {tips[currentTip]}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        .animation-delay-300 {
          animation-delay: 300ms;
        }
        .animation-delay-700 {
          animation-delay: 700ms;
        }
        
        /* Fixed logo bounce animation - container only, not the wrapper */
        @keyframes logoBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .animate-logo-bounce {
          animation: logoBounce 3s ease-in-out infinite;
        }
        
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient {
          background-size: 200% auto;
          animation: gradient 3s linear infinite;
        }
        
        @keyframes progress {
          0% { width: 0%; }
          20% { width: 20%; }
          40% { width: 40%; }
          60% { width: 60%; }
          80% { width: 80%; }
          95% { width: 95%; }
          100% { width: 100%; }
        }
        .animate-progress {
          animation: progress 2.5s ease-in-out infinite;
          width: 0%;
        }

        /* Smooth transforms */
        .transform-gpu {
          transform: translateZ(0);
        }
      `}</style>
    </div>
  );
};

const tips: string[] = [
  "✨ Create instant meetings with just one click",
  "🎥 Crystal clear HD video and audio quality",
  "🔒 End-to-end encryption for secure meetings",
  "📱 Works seamlessly on all devices",
  "💬 Real-time chat and file sharing",
  "📊 AI-powered meeting summaries",
  "🌐 Connect with team members worldwide",
  "⚡ Lightning-fast meeting setup",
  "🎨 Customize your meeting experience",
  "📅 Easy calendar integration",
  "🔔 Smart meeting reminders",
  "📈 Track meeting analytics",
  "🤝 Perfect for team collaboration",
  "🎯 Boost productivity with MeetHub",
  "💎 Professional meeting tools"
];


const TransactionLoadingSpinner = () => {
  const randomNumber = Math.floor(Math.random() * tipspay.length);
  const [currentTip, setCurrentTip] = useState(randomNumber);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsTransitioning(true);

      setTimeout(() => {
        setCurrentTip((prev) =>
          prev < tipspay.length - 1 ? prev + 1 : 0
        );
        setIsTransitioning(false);
      }, 300);

    }, 2500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-center relative">
        {/* Animated background circles */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-48 h-48 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
          <div className="w-48 h-48 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="w-48 h-48 bg-cyan-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>

        {/* Main loader content */}
        <div className="relative z-10">
          {/* Logo with pulse animation */}
          <div className="relative w-24 h-24 mx-auto mb-6">
            {/* Outer rotating ring */}
            <div className="absolute inset-0 rounded-full border-4 border-blue-200 animate-ping opacity-20"></div>
            
            {/* Inner rotating gradient ring */}
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-600 border-r-blue-400 border-b-blue-300 border-l-blue-500 animate-spin"></div>
            
            {/* Logo container */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-14 h-14 bg-white rounded-xl shadow-xl flex items-center justify-center overflow-hidden transform-gpu animate-logo-bounce">
                <img
                  src="https://averlonworld.com/wp-content/uploads/2025/12/image-1-3.png"
                  alt="MeetHub Logo"
                  className="w-8 h-8 object-contain rounded-xl"
                />
              </div>
            </div>

            {/* Floating dots */}
            <div className="absolute top-0 right-0 w-2 h-2 bg-blue-500 rounded-full animate-ping transform translate-x-1 -translate-y-1"></div>
            <div className="absolute bottom-0 left-0 w-2 h-2 bg-purple-500 rounded-full animate-ping animation-delay-300 transform -translate-x-1 translate-y-1"></div>
            <div className="absolute bottom-0 right-0 w-2 h-2 bg-cyan-500 rounded-full animate-ping animation-delay-700 transform translate-x-1 translate-y-1"></div>
          </div>

          {/* Loading message */}
          <div className="flex items-center justify-center gap-1 text-gray-600 mb-3">
            <span className="text-base font-medium">Fetching transactions</span>
            <span className="text-base animate-bounce [animation-delay:-0.3s]">.</span>
            <span className="text-base animate-bounce [animation-delay:-0.15s]">.</span>
            <span className="text-base animate-bounce">.</span>
          </div>

          {/* Progress bar */}
          <div className="w-56 h-1.5 bg-gray-200 rounded-full mx-auto overflow-hidden mb-4">
            <div className="h-full bg-gradient-to-r from-blue-600 via-purple-600 to-cyan-600 rounded-full animate-progress"></div>
          </div>

          {/* Random tip with fade transition */}
          <div className="h-12 flex items-center justify-center">
            <p 
              className={`text-xs text-gray-500 max-w-[200px] transition-all duration-300 ${
                isTransitioning 
                  ? 'opacity-0 transform -translate-y-2' 
                  : 'opacity-100 transform translate-y-0'
              }`}
            >
              {tipspay[currentTip]}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(20px, -30px) scale(1.1); }
          66% { transform: translate(-15px, 15px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        .animation-delay-300 {
          animation-delay: 300ms;
        }
        .animation-delay-700 {
          animation-delay: 700ms;
        }
        
        @keyframes logoBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .animate-logo-bounce {
          animation: logoBounce 3s ease-in-out infinite;
        }
        
        @keyframes progress {
          0% { width: 0%; }
          20% { width: 20%; }
          40% { width: 40%; }
          60% { width: 60%; }
          80% { width: 80%; }
          95% { width: 95%; }
          100% { width: 100%; }
        }
        .animate-progress {
          animation: progress 2.5s ease-in-out infinite;
          width: 0%;
        }

        .transform-gpu {
          transform: translateZ(0);
        }
      `}</style>
    </div>
  );
};

// Transaction-specific tips
const tipspay: string[] = [
  "💳 Your payment history is securely stored",
  "🔍 View all your past transactions here",
  "📊 Track your spending across plans",
  "📅 Download invoices for your records",
  "💰 Upgrades are prorated automatically",
  "🔄 Renewals happen on your billing date",
  "✅ Verified payments are marked in green",
  "📧 Receipts are sent to your email",
  "🏷️ Each transaction shows plan details",
  "📈 Monitor your subscription costs",
  "💎 Enterprise plans have custom billing",
  "🎯 Free plans don't generate invoices",
  "📱 Access billing history on any device",
  "🔒 All payment data is encrypted",
  "⏱️ Transactions appear within minutes"
];


export {AuthLoadingSpinner, TransactionLoadingSpinner};