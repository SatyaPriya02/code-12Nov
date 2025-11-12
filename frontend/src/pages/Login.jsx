import React, { useState } from 'react'
import { api, setAuthToken } from '../api/api'
import { useNavigate, Link } from 'react-router-dom'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()

  const submit = async () => {
    try {
      const r = await api.post('/auth/login', { email, password });
      const { token, user } = r.data;
      
      // Store token and user data in session storage
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', JSON.stringify(user));
      
      // Update auth token
      setAuthToken(token);
      
      // Create and dispatch a storage event to trigger the storage event listener
      const storageEvent = new Event('storage');
      window.dispatchEvent(storageEvent);
      
      // Also dispatch a custom event for good measure
      window.dispatchEvent(new Event('user-login'));
      
      // Navigate to home
      navigate('/');
      
      // Force a reload to ensure all components get the updated state
      window.location.reload();
    } catch (error) {
      console.error('Login error:', error);
      alert(error.response?.data?.message || 'Login failed. Please try again.');
    }
  }

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded shadow mt-8">
      <h2 className="text-lg font-bold mb-4">Login</h2>
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="w-full p-2 border mb-2" />
      <input value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" type="password" className="w-full p-2 border mb-2" />
      <button onClick={submit} className="w-full py-2 bg-indigo-600 text-white rounded">Login</button>
      <div className="text-right mt-2">
        <Link to="/forgot-password" className="text-sm text-indigo-600 hover:underline">Forgot password?</Link>
      </div>
    </div>
  )
}
