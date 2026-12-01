import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Build a full URL for uploaded images
const getUserPhotoUrl = (path) => {
  if (!path || typeof path !== "string") return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `http://localhost${path.startsWith("/") ? "" : "/"}${path}`;
};

export default function Navbar({ title, onToggleMobile, onToggleCollapse }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const dropdownRef = useRef(null);

  const initials = (user?.full_name || "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const photoUrl = getUserPhotoUrl(user?.passport_photo);

  // Reset error state if the user's photo path changes (e.g. after re-login or update)
  useEffect(() => {
    setPhotoError(false);
  }, [user?.passport_photo]);

  useEffect(() => {
    function onClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="sticky top-0 z-20 h-[60px] bg-white border-b border-gray-200 flex items-center gap-3 px-4">
      {/* Mobile menu toggle */}
      <button
        onClick={onToggleMobile}
        className="lg:hidden w-9 h-9 grid place-items-center rounded hover:bg-gray-100 text-lg"
        aria-label="Open menu"
      >
        ☰
      </button>

      {/* Desktop collapse toggle */}
      <button
        onClick={onToggleCollapse}
        className="hidden lg:grid place-items-center w-9 h-9 rounded hover:bg-gray-100 text-lg"
        title="Toggle sidebar"
        aria-label="Toggle sidebar"
      >
        ☰
      </button>

      <h1 className="text-lg font-semibold">{title || "Dashboard"}</h1>

      <div className="ml-auto flex items-center gap-2">
        {/* Notification bell */}
        <button
          className="relative w-9 h-9 grid place-items-center rounded hover:bg-gray-100"
          aria-label="Notifications"
        >
          🔔
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* User menu */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 border border-gray-200 rounded-full pl-1 pr-3 py-1 hover:bg-gray-50"
          >
            {/* Avatar — photo if available, initials otherwise */}
            <span className="w-8 h-8 rounded-full bg-primary text-white grid place-items-center text-xs font-bold overflow-hidden ring-1 ring-gray-200">
              {photoUrl && !photoError ? (
                <img
                  src={photoUrl}
                  alt={user?.full_name || "User"}
                  className="w-full h-full object-cover"
                  onError={() => setPhotoError(true)}
                />
              ) : (
                initials
              )}
            </span>
            <span className="hidden sm:flex flex-col leading-tight text-left">
              <strong className="text-[13px]">
                {user?.full_name || "Guest"}
              </strong>
              <small className="text-[11px] text-gray-500 capitalize">
                {user?.role}
              </small>
            </span>
            <span className="text-[10px] text-gray-400">▾</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-30">
              <Link
                to={`/${user?.role}`}
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 text-sm hover:bg-gray-50"
              >
                🏠 My Dashboard
              </Link>
              <Link
                to={`/${user?.role}/change-password`}
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 text-sm hover:bg-gray-50"
              >
                🔒 Change Password
              </Link>
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                ⎋ Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
