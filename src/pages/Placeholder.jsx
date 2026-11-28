import { useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

export default function Placeholder() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadClasses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teacher_classes.php");

      if (response.data.success === false) {
        throw new Error(
          response.data.details ||
            response.data.error ||
            "Unable to load assigned classes.",
        );
      }

      const loadedClasses = response.data.classes || [];

      setClasses(loadedClasses);

      if (loadedClasses.length > 0) {
        setSelectedClass((current) => {
          const stillExists = loadedClasses.find((item) => item.id === current);

          return stillExists ? current : loadedClasses[0].id;
        });
      } else {
        setSelectedClass(null);
      }
    } catch (err) {
      console.error("Teacher classes error:", err);

      let message = "Unable to load your assigned classes.";

      if (err.response) {
        message =
          err.response.data?.details ||
          err.response.data?.error ||
          `Server error: ${err.response.status}`;
      } else if (err.request) {
        message =
          "Cannot connect to the PHP server. Check XAMPP, API URL and CORS settings.";
      } else {
        message = err.message || message;
      }

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const activeClass = useMemo(
    () => classes.find((item) => item.id === selectedClass) || null,
    [classes, selectedClass],
  );

  const filteredStudents = useMemo(() => {
    if (!activeClass) return [];

    const term = search.trim().toLowerCase();

    if (!term) return activeClass.students || [];

    return (activeClass.students || []).filter((student) => {
      return (
        (student.full_name || "").toLowerCase().includes(term) ||
        (student.admission_no || "").toLowerCase().includes(term)
      );
    });
  }, [activeClass, search]);

  const totalStudents = classes.reduce(
    (total, item) => total + (item.students?.length || 0),
    0,
  );

  return (
    <AppLayout>
      <div className="space-y-6 p-4 md:p-6">
        {/* Page heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Classes</h1>

            <p className="mt-1 text-sm text-gray-500">
              View your assigned classes and their students.
            </p>
          </div>

          <button
            onClick={loadClasses}
            disabled={loading}
            className="rounded-xl bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">Unable to load classes</p>
            <p className="mt-1 break-words">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-gray-500">Loading your assigned classes...</p>
          </div>
        ) : (
          <>
            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-gray-500">
                  Assigned Classes
                </p>

                <h2 className="mt-2 text-3xl font-bold text-blue-600">
                  {classes.length}
                </h2>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-gray-500">
                  Total Students
                </p>

                <h2 className="mt-2 text-3xl font-bold text-green-600">
                  {totalStudents}
                </h2>
              </div>
            </div>

            {/* No classes */}
            {!error && classes.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <div className="mb-3 text-4xl">🏫</div>

                <h2 className="font-semibold text-gray-800">
                  No class assigned yet
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Please contact your administrator to assign a class to you.
                </p>
              </div>
            )}

            {classes.length > 0 && (
              <>
                {/* Assigned classes */}
                <div>
                  <h2 className="mb-4 text-lg font-bold text-gray-800">
                    Your Assigned Classes
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {classes.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSelectedClass(item.id);
                          setSearch("");
                        }}
                        className={`rounded-2xl p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                          selectedClass === item.id
                            ? "bg-blue-50 shadow-md ring-2 ring-blue-500"
                            : "bg-white hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-bold text-gray-800">
                            {item.name}
                          </h3>

                          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                            {item.students?.length || 0}
                          </span>
                        </div>

                        <p className="mt-3 text-sm text-gray-500">
                          Students in this class
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected class students */}
                {activeClass && (
                  <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                    <div className="flex flex-col gap-4 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-lg font-bold text-gray-800">
                          {activeClass.name}
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                          {activeClass.students?.length || 0} students
                        </p>
                      </div>

                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search student..."
                        className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm outline-none transition focus:bg-blue-50 focus:ring-2 focus:ring-blue-500 sm:w-64"
                      />
                    </div>

                    {/* Students table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-600">
                          <tr>
                            <th className="px-5 py-4 font-semibold">S/N</th>
                            <th className="px-5 py-4 font-semibold">
                              Student Name
                            </th>
                            <th className="px-5 py-4 font-semibold">
                              Admission Number
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredStudents.length > 0 ? (
                            filteredStudents.map((student, index) => (
                              <tr
                                key={student.id}
                                className="transition hover:bg-gray-50"
                              >
                                <td className="px-5 py-4 text-gray-500">
                                  {index + 1}
                                </td>

                                <td className="px-5 py-4 font-medium text-gray-800">
                                  {student.full_name}
                                </td>

                                <td className="px-5 py-4 text-gray-600">
                                  {student.admission_no || "—"}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td
                                colSpan="3"
                                className="px-5 py-10 text-center text-gray-500"
                              >
                                {search
                                  ? "No matching student found."
                                  : "No students have been registered in this class yet."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
