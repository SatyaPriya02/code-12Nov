import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api/api";

export default function AdminEmployees() {
  const authed = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('admin_authed') === '1';
  const location = useLocation();

  const [list, setList] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all'); // all|pending|approved|rejected
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const API_BASE = useMemo(() => {
    try { if (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL; } catch {}
    try { if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL; } catch {}
    try { if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE) return import.meta.env.VITE_API_BASE; } catch {}
    return 'http://localhost:4000';
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('status');
    if (q && ['all','pending','approved','rejected'].includes(q)) setStatusFilter(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (authed) fetchEmployees(); }, [authed, statusFilter, location.search]);

  async function fetchEmployees() {
    setLoading(true); setError('');
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : undefined;
      const results = [];
      // primary
      try { const r = await api.get('/admin/employees', { params }); if (Array.isArray(r.data)) results.push(...r.data);} catch {}
      // alt endpoints
      if (results.length === 0) {
        try { const r2 = await api.get('/admin/employee/registrations', { params }); if (Array.isArray(r2.data)) results.push(...r2.data);} catch {}
      }
      if (results.length === 0) {
        const token = sessionStorage.getItem('token');
        const candidates = ['/admin/employees', '/admin/employee/registrations'];
        for (const path of candidates) {
          try {
            const url = new URL(`${API_BASE}${path}`);
            if (statusFilter !== 'all') url.searchParams.set('status', statusFilter);
            const res = await fetch(url.toString(), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
            const data = await res.json().catch(()=>[]);
            if (res.ok && Array.isArray(data) && data.length) { results.push(...data); break; }
          } catch {}
        }
      }
      const normalized = results.map(e => ({
        ...e,
        id: e.id || e._id || e.employee_id || e.user_id,
        status: e.status || e.registration_status || e.approval_status || 'pending',
        email: e.email || e.user_email,
        name: e.name || e.full_name,
        mobile: e.mobile || e.mobileNumber,
        resume_url: e.resume_url || e.resumeUrl,
        description: e.description || e.bio,
      }));
      setList(normalized);
    } catch (e) {
      setError(e.message || 'Failed to load employees');
    } finally { setLoading(false); }
  }

  async function openDetails(row) {
    setSelected(row); setDetails(null); setLoadingDetails(true);
    try {
      try { const r = await api.get(`/admin/employees/${row.id}`); setDetails(r.data || row);} catch {}
      if (!details) {
        const token = localStorage.getItem('token');
        try {
          const res = await fetch(`${API_BASE}/admin/employees/${row.id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
          if (res.ok) { const data = await res.json(); setDetails(data || row); }
          else setDetails(row);
        } catch { setDetails(row); }
      }
    } finally { setLoadingDetails(false); }
  }

  async function act(id, action) {
    const confirmMsg = action === 'approve' ? 'Approve this employee?' : 'Reject this employee?';
    if (!window.confirm(confirmMsg)) return;
    try {
      await api.post(`/admin/employees/${id}/${action}`);
      try {
        const title = action === 'approve' ? 'Employee Approved' : 'Employee Rejected';
        const message = action === 'approve' ? 'Your employee registration has been approved.' : 'Your employee registration has been rejected.';
        await api.post(`/admin/employees/${id}/notify`, { title, message, status: action });
      } catch {}
      fetchEmployees();
      alert(`Employee ${action}d`);
    } catch (e) {
      alert(e?.response?.data?.error || e.message || 'Action failed');
    }
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">Sign in as Admin to view employees.</div>
    );
  }

  return (
    <>
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Employees</h1>
          <div className="flex items-center gap-2">
            <select className="border rounded px-3 py-2" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <button className="px-3 py-2 rounded border" onClick={fetchEmployees}>Refresh</button>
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
                <th className="p-3">Mobile</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map(row => (
                <tr key={row.id} className="border-b last:border-0">
                  <td className="p-3">{row.name || '-'}</td>
                  <td className="p-3">{row.email || '-'}</td>
                  <td className="p-3">{row.mobile || '-'}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${row.status === 'approved' ? 'bg-green-100 text-green-700' : row.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : row.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>{row.status || 'unknown'}</span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={()=>openDetails(row)} className="px-3 py-1.5 rounded border text-sm hover:bg-gray-50">View</button>
                      <button onClick={()=>act(row.id,'approve')} className="px-3 py-1.5 rounded bg-green-600 text-white text-sm">Approve</button>
                      <button onClick={()=>act(row.id,'reject')} className="px-3 py-1.5 rounded bg-red-600 text-white text-sm">Reject</button>
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && !loading && (
                <tr><td colSpan={5} className="p-6 text-center text-gray-600">No employees found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={()=>{ setSelected(null); setDetails(null); }} />
          <div className="absolute right-0 top-0 h-full w-full sm:w-[520px] bg-white shadow-xl overflow-auto">
            <div className="p-4 border-b flex items-center justify-between">
              <div className="font-semibold">Employee Request Details</div>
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
                      <div className="text-xs text-gray-500">Mobile</div>
                      <div>{details?.mobile || details?.mobileNumber || '-'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Status</div>
                      <span className={`inline-block mt-1 px-2 py-1 rounded text-xs ${ (details?.status||selected?.status) === 'approved' ? 'bg-green-100 text-green-700' : (details?.status||selected?.status) === 'pending' ? 'bg-yellow-100 text-yellow-700' : (details?.status||selected?.status) === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>{details?.status || selected?.status || 'unknown'}</span>
                    </div>
                  </div>
                  { (details?.resume_url || details?.resumeUrl) && (
                    <div>
                      <div className="text-xs text-gray-500">Resume</div>
                      <a className="text-indigo-600 hover:underline break-all" href={(details?.resume_url || details?.resumeUrl)} target="_blank" rel="noreferrer">View Document</a>
                    </div>
                  )}
                  { details?.description && (
                    <div>
                      <div className="text-xs text-gray-500">Description</div>
                      <div className="text-gray-800 text-sm whitespace-pre-wrap">{details.description}</div>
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
