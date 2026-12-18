
import { useEffect, useState } from "react";
import {
  Users,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  RefreshCw,
  AlertCircle,
  CalendarCheck,
  Clock3,
  CheckCircle2,
  Activity,
  ClipboardList,
  CalendarClock,
  Coffee,
  Palmtree,
  Sun,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import api from "../services/api";

const COLORS = ["#0D9488", "#3B82F6", "#F59E0B", "#F43F5E"];

function StatCard({ title, value, subtitle, icon: Icon, color, loading }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-3xl font-bold text-slate-800">
            {loading ? "..." : value ?? 0}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, children }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-6">
        <h3 className="font-bold text-slate-800">{title}</h3>
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

        const response = await api.get("/dashboard/summary");
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to fetch dashboard"
        );
      }

      setDashboard(response.data.data);
    } catch (err) {
      console.error("Dashboard API error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load dashboard data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  // Exact backend response mapping
  const employees = dashboard?.employees || {};
  const operations = dashboard?.operations || {};
  const rosters = dashboard?.rosters || {};
  const leaves = dashboard?.leaves || {};
  const today = dashboard?.today || {};

  // Roster status chart
  const rosterChartData = [
    { name: "Draft", value: rosters.draft || 0 },
    { name: "Validated", value: rosters.validated || 0 },
    { name: "Published", value: rosters.published || 0 },
  ].filter((item) => item.value > 0);

  // Today's workforce chart
  const todayChartData = [
    { name: "Scheduled", value: today.scheduled || 0 },
    { name: "Weekly Off", value: today.weeklyOff || 0 },
    { name: "On Leave", value: today.onLeave || 0 },
    { name: "Holidays", value: today.holidays || 0 },
  ];

  return (
    <div className="space-y-7">

      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#102D46] via-[#164B60] to-[#087E83] p-7 text-white shadow-lg md:p-9">
        <div className="relative z-10 max-w-xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-cyan-100">
            <span className="h-2 w-2 rounded-full bg-teal-300" />
            Workforce Management
          </div>

          <h1 className="text-2xl font-bold md:text-3xl">
            Welcome to DataStraw
          </h1>

          <p className="mt-3 max-w-md text-sm leading-6 text-slate-200">
            Manage your workforce, monitor operations and organize
            monthly rosters from one centralized workspace.
          </p>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#102D46] transition hover:bg-cyan-50 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Overview
          </button>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-32 h-72 w-72 rounded-full border-[45px] border-white/5" />
      </section>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Dashboard data unavailable</p>
            <p className="mt-1">{error}</p>
            <button
              onClick={fetchDashboard}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Employee Overview */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-800">
            Workforce Overview
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Employee and operations summary
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Employees"
            value={employees.total}
            subtitle={`${employees.active || 0} active employees`}
            icon={Users}
            color="bg-blue-50 text-blue-600"
            loading={loading}
          />

          <StatCard
            title="Total Pods"
            value={operations.totalPods}
            subtitle="Active workforce pods"
            icon={Building2}
            color="bg-violet-50 text-violet-600"
            loading={loading}
          />

          <StatCard
            title="Total Brands"
            value={operations.totalBrands}
            subtitle="Active managed brands"
            icon={BriefcaseBusiness}
            color="bg-amber-50 text-amber-600"
            loading={loading}
          />

          <StatCard
            title="Total Rosters"
            value={rosters.total}
            subtitle={`${rosters.published || 0} published rosters`}
            icon={CalendarDays}
            color="bg-teal-50 text-teal-600"
            loading={loading}
          />
        </div>
      </section>

      {/* Operations Overview */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-800">
            Operations Overview
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Current system operations
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Active Assignments"
            value={operations.activeAssignments}
            subtitle="Currently active assignments"
            icon={ClipboardList}
            color="bg-indigo-50 text-indigo-600"
            loading={loading}
          />

          <StatCard
            title="Total Processes"
            value={operations.totalProcesses}
            subtitle="Active processes"
            icon={Activity}
            color="bg-cyan-50 text-cyan-600"
            loading={loading}
          />

          <StatCard
            title="Pending Leaves"
            value={leaves.pending}
            subtitle="Awaiting approval"
            icon={CalendarClock}
            color="bg-rose-50 text-rose-600"
            loading={loading}
          />

          <StatCard
            title="Inactive Employees"
            value={employees.inactive}
            subtitle="Currently inactive"
            icon={Users}
            color="bg-slate-100 text-slate-600"
            loading={loading}
          />
        </div>
      </section>

      {/* Charts */}
      <section className="grid gap-5 xl:grid-cols-2">

        <SectionCard
          title="Roster Status"
          subtitle="Distribution of draft, validated and published rosters"
        >
          {loading ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-slate-400">
              Loading roster statistics...
            </div>
          ) : rosterChartData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie
                    data={rosterChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {rosterChartData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>

              <div className="mt-2 space-y-3">
                {rosterChartData.map((item, index) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      <span className="text-xs text-slate-500">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-700">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-[280px] flex-col items-center justify-center rounded-xl bg-slate-50 text-center">
              <CalendarCheck size={30} className="text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-500">
                No roster records available
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Roster distribution will appear here.
              </p>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Today's Workforce"
          subtitle="Today's published roster entry distribution"
        >
          {loading ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-slate-400">
              Loading today's statistics...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={todayChartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E8EEF4"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94A3B8", fontSize: 12 }}
                />
                <Tooltip />
                <Bar
                  dataKey="value"
                  fill="#0D9488"
                  radius={[7, 7, 0, 0]}
                  barSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
      </section>

      {/* Today's Summary */}
      <SectionCard
        title="Today's Schedule Summary"
        subtitle="Live counts from published rosters"
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Scheduled",
              value: today.scheduled,
              icon: CalendarCheck,
              color: "text-teal-600 bg-teal-50",
            },
            {
              title: "Weekly Off",
              value: today.weeklyOff,
              icon: Coffee,
              color: "text-blue-600 bg-blue-50",
            },
            {
              title: "On Leave",
              value: today.onLeave,
              icon: Palmtree,
              color: "text-rose-600 bg-rose-50",
            },
            {
              title: "Holidays",
              value: today.holidays,
              icon: Sun,
              color: "text-amber-600 bg-amber-50",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="flex items-center gap-4 rounded-xl bg-slate-50 p-4"
              >
                <div className={`rounded-xl p-3 ${item.color}`}>
                  <Icon size={21} />
                </div>

                <div>
                  <p className="text-xs text-slate-500">{item.title}</p>
                  <p className="mt-1 text-xl font-bold text-slate-800">
                    {loading ? "..." : item.value ?? 0}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Footer Info */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white p-2.5 text-teal-700 shadow-sm">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800">
              Workforce operations, simplified.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Manage employees, assignments and rosters in one place.
            </p>
          </div>
        </div>

        <span className="flex items-center gap-1 text-xs font-semibold text-teal-700">
          <Clock3 size={14} />
          System Overview
        </span>
      </div>
    </div>
  );
}
