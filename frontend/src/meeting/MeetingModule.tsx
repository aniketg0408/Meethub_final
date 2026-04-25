import { useState, useEffect, useRef, useContext, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LobbyScreen } from '../components/LobbyScreen';
import { MeetingRoom } from '../components/MeetingRoom';
import { RecapScreen } from '../components/RecapScreen';
import { PricingSection } from '../components/Pricing';
import { AuthContext } from '../src/context/AuthContext';
import { Company_Dashboard } from '../components/Company_Dashboard';

export interface Participant {
  id: string;
  name: string;
  isHost: boolean;
  isCoHost?: boolean;
  isMuted: boolean;
  isConnected: boolean;
  status?: 'joined' | 'waiting';
}

export interface TranscriptEntry {
  id: string;
  participantId: string;
  participantName: string;
  text: string;
  language: string;
  timestamp: string;
}

export interface MeetingSummary {
  summary: string;
  keyPoints: string[];
  todoList: { task: string; assignee: string }[];
  duration: string;
  date: string;
}

export interface MeetingData {
  code: string;
  id: string;
  title: string;
  hostId: string;
  participants: Participant[];
  transcripts: TranscriptEntry[];
  summary?: MeetingSummary;
  startTime: Date;
  endTime?: Date;
}

interface MeetingModuleProps {
  userEmail: string;
  onLogout: () => void;
  initialMeetingCode?: string;
  userId: string;
  hasActiveLicense: boolean;
}

type AppState = 'lobby' | 'meeting' | 'recap' | 'pricing';

// ─── Helper: wipe all meeting-related storage ───────────────────────────────
const clearAllMeetingStorage = () => {
  sessionStorage.removeItem('active_meeting');
  sessionStorage.removeItem('meeting-user-id');
  sessionStorage.removeItem('autoJoinMeeting');
  localStorage.removeItem('host_id');
  localStorage.removeItem('meeting_code');
  localStorage.removeItem('pendingMeetingCode');
};

