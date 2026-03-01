import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, Users, FileText, LogOut, ChevronDown, Shield, Building2, Menu, X, UserPlus } from "lucide-react";

const ORG_COLORS = {
  orgA: { bg: "bg-green-700", hover: "hover:bg-green-600", light: "bg-green-50", text: "text-green-700", border: "border-green-200", label: "IkmanLK Field Survey" },
  orgB: { bg: "bg-blue-700", hover: "hover:bg-blue-600", light: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", label: "WD-40" },
  super: { bg: "bg-slate-800", hover: "hover:bg-slate-700", light: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", label: "Super Admin" },
};

export default function Layout({ selectedOrg, setSelectedOrg }) {
  const { profile, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orgDropdown, setOrgDropdown] = useState(false);
  const navigate = useNavigate();

  const isSuperAdmin = profile?.role === "superAdmin";
  const orgKey = isSuperAdmin ? (selectedOrg || "super") : profile?.organizationId || "orgA";
  const theme = ORG_COLORS[orgKey] || ORG_COLORS.orgA;

  const navItems = [
    { to: "/", icon: LayoutDashboard, label: "Overview" },
    { to: "/users", icon: Users, label: "Users" },
    { to: "/submissions", icon: FileText, label: "Submissions" },
    ...(isSuperAdmin ? [{ to: "/register-user", icon: UserPlus, label: "Register User" }] : []),
  ];

  function handleOrgSwitch(org) {
    setSelectedOrg(org);
    setOrgDropdown(false);
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 ${theme.bg} text-white transform transition-transform lg:relative lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-5 border-b border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-bold">FieldCollect</h1>
                <p className="text-xs text-white/60 mt-0.5">
                  {isSuperAdmin ? "Super Admin" : `${ORG_COLORS[orgKey]?.label || profile?.organizationName || orgKey} Admin`}
                </p>
              </div>
              <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Org Switcher (Super Admin only) */}
          {isSuperAdmin && (
            <div className="px-4 pt-4">
              <div className="relative">
                <button onClick={() => setOrgDropdown(!orgDropdown)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg bg-white/10 ${theme.hover} text-sm`}>
                  <div className="flex items-center gap-2">
                    {selectedOrg ? <Building2 className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                    <span>{selectedOrg ? ORG_COLORS[selectedOrg]?.label : "All Organizations"}</span>
                  </div>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {orgDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border z-50 overflow-hidden">
                    {[{ id: null, label: "All Organizations", icon: Shield },
                      { id: "orgA", label: "IkmanLK Field Survey", icon: Building2 },
                      { id: "orgB", label: "WD-40", icon: Building2 },
                    ].map(opt => (
                      <button key={opt.id || "all"} onClick={() => handleOrgSwitch(opt.id)}
                        className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-700 ${selectedOrg === opt.id ? "bg-blue-50 text-blue-700 font-medium" : ""}`}>
                        <opt.icon className="w-4 h-4" />{opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Nav Links */}
          <nav className="flex-1 px-4 py-4 space-y-1">
            {navItems.map(item => (
              <NavLink key={item.to} to={item.to} end={item.to === "/"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${isActive ? "bg-white/20 text-white font-medium" : "text-white/70 hover:bg-white/10 hover:text-white"}`}>
                <item.icon className="w-5 h-5" />{item.label}
              </NavLink>
            ))}
          </nav>

          {/* User Info / Logout */}
          <div className="p-4 border-t border-white/10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm font-bold">
                {profile?.name?.charAt(0)?.toUpperCase() || "A"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{profile?.name || "Admin"}</p>
                <p className="text-xs text-white/50 truncate">{profile?.email}</p>
              </div>
            </div>
            <button onClick={() => { logout(); navigate("/"); }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-red-500/80 text-sm transition">
              <LogOut className="w-4 h-4" />Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-4 lg:px-6 py-3 flex items-center gap-4">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-6 h-6 text-gray-600" />
          </button>
          <div className="flex-1" />
          {isSuperAdmin && selectedOrg && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${ORG_COLORS[selectedOrg]?.light} ${ORG_COLORS[selectedOrg]?.text} ${ORG_COLORS[selectedOrg]?.border} border`}>
              Viewing: {ORG_COLORS[selectedOrg]?.label}
            </span>
          )}
          {isSuperAdmin && !selectedOrg && (
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
              Viewing: All Organizations
            </span>
          )}
          {!isSuperAdmin && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${theme.light} ${theme.text} ${theme.border} border`}>
              {ORG_COLORS[orgKey]?.label || profile?.organizationName || profile?.organizationId}
            </span>
          )}
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
