import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api/api";

export default function ForgotPassword() {
  const [method, setMethod] = useState("email");
  const [step, setStep] = useState("choose");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const startFlow = () => {
    setError("");
    setStep("input");
  };

  const requestOtp = async () => {
    try {
      setLoading(true);
      setError("");
      if (method === "email") {
        await api.post("/auth/forgot/request", { email });
      } else {
        await api.post("/auth/forgot/request", { mobile });
      }
      setStep("otp");
    } catch (e) {
      setError("Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    try {
      setLoading(true);
      setError("");
      await api.post("/auth/forgot/verify", { identifier: method === "email" ? email : mobile, otp });
      setStep("reset");
    } catch (e) {
      setError("Invalid OTP. Please check and try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      await api.post("/auth/forgot/reset", { identifier: method === "email" ? email : mobile, otp, password });
      setStep("done");
    } catch (e) {
      setError("Could not reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-sky-50 to-white">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl ring-1 ring-black/5">
        <h2 className="text-2xl font-bold mb-1 bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">Forgot Password</h2>
        <p className="text-sm text-gray-600 mb-5">Reset using email or mobile OTP.</p>

      {error ? (
        <div className="mb-3 text-sm text-red-600">{error}</div>
      ) : null}

      {step === "choose" && (
        <div>
          <div className="flex gap-3 mb-5">
            <button onClick={() => setMethod("email")} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${method === "email" ? "bg-gradient-to-r from-indigo-600 to-blue-500 text-white shadow" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Email</button>
            <button onClick={() => setMethod("mobile")} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${method === "mobile" ? "bg-gradient-to-r from-indigo-600 to-blue-500 text-white shadow" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Mobile</button>
          </div>
          <button onClick={startFlow} className="w-full py-3 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-blue-600 shadow transition">Continue</button>
          <div className="text-center mt-3">
            <Link to="/login" className="text-sm text-indigo-600 hover:underline">Back to login</Link>
          </div>
        </div>
      )}

      {step === "input" && (
        <div>
          {method === "email" ? (
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" className="w-full p-3 border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          ) : (
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile number" className="w-full p-3 border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          )}
          <button disabled={loading} onClick={requestOtp} className="w-full py-3 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-blue-500 disabled:opacity-70 disabled:cursor-not-allowed hover:from-indigo-500 hover:to-blue-600 shadow transition">{loading ? "Sending..." : "Send OTP"}</button>
          <div className="text-center mt-3">
            <button onClick={() => setStep("choose")} className="text-sm text-gray-600 hover:underline">Back</button>
          </div>
        </div>
      )}

      {step === "otp" && (
        <div>
          <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter OTP" className="w-full p-3 border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <button disabled={loading} onClick={verifyOtp} className="w-full py-3 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-blue-500 disabled:opacity-70 disabled:cursor-not-allowed hover:from-indigo-500 hover:to-blue-600 shadow transition">{loading ? "Verifying..." : "Verify OTP"}</button>
          <div className="text-center mt-3">
            <button onClick={() => setStep("input")} className="text-sm text-gray-600 hover:underline">Back</button>
          </div>
        </div>
      )}

      {step === "reset" && (
        <div>
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" type="password" className="w-full p-3 border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm password" type="password" className="w-full p-3 border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <button disabled={loading} onClick={resetPassword} className="w-full py-3 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-blue-500 disabled:opacity-70 disabled:cursor-not-allowed hover:from-indigo-500 hover:to-blue-600 shadow transition">{loading ? "Saving..." : "Reset password"}</button>
          <div className="text-center mt-3">
            <button onClick={() => setStep("otp")} className="text-sm text-gray-600 hover:underline">Back</button>
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="text-center">
          <div className="mb-3">Password reset successful.</div>
          <button onClick={() => navigate("/login")} className="w-full py-3 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-blue-600 shadow transition">Go to Login</button>
        </div>
      )}
      </div>
    </div>
  );
}
