import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

export default function TeacherSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSubjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teacher_subjects.php");

      if (response.data.success === false) {
        throw new Error(
          response.data.details ||
            response.data.message ||
            "Unable to load your assigned subjects.",
        );
      }

      setSubjects(response.data.subjects || []);
    } catch (err) {
      console.error("Teacher subjects error:", err);

      let message = "Unable to load assigned subjects.";

      if (err.response) {
        message =
          err.response.data?.details ||
          err.response.data?.message ||
          `Server error: ${err.response.status}`;
      } else if (err.request) {
        message =
          "Cannot connect to the PHP server. Check XAMPP and your API settings.";
      } else {
        message = err.message || message;
      }

      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const filteredSubjects = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return subjects;

    return subjects.filter((item) => {
      return (
        (item.subject_name || "").toLowerCase().includes(term) ||
        (item.class_name || "").toLowerCase().includes(term) ||
        (item.class_level || "").toLowerCase().includes(term)
      );
    });
  }, [subjects, search]);

  const totalClasses = useMemo(() => {
    return new Set(subjects.map((item) => item.class_id)).size;
  }, [subjects]);

  const totalUniqueSubjects = useMemo(() => {
    return new Set(subjects.map((item) => item.subject_id)).size;
  }, [subjects]);

  return (
    <AppLayout title="My Subjects">
      <div className="space-y-6 p-4 md:p-6">
        {/* Page heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Subjects</h1>

            <p className="mt-1 text-sm text-gray-500">
              View the subjects and classes assigned to you.
            </p>
          </div>

          <button
            type="button"
            onClick={loadSubjects}
            disabled={loading}
            className="rounded-xl bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">Unable to load subjects</p>
            <p className="mt-1 break-words">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-gray-500">Loading your assigned subjects...</p>
          </div>
        ) : (
          <>
            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-gray-500">
                  Subject Assignments
                </p>

                <h2 className="mt-2 text-3xl font-bold text-blue-600">
                  {subjects.length}
                </h2>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-gray-500">
                  Unique Subjects
                </p>

                <h2 className="mt-2 text-3xl font-bold text-green-600">
                  {totalUniqueSubjects}
                </h2>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-gray-500">
                  Assigned Classes
                </p>

                <h2 className="mt-2 text-3xl font-bold text-purple-600">
                  {totalClasses}
                </h2>
              </div>
            </div>

            {/* Search */}
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Search Subjects
              </label>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by subject or class..."
                className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm outline-none transition focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* No assignments */}
            {!error && subjects.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <div className="mb-3 text-4xl">📚</div>

                <h2 className="font-semibold text-gray-800">
                  No subjects assigned yet
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Please contact your administrator to assign subjects to you.
                </p>
              </div>
            )}

            {/* Subject cards */}
            {subjects.length > 0 && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-800">
                    Assigned Subjects
                  </h2>

                  <span className="text-sm text-gray-500">
                    {filteredSubjects.length} found
                  </span>
                </div>

                {filteredSubjects.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredSubjects.map((item) => (
                      <div
                        key={item.assignment_id}
                        className="rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                      >
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-2xl">
                          📘
                        </div>

                        <h3 className="text-lg font-bold text-gray-800">
                          {item.subject_name}
                        </h3>

                        {item.subject_description && (
                          <p className="mt-2 text-sm text-gray-500">
                            {item.subject_description}
                          </p>
                        )}

                        <div className="mt-5 rounded-xl bg-gray-50 p-4">
                          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Assigned Class
                          </p>

                          <p className="mt-1 font-semibold text-gray-800">
                            {item.class_name}
                          </p>

                          {item.class_level && (
                            <p className="mt-1 text-xs text-gray-500">
                              {item.class_level}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                    <p className="text-gray-500">No matching subject found.</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
