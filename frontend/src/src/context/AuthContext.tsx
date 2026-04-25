import React, {
  createContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
  useRef,
} from "react";

/* ----------------------------------
   TYPES
---------------------------------- */

interface User {
  id: string;
  name: string;
  email: string;
  type?: "user" | "company";
  company_id?: string;
}

interface LicenseTypeId {
  _id: string;
  name: string;
  price: {
    amount: number;
    currency: string;
    billingPeriod: string;
  };
  features: Record<string, any>;
}

interface MaxLimits {
  "participant-limit"?: number;
  "meeting-duration-limit"?: number;
  "storage-limit"?: number;
  "user-limit"?: number;
  users?: number;
}

interface License {
  status: string;
  endDate: string;
  startDate?: string;
  features: Record<string, any>;
  licenseTypeId: LicenseTypeId;
  maxLimits?: MaxLimits;
  paymentStatus?: string;
  ownerUserId?: string;
  licenseId?: string;
}

interface Transaction {
  _id: string;
  amount: number;
  transactionType: string;
  createdAt: string;
  orderId: string;
}

interface Participant {
  id: string;
  name: string;
  email: string;
}

interface Meeting {
  meetingCode: string;
  title: string;
  hostName: string;
  hostEmail: string;
  createdAt: string;
  endedAt: string | null;
  participantCount: number;
  participants: Participant[];
  meetingId?: string;
}

// ✅ Real-time usage from LMS dashboard endpoint
interface LicenseDashboard {
  storage: { used: number };
  meetings: {
    used: number;
    max: number;
    remaining: number;
    limitReached: boolean;
  };
  users: {
    used: number;
    max: number;
    remaining: number;
    limitReached: boolean;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
  isAuthLoading: boolean;
  accountType: "user" | "company" | null;

  refreshLicense: (forceRefresh?: boolean) => Promise<boolean>;

  license: License | null;
  licenseLoading: boolean;
  hasActiveLicense: boolean;
  userPlan: string;

  getCurrentUserLimit: () => number;

  transaction: Transaction | null;
  transactionLoading: boolean;

  meetings: Meeting[];
  meetingsLoading: boolean;
  meetingsError: string | null;
  refreshMeetings: () => Promise<void>;

  // ✅ License Dashboard
  licenseDashboard: LicenseDashboard | null;
  dashboardLoading: boolean;
  refreshLicenseDashboard: () => Promise<LicenseDashboard | null>;

  login: (token: string) => void;
  logout: () => void;
}

/* ----------------------------------
   CONTEXT
---------------------------------- */

export const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoggedIn: false,
  isAuthLoading: true,
  accountType: null,

  refreshLicense: async () => false,

  license: null,
  licenseLoading: false,
  hasActiveLicense: false,
  userPlan: "free",

  getCurrentUserLimit: () => 0,

  transaction: null,
  transactionLoading: false,

  meetings: [],
  meetingsLoading: false,
  meetingsError: null,
  refreshMeetings: async () => {},

  // ✅ Dashboard defaults
  licenseDashboard: null,
  dashboardLoading: false,
  refreshLicenseDashboard: async () => null,

  login: () => {},
  logout: () => {},
});

interface AuthProviderProps {
  children: ReactNode;
}

