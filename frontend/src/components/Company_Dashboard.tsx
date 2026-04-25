/// <reference types="vite/client" />
import { Mic2, Clock, FileText, Users, TrendingUp, ArrowRight, RefreshCw, Loader2, Crown, AlertCircle, HardDrive, Database } from "lucide-react";
import { Header } from "./shared/Header";
import { useState, useEffect, useContext, useCallback, useRef } from "react";
import { MyAccount } from "./dashboard/MyAccount";
import { Billing } from "./dashboard/Billing";
import { Support } from "./dashboard/Support";
import { ManageTeam } from "./company/ManageTeam";
import { AuthContext } from "../src/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { RecentMeetings } from "./RecentMeetings";
import { MeetingCodeDisplay } from "./company/Meetingcodedisplay"; 

interface DashboardProps {
  userEmail: string;
  onLogout: () => void;
  onCreateMeeting: (hostName: string, meetingTitle: string) => void;
  onJoinMeeting: (participantName: string, code: string) => void;
}

interface CompanyMeeting {
  meetingCode: string;
  meetingId?: string;
  title: string;
  hostId: string;
  createdAt: string;
  endedAt: string | null;
  participantCount: number;
  participants?: Participant[];
  hostName?: string;
  hostEmail?: string;
}

interface Participant {
  id: string;
  name: string;
  email: string;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  is_company_admin: boolean;
  is_active: boolean;  // ← add this one line
}

interface StorageInfo {
  company_id: string;
  storage_bytes: number;
  storage_kb: number;
  storage_mb: number;
}

const CACHE_DURATION = {
  MEETINGS: 2 * 60 * 1000,
  TEAM: 5 * 60 * 1000,
  STORAGE: 3 * 60 * 1000,
};

