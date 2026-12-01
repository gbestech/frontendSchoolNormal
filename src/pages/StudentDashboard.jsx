import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";

export default function StudentDashboard() {
  const { user } = useAuth();

  const services = [
    {
      title: "My Details",
      description: "View your personal and student information.",
      icon: "👤",
      link: "/student/details",
      color: "from-blue-500 to-blue-600",
    },
    {
      title: "My Results",
      description: "View your examination results and academic performance.",
      icon: "📊",
      link: "/student/results",
      color: "from-purple-500 to-purple-600",
    },
    {
      title: "My Attendance",
      description: "Check your attendance records and history.",
      icon: "📅",
      link: "/student/attendance",
      color: "from-green-500 to-green-600",
    },
    {
      title: "My Timetable",
      description: "View your class timetable and subjects.",
      icon: "🕒",
      link: "/student/timetable",
      color: "from-orange-500 to-orange-600",
    },
  ];

  return (
    <AppLayout title="Student Dashboard">
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-600 p-6 text-white shadow-lg sm:p-8">
          <div className="relative z-10">
            <p className="text-sm font-medium text-blue-100">Student Portal</p>

            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Welcome, {user?.full_name || "Student"}!
            </h1>

            <p className="mt-2 max-w-xl text-sm text-blue-100 sm:text-base">
              Welcome to your student dashboard. You can access your personal
              information, academic results, attendance and timetable from here.
            </p>
          </div>

          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" />
        </div>

        {/* Account Information */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-2xl">
                👤
              </div>

              <div>
                <p className="text-sm text-gray-500">Account Role</p>
                <h3 className="mt-1 font-semibold capitalize text-gray-800">
                  {user?.role || "Student"}
                </h3>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-2xl">
                ✓
              </div>

              <div>
                <p className="text-sm text-gray-500">Account Status</p>
                <h3 className="mt-1 font-semibold text-green-600">Active</h3>
              </div>
            </div>
          </div>
        </div>

        {/* Student Services */}
        <div>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-800">
              Student Services
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Select a service below to continue.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {services.map((service) => (
              <Link
                key={service.title}
                to={service.link}
                className="group rounded-2xl bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${service.color} text-3xl shadow-md`}
                >
                  {service.icon}
                </div>

                <h3 className="mt-5 text-lg font-bold text-gray-800 transition group-hover:text-blue-600">
                  {service.title}
                </h3>

                <p className="mt-2 min-h-[48px] text-sm leading-6 text-gray-500">
                  {service.description}
                </p>

                <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-blue-600">
                  Open Service
                  <span className="transition group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
