import React, { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { useAuth } from "../context/AuthContext";
import {
  fetchSubmissions, updateSubmissionStatus, deleteSubmission,
  bulkApproveSubmissions, bulkDeleteSubmissions,
} from "../services/dataService";
import { exportIkmanSubmissions, exportWD40Submissions, exportSuperAdminSubmissions } from "../utils/excelExport";
import {
  Search, Download, RefreshCw, FileText, Filter, X, MapPin, Camera,
  Clock, CheckCircle, Eye, ChevronLeft, ChevronRight, Trash2, AlertTriangle,
  Map, List, MessageSquare,
} from "lucide-react";

const MapView = lazy(() => import("../components/MapView"));

const STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "pending", label: "Pending", bg: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "reviewed", label: "Reviewed", bg: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "approved", label: "Approved", bg: "bg-green-50 text-green-700 border-green-200" },
];

const DATE_PRESETS = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "custom", label: "Custom" },
];

const PAGE_SIZE = 20;

export default function SubmissionsPage({ selectedOrg }) {
  const { profile } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [datePreset, setDatePreset] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // UI
  const [viewMode, setViewMode] = useState("table");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);

  // Status actions
  const [updating, setUpdating] = useState(null);
  const [reviewModal, setReviewModal] = useState(null); // { submissionId, submissionName, targetStatus }
  const [reviewNotes, setReviewNotes] = useState("");

  // Bulk actions
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkLoading, setBulkLoading] = useState(null);

  // Delete
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Approve All confirmation
  const [confirmApproveAll, setConfirmApproveAll] = useState(false);

  const isSuperAdmin = profile?.role === "superAdmin";
  const isOrgAAdmin = !isSuperAdmin && profile?.organizationId === "orgA";

  async function loadData() {
    setLoading(true);
    const data = await fetchSubmissions(profile, selectedOrg);
    setSubmissions(data);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    setPage(0);
    setSelectedIds(new Set());
  }, [selectedOrg]);

  // Date range logic
  function getDateRange() {
    const now = new Date();
    if (datePreset === "today") {
      const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return { from, to: new Date(from.getTime() + 86400000) };
    }
    if (datePreset === "week") return { from: new Date(now.getTime() - 7 * 86400000), to: now };
    if (datePreset === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
    if (datePreset === "custom") {
      return {
        from: dateFrom ? new Date(dateFrom) : null,
        to: dateTo ? new Date(dateTo + "T23:59:59") : null,
      };
    }
    return { from: null, to: null };
  }

  const filtered = useMemo(() => {
    let list = submissions;
    if (statusFilter !== "all") list = list.filter(s => s.status === statusFilter);
    if (datePreset !== "all") {
      const { from, to } = getDateRange();
      if (from) list = list.filter(s => s.submittedAt && new Date(s.submittedAt) >= from);
      if (to) list = list.filter(s => s.submittedAt && new Date(s.submittedAt) <= to);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        s.formData?.name?.toLowerCase().includes(q) ||
        s.formData?.notes?.toLowerCase().includes(q) ||
        s.userName?.toLowerCase().includes(q) ||
        (s.customFieldData && Object.values(s.customFieldData).some(v => String(v).toLowerCase().includes(q)))
      );
    }
    return list;
  }, [submissions, search, statusFilter, datePreset, dateFrom, dateTo]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  // Selection
  const allPageSelected = paginated.length > 0 && paginated.every(s => selectedIds.has(s.id));
  function toggleSelectAll() {
    const next = new Set(selectedIds);
    if (allPageSelected) paginated.forEach(s => next.delete(s.id));
    else paginated.forEach(s => next.add(s.id));
    setSelectedIds(next);
  }
  function toggleSelect(id) {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  }

  // Review modal
  function openReviewModal(sub, targetStatus) {
    setReviewModal({ submissionId: sub.id, submissionName: sub.formData?.name || sub.userName, targetStatus });
    setReviewNotes("");
  }
  async function confirmReview() {
    const { submissionId, targetStatus } = reviewModal;
    setUpdating(submissionId);
    const ok = await updateSubmissionStatus(submissionId, targetStatus, reviewNotes || null);
    if (ok) {
      const patch = { status: targetStatus, ...(reviewNotes ? { reviewNotes } : {}) };
      setSubmissions(prev => prev.map(s => s.id === submissionId ? { ...s, ...patch } : s));
      if (selected?.id === submissionId) setSelected(prev => ({ ...prev, ...patch }));
    }
    setUpdating(null);
    setReviewModal(null);
    setReviewNotes("");
  }

  // Bulk actions
  async function handleBulkApprove() {
    setBulkLoading("approve");
    const ids = [...selectedIds];
    const res = await bulkApproveSubmissions(ids);
    if (res.success) {
      setSubmissions(prev => prev.map(s => selectedIds.has(s.id) ? { ...s, status: "approved" } : s));
      setSelectedIds(new Set());
    }
    setBulkLoading(null);
  }

  async function handleApproveAll() {
    const ids = filtered.filter(s => s.status !== "approved").map(s => s.id);
    if (ids.length === 0) return;
    setBulkLoading("approveAll");
    const res = await bulkApproveSubmissions(ids);
    if (res.success) {
      const idSet = new Set(ids);
      setSubmissions(prev => prev.map(s => idSet.has(s.id) ? { ...s, status: "approved" } : s));
    }
    setBulkLoading(null);
  }
  async function handleBulkDelete() {
    setBulkLoading("delete");
    const ids = [...selectedIds];
    const res = await bulkDeleteSubmissions(ids);
    if (res.success) {
      setSubmissions(prev => prev.filter(s => !selectedIds.has(s.id)));
      setSelectedIds(new Set());
    }
    setBulkLoading(null);
  }

  // Single delete
  async function handleDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    const res = await deleteSubmission(confirmDelete.id);
    setDeleting(false);
    if (res.success) {
      setSubmissions(prev => prev.filter(s => s.id !== confirmDelete.id));
      if (selected?.id === confirmDelete.id) setSelected(null);
    }
    setConfirmDelete(null);
  }

  function handleExport() {
    if (isSuperAdmin) exportSuperAdminSubmissions(filtered);
    else if (profile?.organizationId === "orgA") exportIkmanSubmissions(filtered);
    else exportWD40Submissions(filtered);
  }

  function getStatusBadge(status) {
    const opt = STATUS_OPTIONS.find(o => o.value === status) || STATUS_OPTIONS[1];
    return <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${opt.bg || "bg-gray-100 text-gray-700 border-gray-200"}`}>{opt.label}</span>;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Submissions</h1>
          <p className="text-sm text-gray-500 mt-1">{filtered.length} submission{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          {!isOrgAAdmin && (
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button onClick={() => setViewMode("table")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${viewMode === "table" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                <List className="w-3.5 h-3.5" />Table
              </button>
              <button onClick={() => setViewMode("map")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${viewMode === "map" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                <Map className="w-3.5 h-3.5" />Map
              </button>
            </div>
          )}
          <button onClick={loadData} className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
          {isSuperAdmin && (
            <button onClick={() => setConfirmApproveAll(true)} disabled={!!bulkLoading || filtered.filter(s => s.status !== "approved").length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition">
              {bulkLoading === "approveAll"
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <CheckCircle className="w-4 h-4" />}
              Approve All
            </button>
          )}
          <button onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition">
            <Download className="w-4 h-4" />
            {isSuperAdmin ? "Export (2 sheets)" : "Export Excel"}
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-gray-400 mr-1">Period:</span>
        {DATE_PRESETS.map(p => (
          <button key={p.id} onClick={() => { setDatePreset(p.id); setPage(0); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${datePreset === p.id ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
            {p.label}
          </button>
        ))}
        {datePreset === "custom" && (
          <div className="flex items-center gap-2 ml-1">
            <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(0); }}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-primary-500 outline-none" />
            <span className="text-xs text-gray-400">to</span>
            <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(0); }}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-primary-500 outline-none" />
          </div>
        )}
      </div>

      {/* Search + Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
            placeholder="Search name, notes, custom fields..." />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-gray-400 shrink-0" />
          {STATUS_OPTIONS.map(opt => (
            <button key={opt.value} onClick={() => { setStatusFilter(opt.value); setPage(0); }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${statusFilter === opt.value ? "bg-primary-600 text-white border-primary-600" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"}`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between bg-primary-50 border border-primary-200 rounded-xl px-4 py-3">
          <span className="text-sm font-medium text-primary-700">{selectedIds.size} item{selectedIds.size !== 1 ? "s" : ""} selected</span>
          <div className="flex items-center gap-2">
            <button onClick={handleBulkApprove} disabled={!!bulkLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-50 transition">
              {bulkLoading === "approve"
                ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <CheckCircle className="w-3.5 h-3.5" />}
              Approve All
            </button>
            {isSuperAdmin && (
              <button onClick={handleBulkDelete} disabled={!!bulkLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700 disabled:opacity-50 transition">
                {bulkLoading === "delete"
                  ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <Trash2 className="w-3.5 h-3.5" />}
                Delete All
              </button>
            )}
            <button onClick={() => setSelectedIds(new Set())}
              className="px-3 py-1.5 border border-primary-300 text-primary-700 rounded-lg text-xs font-medium hover:bg-primary-100 transition">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Map View */}
      {viewMode === "map" && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden" style={{ height: 500 }}>
          <Suspense fallback={
            <div className="h-full flex items-center justify-center text-gray-400 text-sm">
              <div className="w-6 h-6 border-3 border-primary-600 border-t-transparent rounded-full animate-spin mr-3" />
              Loading map...
            </div>
          }>
            <MapView
              submissions={filtered.filter(s => s.location?.latitude && s.location?.longitude)}
              onSelect={setSelected}
            />
          </Suspense>
        </div>
      )}

      {/* Table View */}
      {viewMode === "table" && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-7 h-7 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : paginated.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-400">
              <FileText className="w-10 h-10 mb-2" /><p className="text-sm">No submissions found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-4 py-3">
                      <input type="checkbox" checked={allPageSelected} onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-gray-300 text-primary-600 cursor-pointer" />
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Photo</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Respondent</th>
                    {isSuperAdmin && <th className="px-4 py-3 text-left font-medium text-gray-500">Org</th>}
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Notes</th>
                    {!isOrgAAdmin && <th className="px-4 py-3 text-left font-medium text-gray-500">Location</th>}
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {paginated.map(sub => (
                    <tr key={sub.id} className={`hover:bg-gray-50/50 transition ${selectedIds.has(sub.id) ? "bg-primary-50/40" : ""}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={selectedIds.has(sub.id)} onChange={() => toggleSelect(sub.id)}
                          className="w-4 h-4 rounded border-gray-300 text-primary-600 cursor-pointer" />
                      </td>
                      <td className="px-4 py-3">
                        {sub.photoUrl ? (
                          <img src={sub.photoUrl} alt="" className="w-12 h-12 rounded-lg object-cover cursor-pointer border border-gray-200"
                            onClick={() => setSelected(sub)} />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center">
                            <Camera className="w-5 h-5 text-gray-300" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{sub.formData?.name || "-"}</p>
                        <p className="text-xs text-gray-400">{sub.userName || ""}</p>
                      </td>
                      {isSuperAdmin && (
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sub.organizationId === "orgA" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                            {sub.organizationId === "orgA" ? "IkmanLK" : "WD-40"}
                          </span>
                        </td>
                      )}
                      <td className="px-4 py-3 max-w-[160px]">
                        <p className="text-gray-600 truncate text-xs">{sub.formData?.notes || "-"}</p>
                        {sub.reviewNotes && (
                          <p className="text-xs text-blue-500 truncate mt-0.5 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3 shrink-0" />{sub.reviewNotes}
                          </p>
                        )}
                      </td>
                      {!isOrgAAdmin && (
                        <td className="px-4 py-3">
                          {sub.location ? (
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[100px]">{sub.location.address || `${sub.location.latitude?.toFixed(4)}, ${sub.location.longitude?.toFixed(4)}`}</span>
                            </div>
                          ) : <span className="text-xs text-gray-400">No GPS</span>}
                        </td>
                      )}
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "-"}
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(sub.status)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => setSelected(sub)} className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-600 transition" title="View">
                            <Eye className="w-4 h-4" />
                          </button>
                          {sub.status === "pending" && (
                            <button onClick={() => openReviewModal(sub, "reviewed")}
                              className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-600 transition" title="Mark reviewed"
                              disabled={updating === sub.id}>
                              <Clock className="w-4 h-4" />
                            </button>
                          )}
                          {sub.status !== "approved" && (
                            <button onClick={() => openReviewModal(sub, "approved")}
                              className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 transition" title="Approve"
                              disabled={updating === sub.id}>
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {isSuperAdmin && (
                            <button onClick={() => setConfirmDelete(sub)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition" title="Delete">
                              <Trash2 className="w-4 h-4" />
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
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p className="text-xs text-gray-500">Page {page + 1} of {totalPages} ({filtered.length} total)</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
                <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── Approve All Confirmation Modal ─── */}
      {confirmApproveAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Approve All Submissions</h3>
                <p className="text-sm text-gray-500">This will approve all non-approved entries</p>
              </div>
            </div>
            <p className="text-sm text-gray-700 mb-6">
              This will approve{" "}
              <span className="font-semibold text-emerald-700">
                {filtered.filter(s => s.status !== "approved").length} submission{filtered.filter(s => s.status !== "approved").length !== 1 ? "s" : ""}
              </span>{" "}
              {statusFilter !== "all" || datePreset !== "all" || search ? "matching your current filters" : "across all organizations"}.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmApproveAll(false)} disabled={!!bulkLoading}
                className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition">Cancel</button>
              <button onClick={() => { setConfirmApproveAll(false); handleApproveAll(); }} disabled={!!bulkLoading}
                className="flex-1 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:bg-emerald-400 transition flex items-center justify-center gap-2">
                {bulkLoading === "approveAll"
                  ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <CheckCircle className="w-4 h-4" />}
                Approve All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Delete Confirmation Modal ─── */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Delete Submission</h3>
                <p className="text-sm text-gray-500">This action cannot be undone</p>
              </div>
            </div>
            <p className="text-sm text-gray-700 mb-6">
              Delete submission from <span className="font-medium">{confirmDelete.formData?.name || confirmDelete.userName || "Unknown"}</span>?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} disabled={deleting}
                className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition">Cancel</button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:bg-red-400 transition flex items-center justify-center gap-2">
                {deleting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Review Notes Modal ─── */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${reviewModal.targetStatus === "approved" ? "bg-green-100" : "bg-amber-100"}`}>
                {reviewModal.targetStatus === "approved"
                  ? <CheckCircle className="w-5 h-5 text-green-600" />
                  : <Clock className="w-5 h-5 text-amber-600" />}
              </div>
              <div>
                <h3 className="font-bold text-gray-900">
                  {reviewModal.targetStatus === "approved" ? "Approve Submission" : "Mark as Reviewed"}
                </h3>
                <p className="text-sm text-gray-500 truncate max-w-[200px]">{reviewModal.submissionName}</p>
              </div>
            </div>
            <div className="mb-5">
              <label className="text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4" />Review Notes
                <span className="text-gray-400 font-normal text-xs">(optional)</span>
              </label>
              <textarea value={reviewNotes} onChange={e => setReviewNotes(e.target.value)}
                placeholder="Add any notes or feedback..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none resize-none mt-1.5" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setReviewModal(null)} disabled={updating === reviewModal.submissionId}
                className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition">Cancel</button>
              <button onClick={confirmReview} disabled={updating === reviewModal.submissionId}
                className={`flex-1 py-2.5 text-white rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${reviewModal.targetStatus === "approved" ? "bg-green-600 hover:bg-green-700 disabled:bg-green-400" : "bg-amber-500 hover:bg-amber-600 disabled:bg-amber-400"}`}>
                {updating === reviewModal.submissionId
                  ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : null}
                {updating === reviewModal.submissionId ? "Saving..."
                  : reviewModal.targetStatus === "approved" ? "Approve" : "Mark Reviewed"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Detail Modal ─── */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Submission Details</h2>
              <button onClick={() => setSelected(null)} className="p-1 rounded-lg hover:bg-gray-100"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-5 space-y-5">
              {selected.photoUrl && (
                <img src={selected.photoUrl} alt="Submission" className="w-full h-64 object-cover rounded-xl border border-gray-200" />
              )}
              <div className="flex items-center justify-between">
                {getStatusBadge(selected.status)}
                <span className="text-sm text-gray-500">{selected.submittedAt ? new Date(selected.submittedAt).toLocaleString() : ""}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  ["Customer Name", selected.formData?.name],
                  ["Mobile Number", selected.formData?.mobile],
                  ["Submitted By (App)", selected.userName],
                  ...(selected.organizationId === "orgA" ? [["Town", selected.formData?.town]] : []),
                ].map(([label, val]) => (
                  <div key={label}>
                    <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</p>
                    <p className="text-sm text-gray-900 mt-0.5">{val || "-"}</p>
                  </div>
                ))}
              </div>
              {selected.customFieldData && Object.keys(selected.customFieldData).length > 0 && (
                <div>
                  <p className={`text-xs font-semibold uppercase tracking-wide mb-2 flex items-center gap-1 ${selected.organizationId === "orgA" ? "text-green-700" : "text-blue-700"}`}>
                    <span className={`w-2 h-2 rounded-full ${selected.organizationId === "orgA" ? "bg-green-500" : "bg-blue-500"}`} />
                    {selected.organizationId === "orgA" ? "IkmanLK Field Survey" : "WD-40"} Fields
                  </p>
                  <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                    {Object.entries(selected.customFieldData).map(([key, val]) => (
                      <div key={key}>
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{key}</p>
                        <p className="text-sm text-gray-900 mt-0.5">{val || "-"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {!isOrgAAdmin && selected.location && (
                <div>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Location</p>
                  <div className="flex items-start gap-2 mt-1">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm text-gray-900">{selected.location.address || "Address not available"}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{selected.location.latitude?.toFixed(6)}, {selected.location.longitude?.toFixed(6)}</p>
                      <a href={`https://www.google.com/maps?q=${selected.location.latitude},${selected.location.longitude}`}
                        target="_blank" rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline mt-1 inline-block">Open in Google Maps →</a>
                    </div>
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Survey Notes</p>
                <p className="text-sm text-gray-900 mt-1 leading-relaxed">{selected.formData?.notes || "No notes"}</p>
              </div>
              {selected.reviewNotes && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                  <p className="text-xs font-medium text-blue-600 uppercase tracking-wide mb-1 flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />Review Notes
                  </p>
                  <p className="text-sm text-gray-800">{selected.reviewNotes}</p>
                </div>
              )}
              <div className="flex gap-3 text-xs text-gray-400 pt-3 border-t border-gray-100">
                <span>ID: {selected.id?.slice(0, 8)}...</span>
                {selected.syncedFromOffline && <span className="text-purple-500">Synced from offline</span>}
                {isSuperAdmin && <span>Org: {selected.organizationId}</span>}
              </div>
              <div className="flex gap-3 pt-2">
                {selected.status !== "reviewed" && (
                  <button onClick={() => openReviewModal(selected, "reviewed")}
                    className="flex-1 py-2.5 border border-amber-300 text-amber-700 rounded-lg text-sm font-medium hover:bg-amber-50 transition"
                    disabled={updating === selected.id}>Mark Reviewed</button>
                )}
                {selected.status !== "approved" && (
                  <button onClick={() => openReviewModal(selected, "approved")}
                    className="flex-1 py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition"
                    disabled={updating === selected.id}>Approve</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
