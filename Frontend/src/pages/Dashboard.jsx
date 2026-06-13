import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, GitBranch, ExternalLink, Box, Rocket, Pause, Play, RefreshCcw } from "lucide-react";
import projectService from "../api/services/projectService";
import PageTransition from "../components/common/PageTransition";
import Skeleton from "../components/common/Skeleton";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const data = await projectService.getAll();
      setProjects(data);
    } catch (err) {
      console.error("Failed to fetch projects", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (e, id, action) => {
    e.preventDefault();
    e.stopPropagation();
    setActionLoading(id);
    try {
      if (action === "suspend") {
        await projectService.suspend(id);
        toast.success("Service suspended");
      } else {
        await projectService.resume(id);
        toast.success("Service resumed");
      }
      await fetchProjects();
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "live": return "bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.5)]";
      case "failed": return "bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.5)]";
      case "stopped": return "bg-zinc-500 shadow-[0_0_12px_rgba(113,113,122,0.4)]";
      case "queued": return "bg-yellow-500 animate-pulse";
      default: return "bg-[#0057FF] animate-pulse shadow-[0_0_12px_rgba(0,87,255,0.5)]";
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 15 },
    show: { 
      opacity: 1, 
      y: 0,
      transition: {
        type: "spring",
        stiffness: 260,
        damping: 22
      }
    }
  };

  // Antigravity floating animation
  const floating = {
    animate: {
      y: [0, -6, 0],
      transition: {
        duration: 5,
        repeat: Infinity,
        ease: "easeInOut"
      }
    }
  };

  return (
    <PageTransition>
      <div className="space-y-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-white font-['Outfit'] bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
              Your Services
            </h1>
            <p className="mt-2 text-zinc-500 font-['Outfit'] tracking-wide">Deploy, manage and monitor your cloud infrastructure.</p>
          </div>
          <Link
            to="/projects/new"
            className="group relative flex items-center gap-2 overflow-hidden rounded-none bg-[#0057FF] border border-[#0057FF] px-6 py-3.5 text-sm font-bold text-white transition-all hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(0,87,255,0.4)] active:scale-[0.98] font-['Outfit'] tracking-wide"
          >
            <Plus className="relative h-4 w-4 transition-transform group-hover:rotate-90" />
            <span className="relative">New Web Service</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-none border border-white/[0.05] bg-zinc-950/40 p-8">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-14 w-14 rounded-none" />
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <div className="mt-10 space-y-3">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center rounded-none border border-dashed border-white/[0.08] bg-zinc-950/20 py-28 text-center backdrop-blur-3xl"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-none bg-[#0057FF]/10 text-[#0057FF] border border-[#0057FF]/20 shadow-2xl">
              <Box className="h-10 w-10" />
            </div>
            <h3 className="mt-8 text-2xl font-bold text-white font-['Outfit']">No active services</h3>
            <p className="mx-auto mt-3 max-w-sm text-zinc-500 leading-relaxed font-['Outfit'] tracking-wide">
              Launch your first web service from GitHub and experience the future of effortless deployment.
            </p>
            <Link
              to="/projects/new"
              className="mt-10 flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-8 py-4 text-sm font-bold text-white transition-all hover:bg-zinc-800 hover:border-[#0057FF]/30 hover:scale-105 active:scale-95 font-['Outfit']"
            >
              <Rocket className="h-4 w-4 text-[#0057FF]" />
              Get Started Now
            </Link>
          </motion.div>
        ) : (
          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {projects.map((project, index) => (
              <motion.div 
                key={project._id} 
                variants={item}
                {...(index % 2 === 0 ? floating : {})} // Apply antigravity to alternate cards
              >
                <Link
                  to={`/projects/${project._id}`}
                  className="group relative flex h-full flex-col justify-between overflow-hidden rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 transition-all hover:border-[#0057FF]/40 hover:bg-[#09090b]/80 hover:shadow-[0_20px_50px_rgba(0,87,255,0.1)]"
                >
                  <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#0057FF]/5 blur-[80px] transition-all group-hover:bg-[#0057FF]/10" />
                  
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-5">
                        <div className="flex h-14 w-14 items-center justify-center rounded-none bg-zinc-950/60 border border-white/5 transition-all group-hover:scale-110 group-hover:border-[#0057FF]/30 group-hover:bg-zinc-900 shadow-xl">
                          <GitBranch className="h-7 w-7 text-zinc-400 group-hover:text-[#0057FF] transition-colors" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white group-hover:text-[#0057FF] transition-colors font-['Outfit']">
                            {project.name}
                          </h3>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${getStatusColor(project.status)}`} />
                            <span className="text-[9px] font-black uppercase tracking-[0.25em] text-zinc-500 font-['DM_Mono']">{project.status}</span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                        {project.status === "live" ? (
                          <button
                            onClick={(e) => handleAction(e, project._id, "suspend")}
                            disabled={actionLoading === project._id}
                            className="rounded-none bg-white/5 p-2.5 text-zinc-400 transition-all hover:bg-orange-500/20 hover:text-orange-400"
                            title="Suspend"
                          >
                            {actionLoading === project._id ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4" />}
                          </button>
                        ) : project.status === "stopped" ? (
                          <button
                            onClick={(e) => handleAction(e, project._id, "resume")}
                            disabled={actionLoading === project._id}
                            className="rounded-none bg-white/5 p-2.5 text-zinc-400 transition-all hover:bg-green-500/20 hover:text-green-400"
                            title="Resume"
                          >
                            {actionLoading === project._id ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-10 flex items-center gap-4 border-t border-white/5 pt-6">
                    <p className="truncate text-[11px] font-mono text-zinc-500 flex-1 opacity-70 group-hover:opacity-100 transition-opacity">
                      {project.githubUrl.replace("https://github.com/", "")}
                    </p>
                    <div className="flex items-center gap-2">
                      {project.publicUrl && (
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            window.open(project.publicUrl, "_blank");
                          }}
                          className="rounded-none bg-white/5 p-2.5 text-zinc-400 hover:bg-[#0057FF]/20 hover:text-[#0057FF] hover:border-[#0057FF]/30 border border-transparent transition-all shadow-lg"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}


