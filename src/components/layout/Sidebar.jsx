
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  BriefcaseBusiness,
  Workflow,
  ClipboardList,
  Settings2,
  CalendarDays,
  CalendarCheck,
  CalendarRange,
  PanelLeftClose,
  Sparkles,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Employees", path: "/employees", icon: Users },
  { name: "Pods", path: "/pods", icon: Building2 },
  { name: "Brands", path: "/brands", icon: BriefcaseBusiness },
  { name: "Processes", path: "/processes", icon: Workflow },
  { name: "Assignments", path: "/assignments", icon: ClipboardList },
  { name: "Working Rules", path: "/working-rules", icon: Settings2 },
  { name: "Leaves", path: "/leaves", icon: CalendarDays },
  { name: "Holidays", path: "/holidays", icon: CalendarCheck },
  { name: "Rosters", path: "/rosters", icon: CalendarRange },
];

export default function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-hidden bg-[#102D46] text-white shadow-xl">
      {/* Brand */}
      <div className="flex h-[88px] shrink-0 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 to-teal-400 text-2xl font-black text-[#102D46] shadow-lg shadow-cyan-500/20">
          D
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-tight">DataStraw</h1>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[2px] text-cyan-300">
            Workforce Suite
          </p>
        </div>
      </div>

      {/* Workspace */}
      <div className="mx-4 mt-6 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/15 text-cyan-300">
          <Sparkles size={18} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white">Workspace</p>
          <p className="truncate text-[11px] text-slate-400">Management Portal</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="px-6 pb-3 pt-8">
        <p className="text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
          Main Menu
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 pb-5">
        {menuItems.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-4 py-3 text-[13px] font-medium transition-all duration-200 ${
                isActive
                  ? "bg-gradient-to-r from-cyan-300 to-teal-300 text-[#102D46] shadow-lg shadow-cyan-900/20"
                  : "text-slate-300 hover:translate-x-1 hover:bg-white/[0.08] hover:text-white"
              }`
            }
          >
            <Icon size={18} strokeWidth={2} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-white/10 p-4">
        <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] p-3">
          <PanelLeftClose size={17} className="text-cyan-300" />
          <div>
            <p className="text-xs font-semibold text-white">DataStraw</p>
            <p className="text-[10px] text-slate-400">Smart Roster System</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
