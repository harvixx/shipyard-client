import { useEffect, useState } from "react";
import { LogOut, MonitorSmartphone, ShieldAlert, Eye, EyeOff } from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import api from "../api/axios";
import { logout } from "../store/slices/authSlice";
import { toast } from "sonner";

const parseUserAgent = (userAgent) => {
  if (!userAgent) return "Unknown Device";
  
  // If it's already a clean string or not a browser UA format
  if (!userAgent.includes("Mozilla/") && !userAgent.includes("Opera/")) {
    return userAgent;
  }
  
  let browser = "Browser";
  let os = "OS";
  
  const ua = userAgent.toLowerCase();
  
  // Detect OS
  if (ua.includes("windows nt 10.0")) os = "Windows 10/11";
  else if (ua.includes("windows nt 6.3")) os = "Windows 8.1";
  else if (ua.includes("windows nt 6.2")) os = "Windows 8";
  else if (ua.includes("windows nt 6.1")) os = "Windows 7";
  else if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("macintosh") || ua.includes("mac os x")) os = "macOS";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("iphone") || ua.includes("ipad")) os = "iOS";
  else if (ua.includes("linux")) os = "Linux";
  
  // Detect Browser
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("chrome") || ua.includes("crios")) {
    if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera";
    else browser = "Chrome";
  }
  else if (ua.includes("safari") && !ua.includes("chrome") && !ua.includes("android")) browser = "Safari";
  else if (ua.includes("firefox") || ua.includes("fxios")) browser = "Firefox";
  
  return `${browser} on ${os}`;
};

