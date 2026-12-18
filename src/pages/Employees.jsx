
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  Pencil,
  UserX,
  RefreshCw,
  Mail,
  Phone,
  CalendarDays,
  X,
  CheckCircle2,
  AlertCircle,
  BriefcaseBusiness,
  Filter,
} from "lucide-react";
import api from "../services/api";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const initialForm = {
  employeeId: "",
  name: "",
  email: "",
  phone: "",
  designation: "",
  joiningDate: new Date().toISOString().split("T")[0],
  weeklyOffs: [],
  isActive: true,
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (search.trim()) params.search = search.trim();
      if (statusFilter !== "all") {
        params.isActive = statusFilter === "active" ? "true" : "false";
      }

      const response = await api.get("/employees", { params });

      setEmployees(response.data.employees || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load employees."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [search, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: employees.length,
      active: employees.filter((emp) => emp.isActive).length,
      inactive: employees.filter((emp) => !emp.isActive).length,
    };
  }, [employees]);

  const openAddModal = () => {
    setEditingEmployee(null);
    setForm({ ...initialForm, joiningDate: new Date().toISOString().split("T")[0] });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (employee) => {
    setEditingEmployee(employee);

    setForm({
      employeeId: employee.employeeId || "",
      name: employee.name || "",
      email: employee.email || "",
      phone: employee.phone || "",
      designation: employee.designation || "",
      joiningDate: employee.joiningDate
        ? new Date(employee.joiningDate).toISOString().split("T")[0]
        : "",
      weeklyOffs: employee.weeklyOffs || [],
      isActive: employee.isActive,
    });

    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingEmployee(null);
    setError("");
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleWeeklyOff = (day) => {
    setForm((prev) => ({
      ...prev,
      weeklyOffs: prev.weeklyOffs.includes(day)
        ? prev.weeklyOffs.filter((item) => item !== day)
        : [...prev.weeklyOffs, day],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        designation: form.designation.trim(),
        joiningDate: form.joiningDate || undefined,
        weeklyOffs: form.weeklyOffs,
      };

      if (!editingEmployee) {
        payload.employeeId = form.employeeId.trim().toUpperCase();
      } else {
        payload.isActive = form.isActive;
      }

      if (editingEmployee) {
        await api.put(`/employees/${editingEmployee._id}`, payload);
        setSuccess("Employee updated successfully.");
      } else {
        await api.post("/employees", payload);
        setSuccess("Employee added successfully.");
      }

      setModalOpen(false);
      setEditingEmployee(null);
      await fetchEmployees();
    } catch (err) {
      setError(
        err.response?.data?.message || "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (employee) => {
    if (!employee.isActive) return;

    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${employee.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/employees/${employee._id}`);
      setSuccess(`${employee.name} has been deactivated.`);
      await fetchEmployees();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to deactivate employee."
      );
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100";

  const labelClass =
    "mb-1.5 block text-sm font-medium text-slate-700";

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-cyan-600">
            Workforce Management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Employees
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your employees and their information.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#003A61] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005080]"
        >
          <UserPlus size={18} />
          Add Employee
        </button>
      </div>

      {/* Notifications */}
      {success && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {success}
          </span>
          <button onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Employees"
          value={stats.total}
          icon={<Users size={21} />}
          color="blue"
        />
        <StatCard
          title="Active Employees"
          value={stats.active}
          icon={<CheckCircle2 size={21} />}
          color="green"
        />
        <StatCard
          title="Inactive Employees"
          value={stats.inactive}
          icon={<UserX size={21} />}
          color="orange"
        />
      </div>

      {/* Employee Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">
              Employee Directory
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              View and manage all employee records.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employees..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-cyan-500 sm:w-64"
              />
            </div>

            <div className="relative">
              <Filter
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-cyan-500 sm:w-40"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <button
              onClick={fetchEmployees}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyan-100 border-t-cyan-600" />
            <p className="text-sm text-slate-500">Loading employees...</p>
          </div>
        ) : employees.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
              <Users size={30} />
            </div>
            <h3 className="font-semibold text-slate-800">
              No employees found
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {search || statusFilter !== "all"
                ? "Try changing your search or filter."
                : "Start building your workforce by adding your first employee."}
            </p>
            {!search && statusFilter === "all" && (
              <button
                onClick={openAddModal}
                className="mt-4 rounded-xl bg-[#003A61] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#005080]"
              >
                Add First Employee
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4 font-semibold">Employee</th>
                  <th className="px-5 py-4 font-semibold">Contact</th>
                  <th className="px-5 py-4 font-semibold">Designation</th>
                  <th className="px-5 py-4 font-semibold">Pod</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {employees.map((employee) => (
                  <tr
                    key={employee._id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#003A61] text-sm font-bold text-white">
                          {employee.name?.charAt(0)?.toUpperCase() || "E"}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            {employee.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {employee.employeeId}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="flex items-center gap-2 text-sm text-slate-700">
                        <Mail size={14} className="text-slate-400" />
                        {employee.email}
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <Phone size={13} className="text-slate-400" />
                        {employee.phone || "Not provided"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-sm text-slate-700">
                        {employee.designation}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {employee.pod?.name || "Not assigned"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          employee.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            employee.isActive
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {employee.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(employee)}
                          title="Edit employee"
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
                        >
                          <Pencil size={16} />
                        </button>

                        {employee.isActive && (
                          <button
                            onClick={() => handleDeactivate(employee)}
                            title="Deactivate employee"
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <UserX size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-500">
            Showing {employees.length} employee{employees.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingEmployee ? "Edit Employee" : "Add New Employee"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter the employee information below.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  {!editingEmployee && (
                    <div>
                      <label className={labelClass}>Employee ID *</label>
                      <input
                        name="employeeId"
                        value={form.employeeId}
                        onChange={handleChange}
                        placeholder="e.g. EMP001"
                        className={inputClass}
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className={labelClass}>Full Name *</label>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter full name"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="employee@example.com"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Designation *</label>
                    <input
                      name="designation"
                      value={form.designation}
                      onChange={handleChange}
                      placeholder="e.g. Team Leader"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Joining Date</label>
                    <input
                      type="date"
                      name="joiningDate"
                      value={form.joiningDate}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Weekly Off Days</label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {DAYS.map((day) => (
                      <label
                        key={day}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${
                          form.weeklyOffs.includes(day)
                            ? "border-cyan-300 bg-cyan-50 text-cyan-800"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={form.weeklyOffs.includes(day)}
                          onChange={() => handleWeeklyOff(day)}
                          className="accent-cyan-600"
                        />
                        {day.slice(0, 3)}
                      </label>
                    ))}
                  </div>
                </div>

                {editingEmployee && (
                  <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={form.isActive}
                      onChange={handleChange}
                      className="h-4 w-4 accent-cyan-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">
                        Active Employee
                      </span>
                      <span className="text-xs text-slate-500">
                        Enable or disable this employee's active status.
                      </span>
                    </span>
                  </label>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#003A61] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#005080] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingEmployee
                    ? "Save Changes"
                    : "Add Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    orange: "bg-orange-50 text-orange-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-4 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
