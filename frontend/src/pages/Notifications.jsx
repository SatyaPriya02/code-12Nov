import React, { useEffect, useMemo, useState } from "react";

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  const API_BASE = useMemo(() => {
    try { if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL; } catch {}
    try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL; } catch {}
    return "http://localhost:4000";
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setError('Sign in as Employer to view notifications.'); return; }
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/employer/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load notifications');
        setItems(data);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, [API_BASE]);

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Notifications</h1>
      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 mb-4">{error}</div>}
      {items.length === 0 && !error && <div className="text-gray-600">No notifications.</div>}
      <ul className="space-y-3">
        {items.map(n => (
          <li key={n.id} className="border rounded p-3 bg-white">
            <div className="font-medium">{n.title}</div>
            <div className="text-sm text-gray-700">{n.message}</div>
            <div className="text-xs text-gray-500 mt-1">{new Date(n.created_at).toLocaleString()}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

