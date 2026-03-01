import React, { useState } from "react";
import { UserPlus, User, Lock, Building2, Shield, CheckCircle, AlertCircle } from "lucide-react";
import { createUserAccount } from "../services/dataService";

const ORG_OPTIONS = [
  { id: "orgA", label: "Ikman.lk" },
  { id: "orgB", label: "WD-40" },
];

const ROLE_OPTIONS = [
  { id: "orgAdmin", label: "Org Admin" },
  { id: "fieldWorker", label: "Field Worker" },
];

export default function RegisterUserPage() {
  const [form, setForm] = useState({ username: "", password: "", organizationId: "orgA", role: "fieldWorker" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // { type: "success"|"error", message }

  function validate() {
    const e = {};
    if (!form.username.trim()) e.username = "Username is required";
    else if (/\s/.test(form.username)) e.username = "Username cannot contain spaces";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 6) e.password = "Minimum 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setResult(null);
    if (!validate()) return;
    setLoading(true);
    const res = await createUserAccount({
      username: form.username.trim().toLowerCase(),
      password: form.password,
      role: form.role,
      organizationId: form.organizationId,
    });
    setLoading(false);
    if (res.success) {
      setResult({ type: "success", message: `Account created successfully for "${form.username.trim().toLowerCase()}"` });
      setForm({ username: "", password: "", organizationId: "orgA", role: "fieldWorker" });
      setErrors({});
    } else {
      setResult({ type: "error", message: res.error || "Failed to create account" });
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Register User</h1>
        <p className="text-sm text-gray-500 mt-1">Create a new org admin or field worker account</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        {result && (
          <div className={`flex items-start gap-3 p-4 rounded-lg mb-6 ${result.type === "success" ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
            {result.type === "success"
              ? <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
              : <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />}
            <p className={`text-sm ${result.type === "success" ? "text-green-700" : "text-red-700"}`}>{result.message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                placeholder="e.g. user1"
                className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.username ? "border-red-400 bg-red-50" : "border-gray-300"}`}
              />
            </div>
            {errors.username && <p className="text-xs text-red-600 mt-1">{errors.username}</p>}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="Min. 6 characters"
                className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.password ? "border-red-400 bg-red-50" : "border-gray-300"}`}
              />
            </div>
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
          </div>

          {/* Organization */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={form.organizationId}
                onChange={e => setForm(f => ({ ...f, organizationId: e.target.value }))}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white appearance-none"
              >
                {ORG_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Role */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white appearance-none"
              >
                {ROLE_OPTIONS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-400 text-white rounded-lg text-sm font-medium transition"
          >
            {loading
              ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <UserPlus className="w-4 h-4" />}
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
