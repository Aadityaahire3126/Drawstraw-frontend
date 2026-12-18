
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Power,
  Tags,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
} from "lucide-react";
import api from "../services/api";

const initialForm = {
  brandId: "",
  name: "",
  description: "",
};

export default function Brands() {
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchBrands = async () => {
    try {
      setLoading(true);

      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== "all") {
        params.isActive = statusFilter === "active";
      }

      const { data } = await api.get("/brands", { params });
      setBrands(data.brands || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load brands.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, [search, statusFilter]);

  const openCreateModal = () => {
    setEditingBrand(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (brand) => {
    setEditingBrand(brand);
    setForm({
      brandId: brand.brandId || "",
      name: brand.name || "",
      description: brand.description || "",
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingBrand(null);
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

    if (!form.name.trim() || (!editingBrand && !form.brandId.trim())) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
      };

      if (editingBrand) {
        await api.put(`/brands/${editingBrand._id}`, payload);
        setSuccess("Brand updated successfully.");
      } else {
        await api.post("/brands", {
          ...payload,
          brandId: form.brandId.trim().toUpperCase(),
        });
        setSuccess("Brand created successfully.");
      }

      closeModal();
      await fetchBrands();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (brand) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${brand.name}?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/brands/${brand._id}`);
      setSuccess("Brand deactivated successfully.");
      await fetchBrands();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to deactivate brand.");
    }
  };

  const activeCount = brands.filter((brand) => brand.isActive).length;
  const inactiveCount = brands.filter((brand) => !brand.isActive).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-cyan-600">Management</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Brands</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and organize your business brands.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#003A61] px-5 py-3 text-sm font-semibold text-white hover:bg-[#07517f]"
        >
          <Plus size={18} />
          Add Brand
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
          title="Total Brands"
          value={brands.length}
          icon={<Tags size={20} />}
        />
        <StatCard
          title="Active Brands"
          value={activeCount}
          icon={<CheckCircle2 size={20} />}
        />
        <StatCard
          title="Inactive Brands"
          value={inactiveCount}
          icon={<XCircle size={20} />}
        />
      </div>

      {/* Brand Directory */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Brand Directory</h2>
            <p className="mt-1 text-xs text-slate-500">
              All registered brands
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
                placeholder="Search brands..."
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
              onClick={fetchBrands}
              className="flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50"
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Brand</th>
                <th className="px-5 py-4">Description</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-sm text-slate-500">
                    Loading brands...
                  </td>
                </tr>
              ) : brands.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-sm text-slate-500">
                    No brands found. Add your first brand.
                  </td>
                </tr>
              ) : (
                brands.map((brand) => (
                  <tr key={brand._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">{brand.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{brand.brandId}</p>
                    </td>

                    <td className="max-w-sm px-5 py-4 text-sm text-slate-600">
                      {brand.description || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          brand.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {brand.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(brand)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>

                        {brand.isActive && (
                          <button
                            onClick={() => handleDeactivate(brand)}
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
          Showing {brands.length} brand(s)
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingBrand ? "Edit Brand" : "Create New Brand"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter brand details below.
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

              {!editingBrand && (
                <FormField label="Brand ID *">
                  <input
                    name="brandId"
                    value={form.brandId}
                    onChange={handleChange}
                    placeholder="e.g. BRAND-001"
                    required
                    className="form-input"
                  />
                </FormField>
              )}

              <FormField label="Brand Name *">
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. DataStraw"
                  required
                  className="form-input"
                />
              </FormField>

              <FormField label="Description">
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter brand description..."
                  rows="3"
                  className="form-input resize-none"
                />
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
                    : editingBrand
                    ? "Update Brand"
                    : "Create Brand"}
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
