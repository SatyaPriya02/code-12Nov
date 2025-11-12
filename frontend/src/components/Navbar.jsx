


import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthModal from "./AuthModal";
import UserDropdown from "./UserDropdown";
import "./Navbar.css";

export default function Navbar() {
  const [authOpen, setAuthOpen] = useState(false);
  const navigate = useNavigate();
  const [adminAuthed, setAdminAuthed] = useState(() => {
    try { return sessionStorage.getItem("admin_authed") === "1"; } catch { return false; }
  });
  
  const [user, setUser] = useState(() => {
    try {
      const userData = sessionStorage.getItem('user');
      return userData ? JSON.parse(userData) : null;
    } catch {
      return null;
    }
  });
  const [pendingCount, setPendingCount] = useState(0);

  const API_BASE = (() => {
    try { if (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL; } catch {}
    try { if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL; } catch {}
    try { if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE) return import.meta.env.VITE_API_BASE; } catch {}
    return 'http://localhost:4000';
  })();

  const logout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
    window.location.reload();
  };

  const adminLogout = () => {
    try { sessionStorage.removeItem("admin_authed"); } catch {}
    setAdminAuthed(false);
    navigate("/");
  };

  // Function to update user data from session storage
  const updateUserData = () => {
    try { 
      // Update admin auth status
      setAdminAuthed(sessionStorage.getItem("admin_authed") === "1");
      
      // Update user data
      const userData = sessionStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Error reading from storage:', error);
    }
  };

  useEffect(() => {
    // Initial load
    updateUserData();

    // Listen for storage changes
    const handleStorageChange = () => {
      updateUserData();
    };

    // Listen for custom events
    const handleUserLogin = () => {
      updateUserData();
    };

    // Add event listeners
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('user-login', handleUserLogin);

    // Clean up
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('user-login', handleUserLogin);
    };
  }, []);

  // Fetch pending employer registration count for admin notifications
  useEffect(() => {
    let timer;
    async function fetchCount() {
      if (!adminAuthed) { setPendingCount(0); return; }
      try {
        const url = new URL(`${API_BASE}/admin/employers`);
        url.searchParams.set('status', 'pending');
        const res = await fetch(url.toString());
        const data = await res.json().catch(() => []);
        if (res.ok && Array.isArray(data)) setPendingCount(data.length || 0);
      } catch {}
    }
    fetchCount();
    if (adminAuthed) {
      timer = setInterval(fetchCount, 30000);
      window.addEventListener('focus', fetchCount);
    }
    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener('focus', fetchCount);
    };
  }, [adminAuthed, API_BASE]);

  return (
    <header className="fixed top-0 left-0 w-full h-20 bg-white/95 backdrop-blur-sm shadow-md z-50">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between px-6 sm:px-10">
        
        {/* Logo */}
        <div
          onClick={() => navigate("/")}
          className="text-2xl md:text-3xl font-extrabold text-indigo-600 cursor-pointer tracking-tight hover:scale-105 transition-transform duration-200"
        >
          JobPortal
        </div>

        {/* Nav Links */}
        <nav className="hidden md:flex flex-nowrap items-center justify-center gap-8 text-gray-700 font-medium text-base">
          <Link to="/" className="hover:text-indigo-600 transition">Home</Link>
          <div className="relative group before:content-[''] before:absolute before:top-full before:left-0 before:right-0 before:h-3">
            <Link
              to="/jobs"
              className="relative inline-flex items-center gap-2 pb-1 -mb-1 border-b-2 border-transparent group-hover:border-red-500 transition-colors"
            >
              Job & Career
            </Link>
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-0 w-96 bg-white rounded-2xl shadow-lg-soft ring-1 ring-black/5 p-2 grid grid-cols-2 gap-1 opacity-0 invisible -translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible transition duration-150">
              <Link to="/jobs" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Software Developer</span></Link>
              <Link to="/jobs" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Freelancing</span></Link>
              <Link to="/jobs" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>UI/UX Designer</span></Link>
              <Link to="/jobs" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Government Jobs</span></Link>
              <Link to="/jobs" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Finance Analyst</span></Link>
              <Link to="/jobs" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>IT jobs</span></Link>
              <Link to="/jobs" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Non IT Jobs</span></Link>
             
            </div>
          </div>

          {/* <div className="relative group before:content-[''] before:absolute before:top-full before:left-0 before:right-0 before:h-3">
            <Link
              to="/freelancer"
              className="relative inline-flex items-center gap-2 pb-1 -mb-1 border-b-2 border-transparent group-hover:border-red-500 transition-colors"
            >
              Freelancer
            </Link>
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-0 w-96 bg-white rounded-2xl shadow-lg-soft ring-1 ring-black/5 p-2 grid grid-cols-2 gap-1 opacity-0 invisible -translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible transition duration-150">
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Content Writer</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Video Editor</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Graphic Designer</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Web Developer</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Voice-over Artist</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>SEO Expert</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Virtual Assistant</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Consultant</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Tutor</span></Link>
              <Link to="/freelancer" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Translator</span></Link>
            </div>
          </div> */}
          <div className="relative group before:content-[''] before:absolute before:top-full before:left-0 before:right-0 before:h-3">
            <Link to="/marketplace" className="relative inline-flex items-center gap-2 pb-1 -mb-1 border-b-2 border-transparent group-hover:border-red-500 transition-colors">Marketplace</Link>
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-0 w-96 bg-white rounded-2xl shadow-lg-soft ring-1 ring-black/5 p-2 grid grid-cols-2 gap-1 opacity-0 invisible -translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible transition duration-150">
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Used Car Sales</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Laptop Sales</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Real Estate Listings</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Home Appliances</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Furniture</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Mobile Phones</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Tractors</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Seeds & Fertilizers</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Electronics</span></Link>
              <Link to="/marketplace" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Vehicles</span></Link>
            </div>
          </div>

          <div className="relative group before:content-[''] before:absolute before:top-full before:left-0 before:right-0 before:h-3">
            <Link to="/service" className="relative inline-flex items-center gap-2 pb-1 -mb-1 border-b-2 border-transparent group-hover:border-red-500 transition-colors">Service</Link>
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-0 w-72 bg-white rounded-2xl shadow-lg-soft ring-1 ring-black/5 p-2 grid grid-cols-2 gap-1 opacity-0 invisible -translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible transition duration-150">
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Home Cleaning</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>AC Repair</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Event Planning</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>IT Consulting</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Tax Consultant</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Career Counseling</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Web Design</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Fitness Trainer</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Digital Marketing</span></Link>
              <Link to="/service" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Photography</span></Link>
            </div>
          </div>

          {/* <div className="relative group before:content-[''] before:absolute before:top-full before:left-0 before:right-0 before:h-3">
            <Link to="/govt" className="relative inline-flex items-center gap-2 pb-1 -mb-1 border-b-2 border-transparent group-hover:border-red-500 transition-colors">Government</Link>
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-0 w-72 bg-white rounded-2xl shadow-lg-soft ring-1 ring-black/5 p-2 opacity-0 invisible -translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible transition duration-150">
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Railways</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Police</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Defence</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Postal</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>PSUs</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Civil Services</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Banking</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Public Administration</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Education</span></Link>
              <Link to="/govt" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Healthcare</span></Link>
            </div>
          </div> */}

          <div className="relative group before:content-[''] before:absolute before:top-full before:left-0 before:right-0 before:h-3">
            <Link to="/travel" className="relative inline-flex items-center gap-2 pb-1 -mb-1 border-b-2 border-transparent group-hover:border-red-500 transition-colors">Travel</Link>
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-0 w-72 bg-white rounded-2xl shadow-lg-soft ring-1 ring-black/5 p-2 opacity-0 invisible -translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible transition duration-150">
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Hotel Booking</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Bus Tickets</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Cab Rentals</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Tour Packages</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Event Tickets</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Flight Bookings</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Holiday Planning</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Restaurant Reservations</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Local Tours</span></Link>
              <Link to="/travel" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Conference Bookings</span></Link>
            </div>
          </div>

          <div className="relative group before:content-[''] before:absolute before:top-full before:left-0 before:right-0 before:h-3">
            <Link to="/agri" className="relative inline-flex items-center gap-2 pb-1 -mb-1 border-b-2 border-transparent group-hover:border-red-500 transition-colors">Agriculture</Link>
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-0 w-72 bg-white rounded-2xl shadow-lg-soft ring-1 ring-black/5 p-2 opacity-0 invisible -translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible transition duration-150">
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Crop Sales</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Farm Jobs</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Agri Tools Rental</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Seed Distribution</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Organic Farming</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Agri Equipment Sales</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Irrigation Services</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Fertilizer Supply</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Food Processing</span></Link>
              <Link to="/agri" className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-100"><span>Rural Jobs</span></Link>
            </div>
          </div>
        </nav>

        {/* Right Side Buttons */}
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              {/* Notification Bell */}
              <Link to="/notifications" className="text-gray-700 hover:text-indigo-600 relative">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </Link>
              
              {/* User Dropdown */}
              <div className="hidden md:block">
                <div className="h-6 w-px bg-gray-300 mx-2"></div>
              </div>
              
              <UserDropdown user={user} onLogout={logout} />
            </div>
          ) : (
            <button 
              onClick={() => setAuthOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-medium 
                         bg-gradient-to-r from-indigo-500 via-blue-500 to-blue-500
                         hover:from-purple-500 hover:via-orange-500 hover:to-indigo-500
                         shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-300 ease-in-out"
            >
              Login
            </button>
          )}
        </div>
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onLogout={logout} />
    </header>
  );
}
