import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { adminApi } from "../api";

const getSchoolAssetUrl = (path) => {
  if (!path || typeof path !== "string") return "";

  const cleanPath = path.trim();

  if (/^https?:\/\//i.test(cleanPath)) return cleanPath;

  return `http://localhost${cleanPath.startsWith("/") ? "" : "/"}${cleanPath}`;
};

const menus = {
  student: [
    {
      title: "Dashboard",
      icon: "🏠",
      items: [{ label: "Overview", to: "/student" }],
    },
    {
      title: "My Information",
      icon: "👨‍🎓",
      items: [
        { label: "Student Details", to: "/student/details" },
        { label: "My Results", to: "/student/results" },
        { label: "My Timetable", to: "/student/timetable" },
        { label: "My Attendance", to: "/student/attendance" },
        { label: "My Fees", to: "/student/fees" },
        { label: "Change Password", to: "/student/change-password" },
      ],
    },
  ],

  parent: [
    {
      title: "Dashboard",
      icon: "🏠",
      items: [{ label: "Overview", to: "/parent" }],
    },
    {
      title: "My Children",
      icon: "👨‍👩‍👧",
      items: [
        { label: "Children", to: "/parent/children" },
        { label: "Link a Student", to: "/parent/link" },
        { label: "Results", to: "/parent/results" },
        { label: "Attendance", to: "/parent/attendance" },
        { label: "Fees", to: "/parent/fees" },
        { label: "Change Password", to: "/parent/change-password" },
      ],
    },
  ],

  teacher: [
    {
      title: "Dashboard",
      icon: "🏠",
      items: [{ label: "Overview", to: "/teacher" }],
    },
    {
      title: "Teaching",
      icon: "📚",
      items: [
        { label: "My Classes", to: "/teacher/classes" },
        { label: "My Subjects", to: "/teacher/subjects" },
        { label: "Students", to: "/teacher/students" },
        { label: "Attendance", to: "/teacher/attendance" },
      ],
    },
    {
      title: "Academics",
      icon: "📝",
      items: [
        { label: "Enter Results", to: "/teacher/results" },
        { label: "My Assessments", to: "/teacher/assessments" },
      ],
    },
    {
      title: "Account",
      icon: "⚙️",
      items: [
        { label: "My Profile", to: "/teacher/profile" },
        { label: "Change Password", to: "/teacher/change-password" },
      ],
    },
  ],

  admin: [
    {
      title: "Dashboard",
      icon: "🏠",
      items: [{ label: "Overview", to: "/admin" }],
    },
    {
      title: "Account",
      icon: "⚙️",
      items: [
        { label: "My Profile", to: "/admin/profile" },
        { label: "Change Password", to: "/admin/change-password" },
      ],
    },
    {
      title: "School Management",
      icon: "🏫",
      items: [
        // { label: "Students", to: "/admin/students" },
        { label: "Register Student", to: "/register-student" },
        { label: "Teachers", to: "/admin/teachers" },
        // { label: "Teacher Profiles", to: "/admin/teacher-profiles" },
        { label: "Parents", to: "/admin/parents" },
        { label: "Register Parent", to: "/register-parent" },
        { label: "Classes", to: "/admin/classes" },
        { label: "Subjects", to: "/admin/subjects" },
        { label: "Assign Teacher Subjects", to: "/admin/teacher-subjects" },
        { label: "Users", to: "/admin/users" },
      ],
    },
    {
      title: "Academic Setup",
      icon: "📚",
      items: [
        { label: "Academic Sessions", to: "/admin/sessions" },
        { label: "Create / Manage Terms", to: "/admin/terms" },
        { label: "Class Subjects", to: "/admin/class-subjects" },
        { label: "Custom Fields", to: "/admin/custom-fields" },
      ],
    },
    {
      title: "Assessments & Results",
      icon: "📝",
      items: [
        { label: "CA Scores & Assessments", to: "/admin/assessments" },
        { label: "Grading System", to: "/admin/grading" },
        { label: "Affective Domain (Behaviour)", to: "/admin/affective" },
        { label: "Psychomotor Assessment", to: "/admin/psychomotor" },
        { label: "Rating Levels", to: "/admin/rating-levels" },
        { label: "Result Settings", to: "/admin/result-settings" },
        { label: "Results", to: "/admin/results" },
      ],
    },
    {
      title: "Attendance",
      icon: "📅",
      items: [
        { label: "Attendance Records", to: "/admin/attendance" },
        { label: "Attendance Settings", to: "/admin/attendance-settings" },
      ],
    },
    {
      title: "Finance",
      icon: "💰",
      items: [
        { label: "Fee Categories", to: "/admin/fee-categories" },
        { label: "Student Fees", to: "/admin/fees" },
        { label: "Payments", to: "/admin/payments" },
      ],
    },
    {
      title: "Administration",
      icon: "⚙️",
      items: [
        { label: "School Settings", to: "/admin/settings" },
        { label: "Notification Settings", to: "/admin/notification-settings" },
        { label: "Permission Management", to: "/admin/permissions" },
        { label: "Change Password", to: "/admin/change-password" },
      ],
    },
  ],
};

export default function Sidebar({
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
}) {
  const { user } = useAuth();
  const location = useLocation();

  const [schoolName, setSchoolName] = useState("School Management System");
  const [schoolLogo, setSchoolLogo] = useState("");
  const [logoError, setLogoError] = useState(false);
  const [openMenus, setOpenMenus] = useState({});
  const [search, setSearch] = useState("");

  const sidebarRef = useRef(null);

  const role = user?.role?.toLowerCase() || "student";
  const userMenus = menus[role] || [];

  // Load school settings for admin sidebar.
  useEffect(() => {
    let mounted = true;

    const loadSchoolSettings = async () => {
      if (role !== "admin") return;

      try {
        const response = await adminApi.getSettings();

        if (!mounted) return;

        const settings = response.data?.settings || response.data || {};

        setSchoolName(settings.school_name || "School Management System");

        setSchoolLogo(getSchoolAssetUrl(settings.logo || ""));
        setLogoError(false);
      } catch (error) {
        console.error("Unable to load school settings:", error);
      }
    };

    loadSchoolSettings();

    return () => {
      mounted = false;
    };
  }, [role]);

  // Close mobile sidebar after navigation.
  useEffect(() => {
    if (mobileOpen && onCloseMobile) {
      onCloseMobile();
    }
  }, [location.pathname]);

  // Automatically open the menu containing the active page.
  useEffect(() => {
    const activeMenu = {};

    userMenus.forEach((menu, index) => {
      const hasActiveItem = menu.items.some(
        (item) =>
          location.pathname === item.to ||
          (item.to !== "/" && location.pathname.startsWith(`${item.to}/`)),
      );

      if (hasActiveItem) {
        activeMenu[index] = true;
      }
    });

    setOpenMenus((previous) => ({
      ...previous,
      ...activeMenu,
    }));
  }, [location.pathname, role]);

  const toggleMenu = (index) => {
    setOpenMenus((previous) => ({
      ...previous,
      [index]: !previous[index],
    }));
  };

  // Filter menu sections and links.
  const filteredMenus = userMenus
    .map((menu) => {
      const term = search.trim().toLowerCase();

      if (!term) return menu;

      const matchingItems = menu.items.filter((item) =>
        item.label.toLowerCase().includes(term),
      );

      if (menu.title.toLowerCase().includes(term) || matchingItems.length > 0) {
        return {
          ...menu,
          items: matchingItems.length > 0 ? matchingItems : menu.items,
        };
      }

      return null;
    })
    .filter(Boolean);

  const isActive = (path) => {
    return (
      location.pathname === path ||
      (path !== "/" && location.pathname.startsWith(`${path}/`))
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        ref={sidebarRef}
        className={`
          fixed left-0 top-0 z-50 flex h-screen flex-col
          bg-slate-900 text-white shadow-xl
          transition-all duration-300
          ${collapsed ? "w-[76px]" : "w-[270px]"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* School Header */}
        <div className="flex h-20 shrink-0 items-center gap-3 px-5">
          {schoolLogo && !logoError ? (
            <img
              src={schoolLogo}
              alt="School Logo"
              onError={() => setLogoError(true)}
              className="h-10 w-10 rounded-lg bg-white object-contain p-1"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xl font-bold">
              S
            </div>
          )}

          {!collapsed && (
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold">{schoolName}</h2>
              <p className="text-xs text-slate-400">School Portal</p>
            </div>
          )}
        </div>

        {/* Search */}
        {!collapsed && (
          <div className="shrink-0 px-4 pb-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search menu..."
              className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-400 focus:bg-slate-700"
            />
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-2 overflow-y-auto px-3 pb-5">
          {filteredMenus.map((menu) => {
            const originalIndex = userMenus.findIndex(
              (item) => item.title === menu.title,
            );

            const expanded =
              Boolean(openMenus[originalIndex]) || Boolean(search);

            const hasActiveItem = menu.items.some((item) => isActive(item.to));

            return (
              <div key={menu.title}>
                {/* Menu heading */}
                <button
                  type="button"
                  onClick={() => {
                    if (collapsed) return;
                    toggleMenu(originalIndex);
                  }}
                  title={collapsed ? menu.title : ""}
                  className={`
                    flex w-full items-center justify-between
                    rounded-lg px-3 py-3 text-left transition
                    ${
                      hasActiveItem
                        ? "bg-slate-800 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }
                  `}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="text-lg">{menu.icon}</span>

                    {!collapsed && (
                      <span className="truncate text-sm font-semibold">
                        {menu.title}
                      </span>
                    )}
                  </span>

                  {!collapsed && (
                    <span className="text-xs text-slate-400">
                      {expanded ? "▼" : "▶"}
                    </span>
                  )}
                </button>

                {/* Expanded menu links */}
                {!collapsed && expanded && (
                  <div className="ml-5 mt-1 space-y-1">
                    {menu.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onCloseMobile}
                        className={`
                          flex items-center gap-3 rounded-lg
                          px-3 py-2.5 text-sm transition
                          ${
                            isActive(item.to)
                              ? "bg-blue-600 text-white"
                              : "text-slate-400 hover:bg-slate-800 hover:text-white"
                          }
                        `}
                      >
                        <span className="text-xs">●</span>
                        <span>{item.label}</span>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Collapsed menu links */}
                {collapsed && (
                  <div className="mt-1 space-y-1">
                    {menu.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        title={item.label}
                        onClick={onCloseMobile}
                        className={`
                          flex justify-center rounded-lg px-3 py-3
                          transition
                          ${
                            isActive(item.to)
                              ? "bg-blue-600 text-white"
                              : "text-slate-400 hover:bg-slate-800 hover:text-white"
                          }
                        `}
                      >
                        <span className="text-xs">●</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {filteredMenus.length === 0 && !collapsed && (
            <p className="px-3 py-4 text-center text-sm text-slate-400">
              No menu items found.
            </p>
          )}
        </nav>

        {/* Footer */}
        <div className="shrink-0 p-4">
          {!collapsed && (
            <div className="rounded-lg bg-slate-800 p-3">
              <p className="truncate text-sm font-semibold">
                {user?.full_name || user?.name || "User"}
              </p>

              <p className="mt-1 text-xs capitalize text-slate-400">
                {role} Account
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
