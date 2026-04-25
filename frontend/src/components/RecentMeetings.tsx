import { useState } from 'react';
import { Calendar, Users, Clock, Search, X, User, Hash, RefreshCw, Compass, Crown, TrendingUp, Video, CheckCircle2, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Participant {
  id: string;
  name: string;
  email: string;
}

interface Meeting {
  meetingCode: string;
  title: string;
  hostName?: string;
  hostEmail?: string;
  createdAt: string;
  endedAt: string | null;
  participantCount: number;
  participants?: Participant[];
  meetingId?: string;
}

interface RecentMeetingsProps {
  meetings: Meeting[];
  loading: boolean;
  error: string | null;
  onRefresh: () => Promise<void>;
  onViewDetail?: (meetingId: string) => void;
  isStarter?: boolean;
  goBilling: () => void;
}

export function RecentMeetings({
  meetings,
  loading,
  error,
  onRefresh,
  onViewDetail,
  isStarter = false,
  goBilling,
}: RecentMeetingsProps) {
  const [searchTerm, setSearchTerm]     = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'ongoing'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const navigate = useNavigate();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now   = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7)  return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  };

  const calculateDuration = (start: string, end: string | null) => {
    if (!end) return 'Ongoing';
    const diffMinutes = Math.floor((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60));
    if (diffMinutes < 60) return `${diffMinutes}m`;
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
  };

  const handleViewDetail = (meetingId: string, isPaidUser: boolean) => {
    if (!isPaidUser) { setShowUpgradePopup(true); return; }
    if (onViewDetail) onViewDetail(meetingId);
  };

  const filteredMeetings = meetings
    .filter(m => {
      const matchesSearch =
        m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.meetingCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.hostName && m.hostName.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus =
        filterStatus === 'all' ||
        (filterStatus === 'completed' && m.endedAt) ||
        (filterStatus === 'ongoing' && !m.endedAt);
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const stats = {
    total:     meetings.length,
    completed: meetings.filter(m => m.endedAt).length,
    ongoing:   meetings.filter(m => !m.endedAt).length,
  };

  return (
    <>
      <style>{`
        @keyframes rm-spin    { to { transform: rotate(360deg); } }
        @keyframes rm-pulse   { 0%,100%{opacity:1} 50%{opacity:.3} }
        @keyframes rm-popup-in { from{opacity:0;transform:scale(.95) translateY(8px)} to{opacity:1;transform:scale(1) translateY(0)} }
        @keyframes rm-fadeup  { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }

        .rm-wrap { width: 100%; font-family: 'DM Sans', 'Inter', system-ui, sans-serif; }

        /* ── Header ── */
        .rm-page-header {
          display: flex; align-items: flex-start; justify-content: space-between;
          margin-bottom: 20px; gap: 12px; flex-wrap: wrap;
        }
        .rm-page-label {
          display: inline-block; font-size: 10px; font-weight: 700;
          letter-spacing: 0.08em; text-transform: uppercase;
          color: #0ea5e9; background: rgba(14,165,233,0.10);
          border: 1px solid rgba(14,165,233,0.2);
          border-radius: 20px; padding: 3px 10px; margin-bottom: 6px;
        }
        .rm-page-title {
          font-size: 22px; font-weight: 800; color: #0a1628;
          letter-spacing: -0.02em; margin: 0 0 3px; line-height: 1.2;
        }
        .rm-page-sub {
          font-size: 12.5px; color: #8c98aa; margin: 0;
        }

        /* ── Refresh button ── */
        .rm-refresh-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 14px; border-radius: 10px; border: none; cursor: pointer;
          font-size: 12px; font-weight: 600; font-family: inherit;
          background: #0a1628; color: #fff;
          transition: opacity 0.18s, box-shadow 0.18s;
          box-shadow: 0 2px 8px rgba(10,22,40,0.15);
        }
        .rm-refresh-btn:hover:not(:disabled) { opacity: 0.88; box-shadow: 0 4px 14px rgba(10,22,40,0.22); }
        .rm-refresh-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        /* ── Stat cards ── */
        .rm-stats {
          display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; margin-bottom: 18px;
        }
        .rm-stat-card {
          background: #fff; border-radius: 14px;
          border: 1px solid #e4e9f0;
          padding: 16px 18px;
          box-shadow: 0 1px 4px rgba(10,22,40,0.05);
          display: flex; align-items: center; justify-content: space-between;
          transition: box-shadow 0.2s, transform 0.2s, border-color 0.2s;
          animation: rm-fadeup 0.4s ease both;
        }
        .rm-stat-card:nth-child(1) { animation-delay: 0.04s; }
        .rm-stat-card:nth-child(2) { animation-delay: 0.08s; }
        .rm-stat-card:nth-child(3) { animation-delay: 0.12s; }
        .rm-stat-card:hover {
          box-shadow: 0 4px 16px rgba(10,22,40,0.08);
          transform: translateY(-1px);
          border-color: rgba(14,165,233,0.2);
        }
        .rm-stat-label {
          font-size: 11px; font-weight: 600; color: #8c98aa;
          text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 4px;
        }
        .rm-stat-value {
          font-size: 22px; font-weight: 800; letter-spacing: -0.02em; line-height: 1; color: #0a1628;
        }
        .rm-stat-icon {
          width: 38px; height: 38px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .rm-stat-icon.blue   { background: rgba(14,165,233,0.10); }
        .rm-stat-icon.green  { background: rgba(16,185,129,0.12); }
        .rm-stat-icon.amber  { background: rgba(245,158,11,0.12); }

        /* ── Search + filter ── */
        .rm-controls {
          display: flex; gap: 10px; margin-bottom: 18px; flex-wrap: wrap;
        }
        .rm-search-wrap { flex: 1; min-width: 200px; position: relative; }
        .rm-search-icon {
          position: absolute; left: 11px; top: 50%; transform: translateY(-50%);
          color: #8c98aa; pointer-events: none;
        }
        .rm-search-input {
          width: 100%; padding: 8px 34px 8px 34px;
          border: 1.5px solid #e4e9f0; border-radius: 10px;
          font-size: 12.5px; color: #0a1628; background: #fff;
          outline: none; transition: border-color 0.2s, box-shadow 0.2s;
          box-sizing: border-box; font-family: inherit;
        }
        .rm-search-input::placeholder { color: #8c98aa; }
        .rm-search-input:focus {
          border-color: #0ea5e9;
          box-shadow: 0 0 0 3px rgba(14,165,233,0.12);
        }
        .rm-search-clear {
          position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
          background: none; border: none; cursor: pointer; padding: 2px;
          color: #8c98aa; transition: color 0.15s; display: flex;
        }
        .rm-search-clear:hover { color: #4b5a6e; }

        .rm-filter-group { display: flex; gap: 6px; align-items: center; }
        .rm-filter-btn {
          padding: 7px 14px; border-radius: 20px;
          border: 1.5px solid transparent;
          font-size: 11.5px; font-weight: 600; cursor: pointer;
          transition: all 0.15s; text-transform: capitalize; font-family: inherit;
        }
        .rm-filter-btn.active {
          background: #0a1628; color: #fff; border-color: #0a1628;
        }
        .rm-filter-btn.inactive {
          background: #f6f8fb; color: #4b5a6e; border-color: #e4e9f0;
        }
        .rm-filter-btn.inactive:hover {
          background: #edf1f7; color: #0a1628; border-color: #c8d4e0;
        }

        /* ── Card grid ── */
        .rm-grid {
          display: grid; grid-template-columns: repeat(1,1fr); gap: 14px;
        }
        @media (min-width: 640px)  { .rm-grid { grid-template-columns: repeat(2,1fr); } }
        @media (min-width: 1024px) { .rm-grid { grid-template-columns: repeat(3,1fr); } }

        /* ── Meeting card ── */
        .rm-card {
          background: #fff;
          border: 1px solid #e4e9f0;
          border-radius: 16px;
          overflow: hidden;
          display: flex; flex-direction: column;
          box-shadow: 0 1px 4px rgba(10,22,40,0.05);
          transition: box-shadow 0.2s, transform 0.18s, border-color 0.2s;
          animation: rm-fadeup 0.4s ease both;
        }
        .rm-card:hover {
          box-shadow: 0 6px 24px rgba(10,22,40,0.09);
          transform: translateY(-2px);
          border-color: rgba(14,165,233,0.25);
        }

        .rm-card-accent {
          height: 3px; width: 100%; flex-shrink: 0;
          background: linear-gradient(90deg, #0ea5e9, #6366f1);
        }
        .rm-card-accent.ongoing {
          background: linear-gradient(90deg, #10b981, #34d399);
        }

        .rm-card-body { padding: 16px 18px; flex: 1; }

        .rm-card-title-row {
          display: flex; align-items: flex-start; justify-content: space-between;
          gap: 8px; margin-bottom: 12px;
        }
        .rm-card-title {
          font-size: 13.5px; font-weight: 700; color: #0a1628;
          line-height: 1.4;
          display: -webkit-box; -webkit-line-clamp: 2;
          -webkit-box-orient: vertical; overflow: hidden;
        }

        /* ── Status badges ── */
        .rm-badge {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 3px 9px; border-radius: 999px;
          font-size: 10px; font-weight: 700;
          white-space: nowrap; flex-shrink: 0;
        }
        .rm-badge.completed {
          background: rgba(16,185,129,0.12); color: #059669;
          border: 1px solid rgba(16,185,129,0.25);
        }
        .rm-badge.ongoing {
          background: rgba(14,165,233,0.10); color: #0284c7;
          border: 1px solid rgba(14,165,233,0.25);
        }
        .rm-badge-dot {
          width: 5px; height: 5px; border-radius: 50%; background: currentColor;
        }
        .rm-badge.ongoing .rm-badge-dot {
          animation: rm-pulse 1.4s ease-in-out infinite;
        }

        /* Meta rows */
        .rm-meta { display: flex; flex-direction: column; gap: 6px; }
        .rm-meta-row {
          display: flex; align-items: center; gap: 7px;
          font-size: 12px; color: #4b5a6e; min-width: 0;
        }
        .rm-meta-icon { color: #8c98aa; flex-shrink: 0; }
        .rm-meta-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rm-meta-code {
          font-family: 'SF Mono', 'Fira Code', ui-monospace, monospace;
          font-size: 11px; letter-spacing: 0.04em; color: #0ea5e9; font-weight: 600;
        }

        .rm-divider { height: 1px; background: #f0f4fa; margin: 0 18px; }

        .rm-card-footer { padding: 12px 18px; }
        .rm-view-btn {
          width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px;
          padding: 8px 14px; border-radius: 9px; border: none; cursor: pointer;
          font-size: 12px; font-weight: 600; font-family: inherit;
          background: #0a1628; color: #fff;
          transition: opacity 0.18s, box-shadow 0.18s;
          box-shadow: 0 2px 8px rgba(10,22,40,0.12);
        }
        .rm-view-btn:hover { opacity: 0.88; box-shadow: 0 4px 14px rgba(10,22,40,0.2); }
        .rm-view-btn:active { transform: scale(0.98); }

        /* ── Empty state ── */
        .rm-empty {
          padding: 48px 24px; text-align: center;
          background: #fff; border-radius: 16px;
          border: 1.5px dashed #e4e9f0;
        }
        .rm-empty-icon {
          width: 52px; height: 52px; border-radius: 14px;
          background: rgba(14,165,233,0.10);
          border: 1px solid rgba(14,165,233,0.2);
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 12px;
        }
        .rm-empty-title {
          font-size: 15px; font-weight: 700; color: #0a1628; margin-bottom: 4px;
        }
        .rm-empty-sub { font-size: 12.5px; color: #8c98aa; }

        /* ── Loading ── */
        .rm-loading {
          display: flex; align-items: center; justify-content: center; padding: 56px 0;
          flex-direction: column; gap: 10px;
        }
        .rm-spinner {
          width: 28px; height: 28px;
          border: 2.5px solid #e4e9f0; border-top-color: #0ea5e9;
          border-radius: 50%; animation: rm-spin .7s linear infinite;
        }
        .rm-loading-text { font-size: 12.5px; color: #8c98aa; }

        /* ── Error ── */
        .rm-error {
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.2);
          border-radius: 12px; padding: 20px; text-align: center;
        }
        .rm-error p { color: #b91c1c; font-size: 13px; margin-bottom: 10px; }
        .rm-error-btn {
          padding: 7px 16px; background: #ef4444; color: #fff;
          border: none; border-radius: 8px; font-weight: 600;
          cursor: pointer; font-size: 12px; transition: opacity 0.2s; font-family: inherit;
        }
        .rm-error-btn:hover { opacity: 0.88; }

        /* ── Upgrade popup ── */
        .rm-popup-overlay {
          position: fixed; inset: 0; z-index: 50;
          display: flex; align-items: center; justify-content: center;
          background: rgba(10,22,40,0.45); backdrop-filter: blur(6px);
          padding: 20px;
        }
        .rm-popup {
          background: #fff; border-radius: 18px;
          border: 1px solid #e4e9f0;
          box-shadow: 0 20px 60px rgba(10,22,40,0.15);
          padding: 28px 24px; width: 100%; max-width: 400px; text-align: center;
          animation: rm-popup-in .22s ease;
        }
        .rm-popup-icon {
          width: 52px; height: 52px; border-radius: 14px;
          background: rgba(245,158,11,0.12);
          border: 1px solid rgba(245,158,11,0.25);
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 14px;
        }
        .rm-popup-title {
          font-size: 17px; font-weight: 800; color: #0a1628; margin-bottom: 6px;
        }
        .rm-popup-sub {
          font-size: 12.5px; color: #8c98aa; line-height: 1.6; margin-bottom: 20px;
        }
        .rm-popup-upgrade {
          width: 100%; padding: 10px; border-radius: 10px; border: none; cursor: pointer;
          font-size: 13px; font-weight: 700; font-family: inherit;
          background: #0a1628; color: #fff;
          display: flex; align-items: center; justify-content: center; gap: 7px;
          transition: opacity 0.18s, box-shadow 0.18s; margin-bottom: 8px;
          box-shadow: 0 4px 14px rgba(10,22,40,0.2);
        }
        .rm-popup-upgrade:hover { opacity: 0.88; box-shadow: 0 6px 20px rgba(10,22,40,0.28); }
        .rm-popup-cancel {
          width: 100%; padding: 9px; border-radius: 10px;
          border: 1.5px solid #e4e9f0;
          background: #f6f8fb; color: #4b5a6e;
          font-size: 12.5px; font-weight: 600; cursor: pointer;
          transition: background 0.15s, border-color 0.15s; font-family: inherit;
        }
        .rm-popup-cancel:hover { background: #edf1f7; border-color: #c8d4e0; color: #0a1628; }

        @media (max-width: 640px) {
          .rm-page-header { margin-bottom: 16px; }
          .rm-refresh-btn { width: 100%; justify-content: center; }
          .rm-controls { flex-direction: column; }
          .rm-search-wrap { min-width: 0; width: 100%; }
          .rm-filter-group { width: 100%; flex-wrap: wrap; }
          .rm-filter-btn { flex: 1 1 calc(33.333% - 6px); text-align: center; }
          .rm-stats { grid-template-columns: 1fr; gap: 10px; }
          .rm-stat-card { padding: 12px 14px; }
          .rm-stat-value { font-size: 18px; }
        }
        @media (min-width: 481px) and (max-width: 640px) {
          .rm-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 380px) {
          .rm-filter-btn { flex-basis: 100%; }
        }
      `}</style>

      <div className="rm-wrap">

        {/* PAGE HEADER */}
        <div className="rm-page-header">
          <div>
            <span className="rm-page-label">Meetings</span>
            <h1 className="rm-page-title">Recent Meetings</h1>
            <p className="rm-page-sub">View and manage your meeting history</p>
          </div>
          <button
            className="rm-refresh-btn"
            onClick={handleRefresh}
            disabled={isRefreshing || loading}
          >
            <RefreshCw style={{ width: 13, height: 13, animation: isRefreshing ? 'rm-spin 0.7s linear infinite' : 'none' }} />
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {/* STAT CARDS */}
        <div className="rm-stats">
          <div className="rm-stat-card">
            <div>
              <p className="rm-stat-label">Total</p>
              <p className="rm-stat-value">{stats.total}</p>
            </div>
            <div className="rm-stat-icon blue">
              <Video style={{ width: 18, height: 18, color: '#0ea5e9' }} />
            </div>
          </div>
          <div className="rm-stat-card">
            <div>
              <p className="rm-stat-label">Completed</p>
              <p className="rm-stat-value">{stats.completed}</p>
            </div>
            <div className="rm-stat-icon green">
              <CheckCircle2 style={{ width: 18, height: 18, color: '#10b981' }} />
            </div>
          </div>
          <div className="rm-stat-card">
            <div>
              <p className="rm-stat-label">Ongoing</p>
              <p className="rm-stat-value">{stats.ongoing}</p>
            </div>
            <div className="rm-stat-icon amber">
              <Activity style={{ width: 18, height: 18, color: '#f59e0b' }} />
            </div>
          </div>
        </div>

        {/* SEARCH + FILTERS */}
        <div className="rm-controls">
          <div className="rm-search-wrap">
            <Search style={{ width: 14, height: 14 }} className="rm-search-icon" />
            <input
              className="rm-search-input"
              type="text"
              placeholder="Search by title, code or host…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button className="rm-search-clear" onClick={() => setSearchTerm('')}>
                <X style={{ width: 13, height: 13 }} />
              </button>
            )}
          </div>

          <div className="rm-filter-group">
            {(['all', 'completed', 'ongoing'] as const).map(status => (
              <button
                key={status}
                className={`rm-filter-btn ${filterStatus === status ? 'active' : 'inactive'}`}
                onClick={() => setFilterStatus(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* BODY */}
        {loading && meetings.length === 0 ? (
          <div className="rm-loading">
            <div className="rm-spinner" />
            <p className="rm-loading-text">Loading meetings…</p>
          </div>

        ) : error ? (
          <div className="rm-error">
            <p>Error loading meetings: {error}</p>
            <button className="rm-error-btn" onClick={handleRefresh}>Try Again</button>
          </div>

        ) : filteredMeetings.length === 0 ? (
          <div className="rm-empty">
            <div className="rm-empty-icon">
              <Calendar style={{ width: 22, height: 22, color: '#0ea5e9' }} />
            </div>
            <h3 className="rm-empty-title">No meetings found</h3>
            <p className="rm-empty-sub">
              {searchTerm || filterStatus !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Start by creating your first meeting'}
            </p>
          </div>

        ) : (
          <div className="rm-grid">
            {filteredMeetings.map((meeting, idx) => {
              const isOngoing = !meeting.endedAt;
              return (
                <div key={meeting.meetingCode} className="rm-card" style={{ animationDelay: `${idx * 0.04}s` }}>

                  {/* Accent bar */}
                  <div className={`rm-card-accent ${isOngoing ? 'ongoing' : ''}`} />

                  <div className="rm-card-body">
                    {/* Title + badge */}
                    <div className="rm-card-title-row">
                      <span className="rm-card-title">{meeting.title}</span>
                      <span className={`rm-badge ${isOngoing ? 'ongoing' : 'completed'}`}>
                        <span className="rm-badge-dot" />
                        {isOngoing ? 'Live' : 'Done'}
                      </span>
                    </div>

                    {/* Meta info */}
                    <div className="rm-meta">
                      <div className="rm-meta-row">
                        <Hash style={{ width: 12, height: 12 }} className="rm-meta-icon" />
                        <span className="rm-meta-text rm-meta-code">{meeting.meetingCode}</span>
                      </div>
                      {meeting.hostName && (
                        <div className="rm-meta-row">
                          <User style={{ width: 12, height: 12 }} className="rm-meta-icon" />
                          <span className="rm-meta-text">{meeting.hostName}</span>
                        </div>
                      )}
                      <div className="rm-meta-row">
                        <Calendar style={{ width: 12, height: 12 }} className="rm-meta-icon" />
                        <span className="rm-meta-text">{formatDate(meeting.createdAt)}</span>
                      </div>
                      <div className="rm-meta-row">
                        <Clock style={{ width: 12, height: 12 }} className="rm-meta-icon" />
                        <span className="rm-meta-text">{calculateDuration(meeting.createdAt, meeting.endedAt)}</span>
                      </div>
                      <div className="rm-meta-row">
                        <Users style={{ width: 12, height: 12 }} className="rm-meta-icon" />
                        <span className="rm-meta-text">
                          {meeting.participantCount} participant{meeting.participantCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Divider + CTA */}
                  {meeting.meetingId && (
                    <>
                      <div className="rm-divider" />
                      <div className="rm-card-footer">
                        <button
                          className="rm-view-btn"
                          onClick={() => handleViewDetail(meeting.meetingId!, !isStarter)}
                        >
                          <Compass style={{ width: 13, height: 13 }} />
                          View Details
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UPGRADE POPUP */}
      {showUpgradePopup && (
        <div
          className="rm-popup-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowUpgradePopup(false); }}
        >
          <div className="rm-popup">
            <div className="rm-popup-icon">
              <Crown style={{ width: 24, height: 24, color: '#f59e0b' }} />
            </div>
            <h2 className="rm-popup-title">Upgrade to View Details</h2>
            <p className="rm-popup-sub">
              Meeting transcriptions and detailed insights are available on{' '}
              <strong style={{ color: '#0a1628' }}>Pro</strong> and above plans.
            </p>
            <button
              className="rm-popup-upgrade"
              onClick={() => { setShowUpgradePopup(false); goBilling(); }}
            >
              <TrendingUp style={{ width: 14, height: 14 }} />
              Upgrade Plan
            </button>
            <button
              className="rm-popup-cancel"
              onClick={() => setShowUpgradePopup(false)}
            >
              Maybe Later
            </button>
          </div>
        </div>
      )}
    </>
  );
}
