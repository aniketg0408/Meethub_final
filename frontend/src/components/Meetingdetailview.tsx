/// <reference types="vite/client" />
import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  FileText,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  AlertCircle,
  CheckSquare,
  ListChecks,
  MessageSquare,
  Play,
  Pause,
  UserCheck,
  X,
  Mic,
  Trash2,
  MoreVertical,
} from 'lucide-react';
import jsPDF from 'jspdf';
import {AuthLoadingSpinner} from './shared/AuthLoadingSpinner';
import { MeetingConfirmPopup } from './MeetingConfirmPopup'; // adjust path

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface Participant {
  id: string;
  name: string;
  email: string;
}

interface KeyPoint {
  id: string;
  point_text: string;
}

interface Todo {
  id: string;
  task_text: string;
  is_completed: boolean;
}

interface Transcription {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  text: string;
  timestamp: string;
}

interface Recording {
  id: string;
  file_url: string;
  public_id: string;
  file_size_bytes: number;
}

interface MeetingDetail {
  meeting_id: string;
  meeting_code: string;
  title: string;
  summary: string;
  key_points: KeyPoint[];
  todos: Todo[];
  transcriptions: Transcription[];
  created_at: string;
  ended_at: string | null;
  participants?: Participant[];
  host_name?: string;
  host_email?: string;
  recording?: Recording | null;
}

interface MeetingDetailViewProps {
  meetingId: string;
  onBack: () => void;
  token: string;
}

interface ExportOptions {
  summary: boolean;
  keyPoints: boolean;
  actionItems: boolean;
  transcript: boolean;
  meetingInfo: boolean;
  participants: boolean;
}

// ─── Helper: draw avatar circle in PDF ───────────────────────────────────────

function drawAvatarCircle(
  pdf: jsPDF,
  cx: number,
  cy: number,
  r: number,
  letter: string,
  bgColor: [number, number, number],
  fontSize = 7.5
) {
  pdf.setFillColor(...bgColor);
  pdf.circle(cx, cy, r, 'F');
  pdf.setFontSize(fontSize);
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.text(letter.toUpperCase(), cx, cy, { align: 'center', baseline: 'middle' });
}

// ─── AudioPlayer — extracted OUTSIDE parent so it never re-mounts on re-render ──

interface AudioPlayerProps {
  url: string;
  fileSizeBytes: number;
  meetingId: string;
  onDeleted: () => void;
}

