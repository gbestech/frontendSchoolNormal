import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";

export default function StudentDashboard() {
  const { user } = useAuth();

  const cards = [
    {
      title: "My Details",
      description: "View your student information.",
      icon: "👤",
      link: "/student/details",
    },
    {
      title: "My Results",
      description: "View your academic performance.",
      icon: "📊",
      link: "/student/results",
    },
    {
      title: "Timetable",
      description: "View your class timetable.",
      icon: "📅",
      link: "/student/timetable",
    },
    {
      title: "Attendance",
      description: "Check your attendance records.",
      icon: "📚",
      link: "/student/attendance",
    },
  ];

  return (
    <AppLayout title="Student Dashboard">
      <div className="space-y-6">
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <p className="text-sm text-gray-500 mb-2">Welcome, Student</p>
          <h1 className="text-2xl font-bold text-gray-800">
            {user?.full_name || "Student"}
          </h1>
          <p className="text-sm text-gray-500 mt-2">
            Welcome to your student portal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <p className="text-sm text-gray-500">Account Role</p>
            <h2 className="text-2xl font-bold capitalize mt-2">
              {user?.role || "Student"}
            </h2>
            <div className="text-3xl mt-3">🎓</div>
          </div>

          <div className="bg-white rounded-xl border shadow-sm p-6">
            <p className="text-sm text-gray-500">Account Status</p>
            <h2 className="text-lg font-bold text-green-600 mt-2">Active</h2>
            <p className="text-xs text-gray-500 mt-1">
              You are logged in successfully.
            </p>
            <div className="text-3xl mt-3">✅</div>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-800 mb-4">
            Student Services
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card) => (
              <Link
                key={card.title}
                to={card.link}
                className="bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition"
              >
                <div className="text-3xl mb-4">{card.icon}</div>
                <h3 className="font-bold text-gray-800">{card.title}</h3>
                <p className="text-sm text-gray-500 mt-2">{card.description}</p>
                <p className="text-sm font-semibold text-blue-600 mt-4">
                  Open →
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
