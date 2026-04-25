import { useEffect, useRef, useState } from 'react';

interface Message {
  type: string;
  user?: string;
  text?: string;
  time?: number;
  users?: any[];
  content?: string;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  sendAudio: (audioBlob: Blob) => void;
  endMeeting: () => void;
  transcripts: Message[];
  users: any[];
  summary: string | null;
}

// ✅ Get backend URL from environment variable
const getBackendUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  // Convert HTTP/HTTPS to WS/WSS
  return apiUrl.replace('https://', 'wss://').replace('http://', 'ws://');
};

export const useWebSocket = (userName: string, userId: number): UseWebSocketReturn => {
  const [isConnected, setIsConnected] = useState(false);
  const [transcripts, setTranscripts] = useState<Message[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!userName) return;

    // ✅ Connect using environment variable
    const wsBaseUrl = getBackendUrl();
    const wsUrl = `${wsBaseUrl}/ws/${userId}/${encodeURIComponent(userName)}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('✅ Connected to backend');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'transcript') {
        setTranscripts(prev => [...prev, data]);
      } else if (data.type === 'user_list') {
        setUsers(data.users);
      } else if (data.type === 'summary') {
        setSummary(data.content);
      }
    };

    ws.onclose = () => {
      console.log('❌ Disconnected from backend');
      setIsConnected(false);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current = ws;

    return () => {
      ws.close();
    };
  }, [userName, userId]);

  const sendAudio = (audioBlob: Blob) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(audioBlob);
    }
  };

  const endMeeting = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'end_meeting' }));
    }
  };

  return {
    isConnected,
    sendAudio,
    endMeeting,
    transcripts,
    users,
    summary
  };
};
