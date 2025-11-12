import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

export default function EmployerProfile() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  const API_BASE = useMemo(() => {
    try { if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL; } catch {}
    try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL; } catch {}
    return "http://localhost:4000";
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { setError("Sign in as Employer to view your profile."); return; }
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/employer/registration/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "Failed to load profile status");
        setStatus(data);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, [API_BASE]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-4">Employer Profile</h1>
      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 mb-4">{error}</div>}

      {!error && (
        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <div className="mb-4">
            <div className="text-sm text-gray-500">Registration Status</div>
            <div className="mt-1">
              {status?.status ? (
                <span className={`px-2 py-1 rounded text-sm ${status.status === 'approved' ? 'bg-green-100 text-green-700' : status.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'}`}>{status.status}</span>
              ) : (
                <span className="px-2 py-1 rounded text-sm bg-gray-100 text-gray-700">Unknown</span>
              )}
            </div>
          </div>

          {(!status || status.status === 'none') && (
            <div className="p-3 bg-blue-50 border border-blue-100 rounded">
              <div className="text-sm text-blue-800">
                You haven't completed employer registration. Please submit your details.
              </div>
              <Link to="/employer-registration" className="inline-block mt-2 px-3 py-1.5 rounded bg-indigo-600 text-white text-sm hover:bg-indigo-700">Go to Employer Registration</Link>
            </div>
          )}

          {status && status.reviewed_at && (
            <div className="mt-4 text-sm text-gray-600">Reviewed at: {new Date(status.reviewed_at).toLocaleString()}</div>
          )}
        </div>
      )}
    </div>
  );
}
