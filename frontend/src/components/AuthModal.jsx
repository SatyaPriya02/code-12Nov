import React, { useEffect, useState } from "react";
import { setAuthToken } from "../api/api";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";

export default function AuthModal({ open, onClose, onLogout }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("signup");
  const [role, setRole] = useState(""); // employer/employee/admin
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    company_name: "",
    skills: "",
  });
  const [error, setError] = useState("");

  // Prevent background scroll
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  // safe API base resolution: works with Vite (import.meta.env) and CRA (process.env)
  const API_BASE = (() => {
    try {
      // CRA
      if (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) {
        return process.env.REACT_APP_API_URL;
      }
    } catch (e) {
      // ignore
    }
    try {
      // Vite
      if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) {
        return import.meta.env.VITE_API_URL;
      }
    } catch (e) {
      // ignore
    }
    // fallback
    return "http://localhost:4000";
  })();

  // handle input change
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  // handle signup form submit
  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      setError("Please fill all required fields.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match!");
      return;
    }
    if (!role) {
      setError("Please select a role (Employer or Employee)");
      return;
    }

    // Build payload and route per role
    const payload =
      role === 'employer'
        ? { name: form.name, email: form.email, password: form.password, company_name: form.company_name }
        : { name: form.name, email: form.email, password: form.password };
    const route = role === 'employer' ? "/employer/signup" : "/employee/signup";

    try {
      const res = await fetch(API_BASE + route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data && data.error) setError(data.error);
        else if (data && data.errors) setError(data.errors.map((x) => x.msg).join(", "));
        else setError("Signup failed. Please try again.");
        return;
      }

      // On success: show success and switch to Sign In (do not navigate yet)
      alert('Submitted successfully');
      setMode('signin');
      setForm({ name: "", email: "", password: "", confirmPassword: "", company_name: "", skills: "" });
      setError("");
      return;
    } catch (err) {
      console.error("Signup error:", err);
      setError("Network or server error. Try again.");
    }
  };

  // handle signin form submit
  const handleSignin = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.email || !form.password) {
      setError("Please enter email and password.");
      return;
    }
    if (!role) {
      setError("Please select a role for sign in (Employer, Employee, or Admin).");
      return;
    }

    if (role === "admin") {
      const adminEmail = "admin@workverse.com";
      const adminPass = "admin123";
      if (form.email === adminEmail && form.password === adminPass) {
        // Set admin authentication
        sessionStorage.setItem("admin_authed", "1");
        
        // Create admin user data
        const adminUser = {
          name: "Admin",
          email: adminEmail,
          role: "admin"
        };
        
        // Store admin data in session storage
        sessionStorage.setItem("user", JSON.stringify(adminUser));
        
        // If an env-provided admin token exists, use it for Authorization
        let ADMIN_TOKEN = "";
        try { if (typeof process !== "undefined" && process.env && process.env.REACT_APP_ADMIN_TOKEN) ADMIN_TOKEN = process.env.REACT_APP_ADMIN_TOKEN; } catch {}
        try { if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_ADMIN_TOKEN) ADMIN_TOKEN = import.meta.env.VITE_ADMIN_TOKEN; } catch {}
        
        if (ADMIN_TOKEN) {
          try { 
            sessionStorage.setItem("token", ADMIN_TOKEN);
            setAuthToken(ADMIN_TOKEN);
          } catch (e) {
            console.error("Error setting admin token:", e);
          }
        }
        
        // Dispatch events to update the UI
        try { 
          window.dispatchEvent(new Event("admin-auth-changed"));
          window.dispatchEvent(new Event('storage'));
          window.dispatchEvent(new Event('user-login'));
        } catch (e) {
          console.error("Error dispatching events:", e);
        }
        
        alert("Admin signin successful ✅");
        setForm({ name: "", email: "", password: "", confirmPassword: "", company_name: "", skills: "" });
        setRole("");
        onClose();
        navigate("/admin/employers");
        return;
      } else {
        setError("Invalid admin credentials.");
        return;
      }
    }

    const route = role === "employer" ? "/employer/signin" : "/employee/signin";

    try {
      const res = await fetch(API_BASE + route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data && data.error) setError(data.error);
        else setError("Signin failed. Check credentials.");
        return;
      }

      if (data.token) {
        // Store token first
        sessionStorage.setItem("token", data.token);
        setAuthToken(data.token);
        
        // For employer, fetch the profile to get the name
        if (role === 'employer') {
          try {
            // First, try to get the name from the response if available
            const employerName = data.user?.name || data.employer?.name || form.name || 'Employer';
            
            // Create initial user data
            const userData = {
              name: employerName,
              email: form.email,
              role: role
            };
            
            // Store the initial user data
            sessionStorage.setItem("user", JSON.stringify(userData));
            
            // Then try to fetch the full profile in the background
            try {
              const profileRes = await fetch(`${API_BASE}/employer/profile`, {
                headers: { 'Authorization': `Bearer ${data.token}` }
              });
              
              if (profileRes.ok) {
                const profileData = await profileRes.json();
                if (profileData.employer?.name) {
                  // Update user data with the fetched name
                  const updatedUserData = {
                    ...userData,
                    name: profileData.employer.name
                  };
                  sessionStorage.setItem("user", JSON.stringify(updatedUserData));
                  
                  // Force UI update
                  window.dispatchEvent(new Event('storage'));
                }
              }
            } catch (profileError) {
              console.error('Background profile fetch failed:', profileError);
              // It's okay if this fails, we already have the initial data
            }
          } catch (error) {
            console.error('Error in employer signin:', error);
            // Fallback to basic user data if anything goes wrong
            const userData = {
              name: 'Employer',
              email: form.email,
              role: role
            };
            sessionStorage.setItem("user", JSON.stringify(userData));
          }
        } else if (role === 'employee') {
          // For employee role
          try {
            // First, try to get the name from the response if available
            const employeeName = data.user?.name || data.employee?.name || form.name || 'Employee';
            
            // Create initial user data
            const userData = {
              name: employeeName,
              email: form.email,
              role: role
            };
            
            // Store the initial user data
            sessionStorage.setItem("user", JSON.stringify(userData));
            
            // Then try to fetch the full profile in the background
            try {
              const profileRes = await fetch(`${API_BASE}/employee/profile`, {
                headers: { 'Authorization': `Bearer ${data.token}` }
              });
              
              if (profileRes.ok) {
                const profileData = await profileRes.json();
                if (profileData.employee?.name) {
                  // Update user data with the fetched name
                  const updatedUserData = {
                    ...userData,
                    name: profileData.employee.name
                  };
                  sessionStorage.setItem("user", JSON.stringify(updatedUserData));
                  
                  // Force UI update
                  window.dispatchEvent(new Event('storage'));
                }
              }
            } catch (profileError) {
              console.error('Background profile fetch failed:', profileError);
              // It's okay if this fails, we already have the initial data
            }
          } catch (error) {
            console.error('Error in employee signin:', error);
            // Fallback to basic user data if anything goes wrong
            const userData = {
              name: 'Employee',
              email: form.email,
              role: role
            };
            sessionStorage.setItem("user", JSON.stringify(userData));
          }
        } else {
          // For other roles (shouldn't normally happen)
          const userData = {
            name: data.user?.name || form.name || 'User',
            email: form.email,
            role: role || 'user'
          };
          sessionStorage.setItem("user", JSON.stringify(userData));
        }
        
        // Dispatch events to update the UI
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('user-login'));
        
        alert("Signin successful ✅");
        setForm({ name: "", email: "", password: "", confirmPassword: "", company_name: "", skills: "" });
      }

      // Decide destination based on whether profile/registration exists
      let target = "/";
      try {
        const token = sessionStorage.getItem("token");
        if (role === "employer") {
          const r = await fetch(`${API_BASE}/employer/registration/status`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (r.ok) {
            const s = await r.json();
            target = s && s.status === "none" ? "/employer-registration" : "/";
          } else {
            target = "/";
          }
        } else {
          const r = await fetch(`${API_BASE}/employee/profile/status`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (r.ok) {
            const s = await r.json();
            target = s && s.hasProfile === false ? "/employee-registration" : "/";
          } else {
            target = "/";
          }
        }
      } catch {}
      setRole("");
      onClose();
      navigate(target);
    } catch (err) {
      console.error("Signin error:", err);
      setError("Network or server error. Try again.");
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">

        {/* Logout Button */}
        <button
          onClick={onLogout}
          className="absolute top-3 right-3 text-xs px-3 py-1 rounded-full 
                     bg-gradient-to-r from-red-500 to-rose-600 text-white 
                     hover:from-rose-600 hover:to-red-500 shadow-md hover:shadow-lg transition-all duration-300"
        >
          Logout
        </button>

        {/* Left Panel */}
        <div className="hidden md:flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white">
          <h2 className="text-2xl font-semibold mb-2">Welcome Back!</h2>
          <p className="text-sm opacity-90 mb-6 text-center">
            Enter your personal details and explore all features.
          </p>
          <button
            onClick={() => setMode("signin")}
            className="px-6 py-2 rounded-full bg-white text-indigo-700 font-medium 
                       hover:bg-indigo-100 shadow-md hover:shadow-lg transition-all duration-300"
          >
            Sign In
          </button>
        </div>

        {/* Right Panel */}
        <div className="p-6 md:p-8">
          {/* Toggle Buttons */}
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => setMode("signup")}
              className={`text-sm px-4 py-1.5 rounded-full font-medium transition-all duration-300 shadow-sm ${
                mode === "signup"
                  ? "bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Sign Up
            </button>
            <button
              onClick={() => setMode("signin")}
              className={`text-sm px-4 py-1.5 rounded-full font-medium transition-all duration-300 shadow-sm ${
                mode === "signin"
                  ? "bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Sign In
            </button>
          </div>

          {/* Content */}
          {mode === "signup" ? (
            <div>
              <h3 className="text-xl font-semibold mb-4 text-gray-800">
                Create Account
              </h3>

              {/* Role Selection */}
              <div className="flex items-center justify-center gap-4 mb-6">
                <button
                  onClick={() => setRole("employer")}
                  className={`flex-1 py-2 rounded-lg font-medium transition-all duration-300 shadow-sm ${
                    role === "employer"
                      ? "bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-md"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Employer
                </button>
                <button
                  onClick={() => setRole("employee")}
                  className={`flex-1 py-2 rounded-lg font-medium transition-all duration-300 shadow-sm ${
                    role === "employee"
                      ? "bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-md"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Employee
                </button>
              </div>

              {/* Signup Form */}
              <form className="space-y-3" onSubmit={handleSignup}>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Name"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <input
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  type="email"
                  placeholder="Email"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                <input
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  type="password"
                  placeholder="Password"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                <input
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  type="password"
                  placeholder="Confirm Password"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-400"
                />

                {/* ✅ Company Name directly after Confirm Password */}
                {role === "employer" && (
                  <input
                    name="company_name"
                    value={form.company_name}
                    onChange={handleChange}
                    placeholder="Company Name"
                    className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                )}

                {/* Employee skills (optional) */}
                {role === "employee" && (
                  <input
                    name="skills"
                    value={form.skills}
                    onChange={handleChange}
                    placeholder="Skills (optional)"
                    className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                )}

                {/* Error Message */}
                {error && (
                  <p className="text-red-500 text-sm font-medium text-center">{error}</p>
                )}

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 via-blue-600 to-purple-600 
                             text-white rounded-md py-2 font-medium 
                             hover:from-blue-600 hover:to-indigo-500 
                             shadow-md hover:shadow-lg transform hover:scale-105 
                             transition-all duration-300"
                >
                  Sign Up
                </button>
              </form>
            </div>
          ) : (
            <div>
              <h3 className="text-xl font-semibold mb-4 text-gray-800">
                Sign In
              </h3>

              {/* Role selector for sign in */}
              <div className="flex items-center justify-center gap-4 mb-4">
                <button
                  type="button"
                  onClick={() => setRole("employer")}
                  className={`px-4 py-2 rounded-md ${role === "employer" ? "bg-gradient-to-r from-indigo-500 to-blue-600 text-white" : "bg-gray-100"}`}
                >
                  Employer
                </button>
                <button
                  type="button"
                  onClick={() => setRole("employee")}
                  className={`px-4 py-2 rounded-md ${role === "employee" ? "bg-gradient-to-r from-indigo-500 to-blue-600 text-white" : "bg-gray-100"}`}
                >
                  Employee
                </button>
                <button
                  type="button"
                  onClick={() => setRole("admin")}
                  className={`px-4 py-2 rounded-md ${role === "admin" ? "bg-gradient-to-r from-indigo-500 to-blue-600 text-white" : "bg-gray-100"}`}
                >
                  Admin
                </button>
              </div>

              <form className="space-y-3" onSubmit={handleSignin}>
                <input
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  type="email"
                  placeholder="Email"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                <input
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  type="password"
                  placeholder="Password"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 via-blue-600 to-purple-600 
                             text-white rounded-md py-2 font-medium 
                             hover:from-blue-600 hover:to-indigo-500 
                             shadow-md hover:shadow-lg transform hover:scale-105 
                             transition-all duration-300"
                >
                  Sign In
                </button>
                <div className="text-right">
                  <Link to="/forgot-password" onClick={onClose} className="text-sm text-indigo-600 hover:underline">Forgot password?</Link>
                </div>
              </form>
            </div>
          )}

          {/* Close Button */}
          <button
            onClick={onClose}
            className="mt-6 w-full bg-gradient-to-r from-blue-500 to-indigo-600 
                       text-white rounded-md py-2 font-medium 
                       hover:from-indigo-600 hover:to-blue-500 
                       shadow-md hover:shadow-lg transform hover:scale-105 
                       transition-all duration-300"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