export default function MeetingModule({
  userEmail,
  onLogout,
  initialMeetingCode,
  userId,
  hasActiveLicense,
}: MeetingModuleProps) {
  const [currentUser, setCurrentUser] = useState<{ name: string; isHost: boolean } | null>(null);
  const [meeting, setMeeting] = useState<MeetingData | null>(null);
  const [appState, setAppState] = useState<AppState>('lobby');

  const navigate = useNavigate();
  const { meetingCode } = useParams();
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  const meetingTimerRef = useRef<number | null>(null);
  const hasProcessedAutoJoin = useRef(false);
  // ✅ Use ref to track "going back to lobby" without triggering re-renders
  const isNavigatingToLobby = useRef(false);

  const { user, accountType } = useContext(AuthContext);

  console.log("🔍 MeetingModule - Account Type:", accountType, "User Type:", user?.type);

  // ─── Auto-join from URL / session / prop ──────────────────────────────────
  useEffect(() => {
    // Block auto-join while we're in the middle of navigating back to lobby
    if (isNavigatingToLobby.current) {
      console.log("⚠️ Navigating to lobby, blocking auto-join");
      return;
    }

    if (appState === 'meeting' || appState === 'recap') {
      console.log("⚠️ Already in meeting/recap, skipping auto-join");
      return;
    }

    if (hasProcessedAutoJoin.current) {
      console.log("⚠️ Already processed auto-join");
      return;
    }

    let joinCode: string | null = null;

    if (meetingCode && /^\d{6}$/.test(meetingCode)) {
      joinCode = meetingCode;
      console.log("✅ Using code from URL:", joinCode);
    } else {
      const autoJoin = sessionStorage.getItem("autoJoinMeeting");
      if (autoJoin && /^\d{6}$/.test(autoJoin)) {
        joinCode = autoJoin;
        console.log("✅ Using code from session:", joinCode);
      } else if (initialMeetingCode && /^\d{6}$/.test(initialMeetingCode)) {
        joinCode = initialMeetingCode;
        console.log("✅ Using code from prop:", joinCode);
      }
    }

    if (joinCode && user?.name) {
      console.log("🎯 Auto-joining meeting:", joinCode);
      hasProcessedAutoJoin.current = true;
      handleJoinMeeting(user.name, joinCode);
    }
  }, [meetingCode, initialMeetingCode, user, appState]);

  // ─── Shared lobby-reset logic ─────────────────────────────────────────────
  // Always: set lobby state FIRST, then clear data in next tick.
  // This prevents MeetingRoom from receiving null props during its unmount cycle.
  const resetToLobby = useCallback((targetUserId: string) => {
    isNavigatingToLobby.current = true;
    clearAllMeetingStorage();

    if (meetingTimerRef.current) {
      clearTimeout(meetingTimerRef.current);
      meetingTimerRef.current = null;
    }

    // ✅ Step 1: Switch appState to lobby first so MeetingRoom unmounts cleanly
    setAppState('lobby');
    navigate(`/${targetUserId}/dashboard`, { replace: true });

    // ✅ Step 2: Clear user/meeting data AFTER the lobby has rendered
    setTimeout(() => {
      setCurrentUser(null);
      setMeeting(null);
      hasProcessedAutoJoin.current = false;
      isNavigatingToLobby.current = false;
      console.log("✅ Lobby reset complete");
    }, 50);
  }, [navigate]);

  // ─── Create Meeting ───────────────────────────────────────────────────────
  const handleCreateMeeting = async (hostName: string, meetingTitle: string) => {
    console.log("🔨 Creating meeting...");

    if (!hasActiveLicense) {
      console.log("❌ No active license");
      navigate('/pricing', { replace: true });
      return;
    }

    try {
      const storedMeetingCode = localStorage.getItem('meeting_code');
      const hostId = userId;

      if (!storedMeetingCode || !hostId) {
        alert('Meeting data not found. Please try again.');
        return;
      }

      const newMeeting: MeetingData = {
        code: storedMeetingCode,
        id: `meeting-${storedMeetingCode}`,
        title: meetingTitle,
        hostId,
        participants: [
          {
            id: hostId,
            name: hostName,
            isHost: true,
            isMuted: false,
            isConnected: true,
            status: 'joined',
          },
        ],
        transcripts: [],
        startTime: new Date(),
      };

      setCurrentUser({ name: hostName, isHost: true });
      setMeeting(newMeeting);
      setAppState('meeting');

      console.log("✅ Meeting created, navigating to meeting page");
      navigate(`/${userId}/dashboard/meeting/${storedMeetingCode}`, { replace: true });
    } catch (err) {
      console.error("❌ Create meeting error:", err);
      alert('Failed to create meeting. Please try again.');
    }
  };

  // ─── Join Meeting ─────────────────────────────────────────────────────────
  const handleJoinMeeting = async (participantName: string, code: string) => {
    console.log("🚪 Joining meeting:", code);

    try {
      if (!/^\d{6}$/.test(code)) {
        throw new Error('Invalid meeting code');
      }

      const checkResponse = await fetch(`${apiUrl}/api/meeting/${code}/check`);
      if (!checkResponse.ok) {
        throw new Error('Meeting not found');
      }

      sessionStorage.removeItem("autoJoinMeeting");

      const participantId = user?.id ?? userId;
      sessionStorage.removeItem('meeting-user-id');
      sessionStorage.setItem('meeting-user-id', participantId);

      console.log("🆔 Using real DB participant ID:", participantId);

      const newMeeting: MeetingData = {
        code,
        id: `meeting-${code}`,
        title: 'Meeting Session',
        hostId: '',
        participants: [
          {
            id: participantId,
            name: participantName,
            isHost: false,
            isMuted: false,
            isConnected: true,
            status: 'waiting',
          },
        ],
        transcripts: [],
        startTime: new Date(),
      };

      setCurrentUser({ name: participantName, isHost: false });
      setMeeting(newMeeting);
      setAppState('meeting');

      navigate(`/${userId}/dashboard/meeting/${code}`, { replace: true });
    } catch (err) {
      console.error("❌ Join error:", err);
      alert(err instanceof Error ? err.message : 'Failed to join meeting');
      hasProcessedAutoJoin.current = false;
      sessionStorage.removeItem("autoJoinMeeting");
    }
  };

  // ─── End Meeting → go to Recap ────────────────────────────────────────────
  const handleEndMeeting = (finalMeeting: MeetingData) => {
    console.log("🔴 Ending meeting, going to recap");

    setMeeting(finalMeeting);
    setAppState('recap');

    sessionStorage.removeItem('active_meeting');
    localStorage.removeItem('host_id');
    sessionStorage.removeItem('meeting-user-id');

    if (meetingTimerRef.current) {
      clearTimeout(meetingTimerRef.current);
      meetingTimerRef.current = null;
    }
  };

  // ─── Leave Meeting mid-session → back to Lobby ────────────────────────────
  const handleBackToLobby = useCallback(() => {
    console.log("🔄 Returning to lobby from meeting (mid-session)");
    resetToLobby(userId);
  }, [userId, resetToLobby]);

  // ─── Return from Recap → back to Lobby ───────────────────────────────────
  const handleReturnFromRecap = useCallback(() => {
    console.log("🔄 Returning from recap to lobby");
    resetToLobby(userId);
  }, [userId, resetToLobby]);

  const handleUpgradeClick = () => navigate('/pricing');
  const handleDownloadClick = () => console.log('Pricing: User selected a plan');

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 font-sans">

      {/* ── LOBBY ── */}
      {appState === 'lobby' && (
        (accountType === 'company' || user?.type === 'company') ? (
          <Company_Dashboard
            userEmail={userEmail}
            onLogout={onLogout}
            onCreateMeeting={handleCreateMeeting}
            onJoinMeeting={handleJoinMeeting}
          />
        ) : (
          <LobbyScreen
            serverIP="482-991-305"
            onCreateMeeting={handleCreateMeeting}
            onJoinMeeting={handleJoinMeeting}
            onUpgrade={handleUpgradeClick}
            userEmail={userEmail}
            onLogout={onLogout}
            userId={userId}
            hasActiveLicense={hasActiveLicense}
          />
        )
      )}

      {/* ── PRICING ── */}
      {appState === 'pricing' && (
        <PricingSection
          onBack={() => setAppState('lobby')}
          onDownloadClick={handleDownloadClick}
          isLoggedIn={true}
        />
      )}

      {/* ── MEETING ROOM (only render when both meeting AND currentUser exist) ── */}
      {appState === 'meeting' && meeting && currentUser && (
        <MeetingRoom
          meeting={meeting}
          currentUser={currentUser}
          onUpdateMeeting={setMeeting}
          onEndMeeting={handleEndMeeting}
          onBackToLobby={handleBackToLobby}
        />
      )}

      {/* ── MEETING LOADING FALLBACK ── */}
      {appState === 'meeting' && (!meeting || !currentUser) && (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading meeting...</p>
          </div>
        </div>
      )}

      {/* ── RECAP (only render when meeting data still exists) ── */}
      {appState === 'recap' && meeting && (
        <RecapScreen
          meeting={meeting}
          onBackToLobby={handleReturnFromRecap}
        />
      )}

    </div>
  );
}