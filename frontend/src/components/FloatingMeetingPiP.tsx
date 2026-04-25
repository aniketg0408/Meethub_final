import { useEffect, useRef } from "react";

interface FloatingMeetingPiPProps {
  isMuted: boolean;
  isRecording: boolean;
  isHost: boolean;
  onToggleMute: () => void;
  onToggleRecording: () => void;
  onLeave: () => void;
  autoOpenSignal?: number;
  isVisible: boolean;
  EndMeeting: () => void;
  LeaveMeeting: () => void;
  
  // Current user info
  currentUserName: string;
  currentUserAvatar?: string;
  
  // Speaking participant info
  speakingParticipantName?: string;
  speakingParticipantAvatar?: string;
}

const AVATAR_COLORS = [
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#6366f1', // indigo
  '#10b981', // green
  '#f59e0b', // orange
];

const getAvatarColor = (name?: string) => {
  if (!name || typeof name !== 'string') {
    return AVATAR_COLORS[0];
  }
  const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
};

const safeInitial = (name?: string) => {
  return name?.charAt(0)?.toUpperCase() ?? '?';
};

export function FloatingMeetingPiP({
  isMuted,
  isRecording,
  isHost,
  onToggleMute,
  onToggleRecording,
  onLeave,
  autoOpenSignal,
  isVisible,
  EndMeeting,
  LeaveMeeting,
  currentUserName,
  currentUserAvatar,
  speakingParticipantName,
  speakingParticipantAvatar,
}: FloatingMeetingPiPProps) {
  const pipWindowRef = useRef<Window | null>(null);
  const showConfirmRef = useRef(false);

  useEffect(() => {
    if (!isVisible && pipWindowRef.current) {
      pipWindowRef.current.close();
      pipWindowRef.current = null;
    }
  }, [isVisible]);

  // Add this alongside your other useEffects
  useEffect(() => {
    return () => {
      // Component is unmounting (meeting ended/left) — close PiP window
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
        pipWindowRef.current = null;
      }
    };
  }, []); // Empty deps = runs cleanup only on unmount

  
  const renderPiP = () => {
    const pipWindow = pipWindowRef.current;
    if (!pipWindow) return;

    const doc = pipWindow.document;
    
    // Reset Body for clean slate
    doc.body.innerHTML = "";
    doc.body.style.margin = "0";
    doc.body.style.padding = "0";
    doc.body.style.backgroundColor = "#0f172a";
    doc.body.style.display = "flex";
    doc.body.style.alignItems = "center";
    doc.body.style.justifyContent = "center";
    doc.body.style.height = "100vh";
    doc.body.style.width = "100vw";
    doc.body.style.overflow = "hidden";
    doc.body.style.fontFamily = "'Inter', 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

    // Add meta viewport for proper scaling (helps Chrome)
    let metaViewport = doc.querySelector('meta[name="viewport"]');
    if (!metaViewport) {
      metaViewport = doc.createElement('meta');
      metaViewport.setAttribute('name', 'viewport');
      doc.head.appendChild(metaViewport);
    }
    metaViewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');

    if (showConfirmRef.current) {
      // Confirmation UI
      doc.body.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; gap: 24px; width: 100%; padding: 32px; box-sizing: border-box;">
          <div style="color: white; font-weight: 600; font-size: 24px; text-align: center; line-height: 1.4;">
            ${isHost ? 'End meeting for everyone?' : 'Leave this meeting?'}
          </div>
          <div style="display: flex; gap: 16px; width: 100%; justify-content: center;">
            <button id="cancelExit" style="padding: 16px 32px; border-radius: 12px; border: 2px solid #475569; background: transparent; color: white; font-weight: 600; cursor: pointer; font-size: 16px; transition: all 0.2s;">Cancel</button>
            <button id="confirmExit" style="padding: 16px 32px; border-radius: 12px; border: none; background: #ef4444; color: white; font-weight: 600; cursor: pointer; font-size: 16px; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4); transition: all 0.2s;">Confirm</button>
          </div>
        </div>
      `;
      
      const cancelBtn = doc.getElementById("cancelExit")!;
      const confirmBtn = doc.getElementById("confirmExit")!;
      
      cancelBtn.onmouseover = () => { cancelBtn.style.background = '#334155'; cancelBtn.style.borderColor = '#64748b'; };
      cancelBtn.onmouseout = () => { cancelBtn.style.background = 'transparent'; cancelBtn.style.borderColor = '#475569'; };
      cancelBtn.onclick = () => { showConfirmRef.current = false; renderPiP(); };
      
      confirmBtn.onmouseover = () => { confirmBtn.style.background = '#dc2626'; confirmBtn.style.transform = 'scale(1.02)'; };
      confirmBtn.onmouseout = () => { confirmBtn.style.background = '#ef4444'; confirmBtn.style.transform = 'scale(1)'; };
      confirmBtn.onclick = () => { isHost ? EndMeeting() : LeaveMeeting(); pipWindow.close(); };
      
      return;
    }

    // Main PiP UI with avatars and controls
    const currentUserColor = getAvatarColor(currentUserName);
    const speakingColor = speakingParticipantName ? getAvatarColor(speakingParticipantName) : currentUserColor;
    const currentInitial = safeInitial(currentUserName);
    const speakingInitial = speakingParticipantName ? safeInitial(speakingParticipantName) : currentInitial;
    const displayName = speakingParticipantName || currentUserName;

    doc.body.innerHTML = `
      <div class="pip-container">
        <!-- Avatar Section -->
        <div class="avatar-section">
          <!-- Current User Avatar -->
          <div class="avatar-wrapper current-user">
            <div class="avatar" style="background: ${currentUserColor};">
              ${currentInitial}
            </div>
            <div class="avatar-label">${currentUserName}</div>
          </div>
          
          <!-- Speaking Participant Avatar -->
          ${speakingParticipantName ? `
            <div class="avatar-wrapper speaking">
              <div class="avatar speaking-avatar" style="background: ${speakingColor};">
                ${speakingInitial}
                <div class="pulse-ring"></div>
              </div>
              <div class="avatar-label speaking-label">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="white" style="margin-right: 4px;">
                  <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
                </svg>
                ${displayName}
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Control Buttons -->
        <div class="control-wrapper">
          <!-- Mute Button -->
          <button id="mute" class="control-btn ${isMuted ? 'danger' : 'neutral'}">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              ${isMuted 
                ? '<path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>'
                : '<path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>'}
            </svg>
          </button>

          <!-- Record Button -->
          <button id="record" class="control-btn neutral">
            <div class="record-indicator ${isRecording ? 'recording' : ''}"></div>
          </button>

          <!-- End/Leave Button -->
          <button id="leaveTrigger" class="control-btn danger">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/>
            </svg>
          </button>
        </div>
      </div>
    `;

    const style = doc.createElement("style");
    style.innerHTML = `
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }

      html, body {
        width: 100%;
        height: 100%;
        overflow: hidden;
      }

      .pip-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 28px;
        width: 100%;
        height: 100%;
        padding: 24px;
        min-width: 400px;
      }

      /* Avatar Section */
      .avatar-section {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 20px;
        position: relative;
        flex-shrink: 0;
      }

      .avatar-wrapper {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        position: relative;
      }

      .avatar {
        width: 90px;
        height: 90px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 36px;
        font-weight: 700;
        color: white;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
        position: relative;
        transition: all 0.3s ease;
        flex-shrink: 0;
      }

      .current-user .avatar {
        border: 3px solid rgba(255, 255, 255, 0.2);
      }

      .speaking-avatar {
        width: 110px !important;
        height: 110px !important;
        font-size: 44px !important;
        border: 4px solid #22c55e !important;
        animation: pulse-border 1.5s ease-in-out infinite;
      }

      .pulse-ring {
        position: absolute;
        inset: -10px;
        border-radius: 50%;
        border: 3px solid #22c55e;
        animation: pulse-ring 1.5s ease-out infinite;
        opacity: 0;
        pointer-events: none;
      }

      @keyframes pulse-ring {
        0% {
          transform: scale(0.95);
          opacity: 1;
        }
        100% {
          transform: scale(1.35);
          opacity: 0;
        }
      }

      @keyframes pulse-border {
        0%, 100% {
          border-color: #22c55e;
          box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7);
        }
        50% {
          border-color: #16a34a;
          box-shadow: 0 0 0 10px rgba(34, 197, 94, 0);
        }
      }

      .avatar-label {
        color: rgba(255, 255, 255, 0.75);
        font-size: 13px;
        font-weight: 500;
        text-align: center;
        max-width: 110px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .speaking-label {
        color: #22c55e;
        font-weight: 600;
        font-size: 14px;
        display: flex;
        align-items: center;
        animation: pulse-text 1.5s ease-in-out infinite;
      }

      @keyframes pulse-text {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.8; }
      }

      /* Control Section */
      .control-wrapper {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 18px;
        flex-shrink: 0;
      }

      .control-btn {
        width: 64px;
        height: 64px;
        border-radius: 50%;
        border: none;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s ease;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
        position: relative;
        flex-shrink: 0;
      }

      .control-btn:hover {
        transform: translateY(-3px);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
      }

      .control-btn:active {
        transform: translateY(-1px);
      }

      .neutral {
        background: #475569;
      }

      .neutral:hover {
        background: #334155;
      }

      .danger {
        background: #ef4444;
      }

      .danger:hover {
        background: #dc2626;
      }

      /* Record Indicator */
      .record-indicator {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: white;
        transition: all 0.3s ease;
      }

      .record-indicator.recording {
        background: #ef4444;
        border-radius: 6px;
        width: 20px;
        height: 20px;
        animation: recording-pulse 1.5s ease-in-out infinite;
      }

      @keyframes recording-pulse {
        0%, 100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.75;
          transform: scale(0.92);
        }
      }
    `;
    doc.head.appendChild(style);

    // Event listeners
    doc.getElementById("mute")!.onclick = onToggleMute;
    doc.getElementById("record")!.onclick = onToggleRecording;
    doc.getElementById("leaveTrigger")!.onclick = () => {
      showConfirmRef.current = true;
      renderPiP();
    };
  };

  const openPiP = async () => {
    if (!isVisible) return;
    try {
      // Increased size for Chrome compatibility
      const pipWindow = await (window as any).documentPictureInPicture.requestWindow({
        width: 550,
        height: 350,
      });
      pipWindowRef.current = pipWindow;
      
      // Add resize listener to maintain aspect ratio
      pipWindow.addEventListener('resize', () => {
        if (pipWindow.document.body) {
          pipWindow.document.body.style.transform = 'scale(1)';
        }
      });
      
      renderPiP();
    } catch (e) { 
      console.error("Failed to open PiP:", e); 
    }
  };

  useEffect(() => {
    if (autoOpenSignal && isVisible) openPiP();
  }, [autoOpenSignal]);

  useEffect(() => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) renderPiP();
  }, [isMuted, isRecording, isHost, isVisible, currentUserName, speakingParticipantName]);

  return null;
}