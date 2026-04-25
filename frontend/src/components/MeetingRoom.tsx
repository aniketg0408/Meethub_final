import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import {
  Mic,
  MicOff,
  Phone,
  Users,
  Circle,
  Menu,
  X,
  UserX,
  Crown,
  Volume2,
  VolumeX,
  Copy,
  Check,
  ArrowRightLeft,
  Clock,
  LogOut,
} from 'lucide-react';
// 🔊 Mic level meter
import { MicLevelIndicator } from "../voice/MicLevelIndicator";
import { MeetingConfirmPopup } from "./MeetingConfirmPopup";
import { FloatingMeetingPiP } from "./FloatingMeetingPiP";


import type { MeetingData, Participant, TranscriptEntry, MeetingSummary } from '../meeting/MeetingModule';
import { AlertPopup } from './AlertPopup';

import { sendMeetingEndHeartbeat } from "../api/heartbeat";
import { AuthContext } from '../src/context/AuthContext';

interface MeetingRoomProps {
  meeting: MeetingData;
  currentUser: { name: string; isHost: boolean };
  onUpdateMeeting: (meeting: MeetingData | ((prev: MeetingData) => MeetingData)) => void;
  onEndMeeting: (meeting: MeetingData) => void;
  onBackToLobby: () => void;
} 

const AVATAR_COLORS = [
  'from-blue-500 to-blue-600',
  'from-purple-500 to-purple-600',
  'from-pink-500 to-pink-600',
  'from-indigo-500 to-indigo-600',
  'from-green-500 to-green-600',
  'from-orange-500 to-orange-600',
];

const LIMITATION_REASONS = [
  'Participant limit reached',
  'Meeting duration expired',
  'Plan limit exceeded',
];


const safeInitial = (name?: string) => {
  return name?.charAt(0)?.toUpperCase() ?? '?';
};


export function MeetingRoom({ meeting, currentUser, onUpdateMeeting, onEndMeeting,onBackToLobby }: MeetingRoomProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showParticipantMenu, setShowParticipantMenu] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isWaitingForSummary, setIsWaitingForSummary] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [isInWaitingRoom, setIsInWaitingRoom] = useState(!currentUser.isHost);
  const [serverError, setServerError] = useState<string | null>(null);
  const [limitReason, setLimitReason] = useState<string | null>(null);

  const [rejoinRequested, setRejoinRequested] = useState(false);
  const [rejoinCooldown, setRejoinCooldown] = useState(false);

  const [showSharePopup, setShowSharePopup] = useState(false);
  const [confirmPopup, setConfirmPopup] = useState<null | "end" | "leave">(null);
  const [alerts, setAlerts] = useState<
    Array<{ id: number; message: string; type: "success" | "error" | "info" }>
  >([]);
  // ✅ NEW: PiP visibility control
  const [isPiPVisible, setIsPiPVisible] = useState(true);

  const showAlert = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now();

    setAlerts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 3000);
  };


  const meetingLink = `${window.location.origin}/meeting/${meeting.code}`;

  const scrollRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isIntentionalClose = useRef(false);
  const endMeetingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const onEndMeetingRef = useRef(onEndMeeting);

  // 🔑 Controls when storage should be cleared
  const shouldClearStorageRef = useRef(false);

  const pipTriggerRef = useRef(0);
  const [pipSignal, setPipSignal] = useState(0);
  const hasUserInteractedRef = useRef(false);
  const [currentSpeaker, setCurrentSpeaker] = useState<string | null>(null);

  const { license , refreshLicenseDashboard} = useContext(AuthContext);
  const ownerUserId = license?.ownerUserId;
  const licenseId = license?.licenseId;

  // 🧹 Clears meeting-related storage
  const clearMeetingStorage = () => {
    console.log('🧹 Clearing meeting storage');
    localStorage.removeItem('host_id');
    localStorage.removeItem('meeting_code');
    sessionStorage.removeItem('meeting-user-id');
  };

  // User ID Generation
  // ✅ SECURE USER ID (UUID STRING)
const getUserId = () => {
  // ✅ HOST: use backend-provided host_id
  if (currentUser.isHost) {
    const hostId = localStorage.getItem('host_id');
    if (!hostId) {
      throw new Error('Host ID missing. Please recreate meeting.');
    }
    return hostId;
  }

  // ✅ PARTICIPANT: generate stable UUID
  const stored = sessionStorage.getItem('meeting-user-id');
  if (stored) return stored;

  const newId = crypto.randomUUID();
  sessionStorage.setItem('meeting-user-id', newId);
  return newId;
};

const userIdRef = useRef<string>(getUserId());

// **************************************
// Adding Share Link in Meeting Room
// **************************************

const handleCopyLink = async () => {
  try {
    await navigator.clipboard.writeText(meetingLink);
    showAlert("Meeting link copied to clipboard!", "success");
    setShowSharePopup(false);
  } catch (err) {
    console.error('Failed to copy link:', err);
  }
};

