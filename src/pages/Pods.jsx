
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Power,
  Users,
  Layers3,
  X,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";

const initialForm = {
  podId: "",
  name: "",
  description: "",
  podLead: "",
};

export default function Pods() {
  const [pods, setPods] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPod, setEditingPod] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchPods = async () => {
    try {
      setLoading(true);

      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== "all") {
        params.isActive = statusFilter === "active";
      }

      const { data } = await api.get("/pods", { params });
      setPods(data.pods || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load pods.");
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get("/employees", {
        params: { isActive: true },
      });
      setEmployees(data.employees || []);
    } catch (err) {
      console.error("Employees fetch error:", err);
    }
  };

  useEffect(() => {
    fetchPods();
  }, [search, statusFilter]);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const openCreateModal = () => {
    setEditingPod(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (pod) => {
    setEditingPod(pod);
    setForm({
      podId: pod.podId || "",
      name: pod.name || "",
      description: pod.description || "",
      podLead: pod.podLead?._id || "",
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingPod(null);
    setForm(initialForm);
    setError("");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim() || (!editingPod && !form.podId.trim())) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        podLead: form.podLead || null,
      };

      if (editingPod) {
        await api.put(`/pods/${editingPod._id}`, payload);
        setSuccess("Pod updated successfully.");
      } else {
        await api.post("/pods", {
          ...payload,
          podId: form.podId.trim().toUpperCase(),
        });
        setSuccess("Pod created successfully.");
      }

      closeModal();
      await fetchPods();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (pod) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${pod.name}?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/pods/${pod._id}`);
      setSuccess("Pod deactivated successfully.");
      await fetchPods();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to deactivate pod.");
    }
  };

  const activeCount = pods.filter((pod) => pod.isActive).length;
  const inactiveCount = pods.filter((pod) => !pod.isActive).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-cyan-600">Management</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Pods</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage teams and assign pod leads.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#003A61] px-5 py-3 text-sm font-semibold text-white hover:bg-[#07517f]"
        >
          <Plus size={18} />
          Create Pod
        </button>
      </div>

      {/* Alerts */}
      {success && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
          <button onClick={() => setSuccess("")}><X size={16} /></button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Pods"
          value={pods.length}
          icon={<Layers3 size={20} />}
        />
        <StatCard
          title="Active Pods"
          value={activeCount}
          icon={<Users size={20} />}
        />
        <StatCard
          title="Inactive Pods"
          value={inactiveCount}
          icon={<Power size={20} />}
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Pod Directory</h2>
            <p className="mt-1 text-xs text-slate-500">
              All registered pods
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pods..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-cyan-500 sm:w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button
              onClick={fetchPods}
              className="flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50"
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Pod</th>
                <th className="px-5 py-4">Description</th>
                <th className="px-5 py-4">Pod Lead</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-sm text-slate-500">
                    Loading pods...
                  </td>
                </tr>
              ) : pods.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-sm text-slate-500">
                    No pods found. Create your first pod.
                  </td>
                </tr>
              ) : (
                pods.map((pod) => (
                  <tr key={pod._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">{pod.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{pod.podId}</p>
                    </td>

                    <td className="max-w-xs px-5 py-4 text-sm text-slate-600">
                      {pod.description || "—"}
                    </td>

                    <td className="px-5 py-4">
                      {pod.podLead ? (
                        <>
                          <p className="text-sm font-medium text-slate-800">
                            {pod.podLead.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {pod.podLead.employeeId}
                          </p>
                        </>
                      ) : (
                        <span className="text-sm text-slate-400">Not assigned</span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          pod.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {pod.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(pod)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>

                        {pod.isActive && (
                          <button
                            onClick={() => handleDeactivate(pod)}
                            className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50"
                            title="Deactivate"
                          >
                            <Power size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Showing {pods.length} pod(s)
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingPod ? "Edit Pod" : "Create New Pod"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter pod details below.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {error && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </div>
              )}

              {!editingPod && (
                <FormField label="Pod ID *">
                  <input
                    name="podId"
                    value={form.podId}
                    onChange={handleChange}
                    placeholder="e.g. POD-001"
                    required
                    className="form-input"
                  />
                </FormField>
              )}

              <FormField label="Pod Name *">
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Customer Support"
                  required
                  className="form-input"
                />
              </FormField>

              <FormField label="Description">
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter pod description..."
                  rows="3"
                  className="form-input resize-none"
                />
              </FormField>

              <FormField label="Pod Lead">
                <select
                  name="podLead"
                  value={form.podLead}
                  onChange={handleChange}
                  className="form-input"
                >
                  <option value="">No Pod Lead</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name} ({employee.employeeId})
                    </option>
                  ))}
                </select>
              </FormField>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#003A61] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#07517f] disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingPod
                    ? "Update Pod"
                    : "Create Pod"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-sm text-slate-500">{title}</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-900">{value}</h3>
      </div>
      <div className="rounded-xl bg-cyan-50 p-3 text-cyan-700">
        {icon}
      </div>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}
