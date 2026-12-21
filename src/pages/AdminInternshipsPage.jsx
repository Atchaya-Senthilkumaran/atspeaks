import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Lock,
  Search,
  Download,
  FileText,
  LogOut,
  Eye,
  X,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Users,
  Clock,
  Award,
  TrendingUp,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  Save,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  MessageSquare,
  Briefcase,
  LayoutDashboard,
  Kanban,
  FileSpreadsheet,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  Home
} from "lucide-react";
import API_URL from "../config/api";

const STATUS_OPTIONS = [
  "Submitted",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected"
];

const STATUS_STYLE = {
  Submitted: {
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
    bar: "bg-sky-500"
  },
  "Under Review": {
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-500",
    bar: "bg-amber-500"
  },
  Shortlisted: {
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    dot: "bg-purple-500",
    bar: "bg-purple-500"
  },
  "Interview Scheduled": {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-500",
    bar: "bg-indigo-500"
  },
  Selected: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500"
  },
  Rejected: {
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
    bar: "bg-rose-500"
  }
};

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "candidates", label: "Candidates", icon: Users },
  { id: "pipeline", label: "Pipeline Board", icon: Kanban },
  { id: "exports", label: "Exports & Reports", icon: FileSpreadsheet }
];

const TOKEN_STORAGE_KEY = "atspeaks_intern_admin_token";

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const formatUrl = (url = "") => {
  const trimmed = String(url).trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const digitsOnly = (val = "") => String(val).replace(/\D/g, "");

export default function AdminInternshipsPage() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Navigation & layout state
  const [activeView, setActiveView] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Data state (full list for analytics/pipeline + filtered view derived client-side or synced)
  const [allApplications, setAllApplications] = useState([]);
  const [summary, setSummary] = useState({ total: 0, statusCounts: {} });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedApp, setSelectedApp] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [updatingId, setUpdatingId] = useState("");
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3000);
  }, []);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setAllApplications([]);
    setSelectedApp(null);
  }, []);

  const fetchApplications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/intern-applications`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load applications.");
      }
      setAllApplications(json.data || []);
      setSummary(json.summary || { total: 0, statusCounts: {} });
    } catch (err) {
      setError(err.message || "Failed to load applications.");
    } finally {
      setLoading(false);
    }
  }, [token, handleLogout]);

  useEffect(() => {
    if (token) {
      fetchApplications();
    }
  }, [token, fetchApplications]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, sortBy, pageSize]);

  useEffect(() => {
    if (selectedApp) {
      setNotesDraft(selectedApp.adminNotes || "");
    }
  }, [selectedApp]);

  // Client-side filtered + sorted applications for instant snappy UX
  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allApplications.filter((app) => {
      if (statusFilter && app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (app.applicationId || "").toLowerCase().includes(q) ||
        (app.personalInfo?.fullName || "").toLowerCase().includes(q) ||
        (app.personalInfo?.email || "").toLowerCase().includes(q) ||
        (app.personalInfo?.mobileNumber || "").toLowerCase().includes(q) ||
        (app.education?.collegeName || "").toLowerCase().includes(q)
      );
    });

    if (sortBy === "oldest") {
      list.sort(
        (a, b) =>
          new Date(a.submittedAt || a.createdAt) - new Date(b.submittedAt || b.createdAt)
      );
    } else if (sortBy === "name") {
      list.sort((a, b) =>
        (a.personalInfo?.fullName || "").localeCompare(b.personalInfo?.fullName || "")
      );
    } else {
      list.sort(
        (a, b) =>
          new Date(b.submittedAt || b.createdAt) - new Date(a.submittedAt || a.createdAt)
      );
    }
    return list;
  }, [allApplications, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredApplications.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedApplications = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredApplications.slice(start, start + pageSize);
  }, [filteredApplications, currentPage, pageSize]);

  // Analytics derived from allApplications
  const analytics = useMemo(() => {
    const skillCounts = {};
    const durationCounts = {};
    for (const app of allApplications) {
      for (const sk of app.experienceAndSkills?.strongestSkills || []) {
        skillCounts[sk] = (skillCounts[sk] || 0) + 1;
      }
      const dur = app.availability?.preferredDuration;
      if (dur) {
        durationCounts[dur] = (durationCounts[dur] || 0) + 1;
      }
    }
    const topSkills = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const durations = Object.entries(durationCounts).sort((a, b) => b[1] - a[1]);
    return { topSkills, durations };
  }, [allApplications]);

  const pendingReviewCount =
    (summary.statusCounts?.Submitted || 0) + (summary.statusCounts?.["Under Review"] || 0);
  const pipelineAdvancedCount =
    (summary.statusCounts?.Shortlisted || 0) +
    (summary.statusCounts?.["Interview Scheduled"] || 0) +
    (summary.statusCounts?.Selected || 0);
  const shortlistRate =
    summary.total > 0 ? Math.round((pipelineAdvancedCount / summary.total) * 100) : 0;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch(`${API_URL}/api/intern-applications/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Invalid credentials.");
      }
      sessionStorage.setItem(TOKEN_STORAGE_KEY, json.token);
      setToken(json.token);
      setPassword("");
    } catch (err) {
      setLoginError(err.message || "Login failed.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleStatusChange = async (applicationId, newStatus) => {
    setUpdatingId(applicationId);
    try {
      const res = await fetch(
        `${API_URL}/api/intern-applications/${encodeURIComponent(applicationId)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status: newStatus })
        }
      );
      if (res.status === 401) {
        handleLogout();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update status.");
      }
      setAllApplications((prev) =>
        prev.map((a) => (a.applicationId === applicationId ? { ...a, status: newStatus } : a))
      );
      if (selectedApp?.applicationId === applicationId) {
        setSelectedApp((prev) => ({ ...prev, status: newStatus }));
      }
      showToast(`Moved to "${newStatus}"`);
      fetchApplications();
    } catch (err) {
      showToast(err.message || "Could not update status.", "error");
    } finally {
      setUpdatingId("");
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedApp) return;
    setSavingNotes(true);
    try {
      const res = await fetch(
        `${API_URL}/api/intern-applications/${encodeURIComponent(
          selectedApp.applicationId
        )}/notes`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ adminNotes: notesDraft })
        }
      );
      if (res.status === 401) {
        handleLogout();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to save notes.");
      }
      setAllApplications((prev) =>
        prev.map((a) =>
          a.applicationId === selectedApp.applicationId ? { ...a, adminNotes: notesDraft } : a
        )
      );
      setSelectedApp((prev) => ({ ...prev, adminNotes: notesDraft }));
      showToast("Recruiter notes saved");
    } catch (err) {
      showToast(err.message || "Could not save notes.", "error");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleExportCsv = (overrideStatus) => {
    const params = new URLSearchParams();
    const effectiveStatus = overrideStatus !== undefined ? overrideStatus : statusFilter;
    if (effectiveStatus) params.set("status", effectiveStatus);
    if (overrideStatus === undefined && search.trim()) params.set("search", search.trim());
    params.set("token", token);
    window.open(`${API_URL}/api/intern-applications/export/csv?${params.toString()}`, "_blank");
    showToast(
      effectiveStatus
        ? `Exporting "${effectiveStatus}" candidates CSV...`
        : "Exporting applications CSV..."
    );
  };

  const getFileUrl = (applicationId, type = "resume", inline = false) => {
    return `${API_URL}/api/intern-applications/${encodeURIComponent(
      applicationId
    )}/file?type=${type}${inline ? "&inline=1" : ""}&token=${encodeURIComponent(token)}`;
  };

  const copyApplicationId = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      showToast(`Copied ${id}`);
      setTimeout(() => setCopiedId(""), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const openCandidateDrawer = (app, tab = "overview") => {
    setSelectedApp(app);
    setActiveTab(tab);
  };

  const navigateTo = (viewId, stageFilter = null) => {
    setActiveView(viewId);
    if (stageFilter !== null) {
      setStatusFilter(stageFilter);
    }
    setMobileNavOpen(false);
  };

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === activeView) || NAV_ITEMS[0];

  // ================= EXECUTIVE SPLIT LOGIN SCREEN =================
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
        {/* Left Brand Showcase Panel */}
        <div className="hidden lg:flex lg:w-[44%] bg-gradient-to-br from-[#1f3492] via-[#342f8f] to-[#c8348f] text-white p-12 flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#c8348f]/30 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center font-extrabold text-sm">
                AT
              </div>
              <div>
                <p className="font-extrabold text-base tracking-tight">AT Speaks</p>
                <p className="text-[11px] text-white/75 uppercase tracking-widest">
                  Talent Operations
                </p>
              </div>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white bg-white/10 px-3.5 py-2 rounded-full border border-white/20 transition-all"
            >
              <Home className="w-3.5 h-3.5" />
              Main Website
            </Link>
          </div>

          <div className="relative z-10 space-y-6 max-w-md">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/20 text-xs font-bold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Applicant Tracking Console
            </div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight hyphens-none">
              Hire Top Sales &amp; Growth Talent Faster.
            </h1>
            <p className="text-sm text-white/85 leading-relaxed hyphens-none">
              Review candidate sales assessments, preview resumes inline, collaborate with
              recruiter notes, and track every applicant from submission to onboarding.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl bg-white/10 border border-white/20 p-4">
                <p className="text-xs font-bold text-pink-200 uppercase tracking-wider">
                  Pipeline View
                </p>
                <p className="mt-1 text-sm font-semibold">Kanban &amp; Directory</p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/20 p-4">
                <p className="text-xs font-bold text-sky-200 uppercase tracking-wider">
                  Evaluation
                </p>
                <p className="mt-1 text-sm font-semibold">Inline PDF &amp; Notes</p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-white/70">
            © {new Date().getFullYear()} AT Speaks &bull; Educate. Evolve. Empower.
          </p>
        </div>

        {/* Right Sign-In Form */}
        <div className="flex-1 flex flex-col justify-center items-center p-5 sm:p-10">
          <div className="w-full max-w-md space-y-6">
            <div className="lg:hidden flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1f3492]"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to Website
              </Link>
              <Link
                to="/careers/sales-intern"
                className="text-xs font-semibold text-[#c8348f] hover:underline"
              >
                Careers Page
              </Link>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-200/60 p-7 sm:p-9 space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1f3492] to-[#c8348f] text-white flex items-center justify-center shadow-md flex-shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 hyphens-none">
                    Recruiter Sign In
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 hyphens-none">
                    Access the AT Speaks Sales Intern ATS
                  </p>
                </div>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {loginError && (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs sm:text-sm text-rose-800 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span className="hyphens-none">{loginError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 hyphens-none">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1f3492]/20 focus:border-[#1f3492]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 hyphens-none">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full rounded-xl border border-slate-300 pl-3.5 pr-11 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1f3492]/20 focus:border-[#1f3492]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="!min-h-[36px] !p-2 absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 rounded-lg"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#1f3492] to-[#c8348f] text-white font-bold text-sm shadow-lg shadow-[#1f3492]/25 hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-60 transition-all hyphens-none"
                >
                  {loggingIn ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Authenticating...
                    </span>
                  ) : (
                    "Enter Talent Console"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= SIDEBAR CONTENT (SHARED DESKTOP + MOBILE DRAWER) =================
  const renderSidebarContent = (isMobileDrawer = false) => {
    const collapsed = !isMobileDrawer && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-slate-900 text-slate-200 select-none">
        {/* Sidebar Brand Header */}
        <div
          className={`px-4 py-3.5 border-b border-slate-800 flex items-center ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1f3492] to-[#c8348f] text-white flex items-center justify-center font-extrabold text-xs shadow-md flex-shrink-0">
                AT
              </div>
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-white truncate">AT Speaks</p>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-pink-300 truncate">
                  Careers ATS
                </p>
              </div>
            </div>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="!min-h-[34px] !p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="!min-h-[34px] !p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto ats-sidebar-scroll px-3 py-3 space-y-4">
          {/* Primary Workspace Views */}
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Workspace
              </p>
            )}
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full !min-h-[36px] flex items-center ${
                    collapsed ? "justify-center !px-2" : "justify-between !px-3"
                  } !py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all hyphens-none ${
                    isActive
                      ? "bg-gradient-to-r from-[#1f3492] to-[#c8348f] text-white shadow-lg shadow-[#1f3492]/30"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.id === "candidates" && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                        isActive ? "bg-white/20 text-white" : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {summary.total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Stage Shortcuts */}
          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Hiring Stages
              </p>
            )}
            <button
              type="button"
              onClick={() => navigateTo("candidates", "")}
              title={collapsed ? `All Applicants (${summary.total})` : undefined}
              className={`w-full !min-h-[30px] flex items-center ${
                collapsed ? "justify-center !px-2" : "justify-between !px-3"
              } !py-1.5 rounded-lg text-xs font-medium transition-colors hyphens-none ${
                activeView === "candidates" && statusFilter === ""
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/60"
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-slate-400 flex-shrink-0" />
                {!collapsed && <span>All Stages</span>}
              </span>
              {!collapsed && <span className="tabular-nums text-[11px]">{summary.total}</span>}
            </button>

            {STATUS_OPTIONS.map((st) => {
              const style = STATUS_STYLE[st];
              const count = summary.statusCounts?.[st] ?? 0;
              const isSelectedStage = activeView === "candidates" && statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => navigateTo("candidates", st)}
                  title={collapsed ? `${st} (${count})` : undefined}
                  className={`w-full !min-h-[30px] flex items-center ${
                    collapsed ? "justify-center !px-2" : "justify-between !px-3"
                  } !py-1.5 rounded-lg text-xs font-medium transition-colors hyphens-none ${
                    isSelectedStage
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${style.dot}`} />
                    {!collapsed && <span className="truncate">{st}</span>}
                  </span>
                  {!collapsed && <span className="tabular-nums text-[11px]">{count}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer Links */}
        <div className="p-3 border-t border-slate-800 space-y-1">
          <a
            href="/careers/sales-intern"
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? "Open Public Careers Page" : undefined}
            className={`w-full !min-h-[32px] flex items-center ${
              collapsed ? "justify-center !px-2" : "justify-between !px-3"
            } !py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors`}
          >
            <span className="inline-flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-pink-400 flex-shrink-0" />
              {!collapsed && <span>Public Careers Page</span>}
            </span>
            {!collapsed && <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />}
          </a>

          <Link
            to="/"
            title={collapsed ? "Main Website" : undefined}
            className={`w-full !min-h-[32px] flex items-center ${
              collapsed ? "justify-center !px-2" : "gap-2 !px-3"
            } !py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors`}
          >
            <Home className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>AT Speaks Home</span>}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Sign Out" : undefined}
            className={`w-full !min-h-[34px] flex items-center ${
              collapsed ? "justify-center !px-2" : "gap-2 !px-3"
            } !py-1.5 rounded-lg text-xs font-semibold text-rose-300 hover:text-rose-200 hover:bg-rose-500/15 transition-colors`}
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  // ================= MAIN AUTHENTICATED ATS WORKSPACE =================
  return (
    <div className="min-h-screen flex bg-slate-100/70 text-slate-900">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[70] px-4 py-2.5 rounded-2xl shadow-2xl border text-xs sm:text-sm font-semibold flex items-center gap-2 animate-fade-in ${
            toast.type === "error"
              ? "bg-rose-600 text-white border-rose-500"
              : "bg-slate-900 text-white border-slate-700"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Desktop Fixed Sidebar (stays locked full-height regardless of scroll) */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-40 transition-all duration-300 border-r border-slate-800 ${
          sidebarCollapsed ? "w-[76px]" : "w-[260px]"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Out Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[270px] max-w-[85vw] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[260px]"
        }`}
      >
        {/* Sticky Workspace Topbar with Breadcrumbs */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            {/* Left: Mobile Menu + Breadcrumbs */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden !min-h-[38px] !p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex-shrink-0"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => navigateTo("overview", "")}
                  className="!min-h-0 !p-0 text-slate-500 hover:text-[#1f3492] font-medium transition-colors"
                >
                  AT Speaks
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <button
                  type="button"
                  onClick={() => navigateTo("overview", "")}
                  className="!min-h-0 !p-0 text-slate-500 hover:text-[#1f3492] font-medium transition-colors"
                >
                  Talent Console
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <button
                  type="button"
                  onClick={() => {
                    if (activeView === "candidates" && statusFilter) {
                      setStatusFilter("");
                    }
                    setSelectedApp(null);
                  }}
                  className={`!min-h-0 !p-0 font-bold truncate transition-colors ${
                    (activeView === "candidates" && statusFilter) || selectedApp
                      ? "text-slate-600 hover:text-[#1f3492]"
                      : "text-[#1f3492]"
                  }`}
                >
                  {currentNavMeta.label}
                </button>

                {activeView === "candidates" && statusFilter && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="font-bold text-[#c8348f] truncate">{statusFilter}</span>
                  </>
                )}

                {selectedApp && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="font-mono text-xs font-bold text-[#1f3492] bg-[#1f3492]/10 px-2 py-0.5 rounded-md truncate">
                      {selectedApp.applicationId}
                    </span>
                  </>
                )}
              </nav>
            </div>

            {/* Right: Quick Search & Utility Actions */}
            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (e.target.value.trim() && activeView !== "candidates") {
                      setActiveView("candidates");
                    }
                  }}
                  placeholder="Quick find candidate..."
                  className="w-full !pl-8 !pr-7 !py-1.5 !text-xs sm:!text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1f3492]/20 focus:border-[#1f3492]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="!min-h-0 !p-1 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="Clear quick search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={fetchApplications}
                disabled={loading}
                className="!min-h-[36px] !px-3 !py-1.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex-shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportCsv()}
                className="!min-h-[36px] !px-3.5 !py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1f3492] to-[#c8348f] text-white text-xs font-bold shadow-sm hover:shadow-md flex-shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchApplications}
                className="!min-h-[32px] !px-3 !py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
              >
                Retry
              </button>
            </div>
          )}

          {/* ==================== VIEW 1: OVERVIEW ==================== */}
          {activeView === "overview" && (
            <div className="space-y-6 animate-fade-in">
              {/* Welcome Banner */}
              <div className="rounded-3xl bg-gradient-to-r from-[#1f3492] via-[#342f8f] to-[#c8348f] p-6 sm:p-7 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-pink-200 hyphens-none">
                    Sales &amp; Business Development Intern
                  </p>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight hyphens-none">
                    Recruitment Overview
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-white/85 hyphens-none">
                    Live hiring metrics, conversion funnel, and recent applicant activity
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigateTo("candidates", "")}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#1f3492] font-bold text-xs sm:text-sm shadow-md hover:bg-slate-50 transition-all hyphens-none"
                  >
                    Browse All Candidates
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 4 Executive KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 hyphens-none">
                      Total Applicants
                    </p>
                    <div className="w-9 h-9 rounded-xl bg-[#1f3492]/10 text-[#1f3492] flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="mt-2.5 text-3xl font-extrabold text-slate-900 tabular-nums">
                    {summary.total}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 hyphens-none">
                    All submitted applications
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 hyphens-none">
                      Needs Screening
                    </p>
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="mt-2.5 text-3xl font-extrabold text-slate-900 tabular-nums">
                    {pendingReviewCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 hyphens-none">
                    Submitted &amp; Under Review
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 hyphens-none">
                      Shortlist Rate
                    </p>
                    <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="mt-2.5 text-3xl font-extrabold text-slate-900 tabular-nums">
                    {shortlistRate}%
                  </p>
                  <p className="mt-1 text-xs text-slate-500 hyphens-none">
                    {pipelineAdvancedCount} shortlisted / interviewed / selected
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 hyphens-none">
                      Selected Interns
                    </p>
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Award className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="mt-2.5 text-3xl font-extrabold text-emerald-700 tabular-nums">
                    {summary.statusCounts?.Selected || 0}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 hyphens-none">
                    Confirmed selections
                  </p>
                </div>
              </div>

              {/* Funnel + Insights Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Hiring Pipeline Funnel */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 hyphens-none">
                        Hiring Pipeline Funnel
                      </h2>
                      <p className="text-xs text-slate-500">
                        Click any stage to view matching candidates
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo("pipeline")}
                      className="!min-h-[32px] !px-3 !py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors"
                    >
                      Open Kanban Board
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    {STATUS_OPTIONS.map((st) => {
                      const count = summary.statusCounts?.[st] ?? 0;
                      const pct =
                        summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
                      const style = STATUS_STYLE[st];
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => navigateTo("candidates", st)}
                          className="w-full !min-h-0 !p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left group"
                        >
                          <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                            <span className="inline-flex items-center gap-2 font-semibold text-slate-700 group-hover:text-[#1f3492]">
                              <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                              {st}
                            </span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {count}{" "}
                              <span className="text-slate-400 font-medium">({pct}%)</span>
                            </span>
                          </div>
                          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Candidate Skills & Duration Breakdown */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col justify-between gap-6">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 hyphens-none">
                      Top Applicant Skills
                    </h2>
                    <p className="text-xs text-slate-500">Most frequently selected strengths</p>
                    <div className="mt-4 space-y-2">
                      {analytics.topSkills.length === 0 ? (
                        <p className="text-xs text-slate-400 py-4">No candidate data yet.</p>
                      ) : (
                        analytics.topSkills.map(([skill, count]) => (
                          <div
                            key={skill}
                            className="flex items-center justify-between text-xs sm:text-sm bg-slate-50 rounded-xl px-3.5 py-2.5"
                          >
                            <span className="font-semibold text-slate-700">{skill}</span>
                            <span className="font-bold text-[#1f3492] tabular-nums">{count}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <h3 className="text-sm font-extrabold text-slate-900 mb-3 hyphens-none">
                      Preferred Duration
                    </h3>
                    <div className="grid grid-cols-3 gap-2.5">
                      {["1 month", "2 months", "3 months"].map((dur) => {
                        const found = analytics.durations.find(([d]) => d === dur);
                        const count = found ? found[1] : 0;
                        return (
                          <div
                            key={dur}
                            className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-center"
                          >
                            <p className="text-[11px] font-semibold text-slate-500">{dur}</p>
                            <p className="mt-0.5 text-lg font-extrabold text-slate-900 tabular-nums">
                              {count}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Submissions Feed */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 hyphens-none">
                      Recent Applications
                    </h2>
                    <p className="text-xs text-slate-500">
                      Latest candidates awaiting review
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo("candidates", "")}
                    className="!min-h-[32px] !px-3.5 !py-1.5 text-xs font-bold text-[#1f3492] hover:bg-[#1f3492]/10 rounded-xl transition-colors"
                  >
                    View All ({summary.total})
                  </button>
                </div>

                {loading ? (
                  <div className="py-12 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#1f3492]" />
                  </div>
                ) : allApplications.length === 0 ? (
                  <p className="text-sm text-slate-500 py-10 text-center">
                    No applications received yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {allApplications.slice(0, 6).map((app) => {
                      const style = STATUS_STYLE[app.status] || STATUS_STYLE.Submitted;
                      return (
                        <div
                          key={app.applicationId}
                          role="button"
                          tabIndex={0}
                          onClick={() => openCandidateDrawer(app, "overview")}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openCandidateDrawer(app, "overview");
                            }
                          }}
                          className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1f3492] to-[#c8348f] text-white text-xs font-bold flex items-center justify-center flex-shrink-0 shadow-sm">
                              {getInitials(app.personalInfo?.fullName)}
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-bold text-sm text-slate-900 group-hover:text-[#1f3492] transition-colors truncate">
                                  {app.personalInfo?.fullName}
                                </p>
                                <span className="text-[11px] font-mono font-semibold text-[#1f3492] bg-[#1f3492]/5 px-2 py-0.5 rounded">
                                  {app.applicationId}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 truncate">
                                {app.education?.degreeDepartment} &bull;{" "}
                                {app.education?.collegeName}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0 flex-shrink-0">
                            <span className="text-xs text-slate-400">
                              {app.submittedAt
                                ? new Date(app.submittedAt).toLocaleDateString("en-IN", {
                                    day: "2-digit",
                                    month: "short"
                                  })
                                : "-"}
                            </span>
                            <span
                              className={`px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${style.badge}`}
                            >
                              {app.status}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1f3492] group-hover:translate-x-0.5 transition-transform">
                              Review
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== VIEW 2: CANDIDATES DIRECTORY ==================== */}
          {activeView === "candidates" && (
            <div className="space-y-5 animate-fade-in">
              {/* Filter & Sort Controls */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("")}
                    className={`!min-h-[34px] !px-3.5 !py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                      statusFilter === ""
                        ? "bg-[#1f3492] text-white border-[#1f3492]"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    All ({summary.total})
                  </button>
                  {STATUS_OPTIONS.map((st) => {
                    const count = summary.statusCounts?.[st] ?? 0;
                    const active = statusFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(active ? "" : st)}
                        className={`!min-h-[34px] !px-3 !py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all ${
                          active
                            ? "bg-[#1f3492] text-white border-[#1f3492]"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {st} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <div className="relative">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="!w-auto pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1f3492]/20"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="name">Name (A–Z)</option>
                    </select>
                  </div>
                  {(search || statusFilter) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("");
                      }}
                      className="!min-h-[34px] !px-3 !py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#c8348f] hover:bg-[#c8348f]/10"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Directory Table & Mobile Cards */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                {loading ? (
                  <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-[#1f3492]" />
                    <span className="text-sm font-medium">Loading candidate directory...</span>
                  </div>
                ) : filteredApplications.length === 0 ? (
                  <div className="py-20 px-4 text-center space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Users className="w-6 h-6" />
                    </div>
                    <p className="text-base font-bold text-slate-800">
                      No matching candidates
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Try adjusting your search query or selected pipeline stage.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Desktop Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <th className="py-3.5 px-5">Candidate</th>
                            <th className="py-3.5 px-4">Education &amp; Location</th>
                            <th className="py-3.5 px-4">Availability &amp; Skills</th>
                            <th className="py-3.5 px-4">Applied</th>
                            <th className="py-3.5 px-4">Stage</th>
                            <th className="py-3.5 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {paginatedApplications.map((app) => {
                            const style = STATUS_STYLE[app.status] || STATUS_STYLE.Submitted;
                            const skills = app.experienceAndSkills?.strongestSkills || [];
                            return (
                              <tr
                                key={app.applicationId}
                                className="hover:bg-slate-50/80 transition-colors"
                              >
                                <td className="py-4 px-5">
                                  <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1f3492] to-[#c8348f] text-white font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-sm">
                                      {getInitials(app.personalInfo?.fullName)}
                                    </div>
                                    <div className="min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => openCandidateDrawer(app, "overview")}
                                        className="!min-h-0 !p-0 text-left font-bold text-slate-900 hover:text-[#1f3492] transition-colors block truncate"
                                      >
                                        {app.personalInfo?.fullName}
                                      </button>
                                      <p className="text-xs text-slate-500 truncate">
                                        {app.personalInfo?.email}
                                      </p>
                                      <div className="mt-1 flex items-center gap-1.5">
                                        <span className="font-mono text-[11px] font-semibold text-[#1f3492] bg-[#1f3492]/5 px-2 py-0.5 rounded">
                                          {app.applicationId}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => copyApplicationId(app.applicationId)}
                                          className="!min-h-0 !p-1 text-slate-400 hover:text-slate-700 rounded"
                                          title="Copy Application ID"
                                        >
                                          {copiedId === app.applicationId ? (
                                            <Check className="w-3 h-3 text-emerald-600" />
                                          ) : (
                                            <Copy className="w-3 h-3" />
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-4 px-4 max-w-[230px]">
                                  <p className="font-semibold text-slate-800 text-xs truncate">
                                    {app.education?.degreeDepartment}
                                  </p>
                                  <p className="text-xs text-slate-500 truncate">
                                    {app.education?.collegeName}
                                  </p>
                                  <p className="mt-1 text-[11px] text-slate-500 flex items-center gap-1 truncate">
                                    <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                    {app.personalInfo?.currentLocation}
                                  </p>
                                </td>

                                <td className="py-4 px-4 max-w-[230px]">
                                  <p className="text-xs font-semibold text-slate-700">
                                    {app.availability?.preferredDuration} &bull;{" "}
                                    {app.availability?.hoursPerDay}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap gap-1">
                                    {skills.slice(0, 2).map((sk) => (
                                      <span
                                        key={sk}
                                        className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-medium"
                                      >
                                        {sk}
                                      </span>
                                    ))}
                                    {skills.length > 2 && (
                                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium">
                                        +{skills.length - 2}
                                      </span>
                                    )}
                                  </div>
                                </td>

                                <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap">
                                  <p className="font-medium text-slate-700">
                                    {app.submittedAt
                                      ? new Date(app.submittedAt).toLocaleDateString("en-IN", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric"
                                        })
                                      : "-"}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    {app.personalInfo?.mobileNumber}
                                  </p>
                                </td>

                                <td className="py-4 px-4">
                                  <select
                                    disabled={updatingId === app.applicationId}
                                    value={app.status}
                                    onChange={(e) =>
                                      handleStatusChange(app.applicationId, e.target.value)
                                    }
                                    className={`!w-auto text-xs font-bold px-3 py-1.5 rounded-full border cursor-pointer focus:outline-none ${style.badge}`}
                                  >
                                    {STATUS_OPTIONS.map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                </td>

                                <td className="py-4 px-5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => openCandidateDrawer(app, "overview")}
                                      className="!min-h-[34px] !px-3 !py-1.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:border-[#1f3492] hover:text-[#1f3492] text-xs font-semibold text-slate-700 transition-all"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Review
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openCandidateDrawer(app, "documents")}
                                      className="!min-h-[34px] !px-3 !py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-[#1f3492]/10 hover:bg-[#1f3492]/20 text-xs font-semibold text-[#1f3492] transition-all"
                                    >
                                      <FileText className="w-3.5 h-3.5" />
                                      Resume
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile & Tablet Cards */}
                    <div className="lg:hidden divide-y divide-slate-200">
                      {paginatedApplications.map((app) => {
                        const style = STATUS_STYLE[app.status] || STATUS_STYLE.Submitted;
                        const skills = app.experienceAndSkills?.strongestSkills || [];
                        return (
                          <div key={app.applicationId} className="p-4 sm:p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1f3492] to-[#c8348f] text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                                  {getInitials(app.personalInfo?.fullName)}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate">
                                    {app.personalInfo?.fullName}
                                  </p>
                                  <p className="text-xs font-mono font-semibold text-[#1f3492]">
                                    {app.applicationId}
                                  </p>
                                </div>
                              </div>

                              <select
                                disabled={updatingId === app.applicationId}
                                value={app.status}
                                onChange={(e) =>
                                  handleStatusChange(app.applicationId, e.target.value)
                                }
                                className={`!w-auto text-xs font-bold px-2.5 py-1.5 rounded-full border ${style.badge}`}
                              >
                                {STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
                              <p className="truncate">
                                <strong className="text-slate-700">Email:</strong>{" "}
                                {app.personalInfo?.email}
                              </p>
                              <p>
                                <strong className="text-slate-700">Phone:</strong>{" "}
                                {app.personalInfo?.mobileNumber}
                              </p>
                              <p className="truncate">
                                <strong className="text-slate-700">College:</strong>{" "}
                                {app.education?.collegeName}
                              </p>
                              <p>
                                <strong className="text-slate-700">Availability:</strong>{" "}
                                {app.availability?.preferredDuration} (
                                {app.availability?.hoursPerDay})
                              </p>
                            </div>

                            {skills.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {skills.slice(0, 4).map((sk) => (
                                  <span
                                    key={sk}
                                    className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium"
                                  >
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                              <button
                                type="button"
                                onClick={() => openCandidateDrawer(app, "overview")}
                                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:border-[#1f3492] hover:text-[#1f3492]"
                              >
                                <Eye className="w-4 h-4" />
                                Review Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => openCandidateDrawer(app, "documents")}
                                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#1f3492] text-white text-xs font-bold"
                              >
                                <FileText className="w-4 h-4" />
                                Resume &amp; Notes
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Pagination Footer */}
                    <div className="px-4 sm:px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
                      <div className="flex items-center gap-3">
                        <span>
                          Showing{" "}
                          <strong>
                            {(currentPage - 1) * pageSize + 1}–
                            {Math.min(currentPage * pageSize, filteredApplications.length)}
                          </strong>{" "}
                          of <strong>{filteredApplications.length}</strong>
                        </span>
                        <select
                          value={pageSize}
                          onChange={(e) => setPageSize(Number(e.target.value))}
                          className="!w-auto rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        >
                          <option value={10}>10 / page</option>
                          <option value={25}>25 / page</option>
                          <option value={50}>50 / page</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={currentPage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="!min-h-[34px] !px-3 !py-1.5 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-50 font-semibold"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          Prev
                        </button>
                        <span className="font-semibold px-2">
                          Page {currentPage} of {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={currentPage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="!min-h-[34px] !px-3 !py-1.5 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-50 font-semibold"
                        >
                          Next
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ==================== VIEW 3: KANBAN PIPELINE BOARD ==================== */}
          {activeView === "pipeline" && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900 hyphens-none">
                    Visual Hiring Pipeline
                  </h1>
                  <p className="text-xs text-slate-500">
                    Click any candidate card to inspect full details or move stages directly
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Total in pipeline: <strong className="text-slate-900">{summary.total}</strong>
                </span>
              </div>

              <div className="flex gap-4 overflow-x-auto pb-4">
                {STATUS_OPTIONS.map((stage) => {
                  const stageApps = allApplications.filter((a) => a.status === stage);
                  const style = STATUS_STYLE[stage];
                  return (
                    <div
                      key={stage}
                      className="w-[290px] flex-shrink-0 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col max-h-[72vh]"
                    >
                      <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                            {stage}
                          </h3>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold tabular-nums">
                          {stageApps.length}
                        </span>
                      </div>

                      <div className="p-3 space-y-2.5 overflow-y-auto flex-1 bg-slate-50/40">
                        {stageApps.length === 0 ? (
                          <div className="py-8 text-center text-xs text-slate-400">
                            No candidates in {stage}
                          </div>
                        ) : (
                          stageApps.map((app) => (
                            <div
                              key={app.applicationId}
                              className="bg-white rounded-xl border border-slate-200 hover:border-[#1f3492]/40 p-3.5 shadow-xs hover:shadow-md transition-all space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => openCandidateDrawer(app, "overview")}
                                  className="!min-h-0 !p-0 text-left flex items-center gap-2.5 min-w-0"
                                >
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1f3492] to-[#c8348f] text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                                    {getInitials(app.personalInfo?.fullName)}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-900 truncate hover:text-[#1f3492]">
                                      {app.personalInfo?.fullName}
                                    </p>
                                    <p className="text-[10px] font-mono text-slate-500">
                                      {app.applicationId}
                                    </p>
                                  </div>
                                </button>
                              </div>

                              <p className="text-[11px] text-slate-600 truncate">
                                {app.education?.collegeName}
                              </p>

                              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                                <select
                                  disabled={updatingId === app.applicationId}
                                  value={app.status}
                                  onChange={(e) =>
                                    handleStatusChange(app.applicationId, e.target.value)
                                  }
                                  className="!w-auto !py-1 !px-2 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
                                >
                                  {STATUS_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => openCandidateDrawer(app, "overview")}
                                  className="!min-h-0 !px-2 !py-1 text-[11px] font-bold text-[#1f3492] hover:bg-[#1f3492]/10 rounded-lg"
                                >
                                  Open
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== VIEW 4: EXPORTS & REPORTS ==================== */}
          {activeView === "exports" && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900 hyphens-none">
                    Exports &amp; Recruitment Reports
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Download Excel-ready UTF-8 CSV reports including all 7 application steps and
                    recruiter notes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleExportCsv("")}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#1f3492] to-[#c8348f] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all"
                >
                  <Download className="w-4 h-4" />
                  Download Full Report ({summary.total})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {STATUS_OPTIONS.map((st) => {
                  const count = summary.statusCounts?.[st] ?? 0;
                  const style = STATUS_STYLE[st];
                  return (
                    <div
                      key={st}
                      className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-bold ${style.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                            {st}
                          </span>
                          <p className="mt-3 text-2xl font-extrabold text-slate-900 tabular-nums">
                            {count}{" "}
                            <span className="text-xs font-medium text-slate-500">
                              candidates
                            </span>
                          </p>
                        </div>
                        <FileSpreadsheet className="w-5 h-5 text-slate-400" />
                      </div>

                      <button
                        type="button"
                        disabled={count === 0}
                        onClick={() => handleExportCsv(st)}
                        className="w-full !min-h-[38px] inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-slate-200 hover:border-[#1f3492] hover:text-[#1f3492] text-xs font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export {st} CSV
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================== RIGHT-HAND SLIDE-OVER CANDIDATE DRAWER ==================== */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-slate-200 flex flex-col animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="bg-gradient-to-r from-[#1f3492] via-[#3d3190] to-[#c8348f] px-5 py-4 sm:px-7 sm:py-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-extrabold text-base flex-shrink-0">
                  {getInitials(selectedApp.personalInfo?.fullName)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono bg-white/15 px-2 py-0.5 rounded">
                      {selectedApp.applicationId}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyApplicationId(selectedApp.applicationId)}
                      className="!min-h-0 !p-1 text-white/80 hover:text-white"
                      title="Copy ID"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold truncate mt-0.5 hyphens-none">
                    {selectedApp.personalInfo?.fullName}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <select
                  disabled={updatingId === selectedApp.applicationId}
                  value={selectedApp.status}
                  onChange={(e) =>
                    handleStatusChange(selectedApp.applicationId, e.target.value)
                  }
                  className="!w-auto rounded-full px-3.5 py-1.5 text-xs font-bold bg-white text-slate-900 border-0 cursor-pointer"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="!min-h-[36px] !p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick Contact & Tabs Bar */}
            <div className="px-5 sm:px-7 pt-3 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-1 overflow-x-auto pb-2 sm:pb-0">
                {[
                  { id: "overview", label: "Profile" },
                  { id: "skills", label: "Skills & Socials" },
                  { id: "assessment", label: "Assessment" },
                  { id: "documents", label: "Resume & Notes" }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`!min-h-[38px] !px-3.5 !py-2 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors hyphens-none ${
                      activeTab === tab.id
                        ? "border-[#1f3492] text-[#1f3492]"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pb-2">
                <a
                  href={`mailto:${selectedApp.personalInfo?.email}`}
                  className="!min-h-[32px] !px-2.5 !py-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:text-[#1f3492]"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email
                </a>
                <a
                  href={`tel:${selectedApp.personalInfo?.mobileNumber}`}
                  className="!min-h-[32px] !px-2.5 !py-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:text-[#1f3492]"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call
                </a>
                {digitsOnly(selectedApp.personalInfo?.whatsappNumber).length >= 10 && (
                  <a
                    href={`https://wa.me/${digitsOnly(
                      selectedApp.personalInfo?.whatsappNumber
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="!min-h-[32px] !px-2.5 !py-1 inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>

            {/* Drawer Body */}
            <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-6 text-sm">
              {activeTab === "overview" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f3492] flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        Personal Details
                      </h3>
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        <p>
                          <span className="text-slate-500">Email:</span>{" "}
                          <strong className="text-slate-900 break-all">
                            {selectedApp.personalInfo?.email}
                          </strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Mobile:</span>{" "}
                          <strong>{selectedApp.personalInfo?.mobileNumber}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">WhatsApp:</span>{" "}
                          <strong>{selectedApp.personalInfo?.whatsappNumber}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Location:</span>{" "}
                          <strong>{selectedApp.personalInfo?.currentLocation}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Age:</span>{" "}
                          <strong>{selectedApp.personalInfo?.age} years</strong>
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f3492] flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4" />
                        Educational Background
                      </h3>
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        <p>
                          <span className="text-slate-500">College:</span>{" "}
                          <strong>{selectedApp.education?.collegeName}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Degree / Dept:</span>{" "}
                          <strong>{selectedApp.education?.degreeDepartment}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Year of Study:</span>{" "}
                          <strong>{selectedApp.education?.currentYearOfStudy}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Graduation Year:</span>{" "}
                          <strong>{selectedApp.education?.graduationYear}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Currently Studying?</span>{" "}
                          <strong>{selectedApp.education?.currentlyStudying}</strong>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f3492] flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      Availability &amp; Commitment
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">Hours / Day</span>
                        <strong>{selectedApp.availability?.hoursPerDay}</strong>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">Days / Week</span>
                        <strong>{selectedApp.availability?.daysPerWeek}</strong>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">Duration</span>
                        <strong>{selectedApp.availability?.preferredDuration}</strong>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">Earliest Joining</span>
                        <strong>{selectedApp.availability?.earliestJoiningDate}</strong>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">Independent Work</span>
                        <strong>{selectedApp.availability?.comfortableIndependent}</strong>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">Performance Stipend</span>
                        <strong>{selectedApp.availability?.comfortablePerformanceBased}</strong>
                      </div>
                    </div>
                  </div>

                  {selectedApp.additionalInfo && (
                    <div className="rounded-2xl border border-slate-200 p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f3492] mb-2">
                        Additional Information
                      </h3>
                      <p className="text-slate-700 leading-relaxed">
                        {selectedApp.additionalInfo}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "skills" && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f3492] flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4" />
                      Experience &amp; Skills
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">
                          Previous Sales / Marketing Exp?
                        </span>
                        <strong>
                          {selectedApp.experienceAndSkills?.hasPreviousSalesExperience}
                        </strong>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-3">
                        <span className="text-slate-500 block text-xs">
                          Campus Ambassador / Lead?
                        </span>
                        <strong>{selectedApp.experienceAndSkills?.workedAsAmbassador}</strong>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-2">Strongest Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {(selectedApp.experienceAndSkills?.strongestSkills || []).map((skill) => (
                          <span
                            key={skill}
                            className="px-3 py-1 rounded-full bg-[#1f3492]/10 text-[#1f3492] text-xs font-bold"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1">
                        Previously Promoted / Sold Products or Courses
                      </p>
                      <p className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800">
                        {selectedApp.experienceAndSkills?.previousPromotionDetails}
                      </p>
                    </div>

                    {selectedApp.experienceAndSkills?.experienceDescription && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 mb-1">
                          Previous Experience Description
                        </p>
                        <p className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800">
                          {selectedApp.experienceAndSkills.experienceDescription}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f3492]">
                      Digital Presence &amp; Social Profiles
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                      {[
                        ["Instagram", selectedApp.socialProfiles?.instagramUrl],
                        ["LinkedIn", selectedApp.socialProfiles?.linkedinUrl],
                        ["YouTube", selectedApp.socialProfiles?.youtubeUrl],
                        ["Facebook", selectedApp.socialProfiles?.facebookUrl],
                        ["Portfolio / Website", selectedApp.socialProfiles?.portfolioUrl],
                        ["Other Profiles", selectedApp.socialProfiles?.otherProfiles]
                      ].map(([label, val]) => (
                        <div key={label} className="bg-slate-50 rounded-xl p-3">
                          <span className="text-xs text-slate-500 block">{label}</span>
                          {val ? (
                            <a
                              href={formatUrl(val)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#1f3492] font-semibold hover:underline break-all mt-0.5"
                            >
                              {val}
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                            </a>
                          ) : (
                            <span className="text-slate-400">Not provided</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "assessment" && (
                <div className="space-y-4">
                  {[
                    [
                      "1. How would you find and approach 50 potential students?",
                      selectedApp.salesAssessment?.approachFiftyStudents
                    ],
                    [
                      "2. How would you convince a hesitant student?",
                      selectedApp.salesAssessment?.convinceHesitantStudent
                    ],
                    [
                      "3. Response to 'Program fee is too expensive'",
                      selectedApp.salesAssessment?.handleFeeObjection
                    ],
                    [
                      "4. Comfort level with calls and follow-ups",
                      selectedApp.salesAssessment?.callComfortLevel
                    ],
                    [
                      "5. Why are you a good fit for AT Speaks?",
                      selectedApp.salesAssessment?.whyGoodFit
                    ]
                  ].map(([question, answer]) => (
                    <div
                      key={question}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
                    >
                      <p className="text-xs font-bold uppercase tracking-wide text-[#1f3492]">
                        {question}
                      </p>
                      <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {answer || "—"}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "documents" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 bg-slate-50">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Uploaded Resume
                      </p>
                      <p className="font-bold text-slate-900 mt-0.5">
                        {selectedApp.resume?.originalName || "Resume.pdf"}
                      </p>
                      {selectedApp.resume?.size && (
                        <p className="text-xs text-slate-500">
                          {(selectedApp.resume.size / (1024 * 1024)).toFixed(2)} MB &bull; Storage:{" "}
                          {selectedApp.resume.storageType}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={getFileUrl(selectedApp.applicationId, "resume", false)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1f3492] hover:bg-[#192b7a] text-white text-xs font-bold transition-all"
                      >
                        <Download className="w-4 h-4" />
                        Download Resume
                      </a>
                      {selectedApp.certificates && (
                        <a
                          href={getFileUrl(selectedApp.applicationId, "certificates", false)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#c8348f] text-[#c8348f] hover:bg-[#c8348f]/10 text-xs font-bold transition-all"
                        >
                          <Download className="w-4 h-4" />
                          Download Certificates
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Embedded PDF Preview */}
                  <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-100">
                    <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Inline Resume Preview
                      </span>
                      <a
                        href={getFileUrl(selectedApp.applicationId, "resume", true)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1f3492] hover:underline"
                      >
                        Open in New Tab
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <iframe
                      title={`Resume preview for ${selectedApp.applicationId}`}
                      src={getFileUrl(selectedApp.applicationId, "resume", true)}
                      className="w-full h-[380px] bg-white"
                    />
                  </div>

                  {/* Internal Recruiter Notes */}
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#1f3492]">
                        Internal Recruiter Notes
                      </label>
                      <button
                        type="button"
                        onClick={handleSaveNotes}
                        disabled={savingNotes}
                        className="!min-h-[34px] !px-4 !py-1.5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#1f3492] to-[#c8348f] text-white text-xs font-bold disabled:opacity-60"
                      >
                        {savingNotes ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        Save Notes
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Record interview feedback, communication rating, or follow-up notes..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1f3492]/20 focus:border-[#1f3492]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