export default function Settings() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const [githubToken, setGithubToken] = useState("");
  const [hasGithubToken, setHasGithubToken] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [savingToken, setSavingToken] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const fetchSessions = async () => {
    try {
      const { data } = await api.get("/auth/sessions");
      setSessions(data);
    } catch (error) {
      console.error("Failed to fetch sessions", error);
    } finally {
      setLoadingSessions(false);
    }
  };

  const fetchUserTokenStatus = async () => {
    try {
      const { data } = await api.get("/auth/me");
      if (data && data.githubToken) {
        setHasGithubToken(true);
        setGithubToken("********");
      } else {
        setHasGithubToken(false);
        setGithubToken("");
      }
    } catch (error) {
      console.error("Failed to fetch user token status", error);
    }
  };

  useEffect(() => {
    fetchSessions();
    fetchUserTokenStatus();
  }, []);

  const handleSaveToken = async (e) => {
    e.preventDefault();
    if (githubToken === "********") {
      toast.error("Please enter a new token before saving.");
      return;
    }
    setSavingToken(true);
    try {
      await api.put("/auth/users/github-token", { token: githubToken.trim() });
      toast.success("GitHub Integration Token updated successfully!");
      if (githubToken.trim()) {
        setHasGithubToken(true);
        setGithubToken("********");
        setIsEditing(false);
      } else {
        setHasGithubToken(false);
        setGithubToken("");
        setIsEditing(false);
      }
    } catch (error) {
      console.error("Failed to save GitHub token", error);
      toast.error(error.response?.data?.message || "Failed to update GitHub Integration Token");
    } finally {
      setSavingToken(false);
    }
  };

  const handleLogoutDevice = async () => {
    try {
      dispatch(logout());
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const handleLogoutAll = async () => {
    try {
      await api.post("/auth/logout-all");
      dispatch(logout());
    } catch (error) {
      console.error("Logout all failed", error);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl font-sans">
      <div>
        <h1 className="text-4xl font-black tracking-tight text-white font-['Outfit'] bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
          Account Settings
        </h1>
        <p className="mt-2 text-zinc-500 font-['Outfit'] tracking-wide">Manage your security, active sessions, and personal details.</p>
      </div>

      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300">
        <div className="flex items-center gap-5">
          {user?.avatar ? (
            <img src={user.avatar} alt="Avatar" className="h-16 w-16 rounded-none object-cover ring-2 ring-white/10" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-none bg-zinc-900 border border-white/10 text-2xl font-bold font-['Outfit'] text-white">
              {user?.name?.charAt(0) || "U"}
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white font-['Outfit']">{user?.name || "Anonymous User"}</h2>
            <p className="text-zinc-500 text-sm font-mono mt-1">{user?.email || "No email provided"}</p>
          </div>
        </div>
        <button
          onClick={handleLogoutDevice}
          className="flex items-center gap-2 rounded-none bg-red-500/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-red-400 transition-all hover:bg-red-500/20 active:scale-95 border border-red-500/20 font-['Outfit']"
        >
          <LogOut className="h-4 w-4" />
          Logout Account
        </button>
      </div>

      {/* Developer Integrations Section */}
      <div className="rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300">
        <div className="mb-6">
          <h2 className="text-lg font-bold flex items-center gap-2 text-white font-['Outfit']">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 text-[#0057FF]">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.475 2 2 6.475 2 12C2 16.42 4.8625 20.1625 8.8375 21.4875C9.3375 21.575 9.525 21.275 9.525 21.0125C9.525 20.775 9.5125 19.9875 9.5125 19.15C6.725 19.75 6.1375 17.8 6.1375 17.8C5.6875 16.65 5.0375 16.3375 5.0375 16.3375C4.1375 15.725 5.1 15.7375 5.1 15.7375C6.1 15.8125 6.625 16.7625 6.625 16.7625C7.5125 18.2875 8.95 17.85 9.5375 17.5875C9.625 16.925 9.8875 16.4875 10.1875 16.2375C7.9625 15.9875 5.625 15.125 5.625 11.4625C5.625 10.425 6 9.5625 6.6125 8.8875C6.5125 8.6375 6.1875 7.6625 6.7 6.3625C6.7 6.3625 7.5125 6.1 9.5 7.45C10.275 7.2375 11.1125 7.125 11.95 7.125C12.7875 7.125 13.625 7.2375 14.4 7.45C16.3875 6.1 17.2 6.3625 17.2 6.3625C17.7125 7.6625 17.3875 8.6375 17.2875 8.8875C17.9 9.5625 18.275 10.4125 18.275 11.4625C18.275 15.1375 15.9375 15.9875 13.7 16.2375C14.075 16.5625 14.4125 17.2 14.4125 18.1625C14.4125 19.5375 14.4 20.65 14.4 21.0125C14.4 21.2875 14.5875 21.6 15.0875 21.4875C19.0875 20.15 22 16.4125 22 12C22 6.475 17.525 2 12 2Z"
              />
            </svg>
            Developer Integrations
          </h2>
          <p className="text-xs text-zinc-500 mt-1 font-['Outfit'] tracking-wide">
            Configure integration tokens for cloning private repositories and deploying services.
          </p>
        </div>

        <form onSubmit={handleSaveToken} className="space-y-4">
          {!hasGithubToken || isEditing ? (
            <>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] flex items-center justify-between">
                  <span>GitHub Personal Access Token (PAT)</span>
                  {hasGithubToken && (
                    <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-none font-['DM_Mono'] uppercase tracking-widest">
                      Connected 🟢
                    </span>
                  )}
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showToken ? "text" : "password"}
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full rounded-none border bg-zinc-950/50 p-4 pr-12 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    className="absolute right-4 text-zinc-500 hover:text-white transition-colors"
                  >
                    {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-zinc-500 leading-relaxed font-sans mt-1">
                  Required for pulling private repositories. Generate a token under GitHub Settings &gt; Developer Settings &gt; Personal Access Tokens (Classic) with the <code className="text-zinc-300 font-mono">repo</code> scope.
                </p>
              </div>

              <div className="flex justify-end gap-3">
                {hasGithubToken && (
                  <button
                    type="button"
                    onClick={() => {
                      setGithubToken("********");
                      setIsEditing(false);
                    }}
                    className="rounded-none bg-zinc-900 border border-white/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-zinc-400 transition-all hover:bg-zinc-800 hover:text-white active:scale-95 font-['Outfit']"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingToken}
                  className="rounded-none bg-[#0057FF] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-[#0047DD] active:scale-95 disabled:opacity-50 disabled:pointer-events-none font-['Outfit']"
                >
                  {savingToken ? "Saving..." : "Save Token"}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] flex items-center justify-between">
                <span>GitHub Personal Access Token (PAT)</span>
                <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-none font-['DM_Mono'] uppercase tracking-widest">
                  Connected 🟢
                </span>
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between rounded-none border border-white/[0.04] bg-zinc-950/20 p-5 gap-4">
                <span className="text-zinc-400 text-sm font-['Outfit']">GitHub Personal Access Token is configured and securely active.</span>
                <button
                  type="button"
                  onClick={() => {
                    setGithubToken("");
                    setIsEditing(true);
                  }}
                  className="rounded-none bg-zinc-900 border border-white/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-all hover:border-[#0057FF]/30 hover:bg-[#0057FF]/10 hover:text-white active:scale-95 font-['Outfit']"
                >
                  Update or Change Token
                </button>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed font-sans mt-1">
                Required for pulling private repositories. Generate a token under GitHub Settings &gt; Developer Settings &gt; Personal Access Tokens (Classic) with the <code className="text-zinc-300 font-mono">repo</code> scope.
              </p>
            </div>
          )}
        </form>
      </div>

      <div className="rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2 text-white font-['Outfit']">
              <MonitorSmartphone className="h-5 w-5 text-[#0057FF]" /> Active Sessions
            </h2>
            <p className="text-xs text-zinc-500 mt-1 font-['Outfit'] tracking-wide">Manage and revoke active login sessions across devices.</p>
          </div>
          <button
            onClick={handleLogoutAll}
            className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-all hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 active:scale-95 font-['Outfit']"
          >
            <ShieldAlert className="h-4 w-4" />
            Sign out all
          </button>
        </div>

        <div className="space-y-4">
          {loadingSessions ? (
            <div className="animate-pulse space-y-4">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-16 rounded-none bg-zinc-900/50"></div>
              ))}
            </div>
          ) : sessions.length > 0 ? (
            sessions.map((session, i) => (
              <div key={i} className="group flex items-center justify-between rounded-none border border-white/[0.04] bg-zinc-950/20 p-5 hover:border-[#0057FF]/20 hover:bg-[#0057FF]/5 transition-all duration-300">
                <div className="flex flex-col gap-1.5">
                  <span 
                    className="font-bold text-white text-sm font-['Outfit'] cursor-help"
                    title={session.deviceInfo || "Unknown Device"}
                  >
                    {parseUserAgent(session.deviceInfo)}
                  </span>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    IP: {session.ipAddress} • Opened: {new Date(session.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {i === 0 ? (
                  <span className="rounded-none bg-[#0057FF]/10 border border-[#0057FF]/30 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-[#0057FF] font-['DM_Mono']">
                    Current Device
                  </span>
                ) : (
                  <span className="rounded-none bg-zinc-900 border border-white/5 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">
                    Active
                  </span>
                )}
              </div>
            ))
          ) : (
            <p className="text-zinc-600 text-sm font-['Outfit'] py-4">No active sessions found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