export function Company_Dashboard({ 
  userEmail, 
  onLogout, 
  onCreateMeeting, 
  onJoinMeeting 
}: DashboardProps) {
  const { user, token, license, getCurrentUserLimit, licenseDashboard} = useContext(AuthContext);
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState<
    "dashboard" | "account" | "billing" | "support" | "team" | "create" | "join" | "recent" | "code-display"
  >("dashboard");

  const meetingsCache = useRef<{ data: CompanyMeeting[]; timestamp: number } | null>(null);
  const teamCache = useRef<{ data: TeamMember[]; timestamp: number } | null>(null);
  const storageCache = useRef<{ data: StorageInfo; timestamp: number } | null>(null);
  const isFetchingMeetings = useRef(false);
  const isFetchingTeam = useRef(false);
  const isFetchingStorage = useRef(false);

  const [companyMeetings, setCompanyMeetings] = useState<CompanyMeeting[]>([]);
  const [meetingsLoading, setMeetingsLoading] = useState(false);
  const [meetingsError, setMeetingsError] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [storageLoading, setStorageLoading] = useState(false);

  const [hostName, setHostName] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [participantName, setParticipantName] = useState("");
  const [meetingCode, setMeetingCode] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [showUpgradePopup, setShowUpgradePopup] = useState(false);

  const [stats, setStats] = useState({
    totalMeetings: 0,
    hoursTranscribed: 0,
    documents: 0,
    staffCount: 0,
    storageMB: 0,
  });

  const hasLicense = Boolean(license);
  const planName = license?.licenseTypeId?.name?.toLowerCase() || 'free';
  const isFree = planName === 'free';
  const isStarter = planName === 'starter';
  const isPro = planName === 'pro' || planName === 'professional' || planName === 'premium';
  const meetingLimitReached = licenseDashboard?.meetings?.limitReached === true;
  const canCreateMeetings = hasLicense && !isFree && !meetingLimitReached;
  const meetingBlockReason: 'limit_reached' | 'no_plan' | null = 
    !canCreateMeetings
      ? meetingLimitReached
        ? 'limit_reached'   // has plan but used all meetings
        : 'no_plan'         // no license or free plan
      : null;

  const participantLimit = license?.features?.["participant-limit"]?.value || 0;
  const storageLimit = license?.features?.["storage-limit"]?.value || 0;
  const durationLimit = license?.features?.["meeting-duration-limit"]?.value || 0;
  const maxUsers = getCurrentUserLimit();
  const shouldShowUpgradeButton = hasLicense && (isFree || isStarter);
  const isBlockedFromDetails = isStarter;                      // ONLY starter is blocked 

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  const userId = user?.id || "";

  const goBilling  = () => {
    setActivePage("billing")
  } 

  useEffect(() => {
    if (user?.name && !hostName) setHostName(user.name);
    if (user?.name && !participantName) setParticipantName(user.name);
  }, [user]);

  const getHeaderMode = () => {
    switch (activePage) {
      case "dashboard": return "welcome";
      case "recent":    return "recent";
      case "team":      return "team";
      case "account":   return "account";
      case "billing":   return "billing";
      case "support":   return "support";
      case "create":    return "create";
      case "join":      return "join";
      case "code-display": return "create";
      default:          return "welcome";
    }
  };

  const updateMeetingStats = (meetings: CompanyMeeting[]) => {
    const totalMeetings = meetings.filter((m) => m.endedAt).length;
    const hoursTranscribed = meetings.reduce((total, meeting) => {
      if (!meeting.endedAt) return total;
      const start = new Date(meeting.createdAt).getTime();
      const end = new Date(meeting.endedAt).getTime();
      return total + (end - start) / (1000 * 60 * 60);
    }, 0);
    const displayHours = hoursTranscribed > 0 && hoursTranscribed < 0.1 ? 0.1 : hoursTranscribed;
    setStats(prev => ({ ...prev, totalMeetings, hoursTranscribed: displayHours, documents: totalMeetings }));
  };

  const fetchCompanyMeetings = useCallback(async (forceRefresh = false) => {
    if (!token || !user?.id) return;
    if (!forceRefresh && meetingsCache.current) {
      const age = Date.now() - meetingsCache.current.timestamp;
      if (age < CACHE_DURATION.MEETINGS) {
        setCompanyMeetings(meetingsCache.current.data);
        setMeetingsError(null);
        updateMeetingStats(meetingsCache.current.data);
        return;
      }
    }
    if (isFetchingMeetings.current) return;
    isFetchingMeetings.current = true;
    setMeetingsLoading(true);
    setMeetingsError(null);
    try {
      const endpoints = [
        `${apiUrl}/meeting/history/company`,
        ...(user?.id ? [`${apiUrl}/api/meeting/history/${user.id}`] : []),
      ];

      let response: Response | null = null;
      let lastStatus: number | null = null;

      for (const endpoint of endpoints) {
        const currentResponse = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true", Accept: "application/json" },
        });

        if (currentResponse.ok) {
          response = currentResponse;
          break;
        }

        lastStatus = currentResponse.status;
        if (currentResponse.status !== 404) {
          response = currentResponse;
          break;
        }
      }

      if (!response || !response.ok) throw new Error(`Failed to fetch meetings: ${lastStatus ?? response?.status ?? "unknown"}`);
      const data = await response.json();
      if (data.success && data.meetings) {
        const mappedMeetings = data.meetings.map((meeting: any) => ({
          meetingCode: meeting.meetingCode,
          meetingId: meeting.id || meeting.meetingId || meeting.meetingCode,
          title: meeting.title,
          hostId: meeting.hostId,
          hostName: meeting.hostName,
          hostEmail: meeting.hostEmail,
          createdAt: meeting.createdAt,
          endedAt: meeting.endedAt,
          participantCount: meeting.participantCount,
          participants: meeting.participants || [],
        }));
        meetingsCache.current = { data: mappedMeetings, timestamp: Date.now() };
        setCompanyMeetings(mappedMeetings);
        updateMeetingStats(mappedMeetings);
      } else {
        setCompanyMeetings([]);
      }
    } catch (err) {
      setMeetingsError(err instanceof Error ? err.message : 'Failed to load meeting history');
      setCompanyMeetings([]);
    } finally {
      setMeetingsLoading(false);
      isFetchingMeetings.current = false;
    }
  }, [token, user?.id, apiUrl]);

  const fetchTeamMembers = useCallback(async (forceRefresh = false) => {
    if (!token || !user?.id) return;
    if (!forceRefresh && teamCache.current) {
      const age = Date.now() - teamCache.current.timestamp;
      if (age < CACHE_DURATION.TEAM) {
        setTeamMembers(teamCache.current.data);
        setTeamError(null);
        setStats(prev => ({ ...prev, staffCount: teamCache.current!.data.length + 1 }));
        return;
      }
    }
    if (isFetchingTeam.current) return;
    isFetchingTeam.current = true;
    setTeamLoading(true);
    setTeamError(null);
    try {
      const response = await fetch(`${apiUrl}/company/${user.id}/team`, {
        headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
      });
      if (!response.ok) throw new Error("Failed to fetch team members");
      const data = await response.json();
      const members = data.team_members || [];
      teamCache.current = { data: members, timestamp: Date.now() };
      setTeamMembers(members);
      setStats(prev => ({ ...prev, staffCount: members.length + 1 }));
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : "Failed to load team");
    } finally {
      setTeamLoading(false);
      isFetchingTeam.current = false;
    }
  }, [token, user?.id, apiUrl]);

  const fetchStorageInfo = useCallback(async (forceRefresh = false) => {
    if (!token || !user?.id) return;
    if (!forceRefresh && storageCache.current) {
      const age = Date.now() - storageCache.current.timestamp;
      if (age < CACHE_DURATION.STORAGE) {
        setStorageInfo(storageCache.current.data);
        setStats(prev => ({ ...prev, storageMB: storageCache.current!.data.storage_mb || 0 }));
        return;
      }
    }
    if (isFetchingStorage.current) return;
    isFetchingStorage.current = true;
    setStorageLoading(true);
    try {
      const response = await fetch(`${apiUrl}/company-storage/${user.id}`, {
        headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
      });
      if (!response.ok) throw new Error("Failed to fetch storage info");
      const data = await response.json();
      storageCache.current = { data, timestamp: Date.now() };
      setStorageInfo(data);
      setStats(prev => ({ ...prev, storageMB: data.storage_mb || 0 }));
    } catch (err) {
      console.error("❌ Failed to fetch storage:", err);
    } finally {
      setStorageLoading(false);
      isFetchingStorage.current = false;
    }
  }, [token, user?.id, apiUrl]);

  useEffect(() => {
    if (!user?.id || !token || user.type !== "company") return;
    switch (activePage) {
      case "dashboard":
        fetchCompanyMeetings();
        fetchTeamMembers();
        fetchStorageInfo();
        break;
      case "recent":
        fetchCompanyMeetings();
        break;
      case "team":
        fetchTeamMembers();
        break;
    }
  }, [activePage, user?.id, token, user?.type, fetchCompanyMeetings, fetchTeamMembers, fetchStorageInfo]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    meetingsCache.current = null;
    teamCache.current = null;
    storageCache.current = null;
    await Promise.allSettled([fetchCompanyMeetings(true), fetchTeamMembers(true), fetchStorageInfo(true)]);
    setIsRefreshing(false);
  };

  const refreshMeetings = useCallback(async () => {
    meetingsCache.current = null;
    await fetchCompanyMeetings(true);
  }, [fetchCompanyMeetings]);

  const refreshTeam = useCallback(async () => {
    teamCache.current = null;
    await fetchTeamMembers(true);
  }, [fetchTeamMembers]);

  const handleRecentMeetingsClick = () => {
    setActivePage("recent");
    navigate(`/${userId}/dashboard/recentMeeting`);
  };

  const handleBackToDashboard = () => {
    setActivePage("dashboard");
    navigate(`/${userId}/dashboard`);
  };

  // ── NEW: navigate directly to meeting detail from dashboard preview ──
  const handleMeetingRowClick = (meetingId: string | undefined) => {
  if (!meetingId) return;
  if (isBlockedFromDetails) {
    setShowUpgradePopup(true);   // show popup instead of navigating
    return;
  }
  navigate(`/${userId}/dashboard/recentMeeting/${meetingId}`, { state: { from: "dashboard" } });
};

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsCreating(true);
    try {
      if (!userId)    throw new Error('User ID not found. Please try logging in again.');
      if (!token)     throw new Error('Authentication token missing. Please try logging in again.');
      if (!userEmail) throw new Error('User email not found. Please try logging in again.');
      const payload = {
        host_name: hostName.trim(),
        title: meetingTitle.trim() || `${hostName.trim()}'s Meeting`,
        email: userEmail.trim(),
        host_id: userId,
        company_id: userId,
        account_type: "company",
      };
      const response = await fetch(`${apiUrl}/api/meeting/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to create meeting');
      const code = data.meeting_code;
      localStorage.setItem('meeting_code', code);
      localStorage.setItem('host_id', userId);
      setGeneratedCode(code);
      setActivePage("code-display");  
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create meeting');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    setIsJoining(true);
    try {
      if (!meetingCode || !/^\d{6}$/.test(meetingCode)) throw new Error('Please enter a valid 6-digit meeting code');
      const checkResponse = await fetch(`${apiUrl}/api/meeting/${meetingCode}/check`, {
        headers: { 'ngrok-skip-browser-warning': 'true' },
      });
      if (!checkResponse.ok) throw new Error('Meeting not found. Please check the code and try again.');
      onJoinMeeting(participantName, meetingCode);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Failed to join meeting');
    } finally {
      setIsJoining(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  };

  const calculateDuration = (start: string, end: string | null) => {
    if (!end) return 'Ongoing';
    const diffMinutes = Math.floor((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60));
    if (diffMinutes < 60) return `${diffMinutes}m`;
    return `${Math.floor(diffMinutes / 60)}h ${diffMinutes % 60}m`;
  };

  const formatStorage = (mb: number) => {
    if (mb < 1)    return `${(mb * 1024).toFixed(1)} KB`;
    if (mb < 1024) return `${mb.toFixed(2)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
  };

  const storagePercentage = storageLimit > 0
    ? Math.min((stats.storageMB / storageLimit) * 100, 100)
    : 0;

  const statsDisplay = [
    { label: "Total Meetings",      value: stats.totalMeetings,               icon: Mic2,     color: "bg-blue-100 text-blue-600"    },
    { label: "Hours Transcribed",   value: stats.hoursTranscribed.toFixed(1), icon: Clock,    color: "bg-green-100 text-green-600"  },
    { label: "Documents Generated", value: stats.documents,                   icon: FileText, color: "bg-purple-100 text-purple-600"},
    { label: "Team Members",        value: stats.staffCount,                  icon: Users,    color: "bg-orange-100 text-orange-600", subtitle: `${maxUsers - stats.staffCount} seats available` },
  ];

  const recentMeetingsDisplay = companyMeetings.slice(0, 5).map(meeting => ({
    title:        meeting.title,
    date:         formatDate(meeting.createdAt),
    duration:     calculateDuration(meeting.createdAt, meeting.endedAt),
    participants: meeting.participantCount,
    meetingCode:  meeting.meetingCode,
    meetingId:    meeting.meetingId,   // ← carry the id through for navigation
  }));

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.12),_transparent_28%),radial-gradient(circle_at_top_right,_rgba(99,102,241,0.12),_transparent_24%),linear-gradient(180deg,_#f8fbff_0%,_#f5f7fb_48%,_#eef4ff_100%)]">

      {/* Injected CSS for card animations */}
      <style>{`
        @keyframes qac-shimmer {
          0%   { transform: translateX(-100%) skewX(-12deg); }
          100% { transform: translateX(220%)  skewX(-12deg); }
        }
        @keyframes qac-float {
          0%, 100% { transform: translateY(0px);  }
          50%       { transform: translateY(-6px); }
        }
        @keyframes qac-pulse-ring {
          0%   { box-shadow: 0 0 0 0    rgba(37, 99, 235, 0.5); }
          70%  { box-shadow: 0 0 0 12px rgba(37, 99, 235, 0);   }
          100% { box-shadow: 0 0 0 0    rgba(37, 99, 235, 0);   }
        }
        @keyframes qac-ping {
          0%   { transform: scale(1);   opacity: 0.8; }
          100% { transform: scale(2.2); opacity: 0;   }
        }
        @keyframes qac-arrow-bounce {
          0%, 100% { transform: translateX(0);   }
          50%       { transform: translateX(4px); }
        }
        @keyframes qac-icon-pop {
          0%, 100% { transform: scale(1);    }
          50%       { transform: scale(1.18); }
        }
        .qac-btn {
          position: relative; overflow: hidden; text-align: left;
          cursor: pointer; border: none; outline: none; display: block; width: 100%;
          transition: transform 0.32s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.28s ease;
        }
        .qac-start {
          animation: qac-float 3.8s ease-in-out infinite, qac-pulse-ring 2.4s cubic-bezier(0.66,0,0,1) infinite;
        }
        .qac-start:hover {
          animation: none; transform: translateY(-8px) scale(1.02);
          box-shadow: 0 28px 56px rgba(37,99,235,0.45) !important;
        }
        .qac-start:active { transform: scale(0.97); }
        .qac-start:hover .qac-shine { animation: qac-shimmer 0.7s ease forwards; }
        .qac-shine {
          position: absolute; top: 0; bottom: 0; left: 0; width: 60px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent);
          pointer-events: none; transform: translateX(-100%) skewX(-12deg);
        }
        .qac-start:hover .qac-start-icon { animation: qac-icon-pop 0.6s ease infinite; }
        .qac-join {
          animation: qac-float 4.4s ease-in-out infinite 0.9s;
          border: 1.5px solid #e5e7eb;
          transition: transform 0.32s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.28s ease, border-color 0.22s ease !important;
        }
        .qac-join:hover {
          animation: none; transform: translateY(-8px) scale(1.02);
          box-shadow: 0 20px 48px rgba(0,0,0,0.11) !important; border-color: #3b82f6 !important;
        }
        .qac-join:active { transform: scale(0.97); }
        .qac-join:hover .qac-join-arrow { animation: qac-arrow-bounce 0.5s ease infinite; }
        .qac-join:hover .qac-join-bg { opacity: 1; }
        .qac-join-bg {
          position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: linear-gradient(135deg, rgba(59,130,246,0.05), rgba(37,99,235,0.09));
          opacity: 0; transition: opacity 0.25s;
        }
        .qac-team {
          animation: qac-float 5.2s ease-in-out infinite 1.8s;
          border: 1.5px solid #e5e7eb;
          transition: transform 0.32s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.28s ease, border-color 0.22s ease !important;
        }
        .qac-team:hover {
          animation: none; transform: translateY(-8px) scale(1.02);
          box-shadow: 0 20px 48px rgba(0,0,0,0.11) !important; border-color: #8b5cf6 !important;
        }
        .qac-team:active { transform: scale(0.97); }
        .qac-team:hover .qac-team-icon { animation: qac-icon-pop 0.55s ease infinite; }
        .qac-team:hover .qac-team-bg { opacity: 1; }
        .qac-team-bg {
          position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: linear-gradient(135deg, rgba(139,92,246,0.05), rgba(109,40,217,0.09));
          opacity: 0; transition: opacity 0.25s;
        }
        .dashboard-panel {
          background: rgba(255,255,255,0.78);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(148,163,184,0.18);
          box-shadow: 0 18px 45px rgba(15,23,42,0.06);
        }
        .dashboard-soft-panel {
          background: rgba(255,255,255,0.86);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(148,163,184,0.14);
          box-shadow: 0 12px 30px rgba(15,23,42,0.05);
        }
        .dashboard-grid-glow {
          position: relative;
        }
        .dashboard-grid-glow::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(255,255,255,0.75), rgba(255,255,255,0.12));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .mobile-action-stack > * {
          width: 100%;
          justify-content: center;
        }
        .recent-meeting-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }
        .recent-meeting-main {
          min-width: 0;
          flex: 1;
        }
        .recent-meeting-title {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        @media (max-width: 640px) {
          .mobile-action-stack > * {
            width: 100%;
          }
          .recent-meeting-row {
            flex-direction: column;
            align-items: flex-start;
          }
          .recent-meeting-meta {
            width: 100%;
            justify-content: space-between;
            padding-left: 60px;
          }
        }
      `}</style>

      {/* Header */}
      <Header
        currentMode={getHeaderMode()}
        onModeChange={(mode) => {
          switch (mode) {
            case "welcome":  setActivePage("dashboard"); break;
            case "recent":   setActivePage("recent");    break;
            case "team":     setActivePage("team");      break;
            case "account":  setActivePage("account");   break;
            case "billing":  setActivePage("billing");   break;
            case "support":  setActivePage("support");   break;
            case "create":   setActivePage("create");    break;
            case "join":     setActivePage("join");      break;
          }
        }}
        userEmail={userEmail}
        onLogout={onLogout}
        userId={userId}
        showCompanyBadge={true}
      />

      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 sm:py-8">

        {/* ================= DASHBOARD ================= */}
        {activePage === "dashboard" && (
          <>
            {/* ── Top Bar: Welcome + controls ── */}
            <div className="dashboard-panel dashboard-grid-glow mb-6 rounded-[24px] px-4 py-5 sm:rounded-[28px] sm:px-7 sm:py-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full border border-sky-200 bg-sky-50/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-700 sm:text-[11px]">
                    Company Workspace
                  </div>
                  <h1 className="mb-2 text-xl font-black tracking-[-0.03em] text-slate-950 sm:text-3xl">
                  Welcome back, {user?.name}
                  </h1>
                  <p className="max-w-2xl text-sm leading-6 text-slate-600">Here&apos;s what&apos;s happening with your company meetings, team activity, and plan usage.</p>
                </div>
                <div className="mobile-action-stack flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <button
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    {isRefreshing ? 'Refreshing...' : 'Refresh'}
                  </button>
                  {!hasLicense && (
                    <button
                      onClick={() => navigate("/pricing")}
                      className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-800"
                    >
                      <Crown className="h-4 w-4" />Take A Plan
                    </button>
                  )}
                  {shouldShowUpgradeButton && (
                    <button
                      onClick={() => setActivePage("billing")}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:from-orange-600 hover:to-orange-700"
                    >
                      <TrendingUp className="h-4 w-4" />
                      {isFree ? 'Upgrade to Starter' : 'Upgrade to Pro'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ── Quick Actions ── */}
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">

              {/* 1. Start New Meeting */}
              <button
                className={`qac-btn qac-start rounded-[24px] p-5 ${canCreateMeetings ? "bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-600" : "bg-gradient-to-br from-slate-100 to-slate-200"}`}
                style={canCreateMeetings ? { boxShadow: "0 8px 32px rgba(37,99,235,0.35)", minHeight: 160 } : { cursor: "not-allowed", opacity: 0.75, minHeight: 160 }}
                onClick={() => canCreateMeetings ? setActivePage("create") : setActivePage("billing")}
                disabled={!canCreateMeetings}
              >
                <span className="qac-shine" />
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
                  <div className="qac-start-icon" style={{ width: 38, height: 38, borderRadius: 10, background: canCreateMeetings ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.07)", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" }}>
                    <Mic2 style={{ width: 18, height: 18, color: canCreateMeetings ? "white" : "#94a3b8" }} />
                  </div>
                  {/* Badge — top right */}
                  {canCreateMeetings ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.18)", borderRadius: 999, padding: "4px 11px", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.07em", color: "white" }}>
                      <span style={{ position: "relative", width: 7, height: 7, display: "inline-block" }}>
                        <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#4ade80", animation: "qac-ping 1.6s ease-out infinite" }} />
                        <span style={{ position: "relative", display: "block", width: 7, height: 7, borderRadius: "50%", background: "#4ade80" }} />
                      </span>
                      LIVE
                    </span>
                  ) : meetingBlockReason === 'limit_reached' ? (
                    <span style={{ background: "rgba(239,68,68,0.15)", borderRadius: 999, padding: "4px 11px", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.07em", color: "#ef4444" }}>LIMIT REACHED</span>
                  ) : (
                    <span style={{ background: "rgba(0,0,0,0.10)", borderRadius: 999, padding: "4px 11px", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.07em", color: "#94a3b8" }}>LOCKED</span>
                  )}
                </div>
                {/* Title */}
                <p style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: 3, color: canCreateMeetings ? "white" : "#64748b" }}>
                  {canCreateMeetings 
                    ? "Start New Meeting" 
                    : meetingBlockReason === 'limit_reached' 
                      ? "Meeting Limit Reached" 
                      : "Upgrade to Create Meetings"}
                </p>

                {/* Subtitle */}
                <p style={{ fontSize: "0.75rem", color: canCreateMeetings ? "rgba(255,255,255,0.75)" : "#94a3b8", margin: 0 }}>
                  {canCreateMeetings 
                    ? "Begin recording & transcription"
                    : meetingBlockReason === 'limit_reached'
                      ? `${licenseDashboard?.meetings?.used ?? 0} / ${licenseDashboard?.meetings?.max ?? 0} meetings used this period`
                      : "Available in paid plans"}
                </p>
                {canCreateMeetings && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 10 }}>
                    <span style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.65)", fontWeight: 600 }}>Get started</span>
                    <ArrowRight style={{ width: 11, height: 11, color: "rgba(255,255,255,0.65)" }} />
                  </div>
                )}
              </button>

              {/* 2. Join Meeting */}
              <button className="qac-btn qac-join dashboard-soft-panel rounded-[24px] p-5 bg-white/80" style={{ minHeight: 160 }} onClick={() => setActivePage("join")}>
                <span className="qac-join-bg" />
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg,#eff6ff,#dbeafe)", border: "1.5px solid #bfdbfe", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ArrowRight className="qac-join-arrow" style={{ width: 18, height: 18, color: "#2563eb" }} />
                  </div>
                  <span style={{ fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.07em", color: "#2563eb", textTransform: "uppercase", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 999, padding: "3px 9px" }}>Quick Join</span>
                </div>
                <p style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f172a", marginBottom: 3 }}>Join Meeting</p>
                <p style={{ fontSize: "0.75rem", color: "#64748b", margin: 0 }}>Enter a 6-digit meeting code</p>
                <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 10 }}>
                  <span style={{ fontSize: "0.72rem", color: "#3b82f6", fontWeight: 600 }}>Enter code</span>
                  <ArrowRight style={{ width: 11, height: 11, color: "#3b82f6" }} />
                </div>
              </button>

              {/* 3. Manage Team */}
              <button className="qac-btn qac-team dashboard-soft-panel rounded-[24px] p-5 bg-white/80" style={{ minHeight: 160 }} onClick={() => setActivePage("team")}>
                <span className="qac-team-bg" />
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg,#f5f3ff,#ede9fe)", border: "1.5px solid #c4b5fd", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Users className="qac-team-icon" style={{ width: 18, height: 18, color: "#7c3aed" }} />
                  </div>
                  <span style={{ fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.07em", color: "#7c3aed", background: "#f5f3ff", border: "1px solid #c4b5fd", borderRadius: 999, padding: "3px 9px" }}>{stats.staffCount}/{maxUsers}</span>
                </div>
                <p style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f172a", marginBottom: 3 }}>Manage Team</p>
                <p style={{ fontSize: "0.75rem", color: "#64748b", margin: 0 }}>{stats.staffCount} of {maxUsers} seats filled</p>
                <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 10 }}>
                  <span style={{ fontSize: "0.72rem", color: "#8b5cf6", fontWeight: 600 }}>View team</span>
                  <ArrowRight style={{ width: 11, height: 11, color: "#8b5cf6" }} />
                </div>
              </button>

            </div>

            {/* ── Stats Grid ── */}
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {statsDisplay.map((stat) => (
                <div key={stat.label} className="dashboard-soft-panel rounded-[22px] p-5 transition duration-200 hover:-translate-y-1 hover:shadow-xl">
                  <div className="mb-4 flex items-center justify-between">
                    <div className={`h-10 w-10 rounded-2xl ${stat.color} flex items-center justify-center shadow-sm`}>
                      <stat.icon className="h-5 w-5" />
                    </div>
                    <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      Active
                    </div>
                  </div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{stat.label}</p>
                  <p className="text-2xl font-black tracking-[-0.03em] text-slate-950">{stat.value}</p>
                  {stat.subtitle && <p className="mt-1 text-sm text-slate-500">{stat.subtitle}</p>}
                </div>
              ))}
            </div>

            {/* ── Your Plan Card ── */}
            <div className="dashboard-panel mb-6 rounded-[28px] p-5 sm:p-6">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold tracking-[-0.02em] text-slate-950">Your Plan</h2>
                  <p className="text-sm text-slate-500">See your current plan and the features available to your team.</p>
                </div>
                {hasLicense && !isFree && (
                  <span className="inline-flex w-fit items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                    {license?.licenseTypeId?.name || 'Professional'} Plan
                  </span>
                )}
              </div>
              {!hasLicense ? (
                <div className="rounded-[22px] border border-dashed border-slate-200 bg-slate-50/80 py-8 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                    <AlertCircle className="h-5 w-5 text-neutral-400" />
                  </div>
                  <h3 className="mb-1 text-sm font-semibold text-neutral-900">No Active Plan</h3>
                  <p className="mb-3 text-xs text-neutral-500">You need a plan to start using company features</p>
                  <button onClick={() => setActivePage("billing")} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">
                    Get Started with Free Plan
                  </button>
                </div>
              ) : isFree ? (
                <div className="space-y-4">
                  <div className="flex flex-col gap-4 rounded-[22px] border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-neutral-900">Free Plan</p>
                      <p className="text-sm text-neutral-600">A lightweight starting point with limited features.</p>
                    </div>
                    <button onClick={() => setActivePage("billing")} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2 text-white font-semibold hover:from-orange-600 hover:to-orange-700 transition-all shadow-md hover:shadow-lg">
                      <Crown className="w-4 h-4" />Upgrade to Starter
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-blue-50 p-4"><p className="mb-1 text-xs uppercase tracking-[0.12em] text-neutral-600">Users</p><p className="font-semibold text-neutral-900">{maxUsers}</p></div>
                    <div className="rounded-2xl bg-blue-50 p-4"><p className="mb-1 text-xs uppercase tracking-[0.12em] text-neutral-600">Storage</p><p className="font-semibold text-neutral-900">{storageLimit} MB</p></div>
                  </div>
                </div>
              ) : isStarter ? (
                <div className="space-y-4">
                  <div className="flex flex-col gap-4 rounded-[22px] border border-green-100 bg-gradient-to-r from-green-50 to-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-neutral-900">Starter Plan</p>
                      <p className="text-sm text-neutral-600">A solid setup for small teams and routine meetings.</p>
                    </div>
                    <button onClick={() => setActivePage("billing")} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-purple-600 px-4 py-2 text-white font-semibold hover:from-purple-600 hover:to-purple-700 transition-all shadow-md hover:shadow-lg">
                      <TrendingUp className="w-4 h-4" />Upgrade to Pro
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-blue-50 p-4"><p className="mb-1 text-xs uppercase tracking-[0.12em] text-neutral-600">Users</p><p className="font-semibold text-neutral-900">{maxUsers}</p></div>
                    <div className="rounded-2xl bg-blue-50 p-4"><p className="mb-1 text-xs uppercase tracking-[0.12em] text-neutral-600">Storage</p><p className="font-semibold text-neutral-900">{storageLimit} MB</p></div>
                    <div className="rounded-2xl bg-blue-50 p-4"><p className="mb-1 text-xs uppercase tracking-[0.12em] text-neutral-600">Participants</p><p className="font-semibold text-neutral-900">{participantLimit}</p></div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="rounded-[22px] bg-blue-50 p-5"><Users className="mb-3 h-6 w-6 text-blue-600" /><p className="font-semibold text-neutral-900">{participantLimit} Participants</p><p className="text-sm text-neutral-600">Per meeting</p></div>
                    <div className="rounded-[22px] bg-green-50 p-5"><Clock className="mb-3 h-6 w-6 text-green-600" /><p className="font-semibold text-neutral-900">{durationLimit} Min</p><p className="text-sm text-neutral-600">Meeting duration</p></div>
                    <div className="rounded-[22px] bg-purple-50 p-5"><FileText className="mb-3 h-6 w-6 text-purple-600" /><p className="font-semibold text-neutral-900">{storageLimit} MB Storage</p><p className="text-sm text-neutral-600">For recordings</p></div>
                  </div>
                  {license?.features?.["real-time-transcription"]?.value && (
                    <div className="rounded-[22px] border border-blue-100 bg-gradient-to-r from-blue-50 to-purple-50 p-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                          <Mic2 className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-neutral-900">AI Features Included</p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            <span className="px-2 py-1 bg-white text-blue-700 text-xs rounded-full">Real-time Transcription</span>
                            <span className="px-2 py-1 bg-white text-purple-700 text-xs rounded-full">AI Meeting Summary</span>
                            <span className="px-2 py-1 bg-white text-green-700 text-xs rounded-full">Todo List Generation</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Storage Card ── */}
            <div className="dashboard-panel mb-6 rounded-[24px] p-4 sm:rounded-[28px] sm:p-6">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 sm:items-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                    <HardDrive className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-neutral-900">Storage Usage</h2>
                    <p className="text-xs text-neutral-600">Track your company&apos;s storage consumption</p>
                  </div>
                </div>
                {storageLoading && <Loader2 className="h-5 w-5 text-neutral-400 animate-spin" />}
              </div>
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-medium text-neutral-700">{formatStorage(stats.storageMB)} used of {storageLimit} MB</span>
                    <span className="text-sm font-bold text-indigo-600">{storagePercentage.toFixed(1)}%</span>
                  </div>
                  <div className="h-4 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className="h-4 rounded-full relative overflow-hidden"
                  style={{
                    width: `${storagePercentage}%`,
                    transition: 'width 1s ease-out',
                    background: storagePercentage > 90
                      ? 'linear-gradient(90deg, #ef4444, #dc2626, #ef4444)'
                      : storagePercentage > 70
                        ? 'linear-gradient(90deg, #f97316, #ea580c, #f97316)'
                        : 'linear-gradient(90deg, #6366f1, #8b5cf6, #6366f1)',
                    backgroundSize: '200% 100%',
                    animation: 'shimmer 2s infinite linear',
                  }}
                >
                  {/* Shine sweep effect */}
                  <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 50%, transparent 100%)',
                    animation: 'shine 2s infinite',
                  }} />
                </div>
              </div>

              {/* Add this inside your existing <style> tag or as a new one */}
              <style>{`
                @keyframes shimmer {
                  0% { background-position: 200% 0; }
                  100% { background-position: -200% 0; }
                }
                @keyframes shine {
                  0% { transform: translateX(-100%); }
                  100% { transform: translateX(400%); }
                }
              `}</style>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-indigo-50 p-3 text-center">
                    <Database className="h-3.5 w-3.5 text-indigo-600 mx-auto mb-1" />
                    <p className="text-xs text-neutral-500">Total</p>
                    <p className="text-xs font-semibold text-neutral-900">{formatStorage(stats.storageMB)}</p>
                  </div>
                  <div className="rounded-2xl bg-green-50 p-3 text-center">
                    <HardDrive className="h-3.5 w-3.5 text-green-600 mx-auto mb-1" />
                    <p className="text-xs text-neutral-500">Available</p>
                    <p className="text-xs font-semibold text-neutral-900">{formatStorage(storageLimit - stats.storageMB)}</p>
                  </div>
                  <div className="rounded-2xl bg-blue-50 p-3 text-center">
                    <FileText className="h-3.5 w-3.5 text-blue-600 mx-auto mb-1" />
                    <p className="text-xs text-neutral-500">Limit</p>
                    <p className="text-xs font-semibold text-neutral-900">{storageLimit} MB</p>
                  </div>
                </div>
                {storagePercentage > 80 && (
                  <div className={`p-4 rounded-lg ${storagePercentage > 90 ? 'bg-red-50 border border-red-200' : 'bg-orange-50 border border-orange-200'}`}>
                    <div className="flex items-start gap-3">
                      <AlertCircle className={`h-5 w-5 mt-0.5 ${storagePercentage > 90 ? 'text-red-600' : 'text-orange-600'}`} />
                      <div>
                        <p className={`font-medium ${storagePercentage > 90 ? 'text-red-900' : 'text-orange-900'}`}>
                          {storagePercentage > 90 ? 'Storage Almost Full' : 'Storage Running Low'}
                        </p>
                        <p className={`text-sm mt-1 ${storagePercentage > 90 ? 'text-red-700' : 'text-orange-700'}`}>
                          {storagePercentage > 90
                            ? "You're running out of storage space. Consider upgrading your plan or cleaning up old recordings."
                            : "You're using more than 80% of your storage. Plan ahead to avoid running out of space."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── Recent Meetings Preview ── */}
            <div className="dashboard-panel rounded-[24px] p-4 sm:rounded-[28px] sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-neutral-900">Recent Meetings</h2>
                  <p className="text-xs text-slate-500">A quick look at your latest team sessions.</p>
                </div>
                <button onClick={handleRecentMeetingsClick} className="w-full rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100 sm:w-auto">View all</button>
              </div>
              {meetingsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                    <p className="text-neutral-600 text-sm">Loading meetings...</p>
                  </div>
                </div>
              ) : meetingsError ? (
                <div className="flex items-center justify-center py-12 text-center">
                  <div>
                    <p className="text-red-600 mb-2">Failed to load meetings</p>
                    <p className="text-neutral-500 text-sm">{meetingsError}</p>
                  </div>
                </div>
              ) : recentMeetingsDisplay.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Mic2 className="h-7 w-7 text-neutral-300 mb-2" />
                  <p className="text-neutral-600 text-sm mb-0.5">No meetings yet</p>
                  <p className="text-neutral-400 text-xs">Your team's meetings will appear here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentMeetingsDisplay.map((meeting, index) => (
                    <div
                      key={meeting.meetingCode || index}
                      onClick={() => handleMeetingRowClick(meeting.meetingId)}
                      className={`recent-meeting-row rounded-[22px] border border-slate-100 bg-white/70 p-4 transition ${meeting.meetingId ? 'cursor-pointer hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/40 hover:shadow-md' : ''}`}
                    >
                      <div className="recent-meeting-main flex items-center gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100">
                          <Mic2 className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="recent-meeting-title text-sm font-medium text-neutral-900">{meeting.title}</p>
                          <p className="text-xs text-neutral-500">{meeting.date} • {meeting.duration}</p>
                        </div>
                      </div>
                      <div className="recent-meeting-meta flex items-center gap-2">
                        <Users className="h-4 w-4 text-neutral-400" />
                        <span className="text-sm text-neutral-600">{meeting.participants}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================= CREATE MEETING ================= */}
        {activePage === "create" && (
          <div className="mx-auto max-w-md">
            <button onClick={handleBackToDashboard} className="mb-4 flex items-center gap-2 text-xs text-neutral-600 transition-colors hover:text-neutral-900">
              <ArrowRight className="h-3 w-3 rotate-180" />Back to Dashboard
            </button>
            <div className="dashboard-panel rounded-[24px] border border-neutral-200 p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center gap-3 sm:gap-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
                  <Mic2 className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-neutral-900">Create New Meeting</h2>
                  <p className="text-neutral-600 text-xs">Start a new meeting session</p>
                </div>
              </div>
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">Your Name</label>
                  <input type="text" value={hostName} onChange={(e) => setHostName(e.target.value)} className="w-full px-3 py-2.5 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm" placeholder="Enter your name" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">Meeting Title (Optional)</label>
                  <input type="text" value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} className="w-full px-3 py-2.5 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm" placeholder="e.g., Team Standup, Client Call" />
                  <p className="text-xs text-neutral-500 mt-1">If left blank, will default to "[Your Name]'s Meeting"</p>
                </div>
                {error && <div className="bg-red-50 border border-red-200 rounded-lg p-3"><p className="text-red-700 text-sm">{error}</p></div>}
                <button type="submit" disabled={isCreating || !hostName.trim()} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm">
                  {isCreating ? <><Loader2 className="h-4 w-4 animate-spin" />Creating Meeting...</> : <><Mic2 className="h-4 w-4" />Create Meeting</>}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================= JOIN MEETING ================= */}
        {activePage === "join" && (
          <div className="mx-auto max-w-2xl">
            <button onClick={handleBackToDashboard} className="mb-4 flex items-center gap-2 text-sm text-neutral-600 transition-colors hover:text-neutral-900 sm:mb-6">
              <ArrowRight className="h-4 w-4 rotate-180" />Back to Dashboard
            </button>
            <div className="dashboard-panel rounded-[24px] border border-neutral-200 p-4 shadow-sm sm:p-8">
              <div className="mb-5 flex items-start gap-3 sm:mb-6 sm:items-center">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-100 sm:h-12 sm:w-12">
                  <ArrowRight className="h-6 w-6 text-green-600" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-neutral-900 sm:text-2xl">Join Meeting</h2>
                  <p className="text-sm text-neutral-600">Enter a 6-digit meeting code</p>
                </div>
              </div>
              <form onSubmit={handleJoinSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Your Name</label>
                  <input type="text" value={participantName} onChange={(e) => setParticipantName(e.target.value)} className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="Enter your name" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Meeting Code</label>
                  <input
                    type="text" value={meetingCode}
                    onChange={(e) => setMeetingCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-3 text-center font-mono text-xl tracking-[0.35em] transition-all focus:border-transparent focus:ring-2 focus:ring-blue-500 sm:px-4 sm:text-2xl sm:tracking-widest"
                    placeholder="000000" maxLength={6} required
                  />
                  <p className="text-xs text-neutral-500 mt-1 text-center">Enter the 6-digit code shared by the host</p>
                </div>
                {joinError && <div className="bg-red-50 border border-red-200 rounded-lg p-4"><p className="text-red-700 text-sm">{joinError}</p></div>}
                <button
                  type="submit"
                  disabled={isJoining || !participantName.trim() || meetingCode.length !== 6}
                  style={{ width: '100%', backgroundColor: '#16a34a', color: 'white', paddingTop: '12px', paddingBottom: '12px', borderRadius: '8px', fontWeight: 600, border: 'none', transition: 'background-color 0.2s ease', opacity: isJoining || !participantName.trim() || meetingCode.length !== 6 ? 0.5 : 1, cursor: isJoining || !participantName.trim() || meetingCode.length !== 6 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  {isJoining ? <><Loader2 className="h-5 w-5 animate-spin" />Joining Meeting...</> : <><ArrowRight className="h-5 w-5" />Join Meeting</>}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================= RECENT MEETINGS ================= */}
        {activePage === "recent" && (
          <RecentMeetings
            meetings={companyMeetings}
            loading={meetingsLoading}
            error={meetingsError}
            onRefresh={refreshMeetings}
            isStarter={isStarter}
            onViewDetail={(meetingId) => {
              navigate(`/${userId}/dashboard/recentMeeting/${meetingId}`, { state: { from: "recent" } });
            }}
            goBilling={goBilling}
          />
        )}

        {/* ================= MANAGE TEAM ================= */}
        {activePage === "team" && user && token && (
          <ManageTeam
            companyId={user.id}
            companyEmail={userEmail}
            token={token}
            teamMembers={teamMembers}
            loading={teamLoading}
            error={teamError}
            onRefresh={refreshTeam}
          />
        )}

        {activePage === "account" && <MyAccount userEmail={userEmail} onLogout={onLogout} />}
        {activePage === "billing" && <Billing userEmail={userEmail} />}
        {activePage === "support" && <Support onBack={handleBackToDashboard} />}

      </main>
      {/* Upgrade Plan Popup */}
      {showUpgradePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-lg animate-fade-in rounded-2xl border border-neutral-200 bg-white p-5 text-center shadow-2xl sm:p-8">
            <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Crown className="w-8 h-8 text-orange-500" />
            </div>
            <h2 className="text-xl font-bold text-neutral-900 mb-2">Upgrade to View Details</h2>
            <p className="text-neutral-500 text-sm mb-6">
              Meeting transcriptions and detailed insights are available on <span className="font-semibold text-neutral-700">Starter</span> and above plans.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => { setShowUpgradePopup(false); setActivePage("billing")}}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold hover:from-orange-600 hover:to-orange-700 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <TrendingUp className="w-4 h-4" />
                Upgrade Plan
              </button>
              <button
                onClick={() => setShowUpgradePopup(false)}
                className="w-full py-3 rounded-xl bg-neutral-100 text-neutral-600 font-semibold hover:bg-neutral-200 transition-colors"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {activePage === "code-display" && (
        <MeetingCodeDisplay
          code={generatedCode}
          hostName={hostName}
          meetingTitle={meetingTitle}
          onStart={() => onCreateMeeting(hostName, meetingTitle || `${hostName}'s Meeting`)}
          onBack={() => setActivePage("create")}
        />
      )}
    </div>
  );
}
