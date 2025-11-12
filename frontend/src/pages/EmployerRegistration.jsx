// import React, { useEffect, useMemo, useState } from "react";
// import { Link } from "react-router-dom";

// export default function EmployerRegistration() {
//   const [form, setForm] = useState({
//     mobile: "",
//     aadhaar: "",
//     company_type: "",
//     pan: "",
//     company_email: "",
//     experience_years: "",
//     certificate_file: null,
//   });
//   const [submitting, setSubmitting] = useState(false);
//   const [error, setError] = useState("");
//   const [status, setStatus] = useState(null); // {status, reviewed_at}

//   const API_BASE = useMemo(() => {
//     try { if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL; } catch {}
//     try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL; } catch {}
//     return "http://localhost:4000";
//   }, []);

//   const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

//   const handleChange = (e) => {
//     const { name, value, files } = e.target;
//     if (files) setForm((f) => ({ ...f, [name]: files[0] }));
//     else setForm((f) => ({ ...f, [name]: value }));
//     setError("");
//   };

//   const uploadFile = async (file) => {
//     const fd = new FormData();
//     fd.append('file', file);
//     const res = await fetch(`${API_BASE}/uploads`, { method: 'POST', body: fd });
//     if (!res.ok) throw new Error('Upload failed');
//     const data = await res.json();
//     return data.url;
//   };

