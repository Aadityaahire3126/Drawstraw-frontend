
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Power,
  ClipboardList,
  Users,
  Building2,
  Workflow,
  X,
  CalendarDays,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";

const initialForm = {
  employee: "",
  brand: "",
  process: "",
  assignedFrom: new Date().toISOString().split("T")[0],
  assignedTo: "",
};

function formatDate(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [brands, setBrands] = useState([]);
  const [processes, setProcesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);

      const [
        assignmentRes,
        employeeRes,
        brandRes,
        processRes,
      ] = await Promise.all([
        api.get("/assignments"),
        api.get("/employees?isActive=true"),
        api.get("/brands?isActive=true"),
        api.get("/processes?isActive=true"),
      ]);

      setAssignments(assignmentRes.data.assignments || []);
      setEmployees(employeeRes.data.employees || []);
      setBrands(brandRes.data.brands || []);
      setProcesses(processRes.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load assignment data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredProcesses = useMemo(() => {
    if (!form.brand) return [];

    return processes.filter((process) => {
      const processBrand =
        typeof process.brand === "object"
          ? process.brand?._id
          : process.brand;

      return processBrand === form.brand;
    });
  }, [processes, form.brand]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const employeeName = assignment.employee?.name || "";
      const employeeId = assignment.employee?.employeeId || "";
      const brandName = assignment.brand?.name || "";
      const processName = assignment.process?.name || "";

      const matchesSearch = [
        employeeName,
        employeeId,
        brandName,
        processName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && assignment.isActive) ||
        (statusFilter === "inactive" && !assignment.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [assignments, search, statusFilter]);

  const activeCount = assignments.filter((a) => a.isActive).length;
  const inactiveCount = assignments.length - activeCount;

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (assignment) => {
    setEditingId(assignment._id);

    setForm({
      employee: assignment.employee?._id || "",
      brand: assignment.brand?._id || "",
      process: assignment.process?._id || "",
      assignedFrom: assignment.assignedFrom
        ? new Date(assignment.assignedFrom).toISOString().split("T")[0]
        : "",
      assignedTo: assignment.assignedTo
        ? new Date(assignment.assignedTo).toISOString().split("T")[0]
        : "",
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
      ...(name === "brand" ? { process: "" } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.employee || !form.brand || !form.process) {
      setError("Please select Employee, Brand and Process.");
      return;
    }

    if (
      form.assignedFrom &&
      form.assignedTo &&
      new Date(form.assignedTo) < new Date(form.assignedFrom)
    ) {
      setError("Assigned To date cannot be earlier than Assigned From.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        employee: form.employee,
        brand: form.brand,
        process: form.process,
        assignedFrom: form.assignedFrom || undefined,
        assignedTo: form.assignedTo || null,
      };

      if (editingId) {
        await api.put(`/assignments/${editingId}`, payload);
      } else {
        await api.post("/assignments", payload);
      }

      closeModal();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (assignment) => {
    const employeeName = assignment.employee?.name || "this employee";

    if (
      !window.confirm(
        `Deactivate assignment for ${employeeName}?`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/assignments/${assignment._id}`);
      await fetchData();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to deactivate assignment."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Assignments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage employee, brand and process assignments.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700"
        >
          <Plus size={18} />
          Create Assignment
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Assignments"
          value={assignments.length}
          icon={<ClipboardList size={21} />}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Active Assignments"
          value={activeCount}
          icon={<Users size={21} />}
          color="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title="Inactive Assignments"
          value={inactiveCount}
          icon={<Power size={21} />}
          color="bg-rose-50 text-rose-600"
        />
        <StatCard
          title="Available Employees"
          value={employees.length}
          icon={<Building2 size={21} />}
          color="bg-violet-50 text-violet-600"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search employee, brand or process..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pl-10"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="form-input sm:w-44"
        >
          <option value="all">All Assignments</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        <button
          onClick={fetchData}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-800">
              Assignment List
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredAssignments.length} records found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading assignments...
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList
              size={35}
              className="mx-auto mb-3 text-slate-300"
            />
            <p className="font-medium text-slate-600">
              No assignments found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Create an assignment to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Brand</th>
                  <th className="px-5 py-4">Process</th>
                  <th className="px-5 py-4">Assigned From</th>
                  <th className="px-5 py-4">Assigned To</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredAssignments.map((assignment) => (
                  <tr
                    key={assignment._id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {assignment.employee?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {assignment.employee?.employeeId || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-700">
                        {assignment.brand?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {assignment.brand?.brandId || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-700">
                        {assignment.process?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {assignment.process?.processId || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(assignment.assignedFrom)}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(assignment.assignedTo)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          assignment.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {assignment.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(assignment)}
                          title="Edit assignment"
                          className="rounded-lg p-2 text-slate-500 hover:bg-cyan-50 hover:text-cyan-700"
                        >
                          <Pencil size={17} />
                        </button>

                        {assignment.isActive && (
                          <button
                            onClick={() => handleDeactivate(assignment)}
                            title="Deactivate assignment"
                            className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Power size={17} />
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
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {editingId ? "Edit Assignment" : "Create Assignment"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Select employee, brand and its associated process.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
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

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Brand *
                </label>
                <select
                  name="brand"
                  value={form.brand}
                  onChange={handleChange}
                  className="form-input"
                  required
                >
                  <option value="">Select Brand</option>
                  {brands.map((brand) => (
                    <option key={brand._id} value={brand._id}>
                      {brand.name} ({brand.brandId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Process *
                </label>
                <select
                  name="process"
                  value={form.process}
                  onChange={handleChange}
                  className="form-input"
                  required
                  disabled={!form.brand}
                >
                  <option value="">
                    {!form.brand
                      ? "Select a brand first"
                      : "Select Process"}
                  </option>

                  {filteredProcesses.map((process) => (
                    <option key={process._id} value={process._id}>
                      {process.name} ({process.processId})
                    </option>
                  ))}
                </select>

                {form.brand && filteredProcesses.length === 0 && (
                  <p className="mt-1 text-xs text-amber-600">
                    No active processes found for this brand.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays size={15} />
                    Assigned From
                  </label>
                  <input
                    type="date"
                    name="assignedFrom"
                    value={form.assignedFrom}
                    onChange={handleChange}
                    className="form-input"
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays size={15} />
                    Assigned To
                  </label>
                  <input
                    type="date"
                    name="assignedTo"
                    value={form.assignedTo}
                    onChange={handleChange}
                    className="form-input"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Optional. Leave blank for ongoing assignment.
                  </p>
                </div>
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
                    ? "Update Assignment"
                    : "Create Assignment"}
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
        <div className={`rounded-xl p-3 ${color}`}>{icon}</div>
      </div>
    </div>
  );
}
