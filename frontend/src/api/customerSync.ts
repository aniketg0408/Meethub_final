import API from "./AxiosInstance";

const API_KEY = "my-secret-key-123";

interface SyncCustomerPayload {
  name: string;
  email: string;
  source: string;
  password: string;
} 

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  success: boolean;
  message: string;
  customer?: {
    name: string;
    email: string;
    customerId: string;
  };
}

export const syncCustomer = async (data: SyncCustomerPayload) => {
  const res = await API.post(
    "/api/external/customer-sync",
    data,
    {
      headers: { "x-api-key": API_KEY },
    }
  );
  return res.data;
};

export const checkCustomerExists = async (email: string): Promise<boolean> => {
  const res = await API.post(
    "/api/external/customer-exists",
    { email },
    {
      headers: { "x-api-key": API_KEY },
    }
  );
  return res.data.exists;
};

export const loginCustomer = async (data: LoginPayload): Promise<LoginResponse> => {
  const res = await API.post(
    "/api/external/customer-login",
    data,
    {
      headers: { "x-api-key": API_KEY },
    }
  );
  return res.data;
};

// ── Password Reset ────────────────────────────────────────────────────────────
// Called by ResetPassword.tsx after token is validated
// Ask your backend dev to expose: POST /api/external/customer-update-password
// Body: { email, password }  →  Response: { success: true }
export const updateCustomerPassword = async (
  email: string,
  password: string
): Promise<void> => {
  const res = await API.post(
    "/api/external/customer-update-password",
    { email, password },
    {
      headers: { "x-api-key": API_KEY },
    }
  );

  if (!res.data?.success) {
    throw new Error(res.data?.message || "Failed to update password");
  }
};