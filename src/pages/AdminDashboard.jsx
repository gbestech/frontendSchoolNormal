import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";

export default function AdminDashboard() {
  const { user } = useAuth();

  const cards = [
    {
      title: "Manage Users",
      description: "Create and manage school accounts.",
      icon: "👥",
      link: "/admin/users",
      color: "bg-blue-100",
      iconColor: "text-blue-600",
      number: "01",
    },
    {
      title: "Manage Teachers",
      description: "Manage teachers and their accounts.",
      icon: "👨‍🏫",
      link: "/admin/teachers",
      color: "bg-purple-100",
      iconColor: "text-purple-600",
      number: "02",
    },
    {
      title: "Manage Classes",
      description: "Create and manage school classes.",
      icon: "🏫",
      link: "/admin/classes",
      color: "bg-amber-100",
      iconColor: "text-amber-600",
      number: "03",
    },
    {
      title: "Manage Parents",
      description: "Register parents and link students.",
      icon: "👨‍👩‍👧",
      link: "/admin/parents",
      color: "bg-pink-100",
      iconColor: "text-pink-600",
      number: "04",
    },
    {
      title: "Register Student",
      description: "Register new students into the school.",
      icon: "🎓",
      link: "/register-student",
      color: "bg-green-100",
      iconColor: "text-green-600",
      number: "05",
    },
    {
      title: "Custom Fields",
      description: "Manage additional registration fields.",
      icon: "⚙️",
      link: "/admin/custom-fields",
      color: "bg-indigo-100",
      iconColor: "text-indigo-600",
      number: "06",
    },
  ];

  return (
    <AppLayout title="Admin Dashboard">
      <div className="space-y-7 p-1">
        {/* Welcome Section */}
        <div className="rounded-2xl bg-white px-5 py-4 shadow-sm">
          <p className="text-sm font-medium text-blue-600">
            Welcome back, Administrator
          </p>

          <h1 className="mt-1 text-xl font-bold text-gray-800">
            {user?.full_name || "Administrator"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your school's users, teachers, parents, students and classes.
          </p>
        </div>

        {/* Administration Section */}
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Administration
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Manage and control your school's activities.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
              6 Management Modules
            </span>
          </div>

          {/* Management Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <Link
                key={card.title}
                to={card.link}
                className="group rounded-2xl bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl ${card.color} text-3xl`}
                  >
                    {card.icon}
                  </div>

                  <span className="text-sm font-bold text-gray-300">
                    {card.number}
                  </span>
                </div>

                <div className="mt-6">
                  <h3 className="text-lg font-bold text-gray-800 transition group-hover:text-blue-700">
                    {card.title}
                  </h3>

                  <p className="mt-2 min-h-10 text-sm leading-6 text-gray-500">
                    {card.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <span className={`text-sm font-bold ${card.iconColor}`}>
                    Open Module
                  </span>

                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition group-hover:bg-blue-600 group-hover:text-white">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Unlock Class Results */}
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-3xl">
                🔓
              </div>

              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Unlock Class Results
                </h2>

                <p className="mt-1 text-sm leading-6 text-gray-500">
                  Manage result publication and unlock results for selected
                  classes, academic sessions and terms.
                </p>
              </div>
            </div>

            <Link
              to="/admin/results"
              className="inline-flex items-center justify-center rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              Manage Results →
            </Link>
          </div>
        </div>

        {/* Administration Tip */}
        <div className="rounded-2xl bg-blue-50 p-5">
          <div className="flex items-center gap-3">
            <span className="text-2xl">💡</span>

            <div>
              <h3 className="font-semibold text-gray-800">
                Administration Tip
              </h3>

              <p className="mt-1 text-sm text-gray-600">
                Keep your teachers, parents, students and class records up to
                date for smooth school management.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