function AudioPlayer({ url, fileSizeBytes, meetingId, onDeleted }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDownloadConfirm, setShowDownloadConfirm] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  const speeds = [0.5, 1, 1.5, 2];

  useEffect(() => {
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onloadedmetadata = () => { setDuration(audio.duration); setAudioError(null); };
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
    audio.onended = () => setIsPlaying(false);
    audio.onwaiting = () => setIsLoading(true);
    audio.oncanplay = () => setIsLoading(false);
    audio.onerror = () => { setAudioError('Failed to load audio.'); setIsPlaying(false); setIsLoading(false); };
    return () => { audio.pause(); audio.src = ''; };
  }, [url]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || audioError) return;
    if (isPlaying) { audio.pause(); setIsPlaying(false); }
    else { audio.play().catch(() => { setAudioError('Playback failed.'); setIsPlaying(false); }); setIsPlaying(true); }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const val = Number(e.target.value);
    audio.currentTime = val;
    setCurrentTime(val);
  };

  const handleSpeedChange = (speed: number) => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = speed;
    setPlaybackSpeed(speed);
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `meeting_recording_${meetingId}.ogg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      alert('Download failed. Please try again.');
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      const response = await fetch(`${apiUrl}/api/recording/${meetingId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Delete failed');
      }
      setShowDeleteConfirm(false);
      onDeleted();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete recording');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatAudioTime = (sec: number) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const fileSizeMB = (fileSizeBytes / (1024 * 1024)).toFixed(2);
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <>
      {showDeleteConfirm && (
        <MeetingConfirmPopup
          type="delete_recording"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      {showDownloadConfirm && (
        <MeetingConfirmPopup
          type="download_recording"
          onConfirm={() => { setShowDownloadConfirm(false); handleDownload(); }}
          onCancel={() => setShowDownloadConfirm(false)}
        />
      )}

      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-4 sm:p-6 text-white">

        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-4">

          {/* Left — mic + title */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm sm:text-base">Meeting Recording</h3>
              <p className="text-blue-200 text-xs">{fileSizeMB} MB</p>
            </div>
          </div>

          {/* Right — 3-dot menu */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(prev => !prev)}
              className="p-2 bg-white/20 hover:bg-white/30 rounded-xl transition-all flex items-center justify-center"
              aria-label="More options"
            >
              <MoreVertical className="w-5 h-5 text-white" />
            </button>

            {showMenu && (
              <>
                {/* Backdrop to close on outside click */}
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                {/* Dropdown */}
                <div className="absolute right-0 top-11 z-20 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden w-44">
                  <button
                    onClick={() => { setShowMenu(false); setShowDownloadConfirm(true); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                  >
                    <Download className="w-4 h-4 flex-shrink-0" />
                    Download
                  </button>

                  <div className="h-px bg-gray-100 mx-3" />

                  <button
                    onClick={() => { setShowMenu(false); setShowDeleteConfirm(true); }}
                    disabled={isDeleting}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    {isDeleting
                      ? <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
                      : <Trash2 className="w-4 h-4 flex-shrink-0" />
                    }
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Error */}
        {audioError ? (
          <div className="flex items-center gap-2 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3 mb-3">
            <AlertCircle className="w-4 h-4 text-red-200 flex-shrink-0" />
            <p className="text-red-100 text-xs">{audioError}</p>
          </div>
        ) : (
          <>
            {/* Progress bar */}
            <div className="mb-4">
              <style>{`
                .audio-range { -webkit-appearance: none; appearance: none; width: 100%; height: 4px; border-radius: 9999px; cursor: pointer; outline: none; }
                .audio-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 14px; height: 14px; border-radius: 50%; background: white; cursor: pointer; box-shadow: 0 1px 4px rgba(0,0,0,0.3); }
                .audio-range::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: white; cursor: pointer; border: none; box-shadow: 0 1px 4px rgba(0,0,0,0.3); }
              `}</style>
              <input
                type="range" min={0} max={duration || 0} value={currentTime} step={0.1}
                onChange={handleSeek} className="audio-range"
                style={{ background: `linear-gradient(to right, white ${progress}%, rgba(255,255,255,0.25) ${progress}%)` }}
              />
              <div className="flex justify-between text-xs text-blue-200 mt-1.5">
                <span>{formatAudioTime(currentTime)}</span>
                <span>{formatAudioTime(duration)}</span>
              </div>
            </div>

            {/* Play + Speed */}
            <div className="flex items-center justify-between">
              <button
                onClick={togglePlay}
                className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full flex items-center justify-center hover:bg-blue-50 active:scale-95 transition-all shadow-lg"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isLoading
                  ? <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  : isPlaying
                  ? <Pause className="w-5 h-5 text-blue-600" />
                  : <Play className="w-5 h-5 text-blue-600 ml-0.5" />
                }
              </button>
              <div className="flex items-center gap-1.5">
                {speeds.map(speed => (
                  <button key={speed} onClick={() => handleSpeedChange(speed)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      playbackSpeed === speed
                        ? 'bg-white text-blue-600 shadow'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}>
                    {speed}x
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ─── Export Modal ─────────────────────────────────────────────────────────────

function ExportModal({
  onClose,
  onExport,
  isExporting,
  detail,
}: {
  onClose: () => void;
  onExport: (opts: ExportOptions) => void;
  isExporting: boolean;
  detail: MeetingDetail;
}) {
  const [opts, setOpts] = useState<ExportOptions>({
    summary: true,
    keyPoints: true,
    actionItems: true,
    transcript: false,
    meetingInfo: true,
    participants: true,
  });

  const toggle = (key: keyof ExportOptions) =>
    setOpts(prev => ({ ...prev, [key]: !prev[key] }));

  const sections = [
    { key: 'meetingInfo' as const, label: 'Meeting Info', desc: 'Date, duration, host', icon: Calendar, color: 'blue', available: true },
    { key: 'summary' as const, label: 'Summary', desc: 'AI-generated overview', icon: FileText, color: 'blue', available: !!detail.summary },
    { key: 'keyPoints' as const, label: 'Key Points', desc: `${detail.key_points?.length || 0} highlights`, icon: ListChecks, color: 'purple', available: (detail.key_points?.length || 0) > 0 },
    { key: 'actionItems' as const, label: 'Action Items', desc: `${detail.todos?.length || 0} tasks`, icon: CheckSquare, color: 'orange', available: (detail.todos?.length || 0) > 0 },
    { key: 'participants' as const, label: 'Participants', desc: `${(detail.participants?.length || 0) + (detail.host_name ? 1 : 0)} attendees`, icon: Users, color: 'indigo', available: !!(detail.participants?.length || detail.host_name) },
    { key: 'transcript' as const, label: 'Full Transcript', desc: `${detail.transcriptions?.length || 0} messages — may be long`, icon: MessageSquare, color: 'green', available: (detail.transcriptions?.length || 0) > 0 },
  ];

  const anySelected = Object.values(opts).some(Boolean);

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    green: 'bg-green-100 text-green-600',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-gray-100">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Export Meeting Report</h3>
            <p className="text-xs text-gray-500 mt-0.5">Choose what to include in the PDF</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4 space-y-2 bg-neutral-50">
          {sections.map(({ key, label, desc, icon: Icon, color, available }) => {
            const checked = opts[key] && available;
            const disabled = !available;
            return (
              <button
                key={key}
                onClick={() => !disabled && toggle(key)}
                disabled={disabled}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${
                  disabled
                    ? 'opacity-40 cursor-not-allowed border-gray-100 bg-gray-50'
                    : checked
                    ? 'border-blue-200 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className={`p-1.5 rounded-lg flex-shrink-0 ${colorMap[color]}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${checked ? 'text-gray-900' : 'text-gray-700'}`}>{label}</p>
                  <p className="text-xs text-gray-400 truncate">{disabled ? 'Not available' : desc}</p>
                </div>
                <div className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${checked ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                  {checked && (
                    <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
            Cancel
          </button>
          <button
            onClick={() => onExport(opts)}
            disabled={!anySelected || isExporting}
            className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isExporting ? <><Loader2 className="w-12 h-4 animate-spin" />Generating...</> : <><Download className="w-4 h-4" />Export PDF</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function MeetingDetailView({ meetingId, onBack, token }: MeetingDetailViewProps) {
  const [meetingDetail, setMeetingDetail] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [updatingTodo, setUpdatingTodo] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'actions'>('summary');

  const apiUrl = import.meta.env.VITE_API_URL || 'https://unfaulty-unaesthetically-emilia.ngrok-free.dev';

  useEffect(() => { fetchMeetingDetail(); }, [meetingId]);

  const fetchMeetingDetail = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${apiUrl}/api/meetings/${meetingId}/complete`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
      });
      if (!response.ok) throw new Error(`Failed to fetch meeting details. Status: ${response.status}`);
      const data = await response.json();
      setMeetingDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meeting details');
    } finally {
      setLoading(false);
    }
  };

  const toggleTodo = async (todoId: string) => {
    if (!meetingDetail) return;
    try {
      setUpdatingTodo(todoId);
      const response = await fetch(`${apiUrl}/api/meetings/todos/${todoId}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
      });
      if (!response.ok) throw new Error('Failed to update todo');
      const updatedTodo = await response.json();
      setMeetingDetail(prev =>
        prev
          ? { ...prev, todos: prev.todos.map(t => (t.id === todoId ? { ...t, is_completed: updatedTodo.is_completed } : t)) }
          : prev
      );
    } catch {
      alert('Failed to update todo. Please try again.');
    } finally {
      setUpdatingTodo(null);
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });

  const formatTime = (dateString: string) =>
    new Date(dateString).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const calculateDuration = (start: string, end: string | null) => {
    if (!end) return 'Ongoing';
    const diffMinutes = Math.floor((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60));
    if (diffMinutes < 60) return `${diffMinutes} minutes`;
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours} hour${hours > 1 ? 's' : ''}`;
  };

  const handleCopyCode = () => {
    if (meetingDetail) {
      navigator.clipboard.writeText(meetingDetail.meeting_code);
      alert('Meeting code copied!');
    }
  };

  // ── PDF Export ──────────────────────────────────────────────────────────────

  const handleExportPDF = async (opts: ExportOptions) => {
    if (!meetingDetail) return;
    setIsExporting(true);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const W = pdf.internal.pageSize.getWidth();
      const H = pdf.internal.pageSize.getHeight();
      const ml = 20;
      const mr = 20;
      const contentW = W - ml - mr;
      let y = 0;

      const COLORS = {
        brand:   [37, 99, 235]   as [number, number, number],
        heading: [15, 23, 42]    as [number, number, number],
        body:    [51, 65, 85]    as [number, number, number],
        muted:   [100, 116, 139] as [number, number, number],
        border:  [226, 232, 240] as [number, number, number],
        bg:      [248, 250, 252] as [number, number, number],
        success: [22, 163, 74]   as [number, number, number],
        pending: [234, 179, 8]   as [number, number, number],
      };

      const guard = (need: number) => {
        if (y + need > H - 18) { pdf.addPage(); drawPageFrame(); }
      };

      const drawPageFrame = () => {
        pdf.setFillColor(...COLORS.brand);
        pdf.rect(0, 0, W, 4, 'F');
        pdf.setFontSize(7);
        pdf.setTextColor(...COLORS.muted);
        pdf.text(
          `${meetingDetail.title}  ·  #${meetingDetail.meeting_code}  ·  Generated ${new Date().toLocaleDateString()}`,
          W / 2, H - 8, { align: 'center' }
        );
        pdf.setDrawColor(...COLORS.border);
        pdf.setLineWidth(0.3);
        pdf.line(ml, H - 12, W - mr, H - 12);
        y = 18;
      };

      drawPageFrame();

      pdf.setFontSize(22);
      pdf.setTextColor(...COLORS.heading);
      pdf.setFont('helvetica', 'bold');
      const titleLines = pdf.splitTextToSize(meetingDetail.title, contentW);
      pdf.text(titleLines, ml, y);
      y += titleLines.length * 9 + 2;

      pdf.setFillColor(...COLORS.brand);
      pdf.roundedRect(ml, y, 38, 6, 1.5, 1.5, 'F');
      pdf.setFontSize(7.5);
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Meeting  #${meetingDetail.meeting_code}`, ml + 4, y + 4);
      y += 10;

      const isCompleted = !!meetingDetail.ended_at;
      pdf.setFillColor(...(isCompleted ? COLORS.success : COLORS.pending));
      pdf.roundedRect(ml, y, isCompleted ? 24 : 22, 5.5, 1.5, 1.5, 'F');
      pdf.setFontSize(7);
      pdf.setTextColor(255, 255, 255);
      pdf.text(isCompleted ? 'Completed' : 'Ongoing', ml + 3, y + 3.7);
      y += 12;

      pdf.setDrawColor(...COLORS.border);
      pdf.setLineWidth(0.4);
      pdf.line(ml, y, W - mr, y);
      y += 10;

      if (opts.meetingInfo) {
        pdf.setFontSize(11);
        pdf.setTextColor(...COLORS.heading);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Meeting Information', ml, y);
        y += 7;

        const infoRows = [
          ['Date', new Date(meetingDetail.created_at).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })],
          ['Started', new Date(meetingDetail.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })],
          ...(meetingDetail.ended_at ? [['Ended', new Date(meetingDetail.ended_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })]] : []),
          ['Duration', calculateDuration(meetingDetail.created_at, meetingDetail.ended_at)],
          ...(meetingDetail.host_name ? [['Host', `${meetingDetail.host_name}  (${meetingDetail.host_email || ''})`]] : []),
        ];

        pdf.setFillColor(...COLORS.bg);
        pdf.roundedRect(ml, y, contentW, infoRows.length * 7 + 6, 2, 2, 'F');
        y += 5;

        infoRows.forEach(([label, value]) => {
          pdf.setFontSize(8.5);
          pdf.setTextColor(...COLORS.muted);
          pdf.setFont('helvetica', 'normal');
          pdf.text(label + ':', ml + 4, y);
          pdf.setTextColor(...COLORS.body);
          pdf.setFont('helvetica', 'bold');
          pdf.text(value, ml + 30, y);
          y += 7;
        });
        y += 6;
      }

      if (opts.summary && meetingDetail.summary) {
        guard(30);
        pdf.setFontSize(11);
        pdf.setTextColor(...COLORS.heading);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Summary', ml, y);
        y += 5;
        const summaryLines = pdf.splitTextToSize(meetingDetail.summary, contentW - 8);
        const blockH = summaryLines.length * 5.5 + 8;
        guard(blockH);
        pdf.setFillColor(239, 246, 255);
        pdf.roundedRect(ml, y, contentW, blockH, 2, 2, 'F');
        pdf.setFillColor(...COLORS.brand);
        pdf.rect(ml, y, 2.5, blockH, 'F');
        y += 6;
        pdf.setFontSize(9);
        pdf.setTextColor(...COLORS.body);
        pdf.setFont('helvetica', 'normal');
        summaryLines.forEach((line: string) => { guard(6); pdf.text(line, ml + 6, y); y += 5.5; });
        y += 8;
      }

      if (opts.keyPoints && meetingDetail.key_points?.length) {
        guard(20);
        pdf.setFontSize(11);
        pdf.setTextColor(...COLORS.heading);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Key Points', ml, y);
        y += 7;

        meetingDetail.key_points.forEach((kp, i) => {
          const lines = pdf.splitTextToSize(kp.point_text, contentW - 18);
          const rowH = Math.max(lines.length * 5.5 + 8, 14);
          guard(rowH);
          pdf.setFillColor(...COLORS.bg);
          pdf.roundedRect(ml, y, contentW, rowH, 2, 2, 'F');
          drawAvatarCircle(pdf, ml + 7, y + rowH / 2, 4, String(i + 1), COLORS.brand, 7.5);
          pdf.setFontSize(9);
          pdf.setTextColor(...COLORS.body);
          pdf.setFont('helvetica', 'normal');
          const kpTextCY = lines.length === 1 ? y + rowH / 2 : y + 7;
          const kpBaseline = lines.length === 1 ? 'middle' : 'alphabetic';
          let ly = kpTextCY;
          lines.forEach((line: string) => { pdf.text(line, ml + 15, ly, { baseline: kpBaseline as any }); ly += 5.5; });
          y += rowH + 3;
        });
        y += 4;
      }

      if (opts.actionItems && meetingDetail.todos?.length) {
        guard(20);
        const done = meetingDetail.todos.filter(t => t.is_completed).length;
        pdf.setFontSize(11);
        pdf.setTextColor(...COLORS.heading);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Action Items', ml, y);
        pdf.setFontSize(8);
        pdf.setTextColor(...COLORS.muted);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`${done} / ${meetingDetail.todos.length} completed`, W - mr, y, { align: 'right' });
        y += 4;

        const barW = contentW;
        pdf.setFillColor(...COLORS.border);
        pdf.roundedRect(ml, y, barW, 3, 1.5, 1.5, 'F');
        if (meetingDetail.todos.length > 0) {
          pdf.setFillColor(...COLORS.success);
          pdf.roundedRect(ml, y, barW * (done / meetingDetail.todos.length), 3, 1.5, 1.5, 'F');
        }
        y += 8;

        meetingDetail.todos.forEach(todo => {
          const lines = pdf.splitTextToSize(todo.task_text, contentW - 16);
          const rowH = Math.max(lines.length * 5.5 + 8, 14);
          guard(rowH);
          pdf.setFillColor(...(todo.is_completed ? [240, 253, 244] as [number, number, number] : COLORS.bg));
          pdf.roundedRect(ml, y, contentW, rowH, 2, 2, 'F');

          const cbSize = 7;
          const cbX = ml + 4;
          const cbY = y + rowH / 2 - cbSize / 2;
          if (todo.is_completed) {
            pdf.setFillColor(...COLORS.success);
            pdf.roundedRect(cbX, cbY, cbSize, cbSize, 1, 1, 'F');
            pdf.setDrawColor(255, 255, 255);
            pdf.setLineWidth(1.1);
            pdf.line(cbX + 1.4, cbY + 3.6, cbX + 2.9, cbY + 5.2);
            pdf.line(cbX + 2.9, cbY + 5.2, cbX + 5.6, cbY + 1.8);
          } else {
            pdf.setDrawColor(...COLORS.border);
            pdf.setLineWidth(0.5);
            pdf.roundedRect(cbX, cbY, cbSize, cbSize, 1, 1, 'S');
          }

          pdf.setFontSize(9);
          pdf.setTextColor(...(todo.is_completed ? COLORS.muted : COLORS.body));
          pdf.setFont('helvetica', todo.is_completed ? 'normal' : 'bold');
          const todoTextCY = lines.length === 1 ? y + rowH / 2 : y + 7;
          const todoBaseline = lines.length === 1 ? 'middle' : 'alphabetic';
          let ly = todoTextCY;
          lines.forEach((line: string) => { pdf.text(line, ml + 15, ly, { baseline: todoBaseline as any }); ly += 5.5; });
          y += rowH + 3;
        });
        y += 4;
      }

      if (opts.participants && (meetingDetail.host_name || meetingDetail.participants?.length)) {
        guard(20);
        pdf.setFontSize(11);
        pdf.setTextColor(...COLORS.heading);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Participants', ml, y);
        y += 7;

        const allPeople = [
          ...(meetingDetail.host_name ? [{ name: meetingDetail.host_name, email: meetingDetail.host_email || '', role: 'Host' }] : []),
          ...(meetingDetail.participants || []).map(p => ({ name: p.name, email: p.email, role: 'Attendee' })),
        ];

        allPeople.forEach(person => {
          const rowH = 14;
          guard(rowH);
          pdf.setFillColor(...(person.role === 'Host' ? [239, 246, 255] as [number, number, number] : COLORS.bg));
          pdf.roundedRect(ml, y, contentW, rowH, 2, 2, 'F');
          const avatarColor: [number, number, number] = person.role === 'Host' ? COLORS.brand : [100, 116, 139];
          drawAvatarCircle(pdf, ml + 7, y + rowH / 2, 4, person.name.charAt(0), avatarColor, 7.5);
          pdf.setFontSize(9);
          pdf.setTextColor(...COLORS.body);
          pdf.setFont('helvetica', 'bold');
          pdf.text(person.name, ml + 15, y + rowH * 0.35, { baseline: 'middle' });
          pdf.setFontSize(7.5);
          pdf.setTextColor(...COLORS.muted);
          pdf.setFont('helvetica', 'normal');
          const emailStr = pdf.splitTextToSize(person.email, contentW - 35)[0];
          pdf.text(emailStr, ml + 15, y + rowH * 0.68, { baseline: 'middle' });
          pdf.setFontSize(7.5);
          pdf.setTextColor(...(person.role === 'Host' ? COLORS.brand : COLORS.muted));
          pdf.setFont('helvetica', 'bold');
          pdf.text(person.role, W - mr - 3, y + rowH / 2, { align: 'right', baseline: 'middle' });
          y += rowH + 3;
        });
        y += 4;
      }

      if (opts.transcript && meetingDetail.transcriptions?.length) {
        guard(20);
        pdf.setFontSize(11);
        pdf.setTextColor(...COLORS.heading);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Meeting Transcript', ml, y);
        pdf.setFontSize(8);
        pdf.setTextColor(...COLORS.muted);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`${meetingDetail.transcriptions.length} messages`, W - mr, y, { align: 'right' });
        y += 7;

        meetingDetail.transcriptions.forEach(t => {
          const msgLines = pdf.splitTextToSize(t.text, contentW - 18);
          const rowH = Math.max(msgLines.length * 5 + 12, 16);
          guard(rowH);
          pdf.setFillColor(...COLORS.bg);
          pdf.roundedRect(ml, y, contentW, rowH, 2, 2, 'F');
          drawAvatarCircle(pdf, ml + 7, y + 8, 4.5, t.user_name.charAt(0), COLORS.brand, 7.5);
          pdf.setFontSize(9);
          pdf.setTextColor(...COLORS.heading);
          pdf.setFont('helvetica', 'bold');
          pdf.text(t.user_name, ml + 15, y + 8, { baseline: 'middle' });
          pdf.setFontSize(7.5);
          pdf.setTextColor(...COLORS.muted);
          pdf.setFont('helvetica', 'normal');
          pdf.text(formatTime(t.timestamp), W - mr - 2, y + 8, { align: 'right', baseline: 'middle' });
          pdf.setFontSize(8.5);
          pdf.setTextColor(...COLORS.body);
          let ly = y + 14;
          msgLines.forEach((line: string) => { pdf.text(line, ml + 15, ly); ly += 5; });
          y += rowH + 4;
        });
      }

      pdf.save(`${meetingDetail.title.replace(/[^a-z0-9]/gi, '_')}_${meetingDetail.meeting_code}.pdf`);
      setShowExportModal(false);
    } catch {
      alert('Failed to export PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // ── Loading / Error states ─────────────────────────────────────────────────

  if (loading) return <AuthLoadingSpinner />;

  if (error || !meetingDetail) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-6 sm:p-8 text-center">
          <AlertCircle className="w-12 h-12 sm:w-16 sm:h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Error Loading Meeting</h2>
          <p className="text-gray-600 mb-4 text-sm sm:text-base">{error || 'Meeting details not found'}</p>
          <p className="text-gray-500 text-sm mb-6">Meeting ID: {meetingId}</p>
          <button onClick={onBack} className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const completedTodos = meetingDetail.todos.filter(t => t.is_completed).length;
  const totalTodos = meetingDetail.todos.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <style>{`
        .transcript-scroll::-webkit-scrollbar { width: 6px; }
        .transcript-scroll::-webkit-scrollbar-track { background: transparent; }
        .transcript-scroll::-webkit-scrollbar-thumb { background-color: rgba(156,163,175,0.5); border-radius: 3px; }
        .transcript-scroll::-webkit-scrollbar-thumb:hover { background-color: rgba(156,163,175,0.8); }
      `}</style>

      {showExportModal && (
        <ExportModal
          onClose={() => setShowExportModal(false)}
          onExport={handleExportPDF}
          isExporting={isExporting}
          detail={meetingDetail}
        />
      )}

      {/* Sticky Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <button onClick={onBack} className="flex items-center gap-1 sm:gap-2 text-gray-600 hover:text-gray-900 transition-colors group min-w-0">
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 group-hover:-translate-x-1 transition-transform" />
              <span className="font-medium text-sm sm:text-base truncate">Back</span>
            </button>
            <div className="flex items-center gap-2">
              <button onClick={handleCopyCode} className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                <Copy className="w-4 h-4" />
                <span className="hidden sm:inline text-sm">Copy Code</span>
              </button>
              <button
                onClick={() => setShowExportModal(true)}
                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Export PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Meeting Header Card */}
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 mb-4 sm:mb-8 border border-gray-200">
          <div className="flex flex-col gap-4">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs sm:text-sm font-semibold">
                  Meeting #{meetingDetail.meeting_code}
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${meetingDetail.ended_at ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  {meetingDetail.ended_at ? 'Completed' : 'Ongoing'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-4">{meetingDetail.title}</h1>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <div><p className="text-xs text-gray-500">Date</p><p className="font-medium text-sm sm:text-base">{new Date(meetingDetail.created_at).toLocaleDateString()}</p></div>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <div><p className="text-xs text-gray-500">Duration</p><p className="font-medium text-sm sm:text-base">{calculateDuration(meetingDetail.created_at, meetingDetail.ended_at)}</p></div>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <div><p className="text-xs text-gray-500">Participants</p><p className="font-medium text-sm sm:text-base">{meetingDetail.participants?.length || 1}</p></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recording Player - Now Prominently Displayed if Available */}
        {meetingDetail.recording && (
          <div className="mb-4 sm:mb-8">
            <AudioPlayer
              url={meetingDetail.recording.file_url}
              fileSizeBytes={meetingDetail.recording.file_size_bytes}
              meetingId={meetingDetail.meeting_id}
              onDeleted={() =>
                setMeetingDetail(prev =>
                  prev ? { ...prev, recording: null } : prev
                )
              }
            />
          </div>
        )}

        {/* Tab Bar */}
        <div className="bg-white rounded-xl shadow-sm p-1.5 sm:p-2 mb-4 sm:mb-6 border border-gray-200 overflow-x-auto">
          <div className="flex space-x-1 min-w-max sm:min-w-0">
            {[
              { key: 'summary', label: 'Summary', icon: FileText },
              { key: 'transcript', label: 'Transcript', icon: MessageSquare, badge: meetingDetail.transcriptions?.length },
              { key: 'actions', label: 'Action Items', icon: CheckSquare, badge: totalTodos > 0 ? `${completedTodos}/${totalTodos}` : undefined },
            ].map(({ key, label, icon: Icon, badge }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key as any)}
                className={`flex-1 sm:flex-auto px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg font-medium transition-all text-sm whitespace-nowrap ${
                  activeTab === key 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <Icon className="w-4 h-4" />
                  <span className="hidden xs:inline sm:inline">{label}</span>
                  {badge !== undefined && (
                    <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                      activeTab === key ? 'bg-white/20' : 'bg-gray-100 text-gray-600'
                    }`}>{badge}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {activeTab === 'summary' && (
              <>
                {/* Summary Section */}
                {meetingDetail.summary && (
                  <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                        <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                      </div>
                      <div>
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900">Meeting Summary</h2>
                        <p className="text-xs sm:text-sm text-gray-500">AI-generated summary</p>
                      </div>
                    </div>
                    <div className="bg-blue-50 rounded-xl p-4 sm:p-5">
                      <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-sm sm:text-base">
                        {meetingDetail.summary}
                      </p>
                    </div>
                  </div>
                )}

                {/* Key Points Section */}
                <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200">
                  <div className="flex items-center justify-between mb-4 sm:mb-6 flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 rounded-lg flex-shrink-0">
                        <ListChecks className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
                      </div>
                      <div>
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900">Key Points</h2>
                        <p className="text-xs sm:text-sm text-gray-500">Main discussion highlights</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs sm:text-sm font-semibold">
                      {meetingDetail.key_points?.length || 0} points
                    </span>
                  </div>
                  
                  {meetingDetail.key_points && meetingDetail.key_points.length > 0 ? (
                    <div className="space-y-3 sm:space-y-4">
                      {meetingDetail.key_points.map((kp, index) => (
                        <div key={kp.id} className="flex gap-3 sm:gap-4 p-3 sm:p-4 bg-gradient-to-r from-purple-50 to-white rounded-xl border border-purple-100 hover:shadow-sm transition-shadow">
                          <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-purple-600 to-purple-800 text-white flex items-center justify-center text-xs sm:text-sm font-bold">
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-gray-700 leading-relaxed text-sm sm:text-base">{kp.point_text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-20">
                      <ListChecks className="w-10 h-10 sm:w-12 sm:h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 text-sm sm:text-base">No key points available</p>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'transcript' && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-col overflow-hidden" style={{ maxHeight: 'calc(121dvh)' }}>
                <div className="flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-6 pb-4 flex-wrap gap-2 flex-shrink-0 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg flex-shrink-0">
                      <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
                    </div>
                    <div >
                      <br />
                      <h2 className="text-lg sm:text-xl font-bold text-gray-900">Meeting Transcript</h2>
                      <p className="text-xs sm:text-sm text-gray-500">Complete conversation log</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs sm:text-sm font-semibold">
                    {meetingDetail.transcriptions?.length || 0} messages
                  </span>
                </div>
                
                {meetingDetail.transcriptions && meetingDetail.transcriptions.length > 0 ? (
                  <div className="transcript-scroll flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-3 sm:space-y-4">
                    {meetingDetail.transcriptions.map((transcript, index) => (
                      <div key={transcript.id} className="rounded-xl border border-gray-200 hover:border-blue-200 transition-all">
                        <div className="p-3 sm:p-4">
                          <div className="flex items-center gap-2 sm:gap-3 mb-3">
                            <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                              {transcript.user_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-gray-900 text-sm sm:text-base truncate">{transcript.user_name}</span>
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">{index + 1}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-gray-500">{formatTime(transcript.timestamp)}</p>
                            </div>
                          </div>
                          <div className="pl-10 sm:pl-14">
                            <div className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-sm sm:text-base">{transcript.text}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 sm:py-12">
                    <MessageSquare className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-2">No transcript available</h3>
                    <p className="text-gray-500 max-w-md mx-auto text-sm sm:text-base">The transcript for this meeting is not available.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'actions' && (
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-4 sm:mb-6 flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-100 rounded-lg flex-shrink-0">
                      <CheckSquare className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600" />
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-gray-900">Action Items</h2>
                      <p className="text-xs sm:text-sm text-gray-500">Tasks and follow-ups</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs sm:text-sm font-semibold">
                    {completedTodos} / {totalTodos} Done
                  </span>
                </div>

                <div className="mb-6 sm:mb-8">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs sm:text-sm font-medium text-gray-700">Completion Progress</span>
                    <span className="text-xs sm:text-sm font-bold text-blue-600">
                      {totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 sm:h-3">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 sm:h-3 rounded-full transition-all duration-500" 
                      style={{ width: `${totalTodos > 0 ? (completedTodos / totalTodos) * 100 : 0}%` }} 
                    />
                  </div>
                </div>

                {meetingDetail.todos && meetingDetail.todos.length > 0 ? (
                  <div className="space-y-3">
                    {meetingDetail.todos.map(todo => (
                      <div 
                        key={todo.id} 
                        className={`flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border transition-all duration-300 ${
                          todo.is_completed 
                            ? 'bg-gradient-to-r from-green-50 to-white border-green-200' 
                            : 'bg-gradient-to-r from-gray-50 to-white border-gray-200 hover:border-blue-200'
                        }`}
                      >
                        <button
                          onClick={() => toggleTodo(todo.id)}
                          disabled={updatingTodo === todo.id}
                          className={`flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                            todo.is_completed 
                              ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' 
                              : 'border-2 border-gray-300 hover:border-blue-500'
                          } ${updatingTodo === todo.id ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {updatingTodo === todo.id
                            ? <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                            : todo.is_completed
                            ? <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            : <div className="w-2 h-2 bg-transparent" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`leading-relaxed text-sm sm:text-base ${
                            todo.is_completed ? 'text-gray-500 line-through' : 'text-gray-800 font-medium'
                          }`}>{todo.task_text}</p>
                          <div className={`mt-2 text-xs font-medium px-2 py-1 rounded-full w-fit ${
                            todo.is_completed ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {todo.is_completed ? 'Completed' : 'Pending'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 sm:py-12">
                    <CheckSquare className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-2">No action items</h3>
                    <p className="text-gray-500 max-w-md mx-auto text-sm sm:text-base">No tasks were assigned during this meeting.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-4 sm:space-y-6">
            {/* Meeting Details Card */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">Meeting Details</h2>
              </div>
              
              <div className="space-y-3 sm:space-y-4">
                <div className="bg-blue-50 rounded-xl p-3 sm:p-4">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="p-1.5 sm:p-2 bg-white rounded-lg shadow-sm flex-shrink-0">
                      <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm text-gray-600 mb-1">Started</p>
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">{formatDate(meetingDetail.created_at)}</p>
                    </div>
                  </div>
                </div>

                {meetingDetail.ended_at && (
                  <div className="bg-blue-50 rounded-xl p-3 sm:p-4">
                    <div className="flex items-start gap-2 sm:gap-3">
                      <div className="p-1.5 sm:p-2 bg-white rounded-lg shadow-sm flex-shrink-0">
                        <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm text-gray-600 mb-1">Ended</p>
                        <p className="font-medium text-gray-900 text-xs sm:text-sm">{formatDate(meetingDetail.ended_at)}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-3 sm:p-4">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="p-1.5 sm:p-2 bg-white rounded-lg shadow-sm flex-shrink-0">
                      <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm text-gray-600 mb-1">Duration</p>
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">
                        {calculateDuration(meetingDetail.created_at, meetingDetail.ended_at)}
                      </p>
                    </div>
                  </div>
                </div>

                {meetingDetail.host_name && (
                  <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-xl p-3 sm:p-4">
                    <div className="flex items-start gap-2 sm:gap-3">
                      <div className="p-1.5 sm:p-2 bg-white rounded-lg shadow-sm flex-shrink-0">
                        <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm text-gray-600 mb-1">Host</p>
                        <p className="font-medium text-gray-900 text-xs sm:text-sm">{meetingDetail.host_name}</p>
                        <p className="text-xs text-gray-600 truncate">{meetingDetail.host_email}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Participants Card */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-4 sm:mb-6 flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 rounded-lg flex-shrink-0">
                    <Users className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-gray-900">Participants</h2>
                    <p className="text-xs sm:text-sm text-gray-500">Meeting attendees</p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs sm:text-sm font-semibold">
                  {meetingDetail.participants?.length || (meetingDetail.host_name ? 1 : 0)} people
                </span>
              </div>

              <div className="space-y-3">
                {meetingDetail.host_name && (
                  <div className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                    <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                      {meetingDetail.host_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900 truncate text-sm">{meetingDetail.host_name}</span>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">Host</span>
                      </div>
                      <p className="text-xs text-gray-600 truncate">{meetingDetail.host_email}</p>
                    </div>
                  </div>
                )}

                {meetingDetail.participants && meetingDetail.participants.length > 0 ? (
                  meetingDetail.participants.map((participant, index) => (
                    <div key={participant.id} className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-gray-50 rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors">
                      <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-gray-600 to-gray-800 flex items-center justify-center text-white font-bold text-sm">
                        {participant.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 truncate text-sm">{participant.name}</p>
                        <p className="text-xs text-gray-600 truncate">{participant.email}</p>
                      </div>
                      <span className="text-xs text-gray-500 flex-shrink-0">#{index + 1}</span>
                    </div>
                  ))
                ) : !meetingDetail.host_name ? (
                  <div className="text-center py-4">
                    <Users className="w-10 h-10 sm:w-12 sm:h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">No participants data</p>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Meeting Stats Card */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200">
              <h3 className="font-bold text-gray-900 mb-4 text-sm sm:text-base">Meeting Stats</h3>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div className="bg-blue-50 rounded-xl p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-bold text-blue-600 mb-1">
                    {meetingDetail.key_points?.length || 0}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">Key Points</div>
                </div>
                <div className="bg-purple-50 rounded-xl p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-bold text-purple-600 mb-1">{totalTodos}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Action Items</div>
                </div>
                <div className="bg-green-50 rounded-xl p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-bold text-green-600 mb-1">{completedTodos}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Completed</div>
                </div>
                <div className="bg-orange-50 rounded-xl p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-bold text-orange-600 mb-1">
                    {meetingDetail.transcriptions?.length || 0}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">Messages</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}