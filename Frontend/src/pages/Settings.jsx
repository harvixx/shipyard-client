import { useEffect, useState } from "react";
import { LogOut, MonitorSmartphone, ShieldAlert } from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import api from "../api/axios";
import { logout } from "../store/slices/authSlice";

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

  useEffect(() => {
    fetchSessions();
  }, []);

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