const handleWhatsAppShare = () => {
  const url = `https://api.whatsapp.com/send?text=Join my meeting: ${encodeURIComponent(meetingLink)}`;
  window.open(url, '_blank');
  setShowSharePopup(false);
};

const handleEmailShare = () => {
  const subject = encodeURIComponent('Join my meeting');
  const body = encodeURIComponent(`Hi,\n\nJoin my meeting using this link:\n${meetingLink}`);
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
  setShowSharePopup(false);
};

  // Keep onEndMeeting ref updated
  useEffect(() => {
    onEndMeetingRef.current = onEndMeeting;
  }, [onEndMeeting]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(meeting.code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  useEffect(() => {
  const markInteraction = () => {
    hasUserInteractedRef.current = true;
    window.removeEventListener("click", markInteraction);
    window.removeEventListener("keydown", markInteraction);
  };

  window.addEventListener("click", markInteraction);
  window.addEventListener("keydown", markInteraction);

  return () => {
    window.removeEventListener("click", markInteraction);
    window.removeEventListener("keydown", markInteraction);
  };
}, []);

useEffect(() => {
  const handleVisibility = () => {
    if (document.visibilityState === "hidden") {
      if (hasUserInteractedRef.current) {
        // Show PiP when tab is hidden
        setIsPiPVisible(true);
        setPipSignal((v) => v + 1);
      }
    } else {
      // Hide PiP when tab is visible
      setIsPiPVisible(false);
    }
  };

  document.addEventListener("visibilitychange", handleVisibility);

  return () => {
    document.removeEventListener("visibilitychange", handleVisibility);
  };
}, []);


  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [meeting.transcripts]);

  useEffect(() => {
    let interval: number | null = null;
    if (isRecording) {
      interval = window.setInterval(() => {
        setDuration((p) => p + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ✅ FIXED WEBSOCKET CONNECTION - REMOVED onEndMeeting DEPENDENCY
  const connectWebSocket = useCallback(() => {
    if (wsRef.current && (
      wsRef.current.readyState === WebSocket.OPEN ||
      wsRef.current.readyState === WebSocket.CONNECTING
    )) return;
    if (isIntentionalClose.current) return;

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const wsUrl = apiUrl
      .replace('https://', 'wss://')
      .replace('http://', 'ws://');
    const fullWsUrl = `${wsUrl}/ws/${meeting.code}/${userIdRef.current}/${encodeURIComponent(currentUser.name)}`;

    console.log('🔌 Connecting to:', fullWsUrl);

    const ws = new WebSocket(fullWsUrl);

    ws.onopen = () => {
      console.log('✅ Connected to backend');
      setIsConnected(true);
      setServerError(null);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  if (data.type === 'transcript') {
    const uniqueId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toLocaleTimeString();
    const newTranscript: TranscriptEntry = {
      id: uniqueId,
      participantId: data.user_id,
      participantName: data.user_name,
      text: data.text,
      language: 'Auto-detected',
      timestamp,
    };
    onUpdateMeeting((prev) => ({
      ...prev,
      transcripts: [...prev.transcripts, newTranscript],
    }));
  } else if (data.type === 'history') {
    const history = data.transcripts.map((t: any) => ({
      id: `${t.time}-${Math.random().toString(36).substr(2, 5)}`,
      participantId: t.user,
      participantName: t.user_name || 'Unknown',
      text: t.text,
      language: 'Auto-detected',
      timestamp: new Date(t.time * 1000).toLocaleTimeString(),
    }));
    onUpdateMeeting((prev) => ({
      ...prev,
      transcripts: history,
    }));
  } else if (data.type === 'user_list') {
    const backendParticipants: Participant[] = data.users.map((u: any) => ({
      id: u.id,
      name: u.name || 'Guest',
      isHost: u.role === 'host',
      isCoHost: u.role === 'cohost',
      status: u.status,
      isMuted: u.isMuted,
      isConnected: true,
    }));

    const me = backendParticipants.find((p) => p.id === userIdRef.current);

    if (me?.status === 'joined') {
      setIsRemoved(false);
      setIsInWaitingRoom(false);
    }

    onUpdateMeeting((prev) => ({
      ...prev,
      participants: backendParticipants,
      hostId: backendParticipants.find((p) => p.isHost)?.id || prev.hostId,
    }));
  } else if (data.type === 'waiting_room') {
    setIsInWaitingRoom(true);
  } else if (data.type === 'admitted') {
    setIsInWaitingRoom(false);
  } else if (data.type === 'removed') {
    console.log('⏸️ User removed by host');
    showAlert("You were removed by the host", "error");
    setIsRemoved(true);
    setIsInWaitingRoom(false);
    stopRealRecording?.();
  } else if (data.type === 'rejoin_approved') {
    console.log('✅ Rejoin approved');
    showAlert("Rejoin request approved", "success");
    setIsRemoved(false);
    setIsInWaitingRoom(false);
    setRejoinRequested(false);
    setRejoinCooldown(false);
  } else if (data.type === 'summary') {
    console.log('✅ Summary received from backend');
    setIsWaitingForSummary(false);

    if (endMeetingTimeoutRef.current) {
      clearTimeout(endMeetingTimeoutRef.current);
      endMeetingTimeoutRef.current = null;
      console.log('✅ Canceled fallback timeout - summary arrived in time');
    }

    const currentDuration = Math.floor(
      (Date.now() - (meeting.startTime?.getTime() || Date.now())) / 1000
    );
    const summary: MeetingSummary = {
      summary: data.summary || 'Summary generated.',
      keyPoints: data.keyPoints || [],
      todoList: data.todoList || [],
      duration: formatTime(currentDuration),
      date: new Date().toISOString(),
    };

    isIntentionalClose.current = true;
    wsRef.current?.close();
    clearMeetingStorage();

    onEndMeetingRef.current({
      ...meeting,
      endTime: new Date(),
      summary,
    });
  }
  // ------------------ NEW: MEETING ENDED ------------------
  else if (data.type === 'meeting_ended') {
    console.log('🔴 Meeting ended (time/manual)');

    stopRealRecording?.();

    const transcriptsToSend = meeting.transcripts || [];

    if (transcriptsToSend.length > 0) {
      setIsWaitingForSummary(true); // show recap loader
    } else {
      wsRef.current?.close();
      clearMeetingStorage();
      onEndMeetingRef.current({
        ...meeting,
        endTime: new Date(),
        summary: {
          summary: 'No transcripts available.',
          keyPoints: [],
          todoList: [],
          duration: formatTime(
            Math.floor((Date.now() - (meeting.startTime?.getTime() || Date.now())) / 1000)
          ),
          date: new Date().toISOString(),
        },
      });
    }
  }
};


    ws.onclose = (event) => {
      console.log('❌ Disconnected', event.code, event.reason);
      setIsConnected(false);

      // mark user disconnected
      onUpdateMeeting((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.id === userIdRef.current ? { ...p, isConnected: false } : p
        ),
      }));

      // 1️⃣ intentional close → do nothing
      if (isIntentionalClose.current) {
        console.log('⛔ Intentional close, no action');
        return;
      }

      // ✅ NEW: Old connection was replaced by page reload
      if (event.code === 1000 && event.reason === 'reconnected') {
        console.log('🔄 Old connection displaced by reconnect, ignoring');
        return;
      }

      // 2️⃣ MEETING ENDED BY HOST - Don't reconnect
      if (event.reason === 'Meeting ended by host' || event.reason === 'meeting_ended') {
        console.log('🔴 Meeting was ended by host, not reconnecting');
        
        // ✅ Clear storage immediately
        clearMeetingStorage();
        
        // Show appropriate message to user
        setServerError('Meeting has ended by host. Returning to lobby...');
        
        // Auto-return to lobby after 3 seconds
        setTimeout(() => {
          onBackToLobby();
        }, 3000);
        return;
      }

      // 3️⃣ BUSINESS LIMITATIONS
      if (
        event.code === 1008 &&
        LIMITATION_REASONS.includes(event.reason)
      ) {
        console.log('ℹ️ Business limitation:', event.reason);
        setLimitReason(event.reason);
        isIntentionalClose.current = true;
        return;
      }

      // 4️⃣ ABNORMAL CLOSE — retry silently instead of showing error
      if (event.code === 1006) {
        console.log('🔄 Abnormal close, retrying in 2s...');
        reconnectTimeoutRef.current = setTimeout(connectWebSocket, 2000);
        return;
      }

      // 5️⃣ REAL SERVER / NETWORK ERROR
      if (event.code !== 1000) {
        console.log('🔥 Real server error:', event.code, event.reason);
        setServerError(
          event.reason || 'Connection lost. Please try again.'
        );
        return;
      }

      // 5️⃣ NORMAL CLOSE → optional reconnect
      console.log('🔄 Reconnecting in 3s...');
      reconnectTimeoutRef.current = setTimeout(connectWebSocket, 3000);
    };



    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      ws.close();
    };

    wsRef.current = ws;
  }, [currentUser.name, meeting.code, onUpdateMeeting, meeting.startTime]); // ✅ Removed onEndMeeting

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (endMeetingTimeoutRef.current) {
        clearTimeout(endMeetingTimeoutRef.current);
      }
      if (wsRef.current) {
        isIntentionalClose.current = true;
        wsRef.current.close();
      }
    };
  }, [connectWebSocket]);

  useEffect(() => {
  if (meeting.transcripts.length > 0) {
    const latestTranscript = meeting.transcripts[meeting.transcripts.length - 1];
    setCurrentSpeaker(latestTranscript.participantName);
    
    // Clear speaker after 3 seconds of no new transcripts
    const timer = setTimeout(() => {
      setCurrentSpeaker(null);
    }, 3000);
    
    return () => clearTimeout(timer);
  }
}, [meeting.transcripts]);


  // AUDIO ENCODING
  const encodeWAV = (samples: Float32Array, sampleRate: number): ArrayBuffer => {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
    return buffer;
  };

  
  const startRealRecording = async () => {
    try {
      // Ensure WebSocket is connected first
      if (wsRef.current?.readyState !== WebSocket.OPEN) {
        showAlert("Not connected to server. Please wait and try again.", "error");        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 },
      });
      streamRef.current = stream;

      const isFirefox = navigator.userAgent.includes("Firefox");

      const audioContext = new ((window as any).AudioContext || (window as any).webkitAudioContext)(
        isFirefox ? undefined : { sampleRate: 16000 }
      );

      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(16384, 1, 1);
      processorRef.current = processor;

      let bufferArray: Float32Array[] = [];
      let bufferSize = 0;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        bufferArray.push(new Float32Array(inputData));
        bufferSize += inputData.length;

        if (bufferSize >= 48000) {
          const combined = new Float32Array(bufferSize);
          let offset = 0;
          for (const buf of bufferArray) {
            combined.set(buf, offset);
            offset += buf.length;
          }

          const wav = encodeWAV(combined,isFirefox ? 48000 : 16000);
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(wav);
          }

          bufferArray = [];
          bufferSize = 0;
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
      setIsRecording(true);
    } catch (error) {
      console.error('Microphone access denied:', error);
      alert('Please allow microphone access: ' + (error as Error).message);
    }
  };


  const stopRealRecording = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    processorRef.current = null;
    audioContextRef.current = null;
    streamRef.current = null;
    setIsRecording(false);
  };

  const sendRejoinRequest = () => {
    if (rejoinCooldown) return;

    wsRef.current?.send(
      JSON.stringify({ action: 'rejoin_request' })
    );

    // UI changes
    setRejoinRequested(true);
    setRejoinCooldown(true);

    // ⏱️ 2-minute cooldown
    setTimeout(() => {
      setRejoinCooldown(false);
      setRejoinRequested(false);
    }, 5 * 1000); // 2 minutes
  };
 
  const getAvatarColor = (name?: string) => {
    if (!name || typeof name !== 'string') {
      return AVATAR_COLORS[0]; // fallback color
    }

    const index =
      name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) %
      AVATAR_COLORS.length;

    return AVATAR_COLORS[index];
  };


  const sendWsAction = (action: string, payload?: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action, ...payload }));
    }
  };

  const handleMuteParticipant = (participantId: string) => {
    sendWsAction('mute_user', { target_id: participantId });
    setShowParticipantMenu(null);
  };

  const handleKickParticipant = (participantId: string) => {
    if (confirm('Remove this participant?')) {
      sendWsAction('kick_user', { target_id: participantId });
      showAlert("Participant removed from meeting", "success");
      setShowParticipantMenu(null);
    }
  };

  const handleMuteAll = () => {
    if (confirm('Mute all participants?')) {
      sendWsAction('mute_all');
    }
  };

  const handleToggleMyMute = () => {
    sendWsAction('user_mute_toggle');
  };

  useEffect(() => {
  const handleSpacebar = (e: KeyboardEvent) => {
    // Only trigger on SPACE key and avoid typing in input fields
    if (e.code === 'Space' && e.target instanceof HTMLElement && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault(); // prevent scrolling
      handleToggleMyMute(); // call your existing toggle function
    }
  };

  window.addEventListener('keydown', handleSpacebar);

  return () => {
    window.removeEventListener('keydown', handleSpacebar);
  };
}, [handleToggleMyMute]);

  const handleLeaveMeeting = () => {
    stopRealRecording();
    isIntentionalClose.current = true;
    
    // Clear all timeouts
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (endMeetingTimeoutRef.current) {
      clearTimeout(endMeetingTimeoutRef.current);
      endMeetingTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
    }
    clearMeetingStorage(); 
    onEndMeeting({
      ...meeting,
      endTime: new Date(),
    });
  };


  const handleEndMeeting =  () => {
  stopRealRecording();
  isIntentionalClose.current = true;
  shouldClearStorageRef.current = true;
  
  if (currentUser.isHost && ownerUserId && licenseId) {
    sendMeetingEndHeartbeat(ownerUserId, licenseId).catch((err) =>
      console.error("❌ Meeting heartbeat failed silently:", err)
    );
  }
  if (wsRef.current?.readyState === WebSocket.OPEN) {
    setIsWaitingForSummary(true);
    wsRef.current.send(JSON.stringify({ action: 'end_meeting' }));

    endMeetingTimeoutRef.current = setTimeout(() => {
      setIsWaitingForSummary(false);

      if (wsRef.current) {
        wsRef.current.close();
      }

      clearMeetingStorage();

      onEndMeeting({
        ...meeting,
        endTime: new Date(),
      });
    }, 20000);

  } else {
    clearMeetingStorage();

    onEndMeeting({
      ...meeting,
      endTime: new Date(),
    });
  }
  refreshLicenseDashboard();
};

  const activeParticipants = meeting.participants.filter((p) => p.isConnected);
  const joinedParticipants = activeParticipants.filter((p) => p.status === 'joined');
  const waitingParticipants = activeParticipants.filter((p) => p.status === 'waiting');
