import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/api";

const FIXED_ADMIN = { email: "admin@workverse.com", password: "admin123" };

export default function AdminEmployers() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem("admin_authed") === "1");
  const location = useLocation();
  const navigate = useNavigate();
  const [login, setLogin] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");

  const [employers, setEmployers] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all"); // all|pending|approved|rejected
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null); // selected employer basic
  const [details, setDetails] = useState(null);   // fetched detailed record
  const [loadingDetails, setLoadingDetails] = useState(false);

  const API_BASE = useMemo(() => {
    try { if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL; } catch {}
    try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL; } catch {}
    try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE) return import.meta.env.VITE_API_BASE; } catch {}
    return "http://localhost:4000";
  }, []);

  const ADMIN_BEARER = useMemo(() => {
    try { if (typeof process !== "undefined" && process.env && process.env.REACT_APP_ADMIN_TOKEN) return process.env.REACT_APP_ADMIN_TOKEN; } catch {}
    try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_ADMIN_TOKEN) return import.meta.env.VITE_ADMIN_TOKEN; } catch {}
    return "";
  }, []);

  const buildAuthHeaders = () => {
    const userToken = sessionStorage.getItem("token");
    if (userToken) return { Authorization: `Bearer ${userToken}` };
    const isAdmin = sessionStorage.getItem("admin_authed") === "1";
    if (isAdmin && ADMIN_BEARER) return { Authorization: `Bearer ${ADMIN_BEARER}` };
    return {};
  };

  useEffect(() => {
    // initialize status filter from query (?status=pending)
    const params = new URLSearchParams(location.search);
    const qStatus = params.get("status");
    if (qStatus && ["all","pending","approved","rejected"].includes(qStatus)) {
      setStatusFilter(qStatus);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (authed) fetchEmployers(); }, [authed, statusFilter, location.search]);

  async function fetchEmployers() {
    setLoading(true); setError("");
    try {
      const params = statusFilter !== "all" ? { status: statusFilter } : undefined;
      // Try primary endpoint
      const results = [];
      let lastErr = null;
      try {
        const r = await api.get("/admin/employers", { params, headers: buildAuthHeaders() });
        const arr = Array.isArray(r.data) ? r.data : (Array.isArray(r.data?.data) ? r.data.data : Array.isArray(r.data?.items) ? r.data.items : []);
        if (arr.length) results.push(...arr);
      } catch (e) { lastErr = e; }

      // Try alternative endpoints commonly used by backends
      if (results.length === 0) {
        try {
          const r2 = await api.get("/admin/registrations", { params, headers: buildAuthHeaders() });
          const arr2 = Array.isArray(r2.data) ? r2.data : (Array.isArray(r2.data?.data) ? r2.data.data : Array.isArray(r2.data?.items) ? r2.data.items : []);
          if (arr2.length) results.push(...arr2);
        } catch (e) { lastErr = e; }
      }
      if (results.length === 0) {
        try {
          const r3 = await api.get("/admin/employer/registrations", { params, headers: buildAuthHeaders() });
          const arr3 = Array.isArray(r3.data) ? r3.data : (Array.isArray(r3.data?.data) ? r3.data.data : Array.isArray(r3.data?.items) ? r3.data.items : []);
          if (arr3.length) results.push(...arr3);
        } catch (e) { lastErr = e; }
      }

      // Fallback to fetch with API_BASE if axios base differs
      if (results.length === 0) {
        const token = sessionStorage.getItem("token");
        const candidates = [
          "/admin/employers",
          "/admin/registrations",
          "/admin/employer/registrations",
        ];
        for (const path of candidates) {
          try {
            const url = new URL(`${API_BASE}${path}`);
            if (statusFilter !== "all") url.searchParams.set("status", statusFilter);
            const h = token ? { Authorization: `Bearer ${token}` } : buildAuthHeaders();
            const res = await fetch(url.toString(), { headers: h });
            const data = await res.json().catch(() => []);
            const arr = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : Array.isArray(data?.items) ? data.items : []);
            if (res.ok && arr.length) { results.push(...arr); break; }
            if (!res.ok) lastErr = new Error(`HTTP ${res.status} ${res.statusText} for ${path}`);
          } catch (e) { lastErr = e; }
        }
      }

      // Normalize basic fields for UI consistency
      const normalized = results.map((e)=>({
        ...e,
        id: e.id || e._id || e.employer_id || e.user_id,
        company_name: e.company_name || e.companyName || e.company,
        status: e.status || e.registration_status || e.approval_status || "pending",
        email: e.email || e.company_email || e.user_email,
        name: e.name || e.owner_name || e.contact_name,
      }));
      setEmployers(normalized);
      if (normalized.length === 0 && lastErr) {
        const msg = lastErr?.response?.data?.error || lastErr?.message || "Unknown error";
        setError(`No employers fetched. ${msg}`);
        console.error("AdminEmployers fetch error:", lastErr);
      }
    } catch (e) {
      setError(e.message || "Failed to load employers");
    } finally { setLoading(false); }
  }

  async function openDetails(emp) {
    setSelected(emp);
    setDetails(null);
    setLoadingDetails(true);
    try {
      // Preferred detailed API
      const r = await api.get(`/admin/employers/${emp.id}`, { headers: buildAuthHeaders() });
      setDetails(r.data || emp);
    } catch {
      try {
        // Fallback to fetch with API_BASE
        const token = sessionStorage.getItem("token");
        const res = await fetch(`${API_BASE}/admin/employers/${emp.id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : buildAuthHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          setDetails(data || emp);
        } else {
          setDetails(emp); // show basic if details not available
        }
      } catch {
        setDetails(emp);
      }
    } finally {
      setLoadingDetails(false);
    } 
  }

  function doLogin(e) {
    e.preventDefault();
    setLoginError("");
    if (login.email === FIXED_ADMIN.email && login.password === FIXED_ADMIN.password) {
      sessionStorage.setItem("admin_authed", "1");
      setAuthed(true);
    } else {
      setLoginError("Invalid admin credentials.");
    }
  }

  async function act(id, action) {
    // action: approve | reject
    const confirmMsg = action === "approve" ? "Approve this employer?" : "Reject this employer?";
    if (!window.confirm(confirmMsg)) return;
    try {
      await api.post(`/admin/employers/${id}/${action}`, null, { headers: buildAuthHeaders() });
      // try to notify employer; ignore failure if endpoint not present
      try {
        const title = action === "approve" ? "Registration Approved" : "Registration Rejected";
        const message = action === "approve" ? "Your employer registration has been approved." : "Your employer registration has been rejected.";
        await api.post(`/admin/employers/${id}/notify`, { title, message, status: action }, { headers: buildAuthHeaders() });
      } catch {}
      fetchEmployers();
      alert(`Employer ${action}d`);
    } catch (e) {
      alert(e?.response?.data?.error || e.message || "Action failed");
    }
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <form onSubmit={doLogin} className="bg-white p-6 rounded-xl shadow w-full max-w-sm border">
          <h1 className="text-xl font-semibold mb-4">Admin Login</h1>
          <input className="w-full border rounded px-3 py-2 mb-2" placeholder="Email" value={login.email} onChange={e=>setLogin({...login, email:e.target.value})} />
          <input className="w-full border rounded px-3 py-2 mb-2" type="password" placeholder="Password" value={login.password} onChange={e=>setLogin({...login, password:e.target.value})} />
          {loginError && <div className="text-sm text-red-600 mb-2">{loginError}</div>}
          <button className="w-full py-2 rounded bg-indigo-600 text-white">Sign In</button>
        </form>
      </div>
    );
  }

  return (
    <>
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Employers</h1>
        <div className="flex items-center gap-2">
          <select className="border rounded px-3 py-2" value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <button className="px-3 py-2 rounded border" onClick={fetchEmployers}>Refresh</button>
          <button className="px-3 py-2 rounded bg-gray-100" onClick={()=>{sessionStorage.removeItem("admin_authed"); setAuthed(false);}}>Logout</button>
        </div>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 mb-4">{error}</div>}
      {loading && <div className="text-gray-600">Loading...</div>}

      <div className="bg-white rounded-xl border">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-sm text-gray-600">
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Company</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {employers.map(emp => (
              <tr key={emp.id} className="border-b last:border-0">
                <td className="p-3">{emp.name || emp.company_name || "-"}</td>
                <td className="p-3">{emp.email || "-"}</td>
                <td className="p-3">{emp.company_name || emp.companyName || "-"}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${emp.status === 'approved' ? 'bg-green-100 text-green-700' : emp.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : emp.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>{emp.status || 'unknown'}</span>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button onClick={()=>openDetails(emp)} className="px-3 py-1.5 rounded border text-sm hover:bg-gray-50">View</button>
                    <button onClick={()=>act(emp.id,'approve')} className="px-3 py-1.5 rounded bg-green-600 text-white text-sm">Approve</button>
                    <button onClick={()=>act(emp.id,'reject')} className="px-3 py-1.5 rounded bg-red-600 text-white text-sm">Reject</button>
                  </div>
                </td>
              </tr>
            ))}
            {employers.length === 0 && !loading && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-600">No employers found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>

    {/* Details Drawer/Modal */}
    {selected && (
      <div className="fixed inset-0 z-50">
        <div className="absolute inset-0 bg-black/40" onClick={()=>{ setSelected(null); setDetails(null); }} />
        <div className="absolute right-0 top-0 h-full w-full sm:w-[520px] bg-white shadow-xl overflow-auto">
          <div className="p-4 border-b flex items-center justify-between">
            <div className="font-semibold">Employer Request Details</div>
            <button className="px-3 py-1.5 rounded border" onClick={()=>{ setSelected(null); setDetails(null); }}>Close</button>
          </div>
          <div className="p-4 space-y-3">
            {loadingDetails && <div className="text-gray-600">Loading details...</div>}
            {!loadingDetails && (
              <>
                <div>
                  <div className="text-xs text-gray-500">Name</div>
                  <div className="font-medium">{details?.name || selected?.name || '-'}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Email</div>
                  <div className="font-medium break-all">{details?.email || selected?.email || '-'}</div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs text-gray-500">Company</div>
                    <div className="font-medium">{details?.company_name || details?.companyName || '-'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Status</div>
                    <span className={`inline-block mt-1 px-2 py-1 rounded text-xs ${ (details?.status||selected?.status) === 'approved' ? 'bg-green-100 text-green-700' : (details?.status||selected?.status) === 'pending' ? 'bg-yellow-100 text-yellow-700' : (details?.status||selected?.status) === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>{details?.status || selected?.status || 'unknown'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs text-gray-500">Mobile</div>
                    <div>{details?.mobile || details?.mobileNumber || '-'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Aadhaar</div>
                    <div className="break-all">{details?.aadhaar || details?.aadhaarNumber || '-'}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs text-gray-500">Company Type</div>
                    <div>{details?.company_type || details?.companyType || '-'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">PAN</div>
                    <div className="break-all">{details?.pan || details?.panNumber || '-'}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs text-gray-500">Company Email</div>
                    <div className="break-all">{details?.company_email || details?.companyEmail || '-'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Experience (years)</div>
                    <div>{details?.experience_years ?? details?.yearsOfExperience ?? '-'}</div>
                  </div>
                </div>

                {(details?.certificate_url || details?.certificateUrl) && (
                  <div>
                    <div className="text-xs text-gray-500">Certificate</div>
                    <a className="text-indigo-600 hover:underline break-all" href={(details?.certificate_url || details?.certificateUrl)} target="_blank" rel="noreferrer">View Document</a>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button onClick={()=>act(selected.id,'reject')} className="px-4 py-2 rounded bg-red-600 text-white">Reject</button>
                  <button onClick={()=>act(selected.id,'approve')} className="px-4 py-2 rounded bg-green-600 text-white">Approve</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    )}
    </>
  );
}
