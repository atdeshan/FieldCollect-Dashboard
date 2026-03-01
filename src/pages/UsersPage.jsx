import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { fetchUsers, deleteUserDoc, updateUserActiveStatus } from "../services/dataService";
import { exportUsersToExcel } from "../utils/excelExport";
import { Search, Download, RefreshCw, Users as UsersIcon, Building2, ChevronDown, ChevronUp, Trash2, AlertTriangle, ToggleLeft, ToggleRight } from "lucide-react";

export default function UsersPage({ selectedOrg }) {
  const { profile } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("createdAt");
  const [sortDir, setSortDir] = useState("desc");
  const [confirmDelete, setConfirmDelete] = useState(null); // user object
  const [deleting, setDeleting] = useState(false);

  const isSuperAdmin = profile?.role === "superAdmin";

  async function loadUsers() {
    setLoading(true);
    const data = await fetchUsers(profile, selectedOrg);
    setUsers(data);
    setLoading(false);
  }

  useEffect(() => { loadUsers(); }, [selectedOrg]);

  const filtered = useMemo(() => {
    let list = users;
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(u =>
        u.name?.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s) ||
        u.phone?.includes(s) || u.nicNumber?.toLowerCase().includes(s)
      );
    }
    list.sort((a, b) => {
      const aVal = a[sortField] ?? "";
      const bVal = b[sortField] ?? "";
      const dir = sortDir === "asc" ? 1 : -1;
      if (aVal < bVal) return -1 * dir;
      if (aVal > bVal) return 1 * dir;
      return 0;
    });
    return list;
  }, [users, search, sortField, sortDir]);

  function toggleSort(field) {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("desc"); }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    const res = await deleteUserDoc(confirmDelete.id);
    setDeleting(false);
    if (res.success) {
      setUsers(prev => prev.filter(u => u.id !== confirmDelete.id));
    }
    setConfirmDelete(null);
  }

  async function handleToggleActive(user) {
    const newStatus = !user.isActive;
    const res = await updateUserActiveStatus(user.id, newStatus);
    if (res.success) {
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: newStatus } : u));
    }
  }

  function SortIcon({ field }) {
    if (sortField !== field) return <ChevronDown className="w-3 h-3 text-gray-300" />;
    return sortDir === "asc" ? <ChevronUp className="w-3 h-3 text-primary-600" /> : <ChevronDown className="w-3 h-3 text-primary-600" />;
  }

  function timeSince(dateStr) {
    if (!dateStr) return "Never";
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-1">{filtered.length} user{filtered.length !== 1 ? "s" : ""} found</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={loadUsers} className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button onClick={() => exportUsersToExcel(filtered, isSuperAdmin ? "All_Users" : profile?.organizationId)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition">
            <Download className="w-4 h-4" />Export Excel
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          placeholder="Search by name or email..." />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-7 h-7 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400">
            <UsersIcon className="w-10 h-10 mb-2" />
            <p className="text-sm">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {[
                    { field: "name", label: "Name" },
                    { field: "email", label: "Email" },
                    { field: "role", label: "Role" },
                    ...(isSuperAdmin ? [{ field: "organizationId", label: "Org" }] : []),
                    { field: "submissionCount", label: "Submissions" },
                    { field: "lastActiveAt", label: "Last Active" },
                    { field: "createdAt", label: "Registered" },
                    ...(isSuperAdmin ? [{ field: "_actions", label: "" }] : []),
                  ].map(col => (
                    <th key={col.field}
                      onClick={() => col.field !== "_actions" && toggleSort(col.field)}
                      className={`px-4 py-3 text-left font-medium text-gray-500 select-none ${col.field !== "_actions" ? "cursor-pointer hover:text-gray-700" : ""}`}>
                      <div className="flex items-center gap-1">{col.label}{col.field !== "_actions" && <SortIcon field={col.field} />}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(user => (
                  <tr key={user.id} className="hover:bg-gray-50/50 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-xs font-bold">
                          {user.name?.charAt(0)?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <span className="font-medium text-gray-900">{user.name || "-"}</span>
                          {user.isActive === false && (
                            <span className="ml-2 px-1.5 py-0.5 bg-red-100 text-red-600 text-xs rounded-full">Inactive</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{user.email || "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        user.role === "superAdmin" ? "bg-red-100 text-red-700" :
                        user.role === "orgAdmin" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-600"
                      }`}>
                        {user.role === "superAdmin" ? "Super Admin" : user.role === "orgAdmin" ? "Org Admin" : user.role === "fieldWorker" ? "Field Worker" : user.role || "-"}
                      </span>
                    </td>
                    {isSuperAdmin && (
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          user.organizationId === "orgA" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                        }`}>{user.organizationId === "orgA" ? "IkmanLK" : "WD-40"}</span>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                        {user.submissionCount || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{timeSince(user.lastActiveAt)}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "-"}</td>
                    {isSuperAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleToggleActive(user)}
                            className={`p-1.5 rounded-lg transition ${user.isActive ? "hover:bg-amber-50 text-green-500 hover:text-amber-600" : "hover:bg-green-50 text-gray-400 hover:text-green-600"}`}
                            title={user.isActive ? "Deactivate user" : "Activate user"}>
                            {user.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                          </button>
                          <button onClick={() => setConfirmDelete(user)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition" title="Delete user">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Delete User</h3>
                <p className="text-sm text-gray-500">This action cannot be undone</p>
              </div>
            </div>
            <p className="text-sm text-gray-700 mb-6">
              Are you sure you want to delete <span className="font-medium">{confirmDelete.name || confirmDelete.email}</span>? Their profile will be removed from the dashboard.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} disabled={deleting}
                className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:bg-red-400 transition flex items-center justify-center gap-2">
                {deleting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
