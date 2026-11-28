import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000).toISOString().split("T")[0];
};

const statuses = ["Present", "Absent", "Late", "Excused"];

const statusStyles = {
  Present: "bg-green-100 text-green-700",
  Absent: "bg-red-100 text-red-700",
  Late: "bg-amber-100 text-amber-700",
  Excused: "bg-blue-100 text-blue-700",
};

export default function TeacherAttendance() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(today());
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // =====================================
  // LOAD ASSIGNED CLASSES
  // =====================================
  const loadClasses = useCallback(async () => {
    setLoadingClasses(true);
    setError("");

    try {
      const response = await api.get("/teacher_attendance.php", {
        params: { action: "classes" },
      });

      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Unable to load assigned classes.");
      }

      const assignedClasses = data.classes || [];

      setClasses(assignedClasses);

      if (assignedClasses.length > 0) {
        setClassId((current) => current || String(assignedClasses[0].id));
      } else {
        setClassId("");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your assigned classes.",
      );
    } finally {
      setLoadingClasses(false);
    }
  }, []);

  // =====================================
  // LOAD STUDENTS AND ATTENDANCE
  // =====================================
  const loadStudents = useCallback(async () => {
    if (!classId || !date) {
      setStudents([]);
      return;
    }

    setLoadingStudents(true);
    setError("");
    setMessage("");

    try {
      const response = await api.get("/teacher_attendance.php", {
        params: {
          action: "students",
          class_id: classId,
          date,
        },
      });

      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Unable to load students.");
      }

      setStudents(
        (data.students || []).map((student) => ({
          ...student,
          attendance_status: student.attendance_status || "Present",
          remarks: student.remarks || "",
        })),
      );
    } catch (err) {
      setStudents([]);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load students.",
      );
    } finally {
      setLoadingStudents(false);
    }
  }, [classId, date]);

  // =====================================
  // INITIAL LOAD
  // =====================================
  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    if (classId && date) {
      loadStudents();
    } else {
      setStudents([]);
    }
  }, [classId, date, loadStudents]);

  // =====================================
  // UPDATE STUDENT
  // =====================================
  const updateStudent = (studentId, field, value) => {
    setStudents((current) =>
      current.map((student) =>
        Number(student.student_id) === Number(studentId)
          ? { ...student, [field]: value }
          : student,
      ),
    );
  };

  // =====================================
  // MARK ALL STUDENTS
  // =====================================
  const markAll = (status) => {
    setStudents((current) =>
      current.map((student) => ({
        ...student,
        attendance_status: status,
      })),
    );
  };

  // =====================================
  // ATTENDANCE SUMMARY
  // =====================================
  const summary = useMemo(() => {
    return {
      total: students.length,

      present: students.filter(
        (student) => student.attendance_status === "Present",
      ).length,

      absent: students.filter(
        (student) => student.attendance_status === "Absent",
      ).length,

      late: students.filter((student) => student.attendance_status === "Late")
        .length,

      excused: students.filter(
        (student) => student.attendance_status === "Excused",
      ).length,
    };
  }, [students]);

  // =====================================
  // SEARCH STUDENTS
  // =====================================
  const filteredStudents = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return students;

    return students.filter((student) => {
      return (
        student.student_name?.toLowerCase().includes(keyword) ||
        student.admission_no?.toLowerCase().includes(keyword)
      );
    });
  }, [students, search]);

  // =====================================
  // SAVE ATTENDANCE
  // =====================================
  const saveAttendance = async () => {
    if (!classId) {
      setError("Please select a class.");
      return;
    }

    if (students.length === 0) {
      setError("There are no students to save attendance for.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post("/teacher_attendance.php?action=save", {
        class_id: Number(classId),
        date,

        records: students.map((student) => ({
          student_id: Number(student.student_id),
          status: student.attendance_status,
          remarks: student.remarks || "",
        })),
      });

      if (!response.data.success) {
        throw new Error(response.data.message || "Unable to save attendance.");
      }

      setMessage(
        `${response.data.saved_count} attendance record(s) saved successfully.`,
      );

      await loadStudents();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save attendance.",
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedClass = classes.find(
    (item) => String(item.id) === String(classId),
  );

  // =====================================
  // PAGE
  // =====================================
  return (
    <AppLayout>
      <div className="space-y-6 p-4 sm:p-6">
        {/* HEADER */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Take Attendance
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Record and manage attendance for your assigned classes.
            </p>
          </div>

          <button
            type="button"
            onClick={loadStudents}
            disabled={!classId || loadingStudents}
            className="rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
          >
            {loadingStudents ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* FILTERS */}
        <div className="grid grid-cols-1 gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Select Class
            </label>

            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              disabled={loadingClasses || classes.length === 0}
              className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a class</option>

              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {item.level ? ` - ${item.level}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Attendance Date
            </label>

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUCCESS MESSAGE */}
        {message && (
          <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {/* LOADING CLASSES */}
        {loadingClasses && (
          <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">
            Loading your assigned classes...
          </div>
        )}

        {/* NO ASSIGNED CLASSES */}
        {!loadingClasses && classes.length === 0 && (
          <div className="rounded-2xl bg-amber-50 p-6 text-center">
            <h3 className="font-semibold text-amber-800">
              No assigned classes
            </h3>

            <p className="mt-2 text-sm text-amber-700">
              Your account has not been assigned to any class. Please contact
              the school administrator.
            </p>
          </div>
        )}

        {/* ATTENDANCE CONTENT */}
        {classId && classes.length > 0 && (
          <>
            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                {
                  label: "Total Students",
                  value: summary.total,
                  color: "text-gray-800",
                  bg: "bg-white",
                },
                {
                  label: "Present",
                  value: summary.present,
                  color: "text-green-700",
                  bg: "bg-green-50",
                },
                {
                  label: "Absent",
                  value: summary.absent,
                  color: "text-red-700",
                  bg: "bg-red-50",
                },
                {
                  label: "Late",
                  value: summary.late,
                  color: "text-amber-700",
                  bg: "bg-amber-50",
                },
                {
                  label: "Excused",
                  value: summary.excused,
                  color: "text-blue-700",
                  bg: "bg-blue-50",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`${item.bg} rounded-2xl p-4 shadow-sm`}
                >
                  <p className="text-xs font-medium text-gray-500">
                    {item.label}
                  </p>

                  <p className={`mt-2 text-2xl font-bold ${item.color}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* ATTENDANCE TABLE */}
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="space-y-4 p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">
                      Class Attendance
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {selectedClass?.name || "Selected class"} · {date}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => markAll("Present")}
                      disabled={students.length === 0}
                      className="rounded-lg bg-green-100 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-200"
                    >
                      Mark All Present
                    </button>

                    <button
                      type="button"
                      onClick={() => markAll("Absent")}
                      disabled={students.length === 0}
                      className="rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-200"
                    >
                      Mark All Absent
                    </button>
                  </div>
                </div>

                {/* SEARCH */}
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student name or admission number..."
                  className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* STUDENTS */}
              {loadingStudents ? (
                <div className="p-10 text-center text-gray-500">
                  Loading students...
                </div>
              ) : students.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-semibold text-gray-700">
                    No students found
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    There are no students registered in this class.
                  </p>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  No students match your search.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-4">S/N</th>
                        <th className="px-5 py-4">Student</th>
                        <th className="px-5 py-4">Admission No.</th>
                        <th className="px-5 py-4">Attendance Status</th>
                        <th className="px-5 py-4">Remarks</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredStudents.map((student, index) => (
                        <tr
                          key={student.student_id}
                          className="hover:bg-gray-50"
                        >
                          <td className="px-5 py-4 text-gray-500">
                            {index + 1}
                          </td>

                          <td className="px-5 py-4 font-semibold text-gray-800">
                            {student.student_name}
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {student.admission_no || "N/A"}
                          </td>

                          <td className="px-5 py-4">
                            <select
                              value={student.attendance_status}
                              onChange={(e) =>
                                updateStudent(
                                  student.student_id,
                                  "attendance_status",
                                  e.target.value,
                                )
                              }
                              className={`rounded-lg px-3 py-2 text-xs font-semibold outline-none ${
                                statusStyles[student.attendance_status] ||
                                "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {statuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="px-5 py-4">
                            <input
                              type="text"
                              value={student.remarks}
                              onChange={(e) =>
                                updateStudent(
                                  student.student_id,
                                  "remarks",
                                  e.target.value,
                                )
                              }
                              placeholder="Optional remark"
                              className="w-full min-w-[140px] rounded-lg bg-gray-50 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* SAVE ATTENDANCE */}
              <div className="flex flex-col gap-3 bg-gray-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-gray-500">
                  {students.length} student(s) loaded · {summary.present}{" "}
                  present · {summary.absent} absent
                </p>

                <button
                  type="button"
                  onClick={saveAttendance}
                  disabled={saving || loadingStudents || students.length === 0}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving Attendance..." : "Save Attendance"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
