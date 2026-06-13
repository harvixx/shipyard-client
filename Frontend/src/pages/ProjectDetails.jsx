import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Terminal, Activity, Link as LinkIcon, Trash2, Square, ArrowLeft, RefreshCcw, History, Rocket, RotateCcw, GitBranch, Play } from "lucide-react";
import projectService from "../api/services/projectService";
import { useProjectLogs } from "../hooks/useProjectLogs";
import PageTransition from "../components/common/PageTransition";
import Modal from "../components/common/Modal";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("logs");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [isStopping, setIsStopping] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRedeploying, setIsRedeploying] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [rollbackId, setRollbackId] = useState(null);
  
  const { logs, status, publicUrl, error, setStatus } = useProjectLogs(id);
  const logsEndRef = useRef(null);

  useEffect(() => {
    fetchProject();
    fetchHistory();
  }, [id]);

  const fetchProject = async () => {
    try {
      const data = await projectService.getById(id);
      if (data) setProject(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async () => {
    try {
      const data = await projectService.getHistory(id);
      setHistory(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  const handleStop = async () => {
    setIsStopping(true);
    try {
      await projectService.suspend(id);
      setStatus("stopped");
      toast.success("Service suspended");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsStopping(false);
    }
  };

  const handleResume = async () => {
    setIsResuming(true);
    try {
      await projectService.resume(id);
      setStatus("live");
      toast.success("Service resumed");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsResuming(false);
    }
  };

  const handleRedeploy = async () => {
    setIsRedeploying(true);
    try {
      await projectService.redeploy(id);
      toast.success("Redeployment started");
      setStatus("building");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsRedeploying(false);
    }
  };

  const handleRollback = async (deploymentId) => {
    setRollbackId(deploymentId);
    try {
      await projectService.rollback(id, deploymentId);
      toast.success("Rollback initiated");
      setStatus("rolling back");
      fetchHistory();
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setRollbackId(null);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmName !== (project?.name || "")) return;
    setIsDeleting(true);
    try {
      await projectService.delete(id);
      toast.success("Service deleted");
      navigate("/dashboard");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
      setDeleteConfirmName("");
    }
  };

  const getLogStyle = (msg) => {
    if (msg.includes("[ERROR]")) return "text-red-400 font-bold bg-red-500/10 px-1 rounded";
    if (msg.includes("[SYSTEM]")) return "text-[#0057FF] font-bold bg-[#0057FF]/10 px-1 rounded";
    if (msg.includes("[APP]")) return "text-cyan-400 font-bold bg-cyan-500/10 px-1 rounded";
    if (msg.toLowerCase().includes("success") || msg.toLowerCase().includes("live")) return "text-green-400 font-medium";
    return "text-zinc-300";
  };

  const getStatusStyles = (s) => {
    switch (s) {
      case "live": return "text-green-400 bg-green-500/10 border-green-500/20 shadow-[0_0_20px_rgba(34,197,94,0.15)] font-['DM_Mono']";
      case "failed": return "text-red-400 bg-red-500/10 border-red-500/20 shadow-[0_0_20px_rgba(239,68,68,0.15)] font-['DM_Mono']";
      case "stopped": return "text-zinc-400 bg-zinc-500/10 border-zinc-500/20 font-['DM_Mono']";
      case "queued": return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20 animate-pulse font-['DM_Mono']";
      default: return "text-[#0057FF] bg-[#0057FF]/10 border-[#0057FF]/20 animate-pulse shadow-[0_0_20px_rgba(0,87,255,0.15)] font-['DM_Mono']";
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto flex h-full max-w-6xl flex-col space-y-10 font-sans">
        {/* Header */}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => navigate("/dashboard")}
              className="group rounded-none border border-white/5 bg-[#09090b]/40 p-4 transition-all hover:bg-zinc-950 hover:border-[#0057FF]/30 hover:scale-105 active:scale-95 backdrop-blur-xl shadow-2xl"
            >
              <ArrowLeft className="h-5 w-5 text-zinc-400 transition-colors group-hover:text-white" />
            </button>
            <div>
              <div className="flex items-center gap-4">
                <h1 className="text-4xl font-black tracking-tight text-white font-['Outfit']">
                  {project?.name || "Loading..."}
                </h1>
                <span className={`rounded-none border px-4 py-1.5 text-[9px] font-black uppercase tracking-[0.25em] ${getStatusStyles(status)}`}>
                  {status}
                </span>
              </div>
              {project?.githubUrl && (
                <p className="mt-2 font-mono text-xs text-zinc-500 flex items-center gap-2">
                  <GitBranch className="h-3.5 w-3.5" />
                  {project.githubUrl.replace("https://github.com/", "")}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {(publicUrl || project?.publicUrl) && status === "live" && (
              <a 
                href={publicUrl || project.publicUrl} 
                target="_blank" 
                rel="noreferrer"
                className="flex items-center gap-2 rounded-none bg-[#0057FF] border border-[#0057FF] px-6 py-3 text-sm font-bold text-white transition-all hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(0,87,255,0.4)] active:scale-[0.98] font-['Outfit']"
              >
                <LinkIcon className="h-4 w-4" />
                Open Live Site
              </a>
            )}
            <button 
              onClick={handleRedeploy}
              disabled={isRedeploying || status === "building"}
              className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-6 py-3 text-sm font-bold text-white transition-all hover:border-[#0057FF]/30 hover:bg-zinc-850 hover:text-white disabled:opacity-50 font-['Outfit']"
            >
              {isRedeploying ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4 text-[#0057FF]" />}
              Redeploy
            </button>
            {status === "stopped" ? (
              <button 
                onClick={handleResume}
                disabled={isResuming || status === "resuming"}
                className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-6 py-3 text-sm font-bold text-white transition-all hover:border-[#0057FF]/30 hover:bg-zinc-850 hover:text-white disabled:opacity-50 font-['Outfit']"
              >
                {isResuming ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 text-[#0057FF]" />}
                Resume
              </button>
            ) : (
              <button 
                onClick={handleStop}
                disabled={isStopping || status === "stopped" || status === "building" || status === "rolling back"}
                className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-6 py-3 text-sm font-bold text-white transition-all hover:border-[#0057FF]/30 hover:bg-zinc-850 hover:text-white disabled:opacity-50 font-['Outfit']"
              >
                {isStopping ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4 text-orange-400" />}
                Suspend
              </button>
            )}
            <button 
              onClick={() => {
                setDeleteConfirmName("");
                setIsDeleteModalOpen(true);
              }}
              className="flex items-center gap-2 rounded-none border border-red-500/10 bg-red-500/5 px-6 py-3 text-sm font-bold text-red-400 transition-all hover:bg-red-500/20 hover:border-red-500/30 font-['Outfit']"
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-none border border-yellow-500/10 bg-yellow-500/5 p-5 text-sm text-yellow-500 backdrop-blur-md font-['Outfit']"
          >
            {error}
          </motion.div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-white/5 px-2">
          {[
            { id: "logs", label: "Runtime Logs", icon: Terminal },
            { id: "history", label: "Deployment History", icon: History },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-bold font-['Outfit'] tracking-wide transition-all relative ${
                activeTab === tab.id ? "text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTab" 
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0057FF] rounded-none" 
                />
              )}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === "logs" ? (
              <motion.div 
                key="logs"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="flex h-[600px] flex-col overflow-hidden rounded-none border border-white/[0.06] bg-[#09090b]/40 shadow-2xl backdrop-blur-3xl hover:border-[#0057FF]/20 transition-all duration-300"
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-zinc-950/20 px-8 py-5">
                  <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                      <div className="h-3 w-3 rounded-none bg-red-500/20 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.15)]" />
                      <div className="h-3 w-3 rounded-none bg-yellow-500/20 border border-yellow-500/30 shadow-[0_0_10px_rgba(234,179,8,0.15)]" />
                      <div className="h-3 w-3 rounded-none bg-green-500/20 border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.15)]" />
                    </div>
                    <div className="h-5 w-px bg-white/10 mx-2" />
                    <span className="text-[9px] font-black tracking-[0.25em] text-zinc-500 uppercase font-['DM_Mono']">Live Stream</span>
                  </div>
                  {status !== "stopped" && status !== "failed" && status !== "live" && (
                    <div className="flex items-center gap-3 rounded-none bg-[#0057FF]/10 px-4 py-1.5 border border-[#0057FF]/20">
                      <span className="text-[9px] font-black text-[#0057FF] uppercase tracking-widest animate-pulse-soft font-['DM_Mono']">Processing...</span>
                      <Activity className="h-3.5 w-3.5 text-[#0057FF] animate-spin" />
                    </div>
                  )}
                </div>
                
                <div className="flex-1 overflow-y-auto p-8 font-mono text-[13px] leading-relaxed selection:bg-[#0057FF]/30 custom-scrollbar">
                  {logs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-zinc-700">
                      <div className="mb-6 h-1 w-32 overflow-hidden rounded-none bg-zinc-950 border border-white/5">
                        <div className="h-full w-1/2 animate-[loading_2s_infinite] bg-zinc-800" />
                      </div>
                      <p className="animate-pulse font-bold tracking-tight text-zinc-600 font-['Outfit']">Syncing log stream...</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {logs.map((log, i) => (
                        <div key={i} className="group flex gap-6 rounded-none px-3 py-1 transition-colors hover:bg-[#0057FF]/5">
                          <span className="w-24 flex-shrink-0 select-none font-bold text-zinc-600 transition-colors group-hover:text-zinc-500">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                          <span className={`break-all ${getLogStyle(log.message)}`}>
                            {log.message}
                          </span>
                        </div>
                      ))}
                      <div ref={logsEndRef} />
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="history"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                className="rounded-none border border-white/[0.06] bg-[#09090b]/40 backdrop-blur-xl overflow-hidden shadow-2xl hover:border-[#0057FF]/20 transition-all duration-300"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/[0.06] bg-zinc-950/20 text-[9px] font-black uppercase tracking-[0.25em] text-zinc-500 font-['DM_Mono']">
                        <th className="px-8 py-5">Deployment ID</th>
                        <th className="px-8 py-5">Status</th>
                        <th className="px-8 py-5">Date</th>
                        <th className="px-8 py-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {history.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="py-20 text-center text-zinc-600 font-bold font-['Outfit']">No history found.</td>
                        </tr>
                      ) : (
                        history.map((dep) => (
                          <tr key={dep._id} className="group transition-all duration-200 hover:bg-[#0057FF]/5">
                            <td className="px-8 py-6">
                              <div className="flex items-center gap-3">
                                <div className="h-2 w-2 rounded-none" />
                                <span className="font-mono text-sm text-zinc-300">{dep._id.slice(-8)}</span>
                                {dep.isCurrent && (
                                  <span className="rounded-none bg-[#0057FF]/10 px-2 py-0.5 text-[9px] font-black text-[#0057FF] uppercase tracking-wider ring-1 ring-inset ring-[#0057FF]/20 font-['DM_Mono']">Active</span>
                                )}
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              <span className={`text-[9px] font-black uppercase tracking-[0.2em] font-['DM_Mono'] ${
                                dep.status === "success" ? "text-green-400" : "text-red-400"
                              }`}>
                                {dep.status}
                              </span>
                            </td>
                            <td className="px-8 py-6 text-sm text-zinc-500 font-medium font-['Outfit']">
                              {new Date(dep.createdAt).toLocaleString()}
                            </td>
                            <td className="px-8 py-6 text-right">
                              {!dep.isCurrent && (
                                <button
                                  onClick={() => handleRollback(dep._id)}
                                  disabled={rollbackId === dep._id}
                                  className="inline-flex items-center gap-2 rounded-none bg-zinc-900 border border-white/5 hover:border-[#0057FF]/30 hover:bg-[#0057FF]/10 hover:text-white px-4 py-2 text-xs font-bold text-white transition-all active:scale-95 disabled:opacity-50 shadow-lg font-['Outfit']"
                                >
                                  {rollbackId === dep._id ? <RefreshCcw className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5 text-[#0057FF]" />}
                                  Rollback
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false);
            setDeleteConfirmName("");
          }}
          title="Delete Infrastructure"
        >
          <div className="space-y-6 font-sans">
            <div className="rounded-none bg-red-500/5 p-6 border border-red-500/10">
              <p className="text-zinc-400 leading-relaxed font-['Outfit']">
                You are about to permanently remove <span className="font-black text-white">{project?.name}</span> and all associated data. This action is irreversible.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-zinc-400 font-['Outfit'] leading-relaxed">
                Please type <span className="font-bold text-red-400 select-all font-mono">{project?.name}</span> to confirm:
              </p>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder="Type project name here"
                className={`w-full rounded-none border p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none font-mono bg-zinc-950/50 ${
                  deleteConfirmName === (project?.name || "")
                    ? "border-green-500/30 focus:border-green-500/50"
                    : "border-white/10 focus:border-red-500/50 focus:ring-2 focus:ring-red-500/10"
                }`}
              />
            </div>

            <div className="flex gap-4 pt-2">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteConfirmName("");
                }}
                className="flex-1 rounded-none bg-zinc-900 py-4 text-sm font-bold text-white transition-all hover:bg-zinc-800 hover:border-white/20 active:scale-95 border border-white/5 font-['Outfit']"
              >
                Keep it
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting || deleteConfirmName !== (project?.name || "")}
                className="flex-1 rounded-none bg-red-600 py-4 text-sm font-bold text-white transition-all hover:bg-red-500 hover:shadow-[0_0_30px_rgba(220,38,38,0.3)] disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 font-['Outfit']"
              >
                {isDeleting ? "Deleting..." : "Confirm Removal"}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </PageTransition>
  );
}

