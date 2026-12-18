
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Power,
  CalendarDays,
  RefreshCw,
  X,
  Gift,
  Building2,
  Layers,
} from "lucide-react";
import api from "../services/api";

const initialForm = {
  name: "",
  date: new Date().toISOString().split("T")[0],
  holidayType: "public",
  appliesTo: "all",
  brand: "",
  process: "",
  description: "",
  isActive: true,
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export default function Holidays() {
  const [holidays, setHolidays] = useState([]);
  const [brands, setBrands] = useState([]);
  const [processes, setProcesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);

      const [holidayRes, brandRes, processRes] = await Promise.all([
        api.get("/holidays"),
        api.get("/brands?isActive=true"),
        api.get("/processes?isActive=true"),
      ]);

      setHolidays(holidayRes.data.data || []);
      setBrands(brandRes.data.brands || []);
      setProcesses(processRes.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load holidays."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const availableProcesses = useMemo(() => {
    if (!form.brand) return [];

    return processes.filter((process) => {
      const processBrand =
        typeof process.brand === "object"
          ? process.brand?._id
          : process.brand;

      return processBrand === form.brand;
    });
  }, [processes, form.brand]);

  const filteredHolidays = useMemo(() => {
    return holidays.filter((holiday) => {
      const searchText = [
        holiday.name,
        holiday.holidayType,
        holiday.appliesTo,
        holiday.brand?.name || "",
        holiday.process?.name || "",
        holiday.description || "",
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && holiday.isActive) ||
        (statusFilter === "inactive" && !holiday.isActive);

      const holidayYear = new Date(holiday.date).getUTCFullYear();
      const matchesYear =
        yearFilter === "all" || holidayYear === Number(yearFilter);

      return matchesSearch && matchesStatus && matchesYear;
    });
  }, [holidays, search, statusFilter, yearFilter]);

  const activeCount = holidays.filter((h) => h.isActive).length;
  const inactiveCount = holidays.length - activeCount;

  const currentYear = new Date().getFullYear();

  const years = [
    ...new Set(
      holidays.map((holiday) =>
        new Date(holiday.date).getUTCFullYear()
      )
    ),
  ].sort((a, b) => b - a);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (holiday) => {
    setEditingId(holiday._id);

    setForm({
      name: holiday.name || "",
      date: holiday.date
        ? new Date(holiday.date).toISOString().split("T")[0]
        : "",
      holidayType: holiday.holidayType || "public",
      appliesTo: holiday.appliesTo || "all",
      brand: holiday.brand?._id || "",
      process: holiday.process?._id || "",
      description: holiday.description || "",
      isActive: holiday.isActive,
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
      ...(name === "appliesTo" && value === "all"
        ? { brand: "", process: "" }
        : {}),
      ...(name === "appliesTo" && value === "brand"
        ? { process: "" }
        : {}),
      ...(name === "brand" ? { process: "" } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.date) {
      setError("Holiday name and date are required.");
      return;
    }

    if (form.appliesTo !== "all" && !form.brand) {
      setError("Please select a brand.");
      return;
    }

    if (form.appliesTo === "process" && !form.process) {
      setError("Please select a process.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        date: form.date,
        holidayType: form.holidayType,
        appliesTo: form.appliesTo,
        brand: form.appliesTo === "all" ? null : form.brand,
        process:
          form.appliesTo === "process" ? form.process : null,
        description: form.description,
        ...(editingId ? { isActive: form.isActive } : {}),
      };

      if (editingId) {
        await api.put(`/holidays/${editingId}`, payload);
      } else {
        await api.post("/holidays", payload);
      }

      closeModal();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save holiday."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (holiday) => {
    if (!window.confirm(`Deactivate "${holiday.name}"?`)) {
      return;
    }

    try {
      await api.delete(`/holidays/${holiday._id}`);
      await fetchData();
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Unable to deactivate holiday."
      );
    }
  };

  const getScopeLabel = (holiday) => {
    if (holiday.appliesTo === "all") return "All";
    if (holiday.appliesTo === "brand") return "Brand";
    return "Process";
  };

  const getScopeDescription = (holiday) => {
    if (holiday.appliesTo === "all") return "All brands and processes";
    if (holiday.appliesTo === "brand") {
      return holiday.brand?.name || "Selected brand";
    }
    return holiday.process?.name || "Selected process";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Holidays
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage public, company and regional holidays.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700"
        >
          <Plus size={18} />
          Add Holiday
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Holidays"
          value={holidays.length}
          icon={<Gift size={21} />}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Active Holidays"
          value={activeCount}
          icon={<CalendarDays size={21} />}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Inactive Holidays"
          value={inactiveCount}
          icon={<Power size={21} />}
          color="bg-rose-50 text-rose-600"
        />

        <StatCard
          title={`Holidays in ${currentYear}`}
          value={holidays.filter(
            (h) =>
              h.isActive &&
              new Date(h.date).getUTCFullYear() === currentYear
          ).length}
          icon={<Building2 size={21} />}
          color="bg-violet-50 text-violet-600"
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
            placeholder="Search holiday, brand or process..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pl-10"
          />
        </div>

        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="form-input lg:w-36"
        >
          <option value="all">All Years</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="form-input lg:w-40"
        >
          <option value="all">All Status</option>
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

      {/* Holiday table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-800">
            Holiday Calendar
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {filteredHolidays.length} records found
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading holidays...
          </div>
        ) : filteredHolidays.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarDays
              size={36}
              className="mx-auto mb-3 text-slate-300"
            />
            <p className="font-medium text-slate-600">
              No holidays found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Add a holiday to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Holiday</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Applies To</th>
                  <th className="px-5 py-4">Description</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredHolidays.map((holiday) => (
                  <tr
                    key={holiday._id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {holiday.name}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <CalendarDays
                          size={15}
                          className="text-slate-400"
                        />
                        {formatDate(holiday.date)}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                        {holiday.holidayType}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold capitalize text-slate-700">
                        {getScopeLabel(holiday)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {getScopeDescription(holiday)}
                      </p>
                    </td>

                    <td className="max-w-[200px] px-5 py-4 text-sm text-slate-500">
                      <span className="line-clamp-2">
                        {holiday.description || "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          holiday.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {holiday.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(holiday)}
                          title="Edit holiday"
                          className="rounded-lg p-2 text-slate-500 hover:bg-cyan-50 hover:text-cyan-700"
                        >
                          <Pencil size={17} />
                        </button>

                        {holiday.isActive && (
                          <button
                            onClick={() => handleDeactivate(holiday)}
                            title="Deactivate holiday"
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {editingId ? "Edit Holiday" : "Add Holiday"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter holiday details and applicability.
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

              {/* Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Holiday Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Republic Day"
                  className="form-input"
                  required
                />
              </div>

              {/* Date and type */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Holiday Date *
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Holiday Type
                  </label>
                  <select
                    name="holidayType"
                    value={form.holidayType}
                    onChange={handleChange}
                    className="form-input"
                  >
                    <option value="public">Public</option>
                    <option value="company">Company</option>
                    <option value="regional">Regional</option>
                  </select>
                </div>
              </div>

              {/* Scope */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Holiday Applies To *
                </label>
                <select
                  name="appliesTo"
                  value={form.appliesTo}
                  onChange={handleChange}
                  className="form-input"
                >
                  <option value="all">All Brands and Processes</option>
                  <option value="brand">Specific Brand</option>
                  <option value="process">Specific Process</option>
                </select>
              </div>

              {/* Brand */}
              {form.appliesTo !== "all" && (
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
              )}

              {/* Process */}
              {form.appliesTo === "process" && (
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

                    {availableProcesses.map((process) => (
                      <option key={process._id} value={process._id}>
                        {process.name} ({process.processId})
                      </option>
                    ))}
                  </select>

                  {form.brand && availableProcesses.length === 0 && (
                    <p className="mt-1 text-xs text-amber-600">
                      No active processes found for this brand.
                    </p>
                  )}
                </div>
              )}

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Optional holiday details..."
                  rows={3}
                  className="form-input resize-none"
                />
              </div>

              {/* Active status */}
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
                      Holiday is active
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
                    ? "Update Holiday"
                    : "Add Holiday"}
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