/* ----------------------------------
   PROVIDER
---------------------------------- */

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [accountType, setAccountType] = useState<"user" | "company" | null>(null);

  const [license, setLicense] = useState<License | null>(null);
  const [licenseLoading, setLicenseLoading] = useState(false);
  const [hasActiveLicense, setHasActiveLicense] = useState(false);
  const [userPlan, setUserPlan] = useState<string>("free");

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [transactionLoading, setTransactionLoading] = useState(false);

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [meetingsLoading, setMeetingsLoading] = useState(false);
  const [meetingsError, setMeetingsError] = useState<string | null>(null);

  // ✅ Dashboard state
  const [licenseDashboard, setLicenseDashboard] = useState<LicenseDashboard | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
  const LMS_BASE_URL = "https://license-system-v6ht.onrender.com";
  const LMS_API_KEY = "my-secret-key-123";

  // Cache durations
  const LICENSE_CACHE_DURATION = 5 * 60 * 1000;  // 5 minutes
  const MEETINGS_CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

  // Cache refs
  const licenseCache = useRef<{
    data: License | null;
    timestamp: number;
    email: string;
    transaction?: Transaction | null;
  } | null>(null);

  const meetingsCache = useRef<{
    data: Meeting[];
    timestamp: number;
    accountType: string;
  } | null>(null);

  // Prevent duplicate API calls
  const isFetchingLicense = useRef(false);
  const isFetchingMeetings = useRef(false);
  const isFetchingDashboard = useRef(false);
  const isInitialMount = useRef(true);

  /* ----------------------------------
     HELPERS
  ---------------------------------- */

  const normalizeFeatures = (features: any[]) => {
    return features.reduce((acc, f) => {
      acc[f.featureSlug] = f;
      return acc;
    }, {} as Record<string, any>);
  };

  /* ----------------------------------
     GET CURRENT USER LIMIT (DYNAMIC)
     Priority:
     1. maxLimits.users
     2. maxLimits["user-limit"]
     3. licenseTypeId.features["user-limit"]
     4. 0
  ---------------------------------- */

  const getCurrentUserLimit = useCallback((): number => {
    if (!license) {
      console.log("📊 No license - user limit: 0");
      return 0;
    }
    if (license.maxLimits?.users) {
      console.log(`📊 User limit from maxLimits.users: ${license.maxLimits.users}`);
      return license.maxLimits.users;
    }
    if (license.maxLimits?.["user-limit"]) {
      console.log(`📊 User limit from maxLimits["user-limit"]: ${license.maxLimits["user-limit"]}`);
      return license.maxLimits["user-limit"];
    }
    const basePlanLimit = license.licenseTypeId?.features?.["user-limit"];
    if (basePlanLimit) {
      console.log(`📊 User limit from base plan: ${basePlanLimit}`);
      return basePlanLimit;
    }
    console.warn("⚠️ No user limit found in license data");
    return 0;
  }, [license]);

  /* ----------------------------------
     FETCH COMPANY EMAIL (for staff users)
  ---------------------------------- */

  const fetchCompanyEmail = async (
    companyId: string,
    authToken: string
  ): Promise<string | null> => {
    try {
      const response = await fetch(`${apiUrl}/company/${companyId}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "ngrok-skip-browser-warning": "true",
        },
      });
      if (!response.ok) return null;
      const data = await response.json();
      return data.email;
    } catch (err) {
      console.error("❌ Failed to fetch company email:", err);
      return null;
    }
  };

  /* ----------------------------------
     REFRESH LICENSE DASHBOARD
     GET /api/license/:licenseId/dashboard
     Returns real-time meetings/users/storage usage
     Called:
       - Automatically when license loads (useEffect below)
       - Manually after meeting ends (fire-and-forget from MeetingRoom)
  ---------------------------------- */

  const refreshLicenseDashboard = useCallback(async (): Promise<LicenseDashboard | null> => {
    const licenseId = license?.licenseId;

    if (!licenseId) {
      console.warn("⚠️ refreshLicenseDashboard: no licenseId available");
      return null;
    }

    // Prevent duplicate simultaneous calls
    if (isFetchingDashboard.current) {
      console.log("⏳ Dashboard fetch already in progress, skipping...");
      return null;
    }

    isFetchingDashboard.current = true;
    setDashboardLoading(true);

    try {
      console.log("📊 Fetching license dashboard for licenseId:", licenseId);

      const res = await fetch(
        `${LMS_BASE_URL}/api/license/${licenseId}/dashboard`,
        {
          headers: {
            "Content-Type": "application/json",
            "x-api-key": LMS_API_KEY,
          },
        }
      );

      if (!res.ok) {
        throw new Error(`Dashboard fetch failed: ${res.status}`);
      }

      const data = await res.json();

      if (data.success && data.dashboard) {
        console.log("✅ License dashboard fetched:", {
          meetingsUsed: data.dashboard.meetings?.used,
          meetingsRemaining: data.dashboard.meetings?.remaining,
          meetingLimitReached: data.dashboard.meetings?.limitReached,
          usersUsed: data.dashboard.users?.used,
          usersRemaining: data.dashboard.users?.remaining,
        });
        setLicenseDashboard(data.dashboard);
        return data.dashboard;
      }

      console.warn("⚠️ Dashboard response missing data:", data);
      return null;
    } catch (err) {
      console.error("❌ License dashboard fetch failed:", err);
      return null;
    } finally {
      setDashboardLoading(false);
      isFetchingDashboard.current = false;
    }
  }, [license?.licenseId]);

  /* ----------------------------------
     AUTO-FETCH DASHBOARD WHEN LICENSE LOADS
     Triggers once per licenseId change (login, plan upgrade etc.)
  ---------------------------------- */
   
  useEffect(() => {
    if (license?.licenseId) {
      console.log("🔄 License loaded — auto-fetching dashboard...");
      refreshLicenseDashboard();
    }
  }, [license?.licenseId]); // only re-runs when licenseId actually changes

  /* ----------------------------------
     FETCH MEETINGS (LAZY LOADED, CACHED)
  ---------------------------------- */

  const fetchMeetings = useCallback(async (
    accType: "user" | "company",
    authToken: string,
    forceRefresh = false
  ) => {
    if (!accType || !authToken) {
      console.log("⚠️ Cannot fetch meetings: missing accountType or token");
      return;
    }

    if (!forceRefresh && meetingsCache.current?.accountType === accType) {
      const age = Date.now() - meetingsCache.current.timestamp;
      if (age < MEETINGS_CACHE_DURATION) {
        console.log("✅ Using cached meetings data (age:", Math.round(age / 1000), "seconds)");
        setMeetings(meetingsCache.current.data);
        setMeetingsError(null);
        return;
      }
    }

    if (isFetchingMeetings.current) {
      console.log("⏳ Meetings fetch already in progress, skipping...");
      return;
    }

    isFetchingMeetings.current = true;
    setMeetingsLoading(true);
    setMeetingsError(null);

    try {
      const endpoints =
        accType === "user"
          ? [
              `${apiUrl}/meeting/history/my`,
              ...(user?.id ? [`${apiUrl}/api/meeting/history/${user.id}`] : []),
            ]
          : [
              `${apiUrl}/meeting/history/company`,
              ...(user?.id ? [`${apiUrl}/api/meeting/history/${user.id}`] : []),
            ];

      let response: Response | null = null;
      let lastStatus: number | null = null;

      for (const endpoint of endpoints) {
        console.log(`📅 Fetching meetings from: ${endpoint}`);
        const currentResponse = await fetch(endpoint, {
          headers: {
            Authorization: `Bearer ${authToken}`,
            "ngrok-skip-browser-warning": "true",
            Accept: "application/json",
          },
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

      if (!response || !response.ok) {
        throw new Error(`Failed to fetch meetings: ${lastStatus ?? response?.status ?? "unknown"}`);
      }

      const data = await response.json();
      console.log("✅ Meetings data fetched:", data.meetings?.length || 0, "meetings");

      const meetingsData = (data.meetings || []).map((meeting: any) => ({
        meetingCode: meeting.meeting_code || meeting.meetingCode,
        title: meeting.title,
        hostName: meeting.host_name || meeting.hostName,
        hostEmail: meeting.host_email || meeting.hostEmail,
        createdAt: meeting.created_at || meeting.createdAt,
        endedAt: meeting.ended_at || meeting.endedAt,
        participantCount: meeting.participant_count || meeting.participantCount,
        participants: meeting.participants || [],
        meetingId: meeting.id || meeting.meeting_id || meeting.meetingId,
      }));

      meetingsCache.current = {
        data: meetingsData,
        timestamp: Date.now(),
        accountType: accType,
      };

      setMeetings(meetingsData);
      setMeetingsError(null);
    } catch (err) {
      console.error("❌ Failed to fetch meetings:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load meeting history";
      setMeetingsError(errorMessage);
      setMeetings([]);
    } finally {
      setMeetingsLoading(false);
      isFetchingMeetings.current = false;
    }
  }, [apiUrl, user?.id]);

  /* ----------------------------------
     REFRESH MEETINGS (PUBLIC API)
  ---------------------------------- */

  const refreshMeetings = useCallback(async () => {
    if (accountType && token) {
      console.log("🔄 Manually refreshing meetings...");
      await fetchMeetings(accountType, token, true);
    } else {
      console.warn("⚠️ Cannot refresh meetings: missing accountType or token");
    }
  }, [accountType, token, fetchMeetings]);

  /* ----------------------------------
     FETCH LICENSE (CACHED)
     Includes transaction & dynamic limits
  ---------------------------------- */

  const fetchLicense = useCallback(async (
    email: string,
    companyId: string | undefined,
    authToken: string,
    forceRefresh = false
  ): Promise<boolean> => {
    let licenseEmail = email;

    if (companyId) {
      console.log("👥 Staff user detected, fetching company email...");
      const companyEmail = await fetchCompanyEmail(companyId, authToken);
      if (companyEmail) {
        licenseEmail = companyEmail;
        console.log("✅ Using company email for license:", companyEmail);
      }
    }

    if (!forceRefresh && licenseCache.current?.email === licenseEmail) {
      const age = Date.now() - licenseCache.current.timestamp;
      if (age < LICENSE_CACHE_DURATION) {
        console.log("✅ Using cached license data (age:", Math.round(age / 1000), "seconds)");
        const cached = licenseCache.current.data;
        const cachedTransaction = licenseCache.current.transaction;

        if (cached) {
          setLicense(cached);
          setHasActiveLicense(true);
          setUserPlan(cached.licenseTypeId?.name?.toLowerCase() || "free");
          setTransaction(cachedTransaction || null);
        } else {
          setLicense(null);
          setHasActiveLicense(false);
          setUserPlan("free");
          setTransaction(null);
        }
        return !!cached;
      }
    }

    if (isFetchingLicense.current) {
      console.log("⏳ License fetch already in progress, waiting...");
      return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          if (!isFetchingLicense.current) {
            clearInterval(checkInterval);
            resolve(hasActiveLicense);
          }
        }, 100);
      });
    }

    isFetchingLicense.current = true;
    setLicenseLoading(true);
    setTransactionLoading(true);

    try {
      console.log("🔍 Fetching fresh license data for:", licenseEmail);
      const res = await fetch(
        `${LMS_BASE_URL}/api/external/actve-license/${encodeURIComponent(licenseEmail)}?productId=69589df2e70228ef3c25f26a&apiKey=${LMS_API_KEY}`,
        {
          headers: {
            "Content-Type": "application/json",
            "x-api-key": LMS_API_KEY,
          },
        }
      );
      const data = await res.json();

      console.log("📄 License API raw response:", JSON.stringify(data));
      console.log("📄 License API response:", data.success ? "success" : "no active license");

      if (data.success && data.activeLicense?.status === "active") {
        const licenseData: License = {
          status: data.activeLicense.status,
          endDate: data.activeLicense.endDate,
          startDate: data.activeLicense.startDate,
          features: normalizeFeatures(data.features || []),
          licenseTypeId: data.activeLicense.licenseTypeId,
          maxLimits: data.activeLicense.maxLimits,
          paymentStatus: data.activeLicense.paymentStatus,
          ownerUserId: data.activeLicense.ownerUserId,
          licenseId: data.activeLicense._id,
        };

        const planName =
          data.activeLicense.licenseTypeId?.name?.toLowerCase() || "free";

        const transactionData: Transaction | null = data.transaction
          ? {
              _id: data.transaction._id,
              amount: data.transaction.amount,
              transactionType: data.transaction.transactionType,
              createdAt: data.transaction.createdAt,
              orderId: data.transaction.orderId,
            }
          : null;

        console.log("💳 Transaction:", transactionData ? `ID: ${transactionData._id}` : "None");
        console.log("📊 Max Limits:", {
          users: licenseData.maxLimits?.users || licenseData.maxLimits?.["user-limit"],
          participants: licenseData.maxLimits?.["participant-limit"],
          storage: licenseData.maxLimits?.["storage-limit"],
          duration: licenseData.maxLimits?.["meeting-duration-limit"],
        });

        licenseCache.current = {
          data: licenseData,
          timestamp: Date.now(),
          email: licenseEmail,
          transaction: transactionData,
        };

        setLicense(licenseData);
        setHasActiveLicense(true);
        setUserPlan(planName);
        setTransaction(transactionData);

        // ✅ Persist to localStorage so reload doesn't wipe license
        localStorage.setItem("licenseData", JSON.stringify({
          isActive: true,
          plan: planName,
          email: licenseEmail,
        }));

        return true;
      } else {
        console.log("❌ No active license found");

        licenseCache.current = {
          data: null,
          timestamp: Date.now(),
          email: licenseEmail,
          transaction: null,
        };

        setLicense(null);
        setHasActiveLicense(false);
        setUserPlan("free");
        setTransaction(null);
        return false;
      }
    } catch (err) {
      console.error("❌ License fetch failed:", err);

      // ✅ Restore from localStorage if API fails
      const cached = localStorage.getItem("licenseData");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed.email === licenseEmail && parsed.isActive) {
            console.log("✅ Restored license from localStorage cache");
            setHasActiveLicense(true);
            setUserPlan(parsed.plan || "free");
            return true;
          }
        } catch {}
      }

      setLicense(null);
      setHasActiveLicense(false);
      setUserPlan("free");
      setTransaction(null);
      return false;
    } finally {
      setLicenseLoading(false);
      setTransactionLoading(false);
      isFetchingLicense.current = false;
    }
  }, [hasActiveLicense]);

  /* ----------------------------------
     FETCH USER
  ---------------------------------- */

  const fetchUser = useCallback(async (storedToken: string): Promise<{
  email: string;
  type: "user" | "company";
  company_id?: string;
} | null> => {
  console.log("🔐 Fetching user data...");

  if (!storedToken) {
    console.error("❌ No token provided");
    return null;
  }

  try {
    const res = await fetch(`${apiUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${storedToken}`,
        "ngrok-skip-browser-warning": "true",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    console.log("🔐 User fetch response:", res.status);

    // ── Only logout on 401 (invalid/expired token) ──
    // Do NOT logout on 500, 503, network errors, timeouts etc.
    if (res.status === 401) {
      console.warn("🔒 Token invalid or expired — logging out");
      setUser(null);
      setToken(null);
      setAccountType(null);
      setLicense(null);
      setHasActiveLicense(false);
      setUserPlan("free");
      setTransaction(null);
      setMeetings([]);
      setMeetingsError(null);
      setLicenseDashboard(null);
      localStorage.removeItem("token");
      localStorage.removeItem("licenseData"); // ✅ Clear license cache on 401
      licenseCache.current = null;
      meetingsCache.current = null;
      return null;
    }

    if (!res.ok) {
      // Server error or network issue — do NOT logout, just return null silently
      // User stays logged in, next retry may succeed
      console.warn(`⚠️ Auth fetch failed with status ${res.status} — keeping session alive`);
      return null;
    }

    const data = await res.json();
    console.log("✅ User authenticated:", data.email, `(${data.type})`);

    const userData: User = {
      id: data.id,
      name: data.name,
      email: data.email,
      type: data.type as "user" | "company",
      company_id: data.company_id,
    };

    setUser(userData);
    setToken(storedToken);
    setAccountType(data.type);

    return {
      email: data.email,
      type: data.type,
      company_id: data.company_id,
    };

  } catch (err) {
    // Network error, timeout, CORS — do NOT logout
    // Token may still be valid, server just unreachable temporarily
    console.warn("⚠️ Auth fetch error (network/timeout) — keeping session alive:", err);
    return null;
  }
}, []);

  /* ----------------------------------
     AUTH ACTIONS
  ---------------------------------- */

  const login = useCallback(async (newToken: string) => {
    console.log("🔑 Login initiated");

    if (!newToken) {
      console.error("❌ No token provided");
      return;
    }

    setIsAuthLoading(true);
    localStorage.setItem("token", newToken);

    // Step 1: Fetch user (critical path — must complete first)
    const userData = await fetchUser(newToken);

    if (!userData) {
      setIsAuthLoading(false);
      return;
    }

    // Step 2: Load license
    if (isInitialMount.current) {
      // Page reload — check cache, then refresh in background
      console.log("🔄 Page reload - checking cache...");

      const cachedLicense = licenseCache.current;
      if (cachedLicense && cachedLicense.email === userData.email) {
        const age = Date.now() - cachedLicense.timestamp;
        if (age < LICENSE_CACHE_DURATION) {
          console.log("✅ Using cached license from memory");
          if (cachedLicense.data) {
            setLicense(cachedLicense.data);
            setHasActiveLicense(true);
            setUserPlan(cachedLicense.data.licenseTypeId?.name?.toLowerCase() || "free");
            setTransaction(cachedLicense.transaction || null);
          }
        }
      }

      // Mark loaded immediately — don't block UI
      setIsAuthLoading(false);

      // Refresh license in background (dashboard auto-fetches via useEffect)
      fetchLicense(userData.email, userData.company_id, newToken, false).then(
        (hasLicense) => {
          localStorage.setItem("hasActiveLicense", String(hasLicense));
          console.log("📊 Background license refresh complete:", hasLicense);
        }
      );
    } else {
      // Fresh login — wait for license before showing UI
      console.log("🔄 Fresh login - fetching license...");
      const hasLicense = await fetchLicense(
        userData.email,
        userData.company_id,
        newToken,
        true
      );
      localStorage.setItem("hasActiveLicense", String(hasLicense));
      console.log("📊 Login complete - Has license:", hasLicense);
      setIsAuthLoading(false);
    }

    // Step 3: Meetings load lazily when user visits dashboard
  }, [fetchUser, fetchLicense]);

  const logout = useCallback(() => {
    console.log("🚪 Logout initiated");
    setUser(null);
    setToken(null);
    setAccountType(null);
    setLicense(null);
    setHasActiveLicense(false);
    setUserPlan("free");
    setTransaction(null);
    setMeetings([]);
    setMeetingsError(null);
    setLicenseDashboard(null);    // ✅ clear dashboard on logout
    setDashboardLoading(false);
    setIsAuthLoading(false);
    localStorage.removeItem("token");
    localStorage.removeItem("hasActiveLicense");
    localStorage.removeItem("licenseData"); // ✅ Clear license cache
    licenseCache.current = null;
    meetingsCache.current = null;
  }, []);

  const refreshLicense = useCallback(async (forceRefresh = false) => {
    const email = user?.email;
    const companyId = user?.company_id;

    if (!email || !token) {
      console.warn("⚠️ refreshLicense called without user email or token");
      return false;
    }

    console.log("🔄 Refreshing license...");
    const hasLicense = await fetchLicense(email, companyId, token, forceRefresh);
    localStorage.setItem("hasActiveLicense", String(hasLicense));
    return hasLicense;
  }, [user, token, fetchLicense]);

  // ✅ ADD THIS LISTENER HERE
  /* ----------------------------------
     LISTEN FOR CHECKOUT SUCCESS
  ---------------------------------- */
  useEffect(() => {
    const handleActivation = () => {
      console.log("🚀 License Activation Signal received: Re-fetching data...");
      refreshLicense(true); // forceRefresh = true to bypass the 5-min cache
    };

    window.addEventListener("licenseActivated", handleActivation);
    return () => window.removeEventListener("licenseActivated", handleActivation);
  }, [refreshLicense]);

  /* ----------------------------------
     INIT (AUTO LOGIN ON MOUNT)
  ---------------------------------- */

  useEffect(() => {
    console.log("🚀 AuthContext initializing...");

    const initAuth = async () => {
      const storedToken = localStorage.getItem("token");

      if (storedToken) {
        console.log("✅ Found stored token");
        await login(storedToken);
      } else {
        console.log("ℹ️ No stored token");
        setIsAuthLoading(false);
      }

      isInitialMount.current = false;
    };

    initAuth();
  }, []);

  /* ----------------------------------
     LAZY LOAD MEETINGS (ONLY WHEN NEEDED)
  ---------------------------------- */

  useEffect(() => {
    if (!token || isAuthLoading || !accountType) return;

    const shouldFetch =
      !meetingsCache.current ||
      meetingsCache.current.accountType !== accountType ||
      Date.now() - meetingsCache.current.timestamp > MEETINGS_CACHE_DURATION;

    if (shouldFetch) {
      console.log(`👤 ${accountType} ready - loading meetings in background...`);
      fetchMeetings(accountType, token, false);
    } else if (meetingsCache.current) {
      console.log("✅ Meetings already cached, skipping fetch");
      setMeetings(meetingsCache.current.data);
    }
  }, [token, isAuthLoading, accountType, fetchMeetings]);

  /* ----------------------------------
     PROVIDER VALUE
  ---------------------------------- */

  const contextValue: AuthContextType = {
    user,
    token,
    isLoggedIn: !!user && !!token,
    isAuthLoading,
    accountType,

    license,
    licenseLoading,
    hasActiveLicense,
    userPlan,

    getCurrentUserLimit,

    transaction,
    transactionLoading,

    meetings,
    meetingsLoading,
    meetingsError,
    refreshMeetings,

    refreshLicense,

    // ✅ Dashboard — used in Company_Dashboard & MeetingRoom
    licenseDashboard,
    dashboardLoading,
    refreshLicenseDashboard,

    login,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
