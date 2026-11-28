import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export default function AppLayout({ title, children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Auto-close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gray-100">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={`min-h-screen flex flex-col transition-all duration-200 ${
          collapsed ? "lg:ml-[76px]" : "lg:ml-[270px]"
        }`}
      >
        <Navbar
          title={title}
          onToggleMobile={() => setMobileOpen((v) => !v)}
          onToggleCollapse={() => setCollapsed((v) => !v)}
        />

        <main className="flex-1 p-4 lg:p-6">{children}</main>

        <Footer />
      </div>
    </div>
  );
}
