import axios from "axios";
import API from "./AxiosInstance";

// Get logged-in user details
export const fetchUser = async () => {
  const token = localStorage.getItem("token");

  const res = await API.get(`/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  return res.data.data;
};

// Login user
export const loginUser = async (email: string, password: string) => {
  const res = await API.post(`/api/auth/login`, {
    email,
    password
  });

  if (res.data.token) {
    localStorage.setItem("token", res.data.token);
    localStorage.setItem("user", JSON.stringify(res.data.user));
    localStorage.setItem("userData", JSON.stringify(res.data.user));
    // ⚠️ Do NOT set hasActiveLicense here — it is only set after a real
    // license check via the /api/external/actve-license endpoint.
    // Setting it here would make every new user appear to have an active plan.
  }

  return res.data;
};

// Register user
export const registerUser = async (name: string, email: string, password: string, orgName?: string) => {
  const res = await API.post(`/api/auth/register`, {
    name,
    email,
    password,
    orgName
  });

  if (res.data.token) {
    localStorage.setItem("token", res.data.token);
    localStorage.setItem("user", JSON.stringify(res.data.user));
    localStorage.setItem("userData", JSON.stringify(res.data.user));
    // ⚠️ Do NOT set hasActiveLicense here — new users have no plan yet.
    // They must go through the pricing/checkout flow first.
  }

  return res.data;
};

// Logout user
export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("userData");
  // Clear license cache so the next user session starts clean
  localStorage.removeItem("hasActiveLicense");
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