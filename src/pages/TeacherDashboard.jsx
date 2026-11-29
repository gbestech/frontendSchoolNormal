import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";

export default function TeacherDashboard() {
  const { user } = useAuth();

  const assignedClasses = Array.isArray(user?.assigned_classes)
    ? user.assigned_classes
    : [];

  const teacherName = user?.full_name || user?.username || "Teacher";

  const quickActions = [
    {
      title: "My Classes",
      description: "View your assigned classes and students.",
      icon: "📚",
      link: "/teacher/classes",
      color: "bg-blue-50",
      iconColor: "bg-blue-600",
    },
    {
      title: "Manage Results",
      description: "Enter and manage students' academic results.",
      icon: "📝",
      link: "/teacher/results",
      color: "bg-purple-50",
      iconColor: "bg-purple-600",
    },
    {
      title: "Attendance",
      description: "Record and monitor student attendance.",
      icon: "📅",
      link: "/teacher/attendance",
      color: "bg-green-50",
      iconColor: "bg-green-600",
    },
    {
      title: "My Profile",
      description: "View your account information.",
      icon: "👤",
      link: "/teacher/profile",
      color: "bg-orange-50",
      iconColor: "bg-orange-600",
    },
  ];

  return (
    <AppLayout title="Teacher Dashboard">
      <div className="space-y-6">
        {/* Compact Welcome Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 px-5 py-5 sm:px-6 sm:py-6 text-white shadow-sm">
          <div className="relative z-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              Teacher Dashboard
            </p>

            <h1 className="text-xl sm:text-2xl font-bold mt-1">
              Welcome back, {teacherName}!
            </h1>

            <p className="text-sm text-blue-100 mt-2 max-w-xl">
              Manage your classes, students and academic activities from one
              place.
            </p>
          </div>

          <div className="absolute right-5 top-1/2 -translate-y-1/2 text-6xl opacity-10">
            🎓
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Assigned Classes</p>
                <h2 className="text-3xl font-bold text-gray-800 mt-2">
                  {assignedClasses.length}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  {assignedClasses.length === 1
                    ? "Class assigned to you"
                    : "Classes assigned to you"}
                </p>
              </div>

              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-2xl">
                📚
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Account Status</p>
                <h2 className="text-2xl font-bold text-green-600 mt-2">
                  Active
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Your teacher account
                </p>
              </div>

              <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center text-2xl">
                ✓
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Your Role</p>
                <h2 className="text-2xl font-bold text-gray-800 mt-2 capitalize">
                  {user?.role || "Teacher"}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  School account role
                </p>
              </div>

              <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-2xl">
                👨‍🏫
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-800">Quick Actions</h2>
            <p className="text-sm text-gray-500 mt-1">
              Quickly access your teaching activities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                to={action.link}
                className={`${action.color} rounded-2xl p-5 hover:shadow-md transition-all duration-200 hover:-translate-y-1`}
              >
                <div
                  className={`w-11 h-11 ${action.iconColor} rounded-xl flex items-center justify-center text-xl text-white mb-3`}
                >
                  {action.icon}
                </div>

                <h3 className="font-bold text-gray-800">{action.title}</h3>

                <p className="text-sm text-gray-600 mt-2">
                  {action.description}
                </p>

                <p className="text-sm font-semibold text-blue-700 mt-3">
                  Open section →
                </p>
              </Link>
            ))}
          </div>
        </div>

        {/* Assigned Classes */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                My Assigned Classes
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Classes assigned to you by the school administrator.
              </p>
            </div>

            <Link
              to="/teacher/classes"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              View all classes →
            </Link>
          </div>

          {assignedClasses.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {assignedClasses.map((item, index) => {
                const name =
                  typeof item === "string"
                    ? item
                    : item?.name || item?.class_name || item?.class || "Class";

                const classId = typeof item === "object" ? item?.id : null;

                return (
                  <div
                    key={classId || index}
                    className="rounded-2xl bg-blue-50 p-5 hover:bg-blue-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 shrink-0 bg-blue-600 text-white rounded-xl flex items-center justify-center text-lg font-bold">
                        {name.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs text-gray-500">ASSIGNED CLASS</p>
                        <h3 className="font-bold text-gray-800 truncate">
                          {name}
                        </h3>
                      </div>
                    </div>

                    {classId && (
                      <p className="text-xs text-gray-500 mt-4">
                        Class ID: {classId}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 bg-gray-50 rounded-2xl">
              <div className="text-4xl mb-3">🏫</div>

              <h3 className="font-semibold text-gray-800">
                No Assigned Classes Yet
              </h3>

              <p className="text-sm text-gray-500 max-w-md mx-auto mt-2">
                You have not been assigned any classes. Please contact your
                school administrator to assign classes to your account.
              </p>
            </div>
          )}
        </div>

        {/* Teacher Information */}
        <div className="bg-indigo-50 rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <div className="text-xl">💡</div>

            <div>
              <h3 className="font-bold text-indigo-900">
                Teacher Dashboard Guide
              </h3>

              <p className="text-sm text-indigo-800 mt-1">
                Your assigned classes determine which students and academic
                records you can manage. Contact your administrator if your class
                assignments need updating.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
