import { useAuth } from "../context/AuthContext";
import AppLayout from "../layouts/AppLayout";

export default function StaffDashboard() {
  const { user } = useAuth();

  const fullName = user?.full_name || user?.username || "Staff Member";

  const role = String(user?.role || "Staff")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Welcome, {fullName}
          </h1>

          <p className="mt-2 text-gray-500">Welcome to your staff dashboard.</p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-xl text-indigo-600">
              <span>👤</span>
            </div>

            <p className="text-sm text-gray-500">Staff Name</p>

            <h2 className="mt-1 text-lg font-semibold text-gray-800">
              {fullName}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-xl text-green-600">
              <span>💼</span>
            </div>

            <p className="text-sm text-gray-500">Your Role</p>

            <h2 className="mt-1 text-lg font-semibold text-gray-800">{role}</h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-xl text-blue-600">
              <span>✓</span>
            </div>

            <p className="text-sm text-gray-500">Account Status</p>

            <h2 className="mt-1 text-lg font-semibold text-green-600">
              Active
            </h2>
          </div>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800">
            Staff Information
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            You are logged in successfully. Your available activities will
            depend on the responsibilities assigned to your role.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
