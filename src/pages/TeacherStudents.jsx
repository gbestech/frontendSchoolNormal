import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

export default function TeacherStudents() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teacher_classes.php");
      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Unable to load students.");
      }

      const assignedClasses = Array.isArray(data.classes) ? data.classes : [];

      setClasses(assignedClasses);

      const allStudents = assignedClasses.flatMap((classItem) => {
        const classStudents = Array.isArray(classItem.students)
          ? classItem.students
          : [];

        return classStudents.map((student) => ({
          ...student,
          class_id: String(classItem.id),
          class_name: classItem.name || "Unnamed Class",
          class_level: classItem.level || "",
        }));
      });

      // Avoid duplicate students if the API returns a student
      // under more than one assigned class.
      const uniqueStudents = Array.from(
        new Map(
          allStudents.map((student) => [
            `${student.id}-${student.class_id}`,
            student,
          ]),
        ).values(),
      );

      setStudents(uniqueStudents);
    } catch (err) {
      console.error("Teacher students error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load students.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const filteredStudents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesClass =
        selectedClass === "all" || String(student.class_id) === selectedClass;

      const matchesSearch =
        !keyword ||
        String(student.full_name || student.name || "")
          .toLowerCase()
          .includes(keyword) ||
        String(student.admission_no || "")
          .toLowerCase()
          .includes(keyword) ||
        String(student.class_name || "")
          .toLowerCase()
          .includes(keyword);

      return matchesClass && matchesSearch;
    });
  }, [students, search, selectedClass]);

  const classCount = classes.length;

  return (
    <AppLayout title="My Students">
      <div className="space-y-6">
        {/* PAGE HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Students</h1>
            <p className="text-sm text-gray-500 mt-1">
              View students in your assigned classes.
            </p>
          </div>

          <button
            onClick={loadStudents}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <p className="text-sm text-gray-500">Total Students</p>

            <h2 className="text-3xl font-bold text-gray-800 mt-2">
              {students.length}
            </h2>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-5">
            <p className="text-sm text-gray-500">Assigned Classes</p>

            <h2 className="text-3xl font-bold text-gray-800 mt-2">
              {classCount}
            </h2>
          </div>
        </div>

        {/* STUDENT LIST */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Student Directory
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                {filteredStudents.length} student(s) found
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students..."
                className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-gray-100 outline-none focus:ring-2 focus:ring-blue-400"
              />

              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-4 py-2.5 rounded-xl bg-gray-100 outline-none focus:ring-2 focus:ring-blue-400"
              >
                <option value="all">All Classes</option>

                {classes.map((classItem) => (
                  <option key={classItem.id} value={String(classItem.id)}>
                    {classItem.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 rounded-xl p-4 mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-gray-500">
              Loading students...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-4xl mb-3">👨‍🎓</div>

              <h3 className="font-semibold text-gray-700">No students found</h3>

              <p className="text-sm text-gray-500 mt-1">
                Students in your assigned classes will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3">S/N</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Admission Number</th>
                    <th className="px-4 py-3">Class</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student, index) => (
                    <tr
                      key={`${student.id}-${student.class_id}`}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-4 text-gray-500">{index + 1}</td>

                      <td className="px-4 py-4 font-semibold text-gray-800">
                        {student.full_name || student.name || "Unnamed Student"}
                      </td>

                      <td className="px-4 py-4 text-gray-600">
                        {student.admission_no || "N/A"}
                      </td>

                      <td className="px-4 py-4">
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                          {student.class_name}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
