import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { fetchUsers, fetchSubmissions, computeStats, getSubmissionTrend, getOrgBreakdown } from "../services/dataService";
import { Users, FileText, Clock, CheckCircle, Wifi, TrendingUp, Building2, RefreshCw } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const STAT_CARDS = [
  { key: "totalUsers", label: "Total Users", icon: Users, color: "bg-blue-500", lightBg: "bg-blue-50", textColor: "text-blue-700" },
  { key: "totalSubmissions", label: "Total Submissions", icon: FileText, color: "bg-indigo-500", lightBg: "bg-indigo-50", textColor: "text-indigo-700" },
  { key: "todaySubmissions", label: "Today", icon: TrendingUp, color: "bg-green-500", lightBg: "bg-green-50", textColor: "text-green-700" },
  { key: "pendingReview", label: "Pending Review", icon: Clock, color: "bg-amber-500", lightBg: "bg-amber-50", textColor: "text-amber-700" },
  { key: "approved", label: "Approved", icon: CheckCircle, color: "bg-emerald-500", lightBg: "bg-emerald-50", textColor: "text-emerald-700" },
  { key: "offlineSynced", label: "Offline Synced", icon: Wifi, color: "bg-purple-500", lightBg: "bg-purple-50", textColor: "text-purple-700" },
];

const PIE_COLORS = ["#2E86C1", "#8E44AD", "#27AE60", "#E67E22", "#E74C3C"];

export default function OverviewPage({ selectedOrg }) {
  const { profile } = useAuth();
  const { chartColor } = useTheme();
  const [stats, setStats] = useState({});
  const [trend, setTrend] = useState([]);
  const [orgBreakdown, setOrgBreakdown] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [trendDays, setTrendDays] = useState(7);

  const isSuperAdmin = profile?.role === "superAdmin";

  async function loadData() {
    try {
      const [users, subs] = await Promise.all([
        fetchUsers(profile, selectedOrg),
        fetchSubmissions(profile, selectedOrg),
      ]);
      setStats(computeStats(users, subs));
      setTrend(getSubmissionTrend(subs, trendDays));
      if (isSuperAdmin && !selectedOrg) {
        setOrgBreakdown(getOrgBreakdown(users, subs));
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  }

  useEffect(() => { setLoading(true); loadData(); }, [selectedOrg, trendDays]);

  async function handleRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isSuperAdmin ? (selectedOrg ? `${selectedOrg === "orgA" ? "IkmanLK Field Survey" : "WD-40"} Overview` : "Platform Overview") : "Dashboard"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isSuperAdmin && !selectedOrg ? "Combined data from all organizations" : `Data for ${profile?.organizationName || selectedOrg || ""}`}
          </p>
        </div>
        <button onClick={handleRefresh} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />Refresh
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {STAT_CARDS.map(card => (
          <div key={card.key} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className={`inline-flex items-center justify-center w-10 h-10 ${card.lightBg} rounded-lg mb-3`}>
              <card.icon className={`w-5 h-5 ${card.textColor}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats[card.key] ?? 0}</p>
            <p className="text-xs text-gray-500 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trend Chart */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-700">Submission Trend</h3>
            <div className="flex gap-1">
              {[7, 14, 30].map(d => (
                <button key={d} onClick={() => setTrendDays(d)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${trendDays === d ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}>
                  {d}d
                </button>
              ))}
            </div>
          </div>
          {trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#888" }} />
                <YAxis tick={{ fontSize: 12, fill: "#888" }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
                <Bar dataKey="count" fill={chartColor} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-gray-400 text-sm">No data yet</div>
          )}
        </div>

        {/* Org Breakdown (Super Admin only) or Status Breakdown */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          {isSuperAdmin && !selectedOrg && orgBreakdown.length > 0 ? (
            <>
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Organization Breakdown</h3>
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="50%" height={200}>
                  <PieChart>
                    <Pie data={orgBreakdown} dataKey="submissions" nameKey="orgName" cx="50%" cy="50%"
                      innerRadius={50} outerRadius={80} paddingAngle={4}>
                      {orgBreakdown.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3">
                  {orgBreakdown.map((org, i) => (
                    <div key={org.orgId} className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">{org.orgName || org.orgId}</p>
                        <p className="text-xs text-gray-500">{org.users} users · {org.submissions} submissions</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Submission Status</h3>
              <div className="space-y-4 mt-6">
                {[
                  { label: "Pending", value: stats.pendingReview, color: "bg-amber-400", total: stats.totalSubmissions },
                  { label: "Approved", value: stats.approved, color: "bg-emerald-500", total: stats.totalSubmissions },
                  { label: "Offline Synced", value: stats.offlineSynced, color: "bg-purple-500", total: stats.totalSubmissions },
                ].map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{item.label}</span>
                      <span className="font-medium text-gray-800">{item.value || 0}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full transition-all`}
                        style={{ width: `${item.total ? ((item.value || 0) / item.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
