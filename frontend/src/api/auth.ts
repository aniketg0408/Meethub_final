import { BACKEND_BASE_URL } from "./backendBaseUrl";

async function backendRequest(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BACKEND_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || data?.message || `Request failed: ${res.status}`);
  }

  return data;
}

// Get logged-in user details
export const fetchUser = async () => {
  const token = localStorage.getItem("token");
  return await backendRequest("/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
};

// Login user
export const loginUser = async (email: string, password: string) => {
  const data = await backendRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });

  // Store token and user data
  if (data.access_token) {
    localStorage.setItem("token", data.access_token);
  }

  return data;
};

// Register user
export const registerUser = async (name: string, email: string, password: string, orgName?: string) => {
  return await backendRequest("/auth/register-client", {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password,
      orgName,
    }),
  });
};

// Logout user
export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("userData");
  window.location.href = "/login";
};

// Check if user is authenticated
export const isAuthenticated = () => {
  const token = localStorage.getItem("token");
  return !!token;
};

// Get user from localStorage (no API call)
export const getStoredUser = () => {
  const userDataStr = localStorage.getItem("user");
  if (!userDataStr) return null;
  
  try {
    return JSON.parse(userDataStr);
  } catch (error) {
    console.error("Failed to parse user data:", error);
    return null;
  }
};

// Add this to the bottom of src/api/auth.ts

// Update password directly via LMS (No OTP required)
export const updatePasswordLMS = async (email: string, password: string) => {
  return await backendRequest("/password-reset/link-reset", {
    method: "POST",
    body: JSON.stringify({
      email,
      new_password: password,
      account_type: "auto",
    }),
  });
};