//   const submit = async (e) => {
//     e.preventDefault();
//     if (!token) { setError('Please sign in as Employer first.'); return; }
//     setSubmitting(true);
//     setError("");
//     try {
//       let certificate_url = null;
//       if (form.certificate_file) {
//         certificate_url = await uploadFile(form.certificate_file);
//       }
//       const payload = {
//         mobile: form.mobile,
//         aadhaar: form.aadhaar,
//         company_type: form.company_type,
//         pan: form.pan,
//         company_email: form.company_email,
//         experience_years: Number(form.experience_years || 0),
//         certificate_url,
//       };
//       const res = await fetch(`${API_BASE}/employer/registration`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
//         body: JSON.stringify(payload),
//       });
//       const data = await res.json().catch(() => ({}));
//       if (!res.ok) {
//         if (data && data.errors) setError(data.errors.map((x) => x.msg).join(', '));
//         else setError(data.error || 'Submission failed');
//       } else {
//         pollStatus();
//       }
//     } catch (err) {
//       console.error(err);
//       setError('Network error');
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const fetchStatus = async () => {
//     try {
//       const res = await fetch(`${API_BASE}/employer/registration/status`, {
//         headers: { Authorization: `Bearer ${token}` },
//       });
//       const data = await res.json();
//       setStatus(data);
//     } catch {}
//   };

//   const pollStatus = () => {
//     fetchStatus();
//   };

//   useEffect(() => {
//     if (token) fetchStatus();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [token]);

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-purple-50 flex items-center justify-center p-4">
//       <div className="w-full max-w-3xl bg-white/90 backdrop-blur rounded-2xl shadow-xl border border-indigo-100 p-6">
//         <h1 className="text-2xl font-semibold mb-1 text-indigo-700">Employer Registration</h1>
//         <p className="text-sm text-gray-500 mb-4">Provide your details for admin review and approval.</p>

//       {!token && (
//         <div className="p-4 mb-4 bg-yellow-50 border border-yellow-200 rounded">Sign in as Employer to continue.</div>
//       )}

//       {status && status.status && status.status !== 'none' && (
//         <div className="p-4 mb-4 rounded border">
//           <p><strong>Status:</strong> {status.status}</p>
//           {status.reviewed_at && <p><strong>Reviewed at:</strong> {new Date(status.reviewed_at).toLocaleString()}</p>}
//           {status.status === 'pending' && <p>We will notify you when an admin reviews your application.</p>}
//         </div>
//       )}

//       <form className="space-y-4" onSubmit={submit}>
//         <input className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200" name="mobile" placeholder="Mobile" value={form.mobile} onChange={handleChange} />
//         <input className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200" name="aadhaar" placeholder="Aadhaar Number" value={form.aadhaar} onChange={handleChange} />
//         <select className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200" name="company_type" value={form.company_type} onChange={handleChange}>
//           <option value="">Select Company Type</option>
//           <option>Startup</option>
//           <option>SME</option>
//           <option>Enterprise</option>
//           <option>Agency</option>
//           <option>Individual</option>
//         </select>
//         <input className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200" name="pan" placeholder="PAN Number" value={form.pan} onChange={handleChange} />
//         <input className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200" type="email" name="company_email" placeholder="Company Email" value={form.company_email} onChange={handleChange} />
//         <input className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200" type="number" name="experience_years" placeholder="Years of Experience" value={form.experience_years} onChange={handleChange} />
//         <div>
//           <label className="block text-sm mb-1 text-gray-600">Optional Certificate (PDF/Image)</label>
//           <input type="file" name="certificate_file" onChange={handleChange} />
//         </div>

//         {error && <div className="text-red-600 text-sm">{error}</div>}

//         <div className="flex gap-3">
//           <button disabled={submitting || !token} className="px-4 py-2 rounded bg-gradient-to-r from-indigo-600 to-blue-600 text-white disabled:opacity-50">
//             {submitting ? 'Submitting...' : 'Submit'}
//           </button>
//           <Link to="/" className="px-4 py-2 rounded border">Cancel</Link>
//         </div>
//       </form>
//       </div>
//     </div>
//   );
// }




import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function EmployerRegistration() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    mobile: "",
    aadhaar: "",
    company_type: "",
    pan: "",
    company_email: "",
    experience_years: "",
    certificate_file: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(null); // {status, reviewed_at}
  const [showSuccess, setShowSuccess] = useState(false);

  const API_BASE = useMemo(() => {
    try {
      if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL)
        return process.env.REACT_APP_API_URL;
    } catch {}
    try {
      if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL)
        return import.meta.env.VITE_API_URL;
    } catch {}
    try {
      if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE)
        return import.meta.env.VITE_API_BASE;
    } catch {}
    return "http://localhost:4000";
  }, []);

  const getToken = () => (typeof window !== "undefined" ? sessionStorage.getItem("token") : null);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) setForm((f) => ({ ...f, [name]: files[0] }));
    else setForm((f) => ({ ...f, [name]: value }));
    setError("");
  };

  const uploadFile = async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_BASE}/uploads`, { method: "POST", body: fd });
    if (!res.ok) throw new Error("Upload failed");
    const data = await res.json();
    return data.url;
  };

  const submit = async (e) => {
    e.preventDefault();
    const token = getToken();
    if (!token) {
      setError("Please sign in as Employer first.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      let certificate_url = null;
      if (form.certificate_file) {
        certificate_url = await uploadFile(form.certificate_file);
      }
      const payload = {
        // snake_case (one possible backend expectation)
        mobile: (form.mobile || "").trim(),
        aadhaar: (form.aadhaar || "").trim(),
        company_type: (form.company_type || "").trim(),
        pan: (form.pan || "").trim(),
        company_email: (form.company_email || "").trim(),
        experience_years: Number((form.experience_years || "0").toString().trim() || 0),
        certificate_url,
        // camelCase (another common backend expectation)
        mobileNumber: (form.mobile || "").trim(),
        aadhaarNumber: (form.aadhaar || "").trim(),
        companyType: (form.company_type || "").trim(),
        panNumber: (form.pan || "").trim(),
        companyEmail: (form.company_email || "").trim(),
        yearsOfExperience: Number((form.experience_years || "0").toString().trim() || 0),
        certificateUrl: certificate_url,
      };
      console.log("Employer registration payload", payload);
      const res = await fetch(`${API_BASE}/employer/registration`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data && data.errors) setError(data.errors.map((x) => x.msg).join(", "));
        else setError(data.error || "Submission failed");
      } else {
        pollStatus();
        setShowSuccess(true);
      }
    } catch (err) {
      console.error(err);
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const fetchStatus = async () => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/employer/registration/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setStatus(data);
    } catch {}
  };

  const pollStatus = () => {
    fetchStatus();
  };

  useEffect(() => {
    if (getToken()) fetchStatus();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-white/90 backdrop-blur rounded-2xl shadow-xl border border-indigo-100 p-6">
        <h1 className="text-2xl font-semibold mb-1 text-indigo-700">Employer Registration</h1>
        <p className="text-sm text-gray-500 mb-4">
          Provide your details for admin review and approval.
        </p>

        {showSuccess && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-[90%] text-center">
              <div className="text-4xl mb-3">✅</div>
              <h2 className="text-2xl font-semibold text-indigo-700 mb-2">Submitted Successfully</h2>
              <p className="text-gray-600 mb-6">
                Your registration is under processing. We will notify you after admin review.
              </p>
              <button
                onClick={() => { setShowSuccess(false); navigate('/'); }}
                className="px-6 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Okay
              </button>
            </div>
          </div>
        )}

        {!getToken() && (
          <div className="p-4 mb-4 bg-yellow-50 border border-yellow-200 rounded">
            Sign in as Employer to continue.
          </div>
        )}

        {status && status.status && status.status !== "none" && (
          <div className="p-4 mb-4 rounded border">
            <p>
              <strong>Status:</strong> {status.status}
            </p>
            {status.reviewed_at && (
              <p>
                <strong>Reviewed at:</strong>{" "}
                {new Date(status.reviewed_at).toLocaleString()}
              </p>
            )}
            {status.status === "pending" && (
              <p>We will notify you when an admin reviews your application.</p>
            )}
          </div>
        )}

        <form className="space-y-4" onSubmit={submit}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mobile</label>
            <input
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200"
              name="mobile"
              value={form.mobile}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aadhaar Number</label>
            <input
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200"
              name="aadhaar"
              value={form.aadhaar}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company Type</label>
            <select
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200"
              name="company_type"
              value={form.company_type}
              onChange={handleChange}
            >
              <option value="">Select Company Type</option>
              <option>Startup</option>
              <option>SME</option>
              <option>Enterprise</option>
              <option>Agency</option>
              <option>Individual</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PAN Number</label>
            <input
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200"
              name="pan"
              value={form.pan}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company Email</label>
            <input
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200"
              type="email"
              name="company_email"
              value={form.company_email}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Years of Experience</label>
            <input
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-indigo-200"
              type="number"
              name="experience_years"
              value={form.experience_years}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Optional Certificate (PDF/Image)
            </label>
            <input type="file" name="certificate_file" onChange={handleChange} />
          </div>

          {error && <div className="text-red-600 text-sm">{error}</div>}

          <div className="flex gap-3">
            <button
              disabled={submitting || !getToken()}
              className="px-4 py-2 rounded bg-gradient-to-r from-indigo-600 to-blue-600 text-white disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
            <Link to="/" className="px-4 py-2 rounded border">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