const myParticipant = meeting.participants.find((p) => p.id === userIdRef.current);


  // BUSINESS LIMIT CARD
  if (limitReason) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md w-full">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock size={40} className="text-blue-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            Meeting Limit Reached
          </h2>

          <p className="text-gray-600 mb-6">
            {limitReason}
          </p>

          <button
            onClick={() => {
              clearMeetingStorage();
              onBackToLobby();
            }}
            className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-black rounded-xl transition-colors font-medium"
          >
            Return to Lobby
          </button>
        </div>
      </div>
    );
  }


  // ERROR STATE
  if (serverError) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md w-full">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <LogOut size={40} className="text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Connection Lost</h2>
          <p className="text-gray-600 mb-6">
            The meeting server was restarted or the meeting has ended.
          </p>
          <button
            onClick={() => {
              clearMeetingStorage();   // cleanup
              onBackToLobby();  
            }}
            className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-red rounded-xl transition-colors font-medium"
          >
            Return to Lobby
          </button>
        </div>
      </div>
    );
  }

  // KICKED (Popup card – same style as Waiting Room)
  if (isRemoved) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <div className="max-w-lg w-full animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white rounded-3xl shadow-2xl p-8 text-center">

            <Clock size={40} className="mx-auto text-orange-600 mb-4" />

            <h2 className="text-2xl font-bold mb-2">
              You were removed from the meeting
            </h2>

            <p className="text-gray-600 mb-6">
              You can request the host to let you back in.
            </p>

            <button
              onClick={sendRejoinRequest}
              disabled={rejoinCooldown}
              className={`
                w-full py-3 mb-3 rounded-xl transition-all
                !text-white
                ${rejoinRequested
                  ? '!bg-green-600'
                  : '!bg-blue-600 hover:!bg-blue-700'}
                ${rejoinCooldown ? 'opacity-70 cursor-not-allowed' : ''}
              `}
            >
              {rejoinRequested ? 'Request Sent' : 'Request to Rejoin'}
            </button>
            
            <button
              onClick={handleLeaveMeeting}
              className="w-full py-3 text-gray-500 hover:text-gray-700"
            >
              Go to Lobby
            </button>

          </div>
        </div>
      </div>
    );
  }

  // WAITING ROOM (Popup card – same size & style as Join card)
  if (isInWaitingRoom) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/40 backdrop-blur-sm">
        
        {/* Popup Card */}
        <div className="max-w-lg w-full animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10 border border-gray-100 text-center">

            {/* Loader */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 flex items-center justify-center">
              {/* Static ring */}
              <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
              {/* Spinning ring */}
              <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
              {/* Icon */}
              <Clock size={40} className="text-blue-600 z-10 animate-pulse" />
            </div>

            {/* Title */}
            <h2 className="text-gray-900 mb-3 text-2xl sm:text-3xl font-bold">
              Waiting for Host
            </h2>

            {/* Description */}
            <p className="text-gray-600 mb-6 text-sm sm:text-base">
              The host has been notified. You will be admitted shortly.
            </p>

            {/* Progress bar */}
            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-6">
              <div className="h-full w-1/3 bg-blue-500 animate-pulse rounded-full" />
            </div>

            {/* Leave Button */}
            <button
              onClick={handleLeaveMeeting}
              className="w-full py-3 sm:py-4 text-sm sm:text-base font-medium
                        text-red-500 hover:text-red-600
                        transition-colors"
            >
              Leave Waiting Room
            </button>

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex relative overflow-hidden">
      <style>{`
        .meeting-mobile-safe {
          padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 8px);
        }
        @media (max-width: 640px) {
          .meeting-alerts {
            top: auto !important;
            right: 12px !important;
            left: 12px !important;
            bottom: calc(env(safe-area-inset-bottom, 0px) + 12px) !important;
          }
        }
      `}</style>
      {/* Mobile Sidebar Overlay */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed lg:relative lg:translate-x-0 transition-transform duration-300 z-50 h-full w-[88vw] max-w-80 sm:w-80 bg-white border-r border-gray-200 flex flex-col ${
          showSidebar ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100 overflow-hidden" style={{borderTop: '3px solid #534AB7'}}>
          <div className="flex items-center justify-between gap-2 sm:gap-2.5 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 sm:w-7 sm:h-7 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Users className="text-indigo-600" size={13} />
              </div>
              <h3 className="text-gray-900 text-sm sm:text-base font-medium">Participants</h3>
            </div>
            <span className="inline-flex items-center bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full px-2.5 py-0.5 text-xs font-medium flex-shrink-0">
              {meeting.participants.length} joined
            </span>
          </div>

          <div className="mb-4 p-3 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg border border-blue-200">
            <p className="text-xs text-gray-600 mb-1">Meeting Code</p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-mono text-gray-900 tracking-wider">
                {meeting.code}
              </span>
              <button
                onClick={handleCopyCode}
                className="p-2 hover:bg-blue-100 rounded-lg transition-colors"
              >
                {codeCopied ? (
                  <Check size={18} className="text-green-600" />
                ) : (
                  <Copy size={18} className="text-blue-600" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-gray-600 bg-gray-50 rounded-xl py-3 px-4 text-sm">
            <div className="flex items-center gap-2">
              <Users size={18} />
              <span className="text-xs">{joinedParticipants.length} active</span>
            </div>
            {(myParticipant?.isHost || myParticipant?.isCoHost) && (
              <button
                onClick={handleMuteAll}
                className="text-red-600 hover:text-red-700 text-sm font-medium"
              >
                Mute All
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {/* Waiting Room List */}
          {(myParticipant?.isHost || myParticipant?.isCoHost) && waitingParticipants.length > 0 && (
            <div className="mb-6 bg-orange-50 rounded-xl p-3 border border-orange-100 shadow-sm animate-fadeIn">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-900">
                  Waiting Room ({waitingParticipants.length})
                </span>
                <button
                  onClick={() => sendWsAction('admit_all')}
                  className="text-xs text-gray-700 hover:text-black font-medium"
                >
                  Admit All
                </button>
              </div>
              <div className="space-y-2">
                {waitingParticipants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between bg-white p-2 rounded-lg border border-gray-100 shadow-sm"
                  >
                    <span className="text-sm font-medium text-gray-800 truncate pl-1">{p.name}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => sendWsAction('admit_user', { target_id: p.id })}
                        className="text-xs bg-green-100 text-green-700 font-medium px-2 py-1 rounded-md hover:bg-green-200 transition-colors"
                      >
                        Admit
                      </button>
                      <button
                        onClick={() => sendWsAction('kick_user', { target_id: p.id })}
                        className="text-xs text-gray-500 font-medium px-2 py-1 hover:text-red-600 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Joined Participants */}
          <div className="space-y-2 sm:space-y-3">
            {joinedParticipants.map((participant) => (
              <div key={participant.id} className="relative">
                <div className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-gray-50 rounded-lg sm:rounded-xl hover:bg-gray-100 transition-colors">
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br ${getAvatarColor(
                      participant.name
                    )} rounded-full flex items-center justify-center text-white flex-shrink-0 text-sm sm:text-base relative`}
                  >
                    {safeInitial(participant.name)}
                    {participant.isHost && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center">
                        <Crown size={12} className="text-yellow-900" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-900 text-xs truncate font-medium">
                        {participant.name}
                      </span>
                      {participant.isMuted && <MicOff size={14} className="text-red-500 flex-shrink-0" />}
                    </div>
                    {participant.isHost ? (
                      <div style={{fontSize:"0.65rem"}} className="text-blue-600 font-medium">Host</div>
                    ) : (
                      !participant.isHost &&
                      participant.isCoHost && (
                        <div className="text-xs text-purple-600 font-medium">Co-host</div>
                      )
                    )}
                  </div>

                  {(myParticipant?.isHost || myParticipant?.isCoHost) && !participant.isHost && (
                    <button
                      onClick={() =>
                        setShowParticipantMenu(showParticipantMenu === participant.id ? null : participant.id)
                      }
                      className="p-1.5 hover:bg-gray-200 rounded-lg"
                    >
                      <Menu size={16} />
                    </button>
                  )}
                </div>

                {showParticipantMenu === participant.id && (myParticipant?.isHost || myParticipant?.isCoHost) && (
                  <div className="absolute right-2 top-full mt-1 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-10 min-w-[180px]">
                    {myParticipant?.isHost && (
                      <button
                        onClick={() => {
                          if (participant.isCoHost) {
                            sendWsAction('remove_cohost', { target_id: participant.id });
                          } else {
                            sendWsAction('assign_cohost', { target_id: participant.id });
                          }
                          setShowParticipantMenu(null);
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-sm"
                      >
                        <Crown
                          size={16}
                          className={participant.isCoHost ? 'text-purple-600' : 'text-gray-600'}
                        />
                        {participant.isCoHost ? 'Remove Co-host' : 'Make Co-host'}
                      </button>
                    )}

                    {myParticipant?.isHost && (
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              `Are you sure you want to make ${participant.name} the Host? You will become a participant.`
                            )
                          ) {
                            sendWsAction('transfer_host', { target_id: participant.id });
                            setShowParticipantMenu(null);
                          }
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-sm text-blue-600"
                      >
                        <ArrowRightLeft size={16} />
                        Make Host
                      </button>
                    )}

                    <button
                      onClick={() => handleMuteParticipant(participant.id)}
                      className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-sm"
                    >
                      {participant.isMuted ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      {participant.isMuted ? 'Unmute' : 'Mute'}
                    </button>

                    <button
                      onClick={() => handleKickParticipant(participant.id)}
                      className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-sm text-red-600"
                    >
                      <UserX size={16} />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
          {/* Share Meeting Link Button - Fixed at Bottom */}
          <div className="p-4 border-t border-gray-200 bg-white">
          <button
            onClick={() => setShowSharePopup(true)}
            className="w-full py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all shadow-sm"
          >
            Share Meeting Link
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col bg-gray-50 overflow-hidden">
        <div className="fixed top-24 right-6 z-40">
        </div>
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex-shrink-0">
          <div className="flex items-start justify-between gap-3 sm:items-center sm:gap-4">
            <div className="flex items-start gap-2 sm:gap-4 min-w-0 flex-1">
              <button
                className="lg:hidden mt-0.5 p-2 hover:bg-gray-100 rounded-lg flex-shrink-0 relative"
                onClick={() => setShowSidebar(true)}
              >
                <Menu size={20} />
                {(myParticipant?.isHost || myParticipant?.isCoHost) && waitingParticipants.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
                )}
              </button>

              <div className="min-w-0 flex-1">
                <h2 className="text-gray-900 mb-1 text-sm sm:text-base font-medium truncate">
                  {meeting.title}
                </h2>
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm">
                  {isConnected ? (
                    <span className="text-green-600 flex items-center gap-1 font-medium">
                      <Circle size={8} className="fill-current animate-pulse" />
                      Connected
                    </span>
                  ) : (
                    <span className="text-red-600 flex items-center gap-1 font-medium">
                      <Circle size={8} className="fill-current" />
                      Reconnecting...
                    </span>
                  )}

                  {isRecording && (
                    <div className="flex items-center gap-1.5 text-red-600 font-medium">
                      <Circle size={10} className="fill-current animate-pulse" />
                      <span className="whitespace-nowrap">Recording {formatTime(duration)}</span>
                    </div>
                  )}

                  {myParticipant?.isHost && (
                    <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2 py-1 rounded-lg text-xs font-medium">
                      <Crown size={12} />
                      Host
                    </span>
                  )}

                  {!myParticipant?.isHost && myParticipant?.isCoHost && (
                    <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-700 px-2 py-1 rounded-lg text-xs font-medium">
                      <Crown size={12} />
                      Co-host
                    </span>
                  )}
                </div>
                <div className="mt-2 flex lg:hidden items-center gap-2 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-purple-50 px-3 py-2 w-fit max-w-full">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-gray-500">Code</p>
                    <p className="text-xs font-bold font-mono text-gray-900 tracking-[0.18em] sm:text-sm">{meeting.code}</p>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="p-2 hover:bg-blue-100 rounded-lg transition-colors flex-shrink-0"
                  >
                    {codeCopied ? (
                      <Check size={16} className="text-green-600" />
                    ) : (
                      <Copy size={16} className="text-blue-600" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop Code Badge */}
            <div className="hidden lg:flex items-center gap-2 bg-gradient-to-br from-blue-50 to-purple-50 px-4 py-2 rounded-xl border border-blue-200">
              <div className="text-right">
                <p className="text-xs text-gray-600">Code</p>
                <p className="text-sm font-bold font-mono text-gray-900 tracking-wider">{meeting.code}</p>
              </div>
              <button
                onClick={handleCopyCode}
                className="p-2 hover:bg-blue-100 rounded-lg transition-colors"
              >
                {codeCopied ? (
                  <Check size={18} className="text-green-600" />
                ) : (
                  <Copy size={18} className="text-blue-600" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Transcripts */}
         <MicLevelIndicator active={isRecording && !myParticipant?.isMuted} />
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8">
        {showSharePopup && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                <h2 className="text-xl font-bold mb-4 text-gray-900">Share Meeting Link</h2>
                
                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleCopyLink}
                    className="w-full px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium flex items-center justify-center gap-2"
                  >
                    <Copy size={18} />
                    Copy Link
                  </button>
                  
                  <button
                    onClick={handleWhatsAppShare}
                    className="w-full px-4 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors font-medium flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                    </svg>
                    Share via WhatsApp
                  </button>
                  
                  <button
                    onClick={handleEmailShare}
                    className="w-full px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Share via Email
                  </button>
                  
                  <button
                    onClick={() => setShowSharePopup(false)}
                    className="w-full px-4 py-3 mt-2 text-gray-600 hover:text-gray-800 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {isWaitingForSummary ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-md">
                <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  Generating AI Summary...
                </h3>
                <p className="text-gray-600">Processing transcripts with Phi-3 Mini</p>
              </div>
            </div>
          ) : meeting.transcripts.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Mic className="text-white" size={22} />
                </div>
                <h3 className="text-gray-900 mb-1 text-base font-medium">Ready to Transcribe</h3>
                <p className="text-gray-500 text-xs mb-4">
                  Click "Start Recording" to begin
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-3 sm:space-y-6">
              {meeting.transcripts.map((transcript) => (
                <div key={transcript.id} className="flex gap-2.5 sm:gap-4 animate-fadeIn items-start">
                  <div
                    className={`w-9 h-9 sm:w-12 sm:h-12 bg-gradient-to-br ${getAvatarColor(
                      transcript.participantName
                    )} rounded-full flex items-center justify-center text-white flex-shrink-0 text-sm sm:text-base font-semibold`}
                  >
                    {safeInitial(transcript.participantName)}
                  </div>
                  <div className="flex-1 min-w-0 bg-white rounded-xl p-3 sm:p-3.5 shadow-sm border border-gray-100">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-gray-900 text-xs font-bold break-words">
                        {transcript.participantName}
                      </span>
                      <span className="text-gray-400 text-xs">{transcript.timestamp}</span>
                    </div>
                      <p className="text-gray-700 text-sm leading-relaxed break-words whitespace-pre-wrap">{transcript.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="meeting-mobile-safe bg-white border-t border-gray-200 px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex-shrink-0">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <button
              onClick={handleToggleMyMute}
              className={`h-11 w-11 sm:w-10 sm:h-10 rounded-xl transition-all flex items-center justify-center flex-shrink-0 ${
                myParticipant?.isMuted
                  ? 'bg-red-500 shadow-lg shadow-red-500/30'
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              {myParticipant?.isMuted ? (
                <MicOff size={16} className="text-white" />
              ) : (
                <Mic size={16} className="text-gray-700" />
              )}
            </button>

            {!isRecording ? (
              <button
                onClick={startRealRecording}
                disabled={!isConnected || isWaitingForSummary}
                className="flex-1 sm:flex-none min-w-0 px-4 sm:px-5 py-3 sm:py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-xl transition-all text-sm font-medium disabled:opacity-50"
              >
                <span className="hidden sm:inline">Start Recording</span>
                <span className="sm:hidden">Start</span>
              </button>
            ) : (
              <button
                onClick={stopRealRecording}
                disabled={isWaitingForSummary}
                className="flex-1 sm:flex-none min-w-0 px-4 sm:px-5 py-3 sm:py-2.5 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-all text-sm font-medium disabled:opacity-50"
              >
                <span className="hidden sm:inline">Pause Recording</span>
                <span className="sm:hidden">Pause</span>
              </button>
            )}

            {myParticipant?.isHost ? (
              <button
                onClick={() => setConfirmPopup("end")}
                disabled={isWaitingForSummary}
                className="h-11 w-11 sm:w-10 sm:h-10 rounded-xl bg-red-500 hover:bg-red-600 transition-all shadow-lg shadow-red-500/30 disabled:opacity-50 flex items-center justify-center flex-shrink-0"
              >
                <Phone size={16} className="text-white transform rotate-[135deg]" />
              </button>
            ) : (
              <button
                onClick={() => setConfirmPopup("leave")}
                className="flex-1 sm:flex-none min-w-0 px-4 py-3 sm:py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm rounded-xl font-medium"
              >
                Leave
              </button>
            )}
          </div>

          {myParticipant?.isMuted && (
            <div className="text-center mt-3 text-red-600 text-sm font-medium">
              Microphone is muted
            </div>
          )}
        </div>
      </div>
      {/* 🪟 Floating Picture-in-Picture Controls */}
        <FloatingMeetingPiP
          isMuted={!!myParticipant?.isMuted}
          isRecording={isRecording}
          isHost={!!myParticipant?.isHost}
          onToggleMute={handleToggleMyMute}
          EndMeeting={handleEndMeeting}
          LeaveMeeting={handleLeaveMeeting}
          onToggleRecording={() => {
            if (isRecording) stopRealRecording();
            else startRealRecording();
          }}
          onLeave={() => {
            if (myParticipant?.isHost) {
              setConfirmPopup("end");
            } else {
              setConfirmPopup("leave");
            }
          }}
          autoOpenSignal={pipSignal}
          isVisible={isPiPVisible}
          
          // NEW PROPS for avatars
          currentUserName={currentUser.name}
          speakingParticipantName={currentSpeaker || undefined}
        />

            {/* Confirmation Popup */}
      {confirmPopup && (
        <MeetingConfirmPopup
          type={confirmPopup}
          onConfirm={() => {
            if (confirmPopup === "end") handleEndMeeting();
            else handleLeaveMeeting();
          }}
          onCancel={() => setConfirmPopup(null)}
        />
      )}
      {/* 🔔 Global Alert Container */}
      <div
        style={{
          position: "fixed",
          top: "1.5rem",
          right: "1.5rem",
          zIndex: 99999,
        }}
        className="meeting-alerts flex flex-col gap-3"
      >
        {alerts.map((alert) => (
          <AlertPopup
            key={alert.id}
            message={alert.message}
            type={alert.type}
            duration={3000}
            onClose={() =>
              setAlerts((prev) => prev.filter((a) => a.id !== alert.id))
            }
          />
        ))}
      </div>
      
    </div>
  );
}
