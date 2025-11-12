// import React, { useMemo, useState } from "react";
// import { Link } from "react-router-dom";

// export default function EmployeeRegistration() {
//   const [form, setForm] = useState({
//     name: "",
//     mobile: "",
//     description: "",
//     resume_file: null,
//   });
//   const [submitting, setSubmitting] = useState(false);
//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState(false);

//   const API_BASE = useMemo(() => {
//     try { if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL; } catch {}
//     try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL; } catch {}
//     return "http://localhost:4000";
//   }, []);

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
//     setSubmitting(true);
//     setError("");
//     setSuccess(false);
//     try {
//       const token = localStorage.getItem('token');
//       if (!token) {
//         setError('Please sign in as Employee first.');
//         setSubmitting(false);
//         return;
//       }
//       let resume_url = null;
//       if (form.resume_file) resume_url = await uploadFile(form.resume_file);

//       const payload = {
//         name: form.name || undefined,
//         mobile: form.mobile || undefined,
//         description: form.description || undefined,
//         resume_url,
//       };
//       const res = await fetch(`${API_BASE}/employee/profile`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
//         body: JSON.stringify(payload),
//       });
//       const data = await res.json().catch(() => ({}));
//       if (!res.ok) {
//         if (data && data.errors) setError(data.errors.map((x) => x.msg).join(', '));
//         else setError(data.error || 'Submission failed');
//       } else {
//         setSuccess(true);
//         // keep on page; just clear file selection
//         setForm((f) => ({ ...f, resume_file: null }));
//       }
//     } catch (err) {
//       console.error(err);
//       setError('Network error');
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-sky-50 to-indigo-50 flex items-center justify-center p-4">
//       <div className="w-full max-w-3xl bg-white/90 backdrop-blur rounded-2xl shadow-xl border border-emerald-100 p-6">
//         <h1 className="text-2xl font-semibold mb-1 text-emerald-700">Employee Registration</h1>
//         <p className="text-sm text-gray-500 mb-4">Complete your profile.</p>
//         <form className="space-y-4" onSubmit={submit}>
//           <input className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-emerald-200" name="name" placeholder="Name" value={form.name} onChange={handleChange} />
//           <input className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-emerald-200" name="mobile" placeholder="Mobile" value={form.mobile} onChange={handleChange} />
//           <textarea className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-emerald-200" name="description" placeholder="Short description" value={form.description} onChange={handleChange} />
//           <div>
//             <label className="block text-sm mb-1 text-gray-600">Resume (PDF/Image)</label>
//             <input type="file" name="resume_file" onChange={handleChange} />
//           </div>

//           {error && <div className="text-red-600 text-sm">{error}</div>}
//           {success && <div className="text-green-600 text-sm">Submitted successfully!</div>}

//           <div className="flex gap-3">
//             <button disabled={submitting} className="px-4 py-2 rounded bg-gradient-to-r from-emerald-600 to-sky-600 text-white disabled:opacity-50">
//               {submitting ? 'Submitting...' : 'Submit'}
//             </button>
//             <Link to="/" className="px-4 py-2 rounded border">Cancel</Link>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }






import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";

export default function EmployeeRegistration() {
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    description: "",
    resume_file: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const API_BASE = useMemo(() => {
    try {
      if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL)
        return process.env.REACT_APP_API_URL;
    } catch {}
    try {
      if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL)
        return import.meta.env.VITE_API_URL;
    } catch {}
    return "http://localhost:4000";
  }, []);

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
    setSubmitting(true);
    setError("");
    setSuccess(false);
    try {
      const token = sessionStorage.getItem("token");
      if (!token) {
        setError("Please sign in as Employee first.");
        setSubmitting(false);
        return;
      }
      let resume_url = null;
      if (form.resume_file) resume_url = await uploadFile(form.resume_file);

      const payload = {
        name: form.name || undefined,
        mobile: form.mobile || undefined,
        description: form.description || undefined,
        resume_url,
      };
      const res = await fetch(`${API_BASE}/employee/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data && data.errors) setError(data.errors.map((x) => x.msg).join(", "));
        else setError(data.error || "Submission failed");
      } else {
        setSuccess(true);
        setForm((f) => ({ ...f, resume_file: null }));
      }
    } catch (err) {
      console.error(err);
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6">
        <h1 className="text-2xl font-semibold text-indigo-700 mb-1">
          Employee Registration
        </h1>
        <p className="text-gray-500 text-sm mb-6">
          Provide your details for admin review and approval.
        </p>

        <form className="space-y-5" onSubmit={submit}>
          {/* Full Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder="Enter your full name"
            />
          </div>

          {/* Mobile */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mobile Number
            </label>
            <input
              type="text"
              name="mobile"
              value={form.mobile}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder="Enter your mobile number"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Short Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder="Briefly describe yourself"
            ></textarea>
          </div>

          {/* Resume Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Upload Resume (PDF/Image)
            </label>
            <input
              type="file"
              name="resume_file"
              onChange={handleChange}
              className="block w-full text-sm text-gray-600"
            />
          </div>

          {/* Error & Success */}
          {error && <div className="text-red-600 text-sm">{error}</div>}
          {success && (
            <div className="text-green-600 text-sm">
              Submitted successfully!
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              disabled={submitting}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
            <Link
              to="/"
              className="px-4 py-2 border border-indigo-300 text-indigo-600 rounded-md hover:bg-indigo-50"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
