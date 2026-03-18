import { db, firebaseConfig } from "./firebase";
import { collection, query, where, orderBy, getDocs, doc, updateDoc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";

// Fetch users — scoped by org for orgAdmin, all for superAdmin
export async function fetchUsers(profile, filterOrgId = null) {
  try {
    let q;
    if (profile.role === "superAdmin") {
      q = filterOrgId
        ? query(collection(db, "users"), where("organizationId", "==", filterOrgId), orderBy("createdAt", "desc"))
        : query(collection(db, "users"), orderBy("createdAt", "desc"));
    } else {
      q = query(collection(db, "users"), where("organizationId", "==", profile.organizationId), orderBy("createdAt", "desc"));
    }
    const snap = await getDocs(q);
    const all = snap.docs.map(d => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.()?.toISOString(), lastActiveAt: d.data().lastActiveAt?.toDate?.()?.toISOString() }));
    return profile.role === "superAdmin" ? all : all.filter(u => u.role !== "superAdmin");
  } catch (e) { console.error("fetchUsers:", e); return []; }
}

// Fetch submissions — scoped by org
export async function fetchSubmissions(profile, filterOrgId = null) {
  try {
    let q;
    if (profile.role === "superAdmin") {
      q = filterOrgId
        ? query(collection(db, "submissions"), where("organizationId", "==", filterOrgId), orderBy("submittedAt", "desc"))
        : query(collection(db, "submissions"), orderBy("submittedAt", "desc"));
    } else {
      q = query(collection(db, "submissions"), where("organizationId", "==", profile.organizationId), orderBy("submittedAt", "desc"));
    }
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data(), submittedAt: d.data().submittedAt?.toDate?.()?.toISOString(), localSubmittedAt: d.data().localSubmittedAt || null }));
  } catch (e) { console.error("fetchSubmissions:", e); return []; }
}

// Update submission status (with optional review notes)
export async function updateSubmissionStatus(submissionId, status, notes = null) {
  try {
    const update = { status, reviewedAt: serverTimestamp() };
    if (notes) update.reviewNotes = notes;
    await updateDoc(doc(db, "submissions", submissionId), update);
    return true;
  } catch (e) { console.error("updateStatus:", e); return false; }
}

// Get overview stats
export function computeStats(users, submissions) {
  const now = new Date();
  const today = now.toDateString();
  const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);

  return {
    totalUsers: users.length,
    activeUsers24h: users.filter(u => u.lastActiveAt && new Date(u.lastActiveAt) > oneDayAgo).length,
    totalSubmissions: submissions.length,
    todaySubmissions: submissions.filter(s => s.submittedAt && new Date(s.submittedAt).toDateString() === today).length,
    pendingReview: submissions.filter(s => s.status === "pending").length,
    approved: submissions.filter(s => s.status === "approved").length,
    offlineSynced: submissions.filter(s => s.syncedFromOffline).length,
  };
}

// Get submission trend (last 7 days)
export function getSubmissionTrend(submissions, days = 7) {
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toDateString();
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const count = submissions.filter(s => s.submittedAt && new Date(s.submittedAt).toDateString() === dateStr).length;
    result.push({ date: label, count });
  }
  return result;
}

// Create a new user account (uses secondary app to avoid signing out current admin)
export async function createUserAccount({ username, password, role, organizationId }) {
  let secondaryApp = null;
  try {
    const existingSnap = await getDocs(query(collection(db, "users"), where("username", "==", username)));
    const alreadyExists = existingSnap.docs.some(d => d.data().organizationId === organizationId);
    if (alreadyExists) return { success: false, error: "Username already exists in this organization." };
    const email = `${username}_${Date.now()}@fieldcollect.local`;
    secondaryApp = initializeApp(firebaseConfig, `secondary-${Date.now()}`);
    const secondaryAuth = getAuth(secondaryApp);
    const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    const uid = userCred.user.uid;
    const orgName = organizationId === "orgA" ? "Ikman.lk" : organizationId === "orgB" ? "WD-40" : "";
    await setDoc(doc(db, "users", uid), {
      uid,
      username,
      email,
      name: username,
      role,
      organizationId,
      organizationName: orgName,
      isActive: true,
      createdAt: serverTimestamp(),
      submissionCount: 0,
    });
    return { success: true, uid };
  } catch (e) {
    console.error("createUserAccount:", e);
    return { success: false, error: e.message };
  } finally {
    if (secondaryApp) await deleteApp(secondaryApp);
  }
}

// Delete a user's Firestore document (super admin only)
export async function deleteUserDoc(userId) {
  try {
    await deleteDoc(doc(db, "users", userId));
    return { success: true };
  } catch (e) {
    console.error("deleteUserDoc:", e);
    return { success: false, error: e.message };
  }
}

// Delete a submission (super admin only)
export async function deleteSubmission(submissionId) {
  try {
    await deleteDoc(doc(db, "submissions", submissionId));
    return { success: true };
  } catch (e) {
    console.error("deleteSubmission:", e);
    return { success: false, error: e.message };
  }
}

// Toggle user active/inactive status
export async function updateUserActiveStatus(userId, isActive) {
  try {
    await updateDoc(doc(db, "users", userId), { isActive });
    return { success: true };
  } catch (e) {
    console.error("updateUserActiveStatus:", e);
    return { success: false, error: e.message };
  }
}

// Bulk approve submissions
export async function bulkApproveSubmissions(submissionIds) {
  try {
    await Promise.all(submissionIds.map(id =>
      updateDoc(doc(db, "submissions", id), { status: "approved", reviewedAt: serverTimestamp() })
    ));
    return { success: true };
  } catch (e) {
    console.error("bulkApprove:", e);
    return { success: false, error: e.message };
  }
}

// Bulk delete submissions
export async function bulkDeleteSubmissions(submissionIds) {
  try {
    await Promise.all(submissionIds.map(id => deleteDoc(doc(db, "submissions", id))));
    return { success: true };
  } catch (e) {
    console.error("bulkDelete:", e);
    return { success: false, error: e.message };
  }
}

// Per-org breakdown for super admin
export function getOrgBreakdown(users, submissions) {
  const orgs = {};
  users.forEach(u => {
    const org = u.organizationId || "unknown";
    if (!orgs[org]) orgs[org] = { orgId: org, orgName: u.organizationName || org, users: 0, submissions: 0, pending: 0 };
    orgs[org].users++;
  });
  submissions.forEach(s => {
    const org = s.organizationId || "unknown";
    if (!orgs[org]) orgs[org] = { orgId: org, orgName: org, users: 0, submissions: 0, pending: 0 };
    orgs[org].submissions++;
    if (s.status === "pending") orgs[org].pending++;
  });
  return Object.values(orgs);
}
