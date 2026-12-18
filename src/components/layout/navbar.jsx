
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  ChevronDown,
  LogOut,
  UserRound,
  Menu,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const pageNames = {
  "/": "Dashboard",
  "/employees": "Employees",
  "/pods": "Pods",
  "/brands": "Brands",
  "/processes": "Processes",
  "/assignments": "Assignments",
  "/working-rules": "Working Rules",
  "/leaves": "Leaves",
  "/holidays": "Holidays",
  "/rosters": "Rosters",
};

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const title = pageNames[location.pathname] || "DataStraw";

  const displayName =
    user?.name || user?.fullName || user?.email?.split("@")[0] || "Admin";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 flex h-[88px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 shadow-sm backdrop-blur-md md:px-8">
      <div className="flex items-center gap-3">
        <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden">
          <Menu size={21} />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-800">
              {title}
            </h2>
            <span className="hidden rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-700 sm:inline-block">
              WORKSPACE
            </span>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Manage your workforce efficiently
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        {/* Search */}
        <div className="hidden w-56 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 transition focus-within:border-teal-400 focus-within:bg-white md:flex">
          <Search size={17} className="text-slate-400" />
          <input
            type="text"
            placeholder="Search anything..."
            className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
          />
          <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
            /
          </span>
        </div>

        {/* Notification */}
        <button
          type="button"
          className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-rose-500" />
        </button>

        {/* Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#102D46] to-teal-700 text-sm font-bold text-white shadow-md">
              {displayName.charAt(0).toUpperCase()}
            </div>

            <div className="hidden text-left sm:block">
              <p className="max-w-28 truncate text-xs font-bold text-slate-800">
                {displayName}
              </p>
              <p className="text-[10px] text-slate-500">Administrator</p>
            </div>

            <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-14 z-50 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-500">Administrator</p>
              </div>

              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
              >
                <UserRound size={15} />
                Account
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut size={15} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
