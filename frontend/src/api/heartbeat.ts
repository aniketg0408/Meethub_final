import axios from "axios";

// ✅ Dedicated Axios instance for License System Heartbeat
const API_KEY = "my-secret-key-123";

const HeartbeatAPI = axios.create({
  baseURL: "https://license-system-v6ht.onrender.com",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": API_KEY,
  },
});

// ─────────────────────────────────────────────
// Called ONCE every time a new user is created
// under this company. Sends user-limit: 1
// to increment the count on the license system.
// ─────────────────────────────────────────────
export const sendUserHeartbeat = async (
  companyId: string,
  licenseId: string,
  uservalue: number
): Promise<void> => {
  try {
    console.log("User in LMS is going :", companyId);
    console.log("LicenseId is going :", licenseId);
    console.log("User value :", uservalue);

    const payload = {
      userId: companyId,
      features: [
        { slug: "user-limit", value: uservalue }   // 👈 use dynamic value
      ],
    };

    console.log("Payload :", payload);

    const res = await HeartbeatAPI.post(
      `/api/heartbeat/${licenseId}`,
      payload
    );

    console.log("✅ Heartbeat (user-limit) sent:", res.data);
  } catch (error) {
    console.error("❌ Heartbeat (user-limit) failed:", error);
  }
};
// ─────────────────────────────────────────────
// Called when storage usage changes
// ─────────────────────────────────────────────
// Track last sent threshold to avoid duplicates
let lastSentThresholdMB = 0;

export const sendStorageHeartbeat = async (
  companyId: string,
  storageUsedMB: number,  
  licenseId: string
): Promise<void> => {
  // Calculate which 100MB threshold we're at (floor to nearest 100)
  const currentThresholdMB = Math.floor(storageUsedMB / 100) * 100;

  // Only send if we've hit a new 100MB threshold (and it's > 0)
  if (currentThresholdMB === 0 || currentThresholdMB <= lastSentThresholdMB) {
    console.log(`⏭️ Skipping heartbeat: ${storageUsedMB.toFixed(2)} MB used (threshold: ${currentThresholdMB} MB)`);
    return;
  }

  // Convert MB to GB for the API
  const storageUsedGB = currentThresholdMB / 1024;

  try {
    const payload = {
      userId: companyId,
      features: [{ slug: "storage-limit", value: storageUsedGB }],
    };

    const res = await HeartbeatAPI.post(`/api/heartbeat/${licenseId}`, payload);

    lastSentThresholdMB = currentThresholdMB;
    console.log(`✅ Heartbeat sent at ${currentThresholdMB} MB (${storageUsedGB.toFixed(4)} GB):`, res.data);
  } catch (error) {
    console.error("❌ Heartbeat (storage-limit) failed:", error);
  }
};
// Sending evry hour in LMS


// ─────────────────────────────────────────────
// Called ONCE when a meeting ends (host only)
// Increments meeting count by 1 on license system
// ─────────────────────────────────────────────
export const sendMeetingEndHeartbeat = async (
  companyId: string,
  licenseId: string
): Promise<void> => {
  try {
    console.log("📊 Sending meeting-end heartbeat for company:", companyId);

    const payload = {
      userId: companyId,
      features: [{ slug: "Meetingno-limit", value: 1 }],
    };

    const res = await HeartbeatAPI.post(`/api/heartbeat/${licenseId}`, payload);
    console.log("✅ Heartbeat (Meetingno-limit +1) sent:", res.data);
  } catch (error) {
    console.error("❌ Heartbeat (Meetingno-limit) failed:", error);
  }
};