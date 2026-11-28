import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";

export default function TeacherDashboard() {
  const { user } = useAuth();

  const assignedClasses = Array.isArray(user?.assigned_classes)
    ? user.assigned_classes
    : [];

  return (
    <AppLayout title="Teacher Dashboard">
      <div className="space-y-6">
        {/* Welcome */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <p className="text-sm text-gray-500 mb-2">Welcome</p>

          <h1 className="text-2xl font-bold text-gray-800">
            {user?.full_name || "Teacher"}
          </h1>

          <p className="text-sm text-gray-500 mt-2">
            Welcome to your teacher dashboard.
          </p>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <p className="text-sm text-gray-500">Account Role</p>

            <h2 className="text-2xl font-bold capitalize mt-2 text-gray-800">
              {user?.role || "Teacher"}
            </h2>

            <div className="text-3xl mt-3">👨‍🏫</div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-6">
            <p className="text-sm text-gray-500">Assigned Classes</p>

            <h2 className="text-3xl font-bold text-blue-600 mt-2">
              {assignedClasses.length}
            </h2>

            <p className="text-xs text-gray-500 mt-1">
              {assignedClasses.length === 1
                ? "Class assigned"
                : "Classes assigned"}
            </p>

            <div className="text-3xl mt-3">📚</div>
          </div>
        </div>

        {/* Assigned Classes */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-800">
            My Assigned Classes
          </h2>

          <p className="text-sm text-gray-500 mt-1 mb-6">
            View the classes assigned to you by the administrator.
          </p>

          {assignedClasses.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {assignedClasses.map((item, index) => {
                const name =
                  typeof item === "string"
                    ? item
                    : item?.name || item?.class_name || item?.class || "Class";

                return (
                  <div
                    key={item?.id || index}
                    className="bg-blue-50 rounded-2xl p-5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center text-xl font-bold">
                        {name.charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Assigned Class</p>

                        <h3 className="font-bold text-gray-800">{name}</h3>
                      </div>
                    </div>

                    {item?.id && (
                      <p className="text-xs text-gray-500 mt-4">
                        Class ID: {item.id}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="text-4xl mb-3">🏫</div>

              <h3 className="font-semibold text-gray-700">
                No Assigned Classes
              </h3>

              <p className="text-sm text-gray-500 mt-2">
                No class has been assigned to you yet. Please contact your
                school administrator.
              </p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
