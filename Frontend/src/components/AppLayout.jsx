import { Fragment } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { LayoutDashboard, PlusCircle, Settings, ChevronRight, BookOpen, HelpCircle } from "lucide-react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import logoImg from "../assets/logo_processed.png";

export default function AppLayout() {
  const { user } = useSelector((state) => state.auth);
  
  const navItems = [
    { name: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
    { name: "New Web Service", to: "/projects/new", icon: PlusCircle },
    { name: "Settings", to: "/settings", icon: Settings },
    { name: "Docs", to: "/docs", icon: BookOpen, dividerBefore: true },
    { name: "Help", onClick: () => toast.error("Help service is not available yet"), icon: HelpCircle  },
  ];

  return (
    <div className="flex min-h-screen bg-[#050505] text-white font-sans selection:bg-[#0057FF]/30">
      {/* Sidebar */}
      <aside className="fixed bottom-0 left-0 top-0 hidden w-72 flex-col border-r border-white/[0.06] bg-[#08080a] lg:flex z-10">
        <div className="flex h-20 items-center px-8 border-b border-white/[0.04]">
          <Link className="flex items-center gap-3" to="/">
            <img src={logoImg} alt="Shipyard" className="h-8 w-auto" />
          </Link>
        </div>
        
        <nav className="flex-1 space-y-1 px-4 pt-8">
          {navItems.map((item) => {
            const content = (
              <>
                <div className="flex items-center gap-3">
                  <item.icon className="h-5 w-5 transition-transform group-hover:scale-110 group-hover:text-[#0057FF]" />
                  {item.name}
                </div>
                <ChevronRight className="h-4 w-4 opacity-0 transition-opacity group-[.active]:opacity-100" />
              </>
            );

            const baseClass = "group flex w-full items-center justify-between rounded-none px-4 py-3.5 text-sm font-semibold font-['Outfit'] tracking-wide transition-all text-zinc-500 hover:bg-white/[0.02] hover:text-zinc-300 cursor-pointer";

            return (
              <Fragment key={item.name}>
                {item.dividerBefore && (
                  <div className="my-4 border-t border-white/[0.06] mx-4" />
                )}
                {item.onClick ? (
                  <button
                    onClick={item.onClick}
                    className={baseClass}
                  >
                    {content}
                  </button>
                ) : (
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `group flex items-center justify-between rounded-none px-4 py-3.5 text-sm font-semibold font-['Outfit'] tracking-wide transition-all ${
                        isActive
                          ? "bg-[#0057FF]/10 text-white border-l-2 border-[#0057FF]"
                          : "text-zinc-500 hover:bg-white/[0.02] hover:text-zinc-300"
                      }`
                    }
                  >
                    {content}
                  </NavLink>
                )}
              </Fragment>
            );
          })}
        </nav>

        <div className="p-6 border-t border-white/[0.04]">
          <Link
            to="/settings"
            className="block group relative overflow-hidden rounded-none border border-white/[0.05] bg-zinc-900/40 p-4 transition-all hover:border-[#0057FF]/30 hover:bg-zinc-900/60 cursor-pointer"
          >
            <div className="absolute -right-4 -top-4 h-16 w-16 bg-[#0057FF]/10 blur-2xl transition-all group-hover:bg-[#0057FF]/20" />
            <div className="flex items-center gap-4">
              <div className="relative">
                <img 
                  src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name || "User"}&background=0057ff&color=fff`} 
                  alt="Avatar" 
                  className="h-10 w-10 rounded-none object-cover ring-2 ring-white/5 group-hover:ring-[#0057FF]/30 transition-all"
                />
                <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#08080a] bg-green-500" />
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-sm font-bold text-white truncate max-w-[150px]">{user?.name || "Guest User"}</span>
              </div>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-72 relative">
        {/* Sleek Grid Overlay from Landing Page */}
        <div 
          className="absolute inset-0 pointer-events-none" 
          style={{
            backgroundImage: `
              radial-gradient(circle at center, rgba(0, 87, 255, 0.04) 0%, transparent 65%),
              linear-gradient(rgba(255, 255, 255, 0.015) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.015) 1px, transparent 1px)
            `,
            backgroundSize: '100% 100%, 60px 60px, 60px 60px',
            maskImage: 'radial-gradient(circle at center, black 45%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 45%, transparent 75%)',
            zIndex: 0,
          }}
        />

        <div className="relative min-h-screen px-6 py-10 lg:px-12 lg:py-16 z-1">
          <div className="mx-auto max-w-6xl h-full">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

