
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Check,
  X,
  CalendarDays,
  RefreshCw,
  ClipboardList,
  Clock,
  CheckCircle,
  XCircle,
  User,
} from "lucide-react";
import api from "../services/api";

const initialForm = {
  employee: "",
  leaveType: "planned",
  startDate: "",
  endDate: "",
  reason: "",
};

const leaveTypes = [
  { value: "planned", label: "Planned Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "emergency", label: "Emergency Leave" },
  { value: "comp_off", label: "Comp Off" },
];

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getLeaveTypeLabel = (type) =>
  leaveTypes.find((item) => item.value === type)?.label || type;

const getStatusStyle = (status) => {
  switch (status) {
    case "approved":
      return "bg-emerald-50 text-emerald-700";
    case "rejected":
      return "bg-rose-50 text-rose-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
};

export default function Leaves() {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);

      const [leaveRes, employeeRes] = await Promise.all([
        api.get("/leaves"),
        api.get("/employees?isActive=true"),
      ]);

      setLeaves(leaveRes.data.data || []);
      setEmployees(employeeRes.data.employees || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load leave records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      const employeeName = leave.employee?.name || "";
      const employeeId = leave.employee?.employeeId || "";
      const reason = leave.reason || "";

      const matchesSearch = [
        employeeName,
        employeeId,
        reason,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || leave.status === statusFilter;

      const matchesType =
        typeFilter === "all" || leave.leaveType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [leaves, search, statusFilter, typeFilter]);

  const pendingCount = leaves.filter(
    (leave) => leave.status === "pending"
  ).length;

  const approvedCount = leaves.filter(
    (leave) => leave.status === "approved"
  ).length;

  const rejectedCount = leaves.filter(
    (leave) => leave.status === "rejected"
  ).length;

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (leave) => {
    setEditingId(leave._id);

    setForm({
      employee: leave.employee?._id || "",
      leaveType: leave.leaveType,
      startDate: leave.startDate
        ? new Date(leave.startDate).toISOString().split("T")[0]
        : "",
      endDate: leave.endDate
        ? new Date(leave.endDate).toISOString().split("T")[0]
        : "",
      reason: leave.reason || "",
    });

    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !form.employee ||
      !form.leaveType ||
      !form.startDate ||
      !form.endDate ||
      !form.reason.trim()
    ) {
      setError("Please fill all required fields.");
      return;
    }

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError("End date cannot be before start date.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        employee: form.employee,
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason.trim(),
      };

      if (editingId) {
        await api.put(`/leaves/${editingId}`, payload);
      } else {
        await api.post("/leaves", payload);
      }

      closeModal();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save leave request."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (leave, status) => {
    const employeeName = leave.employee?.name || "this employee";

    const action = status === "approved" ? "approve" : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${employeeName}'s leave request?`
      )
    ) {
      return;
    }

    try {
      await api.patch(`/leaves/${leave._id}/review`, { status });
      await fetchData();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          `Unable to ${action} leave request.`
      );
    }
  };

  const handleDelete = async (leave) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this pending leave request?"
      )
    ) {
      return;
    }

    try {
      await api.delete(`/leaves/${leave._id}`);
      await fetchData();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to delete leave request."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Leave Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage employee leave requests and approvals.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700"
        >
          <Plus size={18} />
          Create Leave
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Requests"
          value={leaves.length}
          icon={<ClipboardList size={21} />}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Pending"
          value={pendingCount}
          icon={<Clock size={21} />}
          color="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Approved"
          value={approvedCount}
          icon={<CheckCircle size={21} />}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Rejected"
          value={rejectedCount}
          icon={<XCircle size={21} />}
          color="bg-rose-50 text-rose-600"
        />
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search employee, ID or reason..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pl-10"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="form-input lg:w-44"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="form-input lg:w-48"
        >
          <option value="all">All Leave Types</option>
          {leaveTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>

        <button
          onClick={fetchData}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Leave table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-800">
            Leave Requests
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {filteredLeaves.length} records found
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading leave records...
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarDays
              size={36}
              className="mx-auto mb-3 text-slate-300"
            />
            <p className="font-medium text-slate-600">
              No leave requests found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Create a leave request to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Leave Type</th>
                  <th className="px-5 py-4">Start Date</th>
                  <th className="px-5 py-4">End Date</th>
                  <th className="px-5 py-4">Reason</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredLeaves.map((leave) => (
                  <tr
                    key={leave._id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {leave.employee?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {leave.employee?.employeeId || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700">
                        {getLeaveTypeLabel(leave.leaveType)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(leave.startDate)}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(leave.endDate)}
                    </td>

                    <td className="max-w-[220px] px-5 py-4">
                      <p className="truncate text-sm text-slate-600" title={leave.reason}>
                        {leave.reason}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(
                          leave.status
                        )}`}
                      >
                        {leave.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        {leave.status === "pending" ? (
                          <>
                            <button
                              onClick={() => handleReview(leave, "approved")}
                              title="Approve leave"
                              className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                            >
                              <Check size={18} />
                            </button>

                            <button
                              onClick={() => handleReview(leave, "rejected")}
                              title="Reject leave"
                              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                            >
                              <X size={18} />
                            </button>

                            <button
                              onClick={() => openEditModal(leave)}
                              title="Edit leave"
                              className="rounded-lg p-2 text-slate-500 hover:bg-cyan-50 hover:text-cyan-700"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              onClick={() => handleDelete(leave)}
                              title="Delete leave"
                              className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 size={17} />
                            </button>
                          </>
                        ) : (
                          <span className="px-2 text-xs text-slate-400">
                            No actions
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {editingId ? "Edit Leave Request" : "Create Leave Request"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter employee leave details.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </div>
              )}

              {/* Employee */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <User size={15} />
                  Employee *
                </label>

                <select
                  name="employee"
                  value={form.employee}
                  onChange={handleChange}
                  className="form-input"
                  required
                >
                  <option value="">Select Employee</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name} ({employee.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              {/* Leave type */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Leave Type *
                </label>

                <select
                  name="leaveType"
                  value={form.leaveType}
                  onChange={handleChange}
                  className="form-input"
                  required
                >
                  {leaveTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays size={15} />
                    Start Date *
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays size={15} />
                    End Date *
                  </label>

                  <input
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                    min={form.startDate || undefined}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Reason *
                </label>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Enter reason for leave..."
                  rows={4}
                  className="form-input resize-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Leave"
                    : "Create Leave"}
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
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-800">
            {value}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
