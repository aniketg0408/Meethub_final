/// <reference types="vite/client" />
import { useState, useEffect, useContext } from 'react';
import { Mic, Mic2, Users, FileText, Sparkles, Zap, Shield, ArrowRight, AlertCircle, UserCheck, Building2 } from 'lucide-react';
import { MyAccount } from "./dashboard/MyAccount";
import { Billing } from "./dashboard/Billing";
import { Support } from "./dashboard/Support";
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../src/context/AuthContext';
import { RecentMeetings } from './RecentMeetings';
import { Header } from "./shared/Header";

interface LobbyScreenProps {
  userId: string;
  serverIP: string;
  onCreateMeeting: (hostName: string, meetingTitle: string) => void;
  onJoinMeeting: (participantName: string, code: string) => void;
  onUpgrade: () => void;
  userEmail: string;
  onLogout: () => void;
  hasActiveLicense: boolean;
}

export function LobbyScreen({
  userId,
  serverIP,
  onCreateMeeting,
  onJoinMeeting,
  userEmail,
  onLogout,
  hasActiveLicense,
}: LobbyScreenProps) {
  const [mode, setMode] = useState<
    'welcome' | 'create' | 'join' | 'code-display' | 'account' | 'billing' | 'support' | 'recent'
  >('welcome');

  const { user, userPlan, token, refreshLicense, hasActiveLicense: contextHasActiveLicense, meetings, meetingsLoading, meetingsError, refreshMeetings, licenseDashboard  } = useContext(AuthContext);
  const [hostName, setHostName] = useState('');
  const [meetingTitle, setMeetingTitle] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [meetingCode, setMeetingCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();


  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  // ✅ ROLE DETECTION
  // If user has company_id, they are STAFF (can create meetings if company has license)
  // If user has NO company_id, they are CLIENT (can only join meetings)
  const isCompanyStaff = Boolean(user?.company_id);
  const isClient = !user?.company_id;

  // ✅ Staff can create meetings if their company has an active license
  const meetingLimitReached = licenseDashboard?.meetings?.limitReached === true;
  const canCreateMeetings = isCompanyStaff && (contextHasActiveLicense ?? hasActiveLicense) && !meetingLimitReached;

  // ✅ NEW
  const meetingBlockReason: 'limit_reached' | 'no_plan' | null =
    !canCreateMeetings
      ? meetingLimitReached
        ? 'limit_reached'
        : 'no_plan'
      : null;

  console.log("📍 LobbyScreen - Current mode:", mode, "Path:", location.pathname);
  console.log("👤 User Role:", { 
    isStaff: isCompanyStaff, 
    isClient, 
    companyId: user?.company_id,
    canCreateMeetings
  });

  /* ============================================
     ✅ URL-based mode detection
  ============================================ */
  useEffect(() => {
    if (!userId) return;

    const fullPath = location.pathname;
    const subPath = fullPath.replace(`/${userId}/dashboard`, '').replace(/^\//, '');

    console.log("🔍 Path analysis:", { fullPath, subPath });

    // Don't change mode if in meeting
    if (/^meeting\/\d{6}$/.test(subPath)) {
      console.log("⚠️ In meeting, LobbyScreen should not be rendering");
      return;
    }

    // Map URL to mode
    const pathModeMap: Record<string, typeof mode> = {
      '': 'welcome',
      'create': 'create',
      'join': 'join',
      'code-display': 'code-display',
      'recent': 'recent',
      'account': 'account',
      'billing': 'billing',
      'support': 'support',
    };

    const newMode = pathModeMap[subPath] || 'welcome';
    
    if (newMode !== mode) {
      console.log("🔄 Changing mode:", mode, "→", newMode);
      setMode(newMode);
    }
  }, [location.pathname, userId]);

  /* ============================================
     ✅ HANDLE VIEW MEETING DETAIL
  ============================================ */
  const handleViewMeetingDetail = (meetingId: string) => {
    console.log('View meeting detail:', meetingId);
    navigate(`/${userId}/dashboard/recent/${meetingId}`);
  };

  /* ============================================
     CREATE MEETING SUBMIT
  ============================================ */
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostName.trim()) return;

    // ✅ PERMISSION CHECK
    if (!canCreateMeetings) {
      setError('You do not have permission to create meetings. Please contact your company admin.');
      return;
    }

    setIsCreating(true);
    setError('');

    try {
      const response = await fetch(`${apiUrl}/api/meeting/create`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          host_name: hostName.trim(),
          title: meetingTitle.trim() || `${hostName.trim()}'s Meeting`,
          email: userEmail.trim(),
          host_id: userId,
          company_id: user?.company_id // ✅ Send company_id for staff
        }),
      });

      if (!response.ok) throw new Error('Failed to create meeting');

      const data = await response.json();
      
      // Store meeting data
      localStorage.setItem('host_id', data.host_id);
      localStorage.setItem('meeting_code', data.meeting_code);

      setGeneratedCode(data.meeting_code);
      
      // Navigate to code-display
      console.log("✅ Meeting created, showing code");
      navigate(`/${userId}/dashboard/code-display`, { replace: true });
      
    } catch (err) {
      setError('Failed to create meeting. Please try again.');
      console.error('Create error:', err);
    } finally {
      setIsCreating(false);
    }
  };

  /* ============================================
     JOIN MEETING SUBMIT
  ============================================ */
  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantName.trim() || !meetingCode.trim()) return;

    if (!/^\d{6}$/.test(meetingCode.trim())) {
      setError('Meeting code must be 6 digits');
      return;
    }

    setError('');

    try {
      const response = await fetch(`${apiUrl}/api/meeting/${meetingCode.trim()}/check`);

      if (!response.ok) {
        setError('Meeting not found. Please check the code.');
        return;
      }

      // Trigger join in MeetingModule
      onJoinMeeting(participantName.trim(), meetingCode.trim());
    } catch (err) {
      setError('Failed to join meeting. Please try again.');
      console.error('Join error:', err);
    }
  };

  const handleStartMeeting = () => {
    console.log("🚀 Starting meeting with code:", generatedCode);
    onCreateMeeting(hostName.trim(), meetingTitle.trim() || `${hostName.trim()}'s Meeting`);
  };

  // ================= CODE DISPLAY PAGE =================
  if (mode === 'code-display') {
    return (
      <div className="h-screen w-screen flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="max-w-lg w-full">
          <button
            onClick={() => {
              setMode('welcome');
              setGeneratedCode('');
              setHostName('');
              setMeetingTitle('');
              navigate(`/${userId}/dashboard`, { replace: true });
            }}
            className="text-gray-600 hover:text-gray-900 mb-4 sm:mb-6 text-sm font-medium inline-flex items-center gap-1 transition-colors"
          >
            ← Back
          </button>

          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10 border border-gray-100">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-lg shadow-blue-500/30">
              <Users className="text-white" size={28} />
            </div>

            <h2 className="text-gray-900 text-center mb-2 sm:mb-3 text-2xl sm:text-3xl">
              Meeting Created!
            </h2>
            <p className="text-gray-600 text-center mb-6 sm:mb-8 text-sm sm:text-base">
              Share this code with participants
            </p>

            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl sm:rounded-2xl p-6 sm:p-8 mb-6 border-2 border-blue-200">
              <p className="text-gray-600 text-xs sm:text-sm text-center mb-2">Meeting Code</p>
              <p className="text-gray-900 text-center text-4xl sm:text-5xl lg:text-6xl font-mono tracking-wider">
                {generatedCode || localStorage.getItem('meeting_code')}
              </p>
            </div>

            <button
              onClick={handleStartMeeting}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3.5 sm:py-4 rounded-lg sm:rounded-xl hover:shadow-xl hover:shadow-purple-500/40 transition-all duration-300 transform hover:scale-[1.02] flex items-center justify-center gap-2 text-base sm:text-lg font-semibold"
            >
              Start Meeting
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= CREATE PAGE =================
  if (mode === 'create') {
    return (
      <div className="h-screen w-screen flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="max-w-lg w-full">

          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10 border border-gray-100">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-lg shadow-purple-500/30">
              <Users className="text-white" size={28} />
            </div>

            <h2 className="text-gray-900 text-center mb-2 sm:mb-3 text-2xl sm:text-3xl">
              Create Meeting
            </h2>
            <p className="text-gray-600 text-center mb-6 sm:mb-8 text-sm sm:text-base">
              You'll be the host with full control
            </p>

            {/* ✅ PERMISSION CHECK */}
            {!canCreateMeetings && (
              <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-orange-900">Cannot Create Meeting</p>
                    <p className="text-sm text-orange-700 mt-1">
                      {isClient 
                        ? "As a client, you can only join meetings. Please ask your company admin to create meetings for you."
                        : "Your company does not have an active license. Please contact your company admin to upgrade the plan."
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-5">
              <div>
                <label className="block text-gray-700 mb-2 text-sm sm:text-base font-medium">
                  Your Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg sm:rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all text-sm sm:text-base"
                  required
                  disabled={!canCreateMeetings}
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2 text-sm sm:text-base font-medium">
                  Meeting Title <span className="text-gray-400 text-xs font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="e.g., Q4 Planning Meeting"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg sm:rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all text-sm sm:text-base"
                  disabled={!canCreateMeetings}
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isCreating || !hostName.trim() || !canCreateMeetings}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3.5 sm:py-4 rounded-lg sm:rounded-xl hover:shadow-xl hover:shadow-purple-500/40 transition-all duration-300 transform hover:scale-[1.02] flex items-center justify-center gap-2 text-base sm:text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {isCreating ? 'Creating...' : (
                  <>
                    Create & Start Meeting
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            {canCreateMeetings && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-100">
                <p className="text-blue-900 text-sm">
                  <strong>Host:</strong> Mute, kick, transfer host, end meeting
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ================= JOIN PAGE =================
  if (mode === 'join') {
    return (
      <div className="h-screen w-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="w-80">
          <button
            onClick={() => navigate(`/${userId}/dashboard`)}
            className="text-gray-600 hover:text-gray-900 mb-3 text-sm font-medium inline-flex items-center gap-1 transition-colors"
          >
            ← Back
          </button>

          <div className="bg-white rounded-2xl shadow-xl p-5 border border-gray-100">

            <h2 className="text-gray-900 text-center mb-1 text-xl font-semibold">
              Join Meeting
            </h2>
            <p className="text-gray-500 text-center mb-4 text-xs">
              {meetingCode ? "Meeting code pre-filled! Click Join Meeting" : "Enter the 6-digit code and your name"}
            </p>

            <form onSubmit={handleJoinSubmit} className="space-y-3">
              <div>
                <label className="block text-gray-700 mb-1 text-xs font-medium">
                  Meeting Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={meetingCode}
                  onChange={(e) => setMeetingCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all text-sm text-center text-xl font-mono tracking-widest"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-1 text-xs font-medium">
                  Your Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all text-sm"
                  required
                />
              </div>

              {error && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">
                  {error}
                </div>
              )}

              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-gray-700 text-xs font-medium">
                  <strong>Server:</strong> {serverIP}
                </p>
                <p className="text-gray-500 text-xs mt-0.5">
                  Make sure you're on the same network
                </p>
              </div>

              <button
                type="submit"
                disabled={!participantName.trim() || meetingCode.length !== 6}
                className="w-full bg-gradient-to-r from-green-600 to-blue-600 text-white py-2.5 rounded-lg hover:shadow-lg hover:shadow-blue-500/40 transition-all duration-300 flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {meetingCode ? "Join Meeting Now" : "Join Meeting"}
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ========== All other pages share the same layout with Header ==========
  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Use Shared Header Component */}
      <Header
        currentMode={mode}
        onModeChange={(newMode) => {
          const validModes = ['welcome', 'create', 'join', 'code-display', 'account', 'billing', 'support', 'recent'] as const;
          if (validModes.includes(newMode as any)) {
            setMode(newMode as typeof mode);
          }
        }}
        userEmail={userEmail}
        onLogout={onLogout}
        userId={userId}
        showCompanyBadge={false}
      />

      {/* MAIN CONTENT BASED ON MODE */}
      <div className="max-w-7xl mx-auto">
        {mode === 'welcome' && (
          <>
            {/* ✅ ROLE-BASED BANNER */}
            {isClient && (
              <div className="bg-blue-50 border-b border-blue-200" style={{ padding: '12px 24px' }}>
                <div className="max-w-7xl mx-auto flex items-center gap-3">
                  <UserCheck className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-blue-900 text-sm">Client Account</p>
                    <p className="text-xs text-blue-700">
                      You can join meetings. To create meetings, please contact your company admin.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {isCompanyStaff && !canCreateMeetings && (
              <div style={{
                padding: '10px 24px',
                background: meetingBlockReason === 'limit_reached'
                  ? 'rgba(239, 68, 68, 0.08)'
                  : 'rgba(251, 146, 60, 0.08)',
                borderBottom: meetingBlockReason === 'limit_reached'
                  ? '1px solid rgba(239, 68, 68, 0.2)'
                  : '1px solid rgba(251, 146, 60, 0.2)',
              }}>
                <div className="max-w-7xl mx-auto flex items-center gap-3">
                  <Building2
                    className="w-5 h-5 flex-shrink-0"
                    style={{ color: meetingBlockReason === 'limit_reached' ? '#ef4444' : '#f97316' }}
                  />
                  <div>
                    <p className="font-medium text-sm"
                      style={{ color: meetingBlockReason === 'limit_reached' ? '#dc2626' : '#ea580c' }}>
                      {meetingBlockReason === 'limit_reached'
                        ? 'Meeting Limit Reached'
                        : 'No Active License'}
                    </p>
                    <p className="text-xs" style={{ color: meetingBlockReason === 'limit_reached' ? '#ef4444' : '#f97316', opacity: 0.85 }}>
                      {meetingBlockReason === 'limit_reached'
                        ? `You've used all ${licenseDashboard?.meetings?.max ?? ''} meetings on your current plan. Contact your admin to upgrade.`
                        : 'Your company needs an active license to create meetings. Please contact your company admin.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ── DASHBOARD-STYLE WELCOME CONTENT ── */}
            <main className="max-w-7xl mx-auto px-6 py-8">

              {/* Welcome Section */}
              <div className="mb-8">
                <h1 className="text-neutral-900 text-2xl font-medium mb-1">
                  Welcome back, {userEmail.split('@')[0]}
                </h1>
                <p className="text-neutral-600 text-sm">
                  Self-hosted real-time transcription with AI-powered summaries. Supporting Hindi, English & Hinglish.
                </p>
              </div>

              {/* Features + Actions */}
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-200 mb-8 sm:p-6">
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-neutral-900 font-medium text-lg">Platform Features</h2>
                  <div className="inline-flex w-fit items-center gap-2 bg-green-100 text-green-700 px-3 py-1 rounded-lg text-xs font-medium">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    Online
                  </div>
                </div>

                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    { icon: Mic2, color: 'bg-indigo-100 text-indigo-600', title: 'Real-time Transcription', desc: 'Faster-Whisper with speaker ID' },
                    { icon: Sparkles, color: 'bg-purple-100 text-purple-600', title: 'AI Summaries', desc: 'Smart meeting insights powered by AI' },
                    { icon: Zap, color: 'bg-green-100 text-green-600', title: 'Optimized', desc: 'Optimized AI Processing' },
                    { icon: Shield, color: 'bg-blue-100 text-blue-600', title: 'Private & Secure', desc: 'Role-based access' },
                  ].map((feat) => (
                    <div
                      key={feat.title}
                      className="flex items-start gap-4 rounded-xl border border-neutral-100 p-4 transition-colors hover:bg-neutral-50 min-w-0"
                    >
                      <div className={`h-10 w-10 rounded-lg ${feat.color} flex items-center justify-center flex-shrink-0`}>
                        <feat.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-5 text-neutral-900 break-words">{feat.title}</p>
                        <p className="text-xs leading-5 text-neutral-500 break-words">{feat.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* CREATE MEETING */}
                  <button
                    onClick={() => {
                      if (canCreateMeetings) navigate(`/${userId}/dashboard/create`);
                      else if (meetingBlockReason === 'no_plan') navigate(`/${userId}/dashboard/billing`);
                    }}
                    disabled={!canCreateMeetings}
                    title={
                      meetingBlockReason === 'limit_reached'
                        ? `Meeting limit reached (${licenseDashboard?.meetings?.used ?? 0}/${licenseDashboard?.meetings?.max ?? 0})`
                        : meetingBlockReason === 'no_plan'
                          ? isClient ? "Clients cannot create meetings" : "Company license required"
                          : "Create a new meeting"
                    }
                    className={`rounded-2xl p-6 hover:shadow-md transition-all hover:-translate-y-0.5 text-left ${
                      canCreateMeetings
                        ? 'bg-gradient-to-br from-indigo-600 to-indigo-500 text-white cursor-pointer'
                        : meetingBlockReason === 'limit_reached'
                          ? 'bg-red-50 border border-red-200 cursor-not-allowed'
                          : 'bg-neutral-100 border border-neutral-200 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <Users className={`h-8 w-8 ${canCreateMeetings ? 'text-white' : meetingBlockReason === 'limit_reached' ? 'text-red-400' : 'text-neutral-400'}`} />
                      {meetingBlockReason && <AlertCircle className={`h-4 w-4 ${meetingBlockReason === 'limit_reached' ? 'text-red-400' : 'text-neutral-400'}`} />}
                    </div>
                    <p className={`font-medium mb-1 ${canCreateMeetings ? 'text-white' : meetingBlockReason === 'limit_reached' ? 'text-red-600' : 'text-neutral-500'}`}>
                      {meetingBlockReason === 'limit_reached' ? 'Limit Reached' : 'Create Meeting'}
                    </p>
                    <p className={`text-sm ${canCreateMeetings ? 'text-indigo-100' : meetingBlockReason === 'limit_reached' ? 'text-red-400' : 'text-neutral-400'}`}>
                      {meetingBlockReason === 'limit_reached'
                        ? `${licenseDashboard?.meetings?.used ?? 0}/${licenseDashboard?.meetings?.max ?? 0} meetings used`
                        : meetingBlockReason === 'no_plan'
                          ? isClient ? 'Contact your admin' : 'Upgrade plan to unlock'
                          : 'Start recording & transcription'}
                    </p>
                  </button>

                  {/* JOIN MEETING — always enabled */}
                  <button
                    onClick={() => {
                      setMode('join');
                      navigate(`/${userId}/dashboard/join`);
                    }}
                    className="bg-white border border-neutral-200 rounded-2xl p-6 hover:shadow-md transition-all hover:-translate-y-0.5 text-left"
                  >
                    <ArrowRight className="h-8 w-8 text-neutral-700 mb-3" />
                    <p className="text-neutral-900 font-medium mb-1">Join Meeting</p>
                    <p className="text-sm text-neutral-600">Enter a 6-digit meeting code</p>
                  </button>

                  {/* RECENT MEETINGS */}
                  <button
                    onClick={() => navigate(`/${userId}/dashboard/recent`)}
                    className="bg-white border border-neutral-200 rounded-2xl p-6 hover:shadow-md transition-all hover:-translate-y-0.5 text-left"
                  >
                    <FileText className="h-8 w-8 text-neutral-700 mb-3" />
                    <p className="text-neutral-900 font-medium mb-1">Recent Meetings</p>
                    <p className="text-sm text-neutral-600">View transcripts & summaries</p>
                  </button>
                </div>
              </div>

            </main>
          </>
        )}

        {mode === 'account' && (
          <div className="p-8 pt-24">
            <MyAccount userEmail={userEmail} onLogout={onLogout} />
          </div>
        )}

        {mode === 'billing' && (
          <div className="p-8 pt-24">
            <Billing userEmail={userEmail} />
          </div>
        )}

        {mode === 'support' && (
          <div className="p-8 pt-24">
            <Support onBack={() => navigate(`/${userId}/dashboard`)} />
          </div>
        )}

        {mode === 'recent' && (
          <div className="p-8 pt-24">
            <RecentMeetings 
              meetings={meetings}
              loading={meetingsLoading}
              error={meetingsError}
              onRefresh={refreshMeetings}
              onViewDetail={handleViewMeetingDetail}
              goBilling={() => navigate(`/${userId}/dashboard/billing`)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
