import * as XLSX from "xlsx";

function toSheet(rows) {
  if (!rows.length) return XLSX.utils.json_to_sheet([{}]);
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = Object.keys(rows[0]).map(key => ({
    wch: Math.max(key.length, ...rows.slice(0, 50).map(r => String(r[key] || "").length)) + 2,
  }));
  return ws;
}

function fmtDate(ts) {
  return ts ? new Date(ts).toLocaleString() : "";
}

function fmtLocation(loc) {
  if (!loc) return "";
  return loc.address || "";
}

// ── Ikman.lk (OrgA) org-admin export ────────────────────────────────────────
// Columns: #, Date, App Username, Customer Name, Address, Photo URL, Vehicle Number
export function exportIkmanSubmissions(submissions, fileName = "Ikman_Export") {
  const rows = submissions.map((s, i) => ({
    "#": i + 1,
    "Date": fmtDate(s.submittedAt),
    "App Username": s.userName || "",
    "Customer Name": s.formData?.name || "",
    "Mobile Number": s.formData?.mobile || "",
    "Town": s.formData?.town || "",
    "Photo URL": s.photoUrl || "",
    "Vehicle Number": s.customFieldData?.vehicleNumber || "",
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, toSheet(rows), "Ikman.lk");
  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ── WD-40 (OrgB) org-admin export ────────────────────────────────────────────
// Columns: #, Date, App Username, Customer Name, Location, Photo URL, Note
export function exportWD40Submissions(submissions, fileName = "WD40_Export") {
  const rows = submissions.map((s, i) => ({
    "#": i + 1,
    "Date": fmtDate(s.submittedAt),
    "App Username": s.userName || "",
    "Customer Name": s.formData?.name || "",
    "Mobile Number": s.formData?.mobile || "",
    "Location": fmtLocation(s.location),
    "Photo URL": s.photoUrl || "",
    "Note": s.formData?.notes || "",
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, toSheet(rows), "WD-40");
  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ── Super Admin export ────────────────────────────────────────────────────────
// Single Excel file with two sheets (tabs): Ikman.lk and WD-40
export function exportSuperAdminSubmissions(submissions, fileName = "FieldCollect_SuperAdmin_Export") {
  const ikmanRows = submissions
    .filter(s => s.organizationId === "orgA")
    .map((s, i) => ({
      "#": i + 1,
      "Date": fmtDate(s.submittedAt),
      "App Username": s.userName || "",
      "Customer Name": s.formData?.name || "",
      "Mobile Number": s.formData?.mobile || "",
      "Town": s.formData?.town || "",
      "Photo URL": s.photoUrl || "",
      "Vehicle Number": s.customFieldData?.vehicleNumber || "",
    }));

  const wd40Rows = submissions
    .filter(s => s.organizationId === "orgB")
    .map((s, i) => ({
      "#": i + 1,
      "Date": fmtDate(s.submittedAt),
      "App Username": s.userName || "",
      "Customer Name": s.formData?.name || "",
      "Mobile Number": s.formData?.mobile || "",
      "Location": fmtLocation(s.location),
      "Photo URL": s.photoUrl || "",
      "Note": s.formData?.notes || "",
    }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, toSheet(ikmanRows), "Ikman.lk");
  XLSX.utils.book_append_sheet(wb, toSheet(wd40Rows), "WD-40");
  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ── Users export (shared) ─────────────────────────────────────────────────────
export function exportUsersToExcel(users, fileName = "FieldCollect_Users") {
  const orgLabel = id => id === "orgA" ? "Ikman.lk" : id === "orgB" ? "WD-40" : id || "";
  const rows = users.map((u, i) => ({
    "#": i + 1,
    "Organization": orgLabel(u.organizationId),
    "Name": u.name || "",
    "Email": u.email || "",
    "Phone": u.phone || "",
    "NIC/ID": u.nicNumber || "",
    "Role": u.role || "",
    "Submissions": u.submissionCount || 0,
    "Registered": u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "",
    "Last Active": u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString() : "",
    "Active": u.isActive ? "Yes" : "No",
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Users");
  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split("T")[0]}.xlsx`);
}
