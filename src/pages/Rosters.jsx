
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, RefreshCw, CalendarDays, Users, ClipboardList,
  CheckCircle, AlertTriangle, Eye, Pencil, Trash2, X, Wand2,
  Send, ShieldCheck, UserRoundPlus, Clock, ChevronLeft
} from "lucide-react";
import api from "../services/api";

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const emptyRoster = {
  name: "",
  month: new Date().getMonth() + 1,
  year: Math.max(2026, new Date().getFullYear()),
  notes: "",
};

const emptyEntry = {
  employee: "",
  assignment: "",
  date: "",
  status: "scheduled",
  shift: "General",
  notes: "",
};

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

const dateInputValue = (date) => {
  if (!date) return "";
  return new Date(date).toISOString().split("T")[0];
};

const statusStyle = {
  draft: "bg-amber-50 text-amber-700",
  validated: "bg-blue-50 text-blue-700",
  published: "bg-emerald-50 text-emerald-700",
};

const entryStyle = {
  scheduled: "bg-cyan-50 text-cyan-700",
  weekly_off: "bg-slate-100 text-slate-600",
  leave: "bg-rose-50 text-rose-700",
  holiday: "bg-violet-50 text-violet-700",
};

export default function Rosters() {
  const [rosters, setRosters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [rosterModal, setRosterModal] = useState(false);
  const [rosterMode, setRosterMode] = useState("create");
  const [rosterForm, setRosterForm] = useState(emptyRoster);
  const [saving, setSaving] = useState(false);

  const [selectedRoster, setSelectedRoster] = useState(null);
  const [entries, setEntries] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState("entries");

  const [entryModal, setEntryModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [entryForm, setEntryForm] = useState(emptyEntry);

  const [employees, setEmployees] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [validationResult, setValidationResult] = useState(null);
  const [conflictResult, setConflictResult] = useState(null);
  const [backupEntry, setBackupEntry] = useState(null);
  const [backupSuggestions, setBackupSuggestions] = useState([]);
  const [backupLoading, setBackupLoading] = useState(false);

  const [notification, setNotification] = useState("");

  const showMessage = (message) => {
    setNotification(message);
    window.setTimeout(() => setNotification(""), 3500);
  };

  const fetchRosters = async () => {
    try {
      setLoading(true);
      const res = await api.get("/rosters");
      setRosters(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load rosters.");
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const [employeeRes, assignmentRes] = await Promise.all([
        api.get("/employees?isActive=true"),
        api.get("/assignments?isActive=true"),
      ]);

      setEmployees(employeeRes.data.employees || []);
      setAssignments(assignmentRes.data.assignments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load employees and assignments."
      );
    }
  };

  useEffect(() => {
    fetchRosters();
    fetchDependencies();
  }, []);

  const filteredRosters = useMemo(() => {
    return rosters.filter((roster) => {
      const text = `${roster.name || ""} ${months[roster.month - 1]} ${roster.year}`.toLowerCase();

      return (
        text.includes(search.toLowerCase()) &&
        (statusFilter === "all" || roster.status === statusFilter)
      );
    });
  }, [rosters, search, statusFilter]);

  const stats = {
    total: rosters.length,
    draft: rosters.filter((r) => r.status === "draft").length,
    validated: rosters.filter((r) => r.status === "validated").length,
    published: rosters.filter((r) => r.status === "published").length,
  };

  const openCreateRoster = (mode = "create") => {
    setRosterMode(mode);
    setRosterForm(emptyRoster);
    setError("");
    setRosterModal(true);
  };

  const openEditRoster = (roster) => {
    setRosterMode("edit");
    setRosterForm({
      name: roster.name || "",
      month: roster.month,
      year: roster.year,
      notes: roster.notes || "",
    });
    setSelectedRoster(roster);
    setError("");
    setRosterModal(true);
  };

  const submitRoster = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setSaving(true);

      if (rosterMode === "generate") {
        const res = await api.post("/rosters/generate", {
          ...rosterForm,
          month: Number(rosterForm.month),
          year: Number(rosterForm.year),
        });

        setRosterModal(false);
        await fetchRosters();

        if (res.data.data?.roster?._id) {
          await openRoster(res.data.data.roster._id);
        }

        showMessage(res.data.message || "Roster generated successfully.");
      } else if (rosterMode === "create") {
        const res = await api.post("/rosters", {
          ...rosterForm,
          month: Number(rosterForm.month),
          year: Number(rosterForm.year),
        });

        setRosterModal(false);
        await fetchRosters();
        showMessage(res.data.message || "Roster created successfully.");
      } else {
        await api.put(`/rosters/${selectedRoster._id}`, {
          name: rosterForm.name,
          notes: rosterForm.notes,
        });

        setRosterModal(false);
        await fetchRosters();
        await openRoster(selectedRoster._id);
        showMessage("Roster updated successfully.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save roster.");
    } finally {
      setSaving(false);
    }
  };

  const openRoster = async (id) => {
    try {
      setDetailLoading(true);
      setError("");
      setValidationResult(null);
      setConflictResult(null);
      setDetailTab("entries");

      const res = await api.get(`/rosters/${id}`);
      setSelectedRoster(res.data.data.roster);
      setEntries(res.data.data.entries || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load roster details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetails = () => {
    setSelectedRoster(null);
    setEntries([]);
    setValidationResult(null);
    setConflictResult(null);
    setBackupEntry(null);
    setBackupSuggestions([]);
  };

  const deleteRoster = async (roster) => {
    if (!window.confirm(
      `Delete ${roster.name || "this roster"}? This will also delete its entries.`
    )) return;

    try {
      await api.delete(`/rosters/${roster._id}`);
      await fetchRosters();
      showMessage("Draft roster deleted.");
    } catch (err) {
      window.alert(err.response?.data?.message || "Unable to delete roster.");
    }
  };

  const openCreateEntry = () => {
    if (!selectedRoster || selectedRoster.status !== "draft") return;

    setEditingEntry(null);
    setEntryForm({
      ...emptyEntry,
      date: `${selectedRoster.year}-${String(selectedRoster.month).padStart(2, "0")}-01`,
    });
    setError("");
    setEntryModal(true);
  };

  const openEditEntry = (entry) => {
    if (selectedRoster?.status !== "draft") return;

    setEditingEntry(entry);
    setEntryForm({
      employee: entry.employee?._id || "",
      assignment: entry.assignment?._id || "",
      date: dateInputValue(entry.date),
      status: entry.status,
      shift: entry.shift || "General",
      notes: entry.notes || "",
    });
    setError("");
    setEntryModal(true);
  };

  const employeeAssignments = assignments.filter(
    (assignment) =>
      assignment.employee?._id === entryForm.employee ||
      assignment.employee === entryForm.employee
  );

  const submitEntry = async (e) => {
    e.preventDefault();
    setError("");

    if (!entryForm.employee || !entryForm.date) {
      setError("Employee and date are required.");
      return;
    }

    if (entryForm.status === "scheduled" && !entryForm.assignment) {
      setError("Select an assignment for a scheduled entry.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        employee: entryForm.employee,
        assignment: entryForm.status === "scheduled"
          ? entryForm.assignment
          : null,
        date: entryForm.date,
        status: entryForm.status,
        shift: entryForm.shift,
        notes: entryForm.notes,
      };

      if (editingEntry) {
        await api.put(`/rosters/entries/${editingEntry._id}`, payload);
      } else {
        await api.post("/rosters/entries", {
          roster: selectedRoster._id,
          ...payload,
        });
      }

      setEntryModal(false);
      await openRoster(selectedRoster._id);
      showMessage(editingEntry ? "Entry updated." : "Entry added.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save roster entry.");
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (entry) => {
    if (!window.confirm("Delete this roster entry?")) return;

    try {
      await api.delete(`/rosters/entries/${entry._id}`);
      await openRoster(selectedRoster._id);
      showMessage("Roster entry deleted.");
    } catch (err) {
      window.alert(err.response?.data?.message || "Unable to delete entry.");
    }
  };

  const checkConflicts = async () => {
    try {
      setActionLoading(true);
      const res = await api.get(`/rosters/${selectedRoster._id}/conflicts`);
      setConflictResult(res.data.data);
      setDetailTab("checks");
      showMessage("Conflict detection completed.");
    } catch (err) {
      setError(err.response?.data?.message || "Conflict check failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const validateRoster = async () => {
    try {
      setActionLoading(true);
      setError("");

      const res = await api.post(`/rosters/${selectedRoster._id}/validate`);
      setValidationResult(res.data.data?.validation || null);
      setConflictResult(res.data.data?.conflicts || null);

      await openRoster(selectedRoster._id);
      setDetailTab("checks");
      showMessage(res.data.message || "Roster validated.");
    } catch (err) {
      const data = err.response?.data?.data;
      setValidationResult(data?.validation || null);
      setConflictResult(data?.conflicts || null);
      setDetailTab("checks");
      setError(err.response?.data?.message || "Roster validation failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const publishRoster = async () => {
    if (!window.confirm("Publish this validated roster?")) return;

    try {
      setActionLoading(true);
      setError("");

      const res = await api.post(`/rosters/${selectedRoster._id}/publish`);

      await fetchRosters();
      await openRoster(selectedRoster._id);
      showMessage(res.data.message || "Roster published successfully.");
    } catch (err) {
      const data = err.response?.data?.data;
      setValidationResult(data?.validation || null);
      setConflictResult(data?.conflicts || null);
      setDetailTab("checks");
      setError(err.response?.data?.message || "Publishing failed.");
      await fetchRosters();
      await openRoster(selectedRoster._id);
    } finally {
      setActionLoading(false);
    }
  };

  const getBackupSuggestions = async (entry) => {
    if (!entry.assignment?._id) {
      setError("This entry does not have an assignment.");
      return;
    }

    try {
      setBackupLoading(true);
      setBackupEntry(entry);
      setBackupSuggestions([]);

      const res = await api.post("/rosters/backup-suggestions", {
        assignmentId: entry.assignment._id,
        rosterId: selectedRoster._id,
        date: dateInputValue(entry.date),
        absentEmployeeId: entry.employee?._id,
      });

      setBackupSuggestions(res.data.data?.backups || []);
      setDetailTab("backup");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to find backup employees.");
    } finally {
      setBackupLoading(false);
    }
  };

  const assignBackup = async (backup) => {
    if (!backupEntry) return;

    const matchingAssignment = assignments.find((assignment) => {
      const employeeId =
        assignment.employee?._id || assignment.employee;
      const brandId = assignment.brand?._id || assignment.brand;
      const processId = assignment.process?._id || assignment.process;

      const originalBrand =
        backupEntry.brand?._id || backupEntry.brand;
      const originalProcess =
        backupEntry.process?._id || backupEntry.process;

      return (
        employeeId === backup.employeeId &&
        brandId === originalBrand &&
        processId === originalProcess
      );
    });

    if (!matchingAssignment) {
      setError("No matching active assignment found for this backup employee.");
      return;
    }

    try {
      setActionLoading(true);

      await api.put(`/rosters/entries/${backupEntry._id}`, {
        employee: backup.employeeId,
        assignment: matchingAssignment._id,
        date: dateInputValue(backupEntry.date),
        status: "scheduled",
        shift: backupEntry.shift || "General",
        notes: `Backup assigned for ${backupEntry.employee?.name || "absent employee"}`,
      });

      setBackupEntry(null);
      setBackupSuggestions([]);
      await openRoster(selectedRoster._id);
      showMessage(`${backup.name} assigned as backup.`);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to assign backup.");
    } finally {
      setActionLoading(false);
    }
  };

  const monthEntries = useMemo(() => {
    return [...entries].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );
  }, [entries]);

  const entryCounts = {
    scheduled: entries.filter((e) => e.status === "scheduled").length,
    weekly_off: entries.filter((e) => e.status === "weekly_off").length,
    leave: entries.filter((e) => e.status === "leave").length,
    holiday: entries.filter((e) => e.status === "holiday").length,
  };

  return (
    <div className="space-y-6">
      {notification && (
        <div className="fixed right-5 top-5 z-[80] rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl">
          {notification}
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Roster Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Generate, manage, validate and publish monthly employee rosters.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => openCreateRoster("create")}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus size={17} />
            Create Draft
          </button>

          <button
            onClick={() => openCreateRoster("generate")}
            className="flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
          >
            <Wand2 size={17} />
            Generate Roster
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Rosters" value={stats.total} icon={<ClipboardList size={21} />} color="bg-blue-50 text-blue-600" />
        <StatCard title="Draft" value={stats.draft} icon={<Clock size={21} />} color="bg-amber-50 text-amber-600" />
        <StatCard title="Validated" value={stats.validated} icon={<ShieldCheck size={21} />} color="bg-cyan-50 text-cyan-700" />
        <StatCard title="Published" value={stats.published} icon={<CheckCircle size={21} />} color="bg-emerald-50 text-emerald-600" />
      </div>

      {error && !selectedRoster && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
          <button onClick={() => setError("")} className="ml-3 font-semibold">Dismiss</button>
        </div>
      )}

      {/* Roster list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row">
          <div>
            <h2 className="font-semibold text-slate-800">Monthly Rosters</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredRosters.length} roster records
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roster..."
                className="form-input pl-9 sm:w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-input sm:w-36"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="validated">Validated</option>
              <option value="published">Published</option>
            </select>

            <button
              onClick={fetchRosters}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading rosters...
          </div>
        ) : filteredRosters.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarDays size={38} className="mx-auto mb-3 text-slate-300" />
            <p className="font-medium text-slate-600">No rosters found</p>
            <p className="mt-1 text-sm text-slate-400">
              Create a draft or generate a monthly roster.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Roster</th>
                  <th className="px-5 py-4">Period</th>
                  <th className="px-5 py-4">Created By</th>
                  <th className="px-5 py-4">Created</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredRosters.map((roster) => (
                  <tr key={roster._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {roster.name || "Monthly Roster"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {roster.notes || "No notes"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {months[roster.month - 1]} {roster.year}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {roster.createdBy?.name || "—"}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500">
                      {formatDate(roster.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[roster.status] || "bg-slate-100 text-slate-600"}`}>
                        {roster.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openRoster(roster._id)}
                          title="View roster"
                          className="rounded-lg p-2 text-slate-500 hover:bg-cyan-50 hover:text-cyan-700"
                        >
                          <Eye size={17} />
                        </button>

                        {roster.status === "draft" && (
                          <>
                            <button
                              onClick={() => openEditRoster(roster)}
                              title="Edit roster details"
                              className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              onClick={() => deleteRoster(roster)}
                              title="Delete draft roster"
                              className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 size={17} />
                            </button>
                          </>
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

      {/* Roster details */}
      {selectedRoster && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
            <div>
              <button
                onClick={closeDetails}
                className="mb-3 flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-cyan-700"
              >
                <ChevronLeft size={15} /> Back to rosters
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-bold text-slate-800">
                  {selectedRoster.name || "Monthly Roster"}
                </h2>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[selectedRoster.status]}`}>
                  {selectedRoster.status}
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                {months[selectedRoster.month - 1]} {selectedRoster.year}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedRoster.status === "draft" && (
                <>
                  <button
                    onClick={openCreateEntry}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus size={16} /> Add Entry
                  </button>

                  <button
                    onClick={validateRoster}
                    disabled={actionLoading}
                    className="flex items-center gap-2 rounded-xl bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
                  >
                    <ShieldCheck size={16} />
                    Validate
                  </button>
                </>
              )}

              {selectedRoster.status === "validated" && (
                <button
                  onClick={publishRoster}
                  disabled={actionLoading}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Send size={16} />
                  Publish Roster
                </button>
              )}

              <button
                onClick={checkConflicts}
                disabled={actionLoading}
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                <AlertTriangle size={16} />
                Check Conflicts
              </button>
            </div>
          </div>

          {error && (
            <div className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
              <button onClick={() => setError("")} className="ml-3 font-semibold">Dismiss</button>
            </div>
          )}

          {detailLoading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading roster details...
            </div>
          ) : (
            <>
              {/* Entry stats */}
              <div className="grid grid-cols-2 gap-3 p-5 lg:grid-cols-4">
                <MiniStat title="Scheduled" value={entryCounts.scheduled} />
                <MiniStat title="Weekly Off" value={entryCounts.weekly_off} />
                <MiniStat title="Leave" value={entryCounts.leave} />
                <MiniStat title="Holiday" value={entryCounts.holiday} />
              </div>

              {/* Tabs */}
              <div className="flex flex-wrap gap-1 border-b border-slate-100 px-5">
                {[
                  ["entries", "Roster Entries"],
                  ["checks", "Validation & Conflicts"],
                  ["backup", "Backup Suggestions"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setDetailTab(key)}
                    className={`border-b-2 px-4 py-3 text-sm font-semibold ${
                      detailTab === key
                        ? "border-cyan-600 text-cyan-700"
                        : "border-transparent text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Entries tab */}
              {detailTab === "entries" && (
                <div className="overflow-x-auto">
                  {monthEntries.length === 0 ? (
                    <div className="p-12 text-center text-sm text-slate-500">
                      No entries in this roster.
                    </div>
                  ) : (
                    <table className="w-full min-w-[900px] text-left">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Date</th>
                          <th className="px-5 py-3">Employee</th>
                          <th className="px-5 py-3">Brand / Process</th>
                          <th className="px-5 py-3">Shift</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3">Source</th>
                          <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {monthEntries.map((entry) => (
                          <tr key={entry._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3 text-sm text-slate-600">
                              {formatDate(entry.date)}
                            </td>

                            <td className="px-5 py-3">
                              <p className="text-sm font-semibold text-slate-800">
                                {entry.employee?.name || "Unknown employee"}
                              </p>
                              <p className="text-xs text-slate-400">
                                {entry.employee?.employeeId || ""}
                              </p>
                            </td>

                            <td className="px-5 py-3">
                              <p className="text-sm text-slate-700">
                                {entry.brand?.name || "—"}
                              </p>
                              <p className="text-xs text-slate-400">
                                {entry.process?.name || "—"}
                              </p>
                            </td>

                            <td className="px-5 py-3 text-sm text-slate-600">
                              {entry.shift || "General"}
                            </td>

                            <td className="px-5 py-3">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${entryStyle[entry.status]}`}>
                                {entry.status.replace("_", " ")}
                              </span>
                            </td>

                            <td className="px-5 py-3 text-xs capitalize text-slate-500">
                              {entry.source || "—"}
                            </td>

                            <td className="px-5 py-3">
                              <div className="flex justify-end gap-1">
                                {selectedRoster.status === "draft" && (
                                  <>
                                    {entry.status === "scheduled" && (
                                      <button
                                        onClick={() => getBackupSuggestions(entry)}
                                        title="Find backup employees"
                                        className="rounded-lg p-2 text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                                      >
                                        <UserRoundPlus size={16} />
                                      </button>
                                    )}

                                    <button
                                      onClick={() => openEditEntry(entry)}
                                      title="Edit entry"
                                      className="rounded-lg p-2 text-slate-500 hover:bg-cyan-50 hover:text-cyan-700"
                                    >
                                      <Pencil size={16} />
                                    </button>

                                    <button
                                      onClick={() => deleteEntry(entry)}
                                      title="Delete entry"
                                      className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* Validation and conflicts */}
              {detailTab === "checks" && (
                <div className="space-y-5 p-5">
                  {!validationResult && !conflictResult ? (
                    <div className="rounded-xl bg-slate-50 p-8 text-center">
                      <ShieldCheck size={32} className="mx-auto mb-3 text-slate-300" />
                      <p className="font-medium text-slate-700">
                        No validation results loaded
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Run conflict detection or validate this roster.
                      </p>
                    </div>
                  ) : (
                    <>
                      {validationResult && (
                        <div className="rounded-xl border border-slate-200 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-semibold text-slate-800">
                              Validation Result
                            </h3>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${validationResult.valid ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                              {validationResult.valid ? "Valid" : "Has Errors"}
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <MiniStat title="Total Entries" value={validationResult.totalEntries ?? 0} />
                            <MiniStat title="Errors" value={validationResult.totalErrors ?? validationResult.errors?.length ?? 0} />
                            <MiniStat title="Warnings" value={validationResult.totalWarnings ?? validationResult.warnings?.length ?? 0} />
                            <MiniStat title="Valid" value={validationResult.valid ? "Yes" : "No"} />
                          </div>

                          <IssueList title="Validation Errors" items={validationResult.errors} />
                          <IssueList title="Warnings" items={validationResult.warnings} warning />
                        </div>
                      )}

                      {conflictResult && (
                        <div className="rounded-xl border border-slate-200 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-semibold text-slate-800">
                              Conflict Detection
                            </h3>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${conflictResult.totalConflicts > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                              {conflictResult.totalConflicts ?? 0} Conflicts
                            </span>
                          </div>

                          <IssueList
                            title="Detected Conflicts"
                            items={conflictResult.conflicts}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Backup suggestions */}
              {detailTab === "backup" && (
                <div className="space-y-4 p-5">
                  {backupLoading ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                      Finding eligible backup employees...
                    </p>
                  ) : !backupEntry ? (
                    <div className="rounded-xl bg-slate-50 p-8 text-center">
                      <Users size={32} className="mx-auto mb-3 text-slate-300" />
                      <p className="font-medium text-slate-700">
                        No backup search selected
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Use the backup icon next to a scheduled entry.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-xl bg-violet-50 p-4">
                        <p className="text-sm font-semibold text-violet-900">
                          Backup for {backupEntry.employee?.name}
                        </p>
                        <p className="mt-1 text-xs text-violet-700">
                          {formatDate(backupEntry.date)} · {backupEntry.process?.name || "Selected process"}
                        </p>
                      </div>

                      {backupSuggestions.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500">
                          No eligible backup employees found.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {backupSuggestions.map((backup) => (
                            <div
                              key={backup.employeeId}
                              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                            >
                              <div>
                                <p className="font-semibold text-slate-800">
                                  {backup.name}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {backup.employeeCode} · {backup.designation}
                                </p>
                              </div>

                              <button
                                onClick={() => assignBackup(backup)}
                                disabled={actionLoading}
                                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                              >
                                Assign Backup
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Create / Generate / Edit roster modal */}
      {rosterModal && (
        <Modal onClose={() => setRosterModal(false)}>
          <form onSubmit={submitRoster} className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {rosterMode === "generate"
                  ? "Generate Monthly Roster"
                  : rosterMode === "edit"
                  ? "Edit Roster Details"
                  : "Create Draft Roster"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {rosterMode === "generate"
                  ? "Automatically create entries using assignments, working rules, holidays and approved leaves."
                  : "Enter the monthly roster details."}
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Roster Name
              </label>
              <input
                value={rosterForm.name}
                onChange={(e) => setRosterForm({ ...rosterForm, name: e.target.value })}
                placeholder="e.g. December Workforce Roster"
                className="form-input"
              />
            </div>

            {rosterMode !== "edit" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Month *
                  </label>
                  <select
                    value={rosterForm.month}
                    onChange={(e) => setRosterForm({ ...rosterForm, month: Number(e.target.value) })}
                    className="form-input"
                  >
                    {months.map((month, index) => (
                      <option key={month} value={index + 1}>{month}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Year *
                  </label>
                  <input
                    type="number"
                    min="2026"
                    value={rosterForm.year}
                    onChange={(e) => setRosterForm({ ...rosterForm, year: Number(e.target.value) })}
                    className="form-input"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Notes
              </label>
              <textarea
                rows={3}
                value={rosterForm.notes}
                onChange={(e) => setRosterForm({ ...rosterForm, notes: e.target.value })}
                className="form-input resize-none"
                placeholder="Optional notes..."
              />
            </div>

            {rosterMode === "generate" && (
              <div className="rounded-xl border border-cyan-100 bg-cyan-50 p-3 text-xs leading-5 text-cyan-800">
                Automatic generation uses active employees, active assignments,
                working rules, holidays and approved leaves. It creates a draft roster.
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setRosterModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : rosterMode === "generate"
                  ? "Generate Roster"
                  : rosterMode === "edit"
                  ? "Save Changes"
                  : "Create Draft"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add / Edit roster entry modal */}
      {entryModal && (
        <Modal onClose={() => setEntryModal(false)}>
          <form onSubmit={submitEntry} className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {editingEntry ? "Edit Roster Entry" : "Add Roster Entry"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {months[selectedRoster.month - 1]} {selectedRoster.year}
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Employee *
              </label>
              <select
                value={entryForm.employee}
                onChange={(e) => setEntryForm({
                  ...entryForm,
                  employee: e.target.value,
                  assignment: "",
                })}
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Date *
                </label>
                <input
                  type="date"
                  value={entryForm.date}
                  min={`${selectedRoster.year}-${String(selectedRoster.month).padStart(2, "0")}-01`}
                  max={`${selectedRoster.year}-${String(selectedRoster.month).padStart(2, "0")}-${new Date(selectedRoster.year, selectedRoster.month, 0).getDate()}`}
                  onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
                  className="form-input"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Status *
                </label>
                <select
                  value={entryForm.status}
                  onChange={(e) => setEntryForm({
                    ...entryForm,
                    status: e.target.value,
                    assignment: e.target.value === "scheduled" ? entryForm.assignment : "",
                  })}
                  className="form-input"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="weekly_off">Weekly Off</option>
                  <option value="leave">Leave</option>
                  <option value="holiday">Holiday</option>
                </select>
              </div>
            </div>

            {entryForm.status === "scheduled" && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Assignment *
                </label>
                <select
                  value={entryForm.assignment}
                  onChange={(e) => setEntryForm({ ...entryForm, assignment: e.target.value })}
                  className="form-input"
                  required
                  disabled={!entryForm.employee}
                >
                  <option value="">Select Employee Assignment</option>
                  {employeeAssignments.map((assignment) => (
                    <option key={assignment._id} value={assignment._id}>
                      {assignment.brand?.name || "Brand"} — {assignment.process?.name || "Process"}
                    </option>
                  ))}
                </select>
                {entryForm.employee && employeeAssignments.length === 0 && (
                  <p className="mt-1 text-xs text-amber-600">
                    No active assignments found for this employee.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Shift
              </label>
              <input
                value={entryForm.shift}
                onChange={(e) => setEntryForm({ ...entryForm, shift: e.target.value })}
                className="form-input"
                placeholder="General"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Notes
              </label>
              <textarea
                rows={2}
                value={entryForm.notes}
                onChange={(e) => setEntryForm({ ...entryForm, notes: e.target.value })}
                className="form-input resize-none"
                placeholder="Optional notes..."
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setEntryModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : editingEntry ? "Update Entry" : "Add Entry"}
              </button>
            </div>
          </form>
        </Modal>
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
          <h3 className="mt-2 text-2xl font-bold text-slate-800">{value}</h3>
        </div>
        <div className={`rounded-xl p-3 ${color}`}>{icon}</div>
      </div>
    </div>
  );
}

function MiniStat({ title, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{title}</p>
      <p className="mt-1 text-lg font-bold text-slate-800">{value}</p>
    </div>
  );
}

function IssueList({ title, items = [], warning = false }) {
  if (!items?.length) {
    return (
      <div className="mt-4">
        <p className="mb-2 text-sm font-semibold text-slate-700">{title}</p>
        <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
          No {warning ? "warnings" : "issues"} found.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-semibold text-slate-700">
        {title} ({items.length})
      </p>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div
            key={item.entryId || item.type || index}
            className={`rounded-lg p-3 text-sm ${
              warning
                ? "bg-amber-50 text-amber-800"
                : "bg-rose-50 text-rose-700"
            }`}
          >
            <p className="font-medium">{item.message}</p>
            {item.employee && (
              <p className="mt-1 text-xs opacity-75">
                Employee: {item.employee}
              </p>
            )}
            {item.type && (
              <p className="mt-1 text-xs opacity-75">
                Type: {item.type}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
