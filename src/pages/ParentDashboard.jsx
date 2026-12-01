import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";

export default function ParentDashboard() {
  const { user } = useAuth();

  const cards = [
    {
      title: "My Children",
      description: "View your linked children's information.",
      icon: "👨‍👩‍👧",
      link: "/parent/children",
      color: "bg-blue-100",
    },
    {
      title: "Children's Results",
      description: "View your children's academic performance.",
      icon: "📊",
      link: "/parent/results",
      color: "bg-green-100",
    },
    {
      title: "Attendance",
      description: "Monitor your children's school attendance.",
      icon: "📅",
      link: "/parent/attendance",
      color: "bg-purple-100",
    },
  ];

  return (
    <AppLayout title="Parent Dashboard">
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-green-600 to-teal-700 rounded-2xl p-6 sm:p-8 text-white shadow-sm">
          <p className="text-sm text-green-100 mb-2">
            Welcome to your parent portal
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold">
            Hello, {user?.full_name || "Parent"}!
          </h1>

          <p className="text-sm text-green-100 mt-3">
            Monitor your children's academic progress, attendance and school
            activities.
          </p>

          <div className="text-4xl mt-5">👨‍👩‍👧</div>
        </div>

        {/* Account Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Account Role</p>

                <h2 className="text-2xl font-bold capitalize mt-2 text-gray-800">
                  {user?.role || "Parent"}
                </h2>
              </div>

              <div className="w-14 h-14 rounded-xl bg-blue-100 flex items-center justify-center text-3xl">
                👨‍👩‍👧
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Account Status</p>

                <h2 className="text-xl font-bold text-green-600 mt-2">
                  {user?.status || "Active"}
                </h2>

                <p className="text-xs text-gray-500 mt-1">
                  Your parent account status.
                </p>
              </div>

              <div className="w-14 h-14 rounded-xl bg-green-100 flex items-center justify-center text-3xl">
                ✅
              </div>
            </div>
          </div>
        </div>

        {/* Parent Services */}
        <div>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-800">Parent Services</h2>

            <p className="text-sm text-gray-500 mt-1">
              Access your children's academic information.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {cards.map((card) => (
              <Link
                key={card.title}
                to={card.link}
                className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group"
              >
                <div
                  className={`w-14 h-14 rounded-xl ${card.color} flex items-center justify-center text-3xl mb-5`}
                >
                  {card.icon}
                </div>

                <h3 className="font-bold text-gray-800 text-lg group-hover:text-green-600 transition">
                  {card.title}
                </h3>

                <p className="text-sm text-gray-500 mt-2 leading-6">
                  {card.description}
                </p>

                <p className="text-sm font-semibold text-green-600 mt-5">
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
