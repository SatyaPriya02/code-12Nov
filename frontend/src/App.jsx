// import React from 'react'
// import { Routes, Route } from 'react-router-dom'
// import Navbar from './components/Navbar'
// import Home from './pages/Home'
// import Login from './pages/Login'
// import EmployerDashboard from './pages/EmployerDashboard'
// import AdminDashboard from './pages/AdminDashboard'

// export default function App() {
//   return (
//     <div className="min-h-screen flex flex-col">
//       <Navbar />
//       <main className="flex-1 pt-24">
//         <Routes>
//           <Route path="/" element={<Home />} />
//           <Route path="/login" element={<Login />} />
//           <Route path="/employer" element={<EmployerDashboard />} />
//           <Route path="/admin" element={<AdminDashboard />} />
//           <Route path="/admin/employers" element={<AdminEmployers />} />
//           <Route path="/admin/employees" element={<AdminEmployees />} />
//         </Routes>
//       </main>
//       <footer className="bg-white border-t p-4 text-center">© {new Date().getFullYear()} Job Portal</footer>
//     </div>
//   )
// }





import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Login from "./pages/Login";
import EmployerDashboard from "./pages/EmployerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Jobs from "./pages/Jobs";
// import Freelancer from "./pages/Freelancer";
import Marketplace from "./pages/Marketplace";
import Service from "./pages/Service";
// import GovernmentJobs from "./pages/GovernmentJobs";
import Traveling from "./pages/Traveling";
import Agriculture from "./pages/Agriculture";
import Apply from "./pages/Apply";
import ForgotPassword from "./pages/ForgotPassword";
import EmployerRegistration from "./pages/EmployerRegistration";
import EmployeeRegistration from "./pages/EmployeeRegistration";
import Notifications from "./pages/Notifications";
import EmployerProfile from "./pages/EmployerProfile";
import AdminEmployers from "./pages/AdminEmployers";
import AdminEmployees from "./pages/AdminEmployees";

export default function App() {
  const location = useLocation();
  const hideChrome = [
    "/forgot-password",
    "/employer-registration",
    "/employee-registration",
  ].includes(location.pathname);
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-800">
      {/* Fixed Navbar */}
      {!hideChrome && <Navbar />}

      {/* Main content area with top padding to avoid overlap with fixed Navbar */}
      <main className={hideChrome ? "flex-1" : "flex-1 pt-20"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/employer" element={<EmployerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/service" element={<Service />} />
        
          <Route path="/travel" element={<Traveling />} />
          <Route path="/agri" element={<Agriculture />} />
          <Route path="/apply/:jobId" element={<Apply />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/employer-registration" element={<EmployerRegistration />} />
          <Route path="/employee-registration" element={<EmployeeRegistration />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/employer/profile" element={<EmployerProfile />} />
          <Route path="/admin/employers" element={<AdminEmployers />} />
          <Route path="/admin/employees" element={<AdminEmployees />} />
        </Routes>
      </main>

      {!hideChrome && <Footer />}
    </div>
  );
}
