import { useState, useContext } from "react";
import { Users, UserPlus, Mail, Calendar, Shield, Loader2, RefreshCw, Plus, ShieldCheck, Trash2, TrendingUp } from "lucide-react";
import { sendUserHeartbeat } from "../../api/heartbeat";
import { AuthContext } from "../../src/context/AuthContext";
import { AddUsersModal } from "./Addusersmodal";
import { MeetingConfirmPopup } from "../MeetingConfirmPopup";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  is_company_admin: boolean;
  is_active: boolean;
}

interface ManageTeamProps {
  companyId: string;
  companyEmail: string;
  token: string;
  teamMembers: TeamMember[];
  loading: boolean;
  error: string | null;
  onRefresh: () => Promise<void>;
}

export function ManageTeam({
  companyId,
  companyEmail,
  token,
  teamMembers,
  loading,
  error,
  onRefresh,
}: ManageTeamProps) {
  const [showRegisterForm, setShowRegisterForm]   = useState(false);
  const [showAddUsersModal, setShowAddUsersModal] = useState(false);

  const [confirmPopup, setConfirmPopup] = useState<{
    type: "block" | "remove" | "unblock";
    action: () => Promise<void>;
  } | null>(null);

  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionError, setActionError]     = useState<string | null>(null);

  const { license, getCurrentUserLimit } = useContext(AuthContext);

  const ownerUserId  = license?.ownerUserId;
  const licenseId    = license?.licenseId;
  const maxUsers     = getCurrentUserLimit();
  const pricePerUser = license?.licenseTypeId?.price?.amount || 0;
  const planName     = license?.licenseTypeId?.name || "";

  const [registerForm, setRegisterForm] = useState({
    name: "", email: "", password: "", is_company_admin: false,
  });
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError]     = useState<string | null>(null);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  const usedSlots      = teamMembers.length + 1;
  const remainingSlots = maxUsers - usedSlots;
  const canAddMore     = remainingSlots > 0;

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterLoading(true);
    setRegisterError(null);
    setRegisterSuccess(false);
    try {
      const response = await fetch(`${apiUrl}/auth/register-staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
        body: JSON.stringify(registerForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Registration failed");
      setRegisterSuccess(true);
      setRegisterForm({ name: "", email: "", password: "", is_company_admin: false });
      await onRefresh();
      if (ownerUserId && licenseId) await sendUserHeartbeat(ownerUserId, licenseId, 1);
      setTimeout(() => { setShowRegisterForm(false); setRegisterSuccess(false); }, 2000);
    } catch (err) {
      setRegisterError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleRemoveStaff = async (userId: string) => {
    setActionLoading(userId); setActionError(null);
    try {
      const res = await fetch(`${apiUrl}/company/${companyId}/staff/${userId}/remove`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to remove staff");
      await onRefresh();
      if (ownerUserId && licenseId) await sendUserHeartbeat(ownerUserId, licenseId, -1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to remove staff");
    } finally { setActionLoading(null); }
  };

  const handleBlockStaff = async (userId: string) => {
    setActionLoading(userId); setActionError(null);
    try {
      const res = await fetch(`${apiUrl}/company/${companyId}/staff/${userId}/block`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to block staff");
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to block staff");
    } finally { setActionLoading(null); }
  };

  const handleUnblockStaff = async (userId: string) => {
    setActionLoading(userId); setActionError(null);
    try {
      const res = await fetch(`${apiUrl}/company/${companyId}/staff/${userId}/unblock`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to unblock staff");
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to unblock staff");
    } finally { setActionLoading(null); }
  };

  return (
    <div className="space-y-6">

      {/* ── Confirm Popup ── */}
      {confirmPopup && (
        <MeetingConfirmPopup
          type={confirmPopup.type}
          onConfirm={async () => { await confirmPopup.action(); setConfirmPopup(null); }}
          onCancel={() => setConfirmPopup(null)}
        />
      )}

      {/* ── Add Users Modal ── */}
      <AddUsersModal
        isOpen={showAddUsersModal}
        onClose={() => setShowAddUsersModal(false)}
        currentUserLimit={maxUsers}
        usedSlots={usedSlots}
        planName={planName}
        pricePerUser={pricePerUser}
        onSuccess={async () => { await onRefresh(); }}
      />

      {/* ── Page Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 mb-1">Manage Team</h1>
          <p className="text-neutral-500 text-xs">
            {usedSlots} of {maxUsers} seats used · {remainingSlots} remaining
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onRefresh}
            disabled={loading}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", background: "#0a1628", border: "none", borderRadius: 9, fontSize: 12, fontWeight: 600, color: "#fff", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1, fontFamily: "inherit" }}
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {canAddMore && !showRegisterForm && (
            <button
              onClick={() => setShowRegisterForm(true)}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", background: "#0a1628", border: "none", borderRadius: 9, fontSize: 12, fontWeight: 600, color: "#fff", cursor: "pointer", fontFamily: "inherit" }}
            >
              <UserPlus className="h-3 w-3" />
              Add Staff
            </button>
          )}
        </div>
      </div>

      {/* ── Seat Usage Card ── */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-neutral-200">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-neutral-900">Seat Usage</p>
              <p className="text-xs text-neutral-500">{usedSlots} of {maxUsers} seats filled</p>
            </div>
          </div>
          <span className="text-xs font-semibold text-blue-600">{Math.round((usedSlots / maxUsers) * 100)}%</span>
        </div>
        <div className="w-full bg-neutral-200 rounded-full h-2">
          <div
            className="h-2 rounded-full bg-blue-600 transition-all"
            style={{ width: `${Math.min((usedSlots / maxUsers) * 100, 100)}%` }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm font-medium">
            {!canAddMore ? (
              <span className="text-red-500 text-sm">⚠ All seats are filled</span>
            ) : remainingSlots === 1 ? (
              <span className="text-amber-600">1 seat remaining</span>
            ) : (
              <span className="text-green-600">{remainingSlots} seats available</span>
            )}
          </p>
          <button
            onClick={() => setShowAddUsersModal(true)}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", background: "#0a1628", border: "none", borderRadius: 9, fontSize: 12, fontWeight: 600, color: "#fff", cursor: "pointer", fontFamily: "inherit" }}
          >
            <TrendingUp className="h-3 w-3" />
            Add More Seats
          </button>
        </div>
      </div>

      {/* ── Action Error ── */}
      {actionError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between">
          <p className="text-red-700 text-sm">{actionError}</p>
          <button onClick={() => setActionError(null)} className="text-red-400 hover:text-red-600 ml-3 text-lg">✕</button>
        </div>
      )}

      {/* ── Register Form ── */}
      {showRegisterForm && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-neutral-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Register New Staff Member</h2>
              <p className="text-sm text-neutral-500 mt-0.5">They'll receive login credentials via email</p>
            </div>
            <button
              onClick={() => { setShowRegisterForm(false); setRegisterError(null); setRegisterSuccess(false); }}
              className="text-neutral-400 hover:text-neutral-600 text-xl leading-none"
            >✕</button>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={registerForm.name}
                onChange={e => setRegisterForm({ ...registerForm, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Jane Smith"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={registerForm.email}
                onChange={e => setRegisterForm({ ...registerForm, email: e.target.value })}
                className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="jane@company.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Password</label>
              <input
                type="password"
                value={registerForm.password}
                onChange={e => setRegisterForm({ ...registerForm, password: e.target.value })}
                className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Min. 6 characters"
                required
                minLength={6}
              />
            </div>
            <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="is_company_admin"
                  checked={registerForm.is_company_admin}
                  onChange={e => setRegisterForm({ ...registerForm, is_company_admin: e.target.checked })}
                  className="mt-0.5 h-4 w-4 text-blue-600 border-neutral-300 rounded"
                />
                <div>
                  <label htmlFor="is_company_admin" className="block text-sm font-medium text-neutral-900 cursor-pointer">
                    Make Company Admin
                  </label>
                  <p className="text-xs text-neutral-500 mt-0.5">Admins can manage team members and settings</p>
                </div>
              </div>
            </div>

            {registerError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-700 text-sm">{registerError}</p>
              </div>
            )}
            {registerSuccess && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-green-700 text-sm">✓ Staff member registered successfully!</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={registerLoading}
                className="flex-1 px-4 py-2.5 bg-black text-white rounded-lg hover:bg-black disabled:opacity-50 flex items-center justify-center gap-2 text-sm font-medium transition-colors"
              >
                {registerLoading ? <><Loader2 className="h-4 w-4 animate-spin" />Registering...</> : 'Register Staff Member'}
              </button>
              <button
                type="button"
                onClick={() => { setShowRegisterForm(false); setRegisterError(null); }}
                className="px-4 py-2.5 border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Team Members List ── */}
      {/* ── Team Members List ── */}
      <div className="overflow-hidden" style={{ background: 'transparent' }}>
        <div className="pb-4">
          <h2 className="text-base font-semibold text-neutral-900">Team Members</h2>
          <p className="text-neutral-500 text-xs mt-0.5">Manage your company staff accounts</p>
        </div>

        {loading ? (
          <div className="p-12 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            <p className="text-neutral-500 text-sm">Loading team members...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <p className="text-red-600 text-sm mb-3">{error}</p>
            <button onClick={onRefresh} className="px-4 py-2 bg-black-600 text-white rounded-lg text-sm hover:bg-black-700 transition-colors">
              Try Again
            </button>
          </div>
        ) : teamMembers.length === 0 ? (
          <div className="py-8 text-center">
            <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-sm font-semibold text-gray-800 mb-1">
              No team members found
            </h3>
            <p className="text-gray-500 text-xs">
              Add staff members to start managing your team
            </p>
          </div>

        ) : (
          <div className="divide-y divide-neutral-100">

            {/* Company Owner row */}
            <div className="flex items-center gap-4 px-6 py-4 bg-blue-50">
              <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm shrink-0">
                {companyEmail.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-neutral-900">You (Company Owner)</p>
                  <span className="px-2 py-0.5 bg-blue-600 text-white text-xs rounded-full font-medium">Owner</span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Mail className="h-3 w-3 text-neutral-400" />
                  <p className="text-xs text-neutral-500 truncate">{companyEmail}</p>
                </div>
              </div>
            </div>

            {/* Staff rows */}
            {teamMembers.map(member => (
              <div
                key={member.id}
                className={`flex items-center gap-4 px-6 py-4 transition-all duration-200 rounded-2xl  ${
                  !member.is_active
                    ? 'bg-red-50'
                    : 'hover:bg-neutral-50 hover:border hover:border-neutral-200'
                }`}
              >
                <div className={`h-10 w-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${
                  !member.is_active ? 'bg-red-200 text-red-700' : 'bg-neutral-200 text-neutral-700'
                }`}>
                  {member.name.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-neutral-900 truncate">{member.name}</p>
                    {member.is_company_admin && (
                      <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full font-medium">Admin</span>
                    )}
                    {!member.is_active && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-medium">Blocked</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <div className="flex items-center gap-1">
                      <Mail className="h-3 w-3 text-neutral-400" />
                      <p className="text-xs text-neutral-500 truncate">{member.email}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-neutral-400" />
                      <p className="text-xs text-neutral-500">Joined {new Date(member.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {actionLoading === member.id ? (
                    <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
                  ) : (
                    <>
                      {member.is_active ? (
                        <button
                          onClick={() => setConfirmPopup({ type: 'block', action: () => handleBlockStaff(member.id) })}
                          className="p-2 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Block staff member"
                        >
                          <Shield className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmPopup({ type: 'unblock', action: () => handleUnblockStaff(member.id) })}
                          className="p-2 rounded-lg text-neutral-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
                          title="Unblock staff member"
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => setConfirmPopup({ type: 'remove', action: () => handleRemoveStaff(member.id) })}
                        className="p-2 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Remove staff member"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}