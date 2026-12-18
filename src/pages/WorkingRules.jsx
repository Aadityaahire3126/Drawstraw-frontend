
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Power,
  CalendarDays,
  RefreshCw,
  X,
  Clock,
  Building2,
  Settings,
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
  brand: "",
  process: "",
  operatingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  closedOnPublicHolidays: true,
  effectiveFrom: new Date().toISOString().split("T")[0],
  effectiveTo: "",
  isActive: true,
};

function formatDate(date) {
  if (!date) return "No end date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function WorkingRules() {
  const [workingRules, setWorkingRules] = useState([]);
  const [brands, setBrands] = useState([]);
  const [processes, setProcesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");

  const [form, setForm] = useState(initialForm);

  const fetchData = async () => {
    try {
      setLoading(true);

      const [ruleRes, brandRes, processRes] = await Promise.all([
        api.get("/working-rules"),
        api.get("/brands?isActive=true"),
        api.get("/processes?isActive=true"),
      ]);

      setWorkingRules(ruleRes.data.data || []);
      setBrands(brandRes.data.brands || []);
      setProcesses(processRes.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load working rules."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRules = useMemo(() => {
    return workingRules.filter((rule) => {
      const searchText = [
        rule.brand?.name || "",
        rule.brand?.brandId || "",
        rule.process?.name || "",
        rule.process?.processId || "",
        ...(rule.operatingDays || []),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && rule.isActive) ||
        (statusFilter === "inactive" && !rule.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [workingRules, search, statusFilter]);

  const activeCount = workingRules.filter((rule) => rule.isActive).length;
  const inactiveCount = workingRules.length - activeCount;

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (rule) => {
    setEditingId(rule._id);

    setForm({
      brand: rule.brand?._id || "",
      process: rule.process?._id || "",
      operatingDays: rule.operatingDays || [],
      closedOnPublicHolidays: rule.closedOnPublicHolidays ?? true,
      effectiveFrom: rule.effectiveFrom
        ? new Date(rule.effectiveFrom).toISOString().split("T")[0]
        : "",
      effectiveTo: rule.effectiveTo
        ? new Date(rule.effectiveTo).toISOString().split("T")[0]
        : "",
      isActive: rule.isActive,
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
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      operatingDays: prev.operatingDays.includes(day)
        ? prev.operatingDays.filter((item) => item !== day)
        : [...prev.operatingDays, day],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.brand || !form.process) {
      setError("Please select a Brand and Process.");
      return;
    }

    if (!form.operatingDays.length) {
      setError("Please select at least one operating day.");
      return;
    }

    if (
      form.effectiveFrom &&
      form.effectiveTo &&
      new Date(form.effectiveTo) < new Date(form.effectiveFrom)
    ) {
      setError("Effective To date cannot be earlier than Effective From.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        brand: form.brand,
        process: form.process,
        operatingDays: form.operatingDays,
        closedOnPublicHolidays: form.closedOnPublicHolidays,
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo || null,
        ...(editingId ? { isActive: form.isActive } : {}),
      };

      if (editingId) {
        await api.put(`/working-rules/${editingId}`, payload);
      } else {
        await api.post("/working-rules", payload);
      }

      closeModal();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save working rule."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (rule) => {
    const brandName = rule.brand?.name || "this brand";
    const processName = rule.process?.name || "this process";

    if (
      !window.confirm(
        `Deactivate the working rule for ${brandName} - ${processName}?`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/working-rules/${rule._id}`);
      await fetchData();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to deactivate working rule."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Working Rules
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure operating days and holiday policies for brands and processes.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700"
        >
          <Plus size={18} />
          Create Working Rule
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Rules"
          value={workingRules.length}
          icon={<Settings size={21} />}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Active Rules"
          value={activeCount}
          icon={<Power size={21} />}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Inactive Rules"
          value={inactiveCount}
          icon={<Clock size={21} />}
          color="bg-rose-50 text-rose-600"
        />

        <StatCard
          title="Available Brands"
          value={brands.length}
          icon={<Building2 size={21} />}
          color="bg-violet-50 text-violet-600"
        />
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search brand, process or operating day..."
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
          <option value="all">All Rules</option>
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

      {/* Rules Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-800">
            Working Rules List
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {filteredRules.length} records found
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading working rules...
          </div>
        ) : filteredRules.length === 0 ? (
          <div className="p-12 text-center">
            <Settings
              size={36}
              className="mx-auto mb-3 text-slate-300"
            />
            <p className="font-medium text-slate-600">
              No working rules found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Create a working rule to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Brand</th>
                  <th className="px-5 py-4">Process</th>
                  <th className="px-5 py-4">Operating Days</th>
                  <th className="px-5 py-4">Public Holidays</th>
                  <th className="px-5 py-4">Effective Period</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredRules.map((rule) => (
                  <tr
                    key={rule._id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {rule.brand?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {rule.brand?.brandId || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-700">
                        {rule.process?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {rule.process?.processId || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex max-w-[240px] flex-wrap gap-1.5">
                        {(rule.operatingDays || []).map((day) => (
                          <span
                            key={day}
                            className="rounded-md bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-700"
                          >
                            {day.slice(0, 3)}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          rule.closedOnPublicHolidays
                            ? "bg-amber-50 text-amber-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {rule.closedOnPublicHolidays
                          ? "Closed"
                          : "Open"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      <p>{formatDate(rule.effectiveFrom)}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        To: {formatDate(rule.effectiveTo)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          rule.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {rule.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(rule)}
                          title="Edit working rule"
                          className="rounded-lg p-2 text-slate-500 hover:bg-cyan-50 hover:text-cyan-700"
                        >
                          <Pencil size={17} />
                        </button>

                        {rule.isActive && (
                          <button
                            onClick={() => handleDeactivate(rule)}
                            title="Deactivate working rule"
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
                  {editingId ? "Edit Working Rule" : "Create Working Rule"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure working days and holiday settings.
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

              {/* Brand */}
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

              {/* Process */}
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
                >
                  <option value="">Select Process</option>
                  {processes.map((process) => (
                    <option key={process._id} value={process._id}>
                      {process.name} ({process.processId})
                    </option>
                  ))}
                </select>
              </div>

              {/* Operating Days */}
              <div>
                <label className="mb-3 block text-sm font-medium text-slate-700">
                  Operating Days *
                </label>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DAYS.map((day) => {
                    const selected = form.operatingDays.includes(day);

                    return (
                      <label
                        key={day}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm transition ${
                          selected
                            ? "border-cyan-500 bg-cyan-50 text-cyan-700"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleDay(day)}
                          className="accent-cyan-600"
                        />
                        <span className="font-medium">{day}</span>
                      </label>
                    );
                  })}
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Select at least one day. Duplicate days are not allowed.
                </p>
              </div>

              {/* Public holiday setting */}
              <div className="rounded-xl border border-slate-200 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name="closedOnPublicHolidays"
                    checked={form.closedOnPublicHolidays}
                    onChange={handleChange}
                    className="mt-1 accent-cyan-600"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      Close on public holidays
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      If enabled, this brand-process combination will be
                      treated as closed on public holidays.
                    </p>
                  </div>
                </label>
              </div>

              {/* Effective Dates */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays size={15} />
                    Effective From *
                  </label>
                  <input
                    type="date"
                    name="effectiveFrom"
                    value={form.effectiveFrom}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays size={15} />
                    Effective To
                  </label>
                  <input
                    type="date"
                    name="effectiveTo"
                    value={form.effectiveTo}
                    onChange={handleChange}
                    className="form-input"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Optional. Leave blank for no end date.
                  </p>
                </div>
              </div>

              {/* Active status - edit only */}
              {editingId && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={form.isActive}
                      onChange={handleChange}
                      className="accent-cyan-600"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Working rule is active
                    </span>
                  </label>
                </div>
              )}

              {/* Actions */}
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
                    ? "Update Working Rule"
                    : "Create Working Rule"}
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
