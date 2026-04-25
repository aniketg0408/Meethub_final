import { Mic2, Clock, FileText, Users, TrendingUp } from "lucide-react";
import { UserMenu } from "./UserMenu";
import { useState } from "react";
import { MyAccount } from "./dashboard/MyAccount";
import { Billing } from "./dashboard/Billing";
import { Support } from "./dashboard/Support";



interface DashboardProps {
  userEmail: string;
  onLogout: () => void;
}

export function Dashboard({ userEmail, onLogout }: DashboardProps) {
    const [activePage, setActivePage] = useState<
  "dashboard" | "account" | "billing" | "support"
>("dashboard");
  const stats = [
    { label: "Total Meetings", value: "24", icon: Mic2, color: "bg-blue-100 text-blue-600" },
    { label: "Hours Transcribed", value: "48.5", icon: Clock, color: "bg-purple-100 text-purple-600" },
    { label: "Documents", value: "156", icon: FileText, color: "bg-teal-100 text-teal-600" },
    { label: "Participants", value: "89", icon: Users, color: "bg-amber-100 text-amber-600" },
  ];



  const recentMeetings = [
    { title: "Weekly Team Sync", date: "Dec 6, 2025", duration: "45 min", participants: 8 },
    { title: "Product Planning", date: "Dec 5, 2025", duration: "1h 15min", participants: 5 },
    { title: "Client Presentation", date: "Dec 4, 2025", duration: "30 min", participants: 12 },
    { title: "Sprint Review", date: "Dec 3, 2025", duration: "1h", participants: 6 },
  ];

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Dashboard Header */}
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-40 backdrop-blur-sm bg-white/90">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center">
                <Mic2 className="h-4 w-4 text-white" />
              </div>
              <span className="font-display text-neutral-900">
                Meethub
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-6">
              <button
                onClick={() => setActivePage("dashboard")}
                className={`text-sm transition-colors ${
                  activePage === "dashboard"
                    ? "text-blue-600 font-medium"
                    : "text-neutral-700 hover:text-blue-600"
                }`}
              >
                Dashboard
              </button>

              <button
                onClick={() => setActivePage("account")}
                className={`text-sm transition-colors ${
                  activePage === "account"
                    ? "text-blue-600 font-medium"
                    : "text-neutral-700 hover:text-blue-600"
                }`}
              >
                My Account
              </button>

              <button
                onClick={() => setActivePage("billing")}
                className={`text-sm transition-colors ${
                  activePage === "billing" 
                    ? "text-blue-600 font-medium"
                    : "text-neutral-700 hover:text-blue-600"
                }`}
              >
                Billing
              </button>

              <button
                onClick={() => setActivePage("support")}
                className={`text-sm transition-colors ${
                  activePage === "support"
                    ? "text-blue-600 font-medium"
                    : "text-neutral-700 hover:text-blue-600"
                }`}
              >
                Support
              </button>
            </nav>


            <UserMenu userEmail={userEmail} onLogout={onLogout} />
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
{/* Dashboard Content */}
<main className="max-w-7xl mx-auto px-6 py-8">
  {/* ================= DASHBOARD ================= */}
  {activePage === "dashboard" && (
    <>
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-neutral-900 mb-2">
          Welcome back, {userEmail.split("@")[0]}
        </h1>
        <p className="text-neutral-600">
          Here's what's happening with your meetings today
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl p-6 shadow-sm border border-neutral-200 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div
                className={`h-12 w-12 rounded-xl ${stat.color} flex items-center justify-center`}
              >
                <stat.icon className="h-6 w-6" />
              </div>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </div>
            <p className="text-neutral-600 text-sm mb-1">{stat.label}</p>
            <p className="text-neutral-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Meetings */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-neutral-200">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-neutral-900">Recent Meetings</h2>
          <button className="text-sm text-blue-600 hover:text-blue-700 transition-colors">
            View all
          </button>
        </div>

        <div className="space-y-4">
          {recentMeetings.map((meeting, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 rounded-xl hover:bg-neutral-50 transition-colors cursor-pointer border border-neutral-100"
            >
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Mic2 className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-neutral-900">
                    {meeting.title}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {meeting.date} • {meeting.duration}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-neutral-400" />
                <span className="text-sm text-neutral-600">
                  {meeting.participants}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <button className="bg-gradient-to-br from-blue-600 to-blue-500 text-white rounded-2xl p-6 hover:shadow-lg transition-all hover:-translate-y-0.5">
          <Mic2 className="h-8 w-8 mb-3" />
          <p className="mb-1">Start New Meeting</p>
          <p className="text-sm text-blue-100">
            Begin recording and transcription
          </p>
        </button>

        <button className="bg-white border border-neutral-200 rounded-2xl p-6 hover:shadow-md transition-all hover:-translate-y-0.5">
          <FileText className="h-8 w-8 text-neutral-700 mb-3" />
          <p className="text-neutral-900 mb-1">View Documents</p>
          <p className="text-sm text-neutral-600">
            Access all transcripts
          </p>
        </button>

        <button className="bg-white border border-neutral-200 rounded-2xl p-6 hover:shadow-md transition-all hover:-translate-y-0.5">
          <Users className="h-8 w-8 text-neutral-700 mb-3" />
          <p className="text-neutral-900 mb-1">Manage Team</p>
          <p className="text-sm text-neutral-600">
            Invite and organize members
          </p>
        </button>
      </div>
    </>
  )}

  {/* ================= MY ACCOUNT ================= */}
  {activePage === "account" && <MyAccount userEmail={userEmail} />}

  {/* ================= BILLING ================= */}
  {activePage === "billing" && (
  <Billing userEmail={userEmail} />
)}

  {/* ================= SUPPORT ================= */}
  {activePage === "support" && <Support />}
</main>

    </div>
  );
}
