import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api, adminApi } from "../api";

const emptyFilters = {
  date: new Date().toLocaleDateString("en-CA"),
  class_id: "",
  status: "",
  search: "",
};

export default function AdminAttendance() {
  const [records, setRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);

  const [loading, setLoading] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // =====================================
  // LOAD CLASSES
  // =====================================
  const loadClasses = useCallback(async () => {
    setLoadingClasses(true);

    try {
      const response = await adminApi.classes();

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.classes || [];

      setClasses(data);
    } catch (err) {
      console.error("Classes loading error:", err);

      setError(err.response?.data?.error || "Unable to load school classes.");
    } finally {
      setLoadingClasses(false);
    }
  }, []);

  // =====================================
  // LOAD ATTENDANCE RECORDS
  // =====================================
  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin_attendance.php", {
        params: {
          date: filters.date,
          class_id: filters.class_id,
          status: filters.status,
          search: filters.search.trim(),
        },
      });

      const data = response.data;

      if (!data?.success) {
        throw new Error(data?.message || "Unable to load attendance records.");
      }

      const rows = data.records ?? data.attendance ?? data.data ?? [];

      setRecords(Array.isArray(rows) ? rows : []);
    } catch (err) {
      console.error("Attendance loading error:", err);

      setRecords([]);

      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to load attendance records.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  // =====================================
  // INITIAL LOAD
  // =====================================
  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // =====================================
  // UPDATE FILTER
  // =====================================
  const updateFilter = (name, value) => {
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // =====================================
  // ATTENDANCE SUMMARY
  // =====================================
  const counts = useMemo(() => {
    const result = {
      total: records.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    records.forEach((record) => {
      const status = String(record.status || "").toLowerCase();

      if (status === "present") result.present += 1;
      if (status === "absent") result.absent += 1;
      if (status === "late") result.late += 1;

      if (status === "excused" || status === "permission") {
        result.excused += 1;
      }
    });

    return result;
  }, [records]);

  // =====================================
  // STATUS STYLE
  // =====================================
  const statusStyle = (status) => {
    const value = String(status || "").toLowerCase();

    if (value === "present") {
      return "bg-green-100 text-green-700";
    }

    if (value === "absent") {
      return "bg-red-100 text-red-700";
    }

    if (value === "late") {
      return "bg-amber-100 text-amber-700";
    }

    if (value === "excused" || value === "permission") {
      return "bg-blue-100 text-blue-700";
    }

    return "bg-gray-100 text-gray-600";
  };

  // =====================================
  // STUDENT NAME
  // =====================================
  const getStudentName = (record) =>
    record.student_name ||
    record.full_name ||
    record.name ||
    [record.first_name, record.last_name].filter(Boolean).join(" ") ||
    "Unknown student";

  // =====================================
  // CLASS NAME
  // =====================================
  const getClassName = (record) =>
    record.class_name || record.class || record.classroom || "—";

  // =====================================
  // REFRESH
  // =====================================
  const handleRefresh = async () => {
    setRefreshing(true);

    await Promise.all([loadClasses(), loadAttendance()]);
  };

  // =====================================
  // SELECTED CLASS
  // =====================================
  const selectedClass = classes.find(
    (item) => String(item.id) === String(filters.class_id),
  );

  // =====================================
  // PAGE
  // =====================================
  return (
    <AppLayout title="Attendance Records">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Attendance Records
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              View and monitor attendance submitted by class teachers.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh Records"}
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUMMARY */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            {
              label: "Total Records",
              value: counts.total,
              style: "bg-indigo-50 text-indigo-700",
            },
            {
              label: "Present",
              value: counts.present,
              style: "bg-green-50 text-green-700",
            },
            {
              label: "Absent",
              value: counts.absent,
              style: "bg-red-50 text-red-700",
            },
            {
              label: "Late",
              value: counts.late,
              style: "bg-amber-50 text-amber-700",
            },
            {
              label: "Excused",
              value: counts.excused,
              style: "bg-blue-50 text-blue-700",
            },
          ].map((item) => (
            <div key={item.label} className={`rounded-2xl p-4 ${item.style}`}>
              <p className="text-sm font-medium opacity-80">{item.label}</p>

              <p className="mt-2 text-3xl font-bold">{item.value}</p>
            </div>
          ))}
        </div>

        {/* FILTERS */}
        <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-gray-800">
              Filter Attendance
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Select a class, date or attendance status.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {/* DATE */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Attendance Date
              </label>

              <input
                type="date"
                value={filters.date}
                onChange={(e) => updateFilter("date", e.target.value)}
                className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* CLASS DROPDOWN */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Select Class
              </label>

              <select
                value={filters.class_id}
                onChange={(e) => updateFilter("class_id", e.target.value)}
                disabled={loadingClasses}
                className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">
                  {loadingClasses ? "Loading classes..." : "All Classes"}
                </option>

                {classes.map((classItem) => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name}
                    {classItem.level ? ` (${classItem.level})` : ""}
                  </option>
                ))}
              </select>

              {!loadingClasses && classes.length === 0 && (
                <p className="mt-1 text-xs text-red-500">No classes found.</p>
              )}
            </div>

            {/* STATUS */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Attendance Status
              </label>

              <select
                value={filters.status}
                onChange={(e) => updateFilter("status", e.target.value)}
                className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All statuses</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Late">Late</option>
                <option value="Excused">Excused</option>
              </select>
            </div>

            {/* SEARCH */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Search Student
              </label>

              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                placeholder="Name or admission number"
                className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </section>

        {/* ATTENDANCE TABLE */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Student Attendance
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {records.length} attendance record(s) returned
              </p>
            </div>

            <span className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-medium text-gray-600">
              {selectedClass ? selectedClass.name : "All Classes"} ·{" "}
              {filters.date || "All dates"}
            </span>
          </div>

          {/* LOADING */}
          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading attendance records...
            </div>
          ) : records.length === 0 ? (
            /* EMPTY STATE */
            <div className="p-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-indigo-600">
                ✓
              </div>

              <h3 className="font-semibold text-gray-700">
                No attendance records found
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                No attendance has been recorded for the selected filters.
              </p>
            </div>
          ) : (
            /* RECORDS */
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">S/N</th>

                    <th className="px-5 py-4 font-semibold">Student</th>

                    <th className="px-5 py-4 font-semibold">Admission No.</th>

                    <th className="px-5 py-4 font-semibold">Class</th>

                    <th className="px-5 py-4 font-semibold">Date</th>

                    <th className="px-5 py-4 font-semibold">Status</th>

                    <th className="px-5 py-4 font-semibold">Remark</th>
                  </tr>
                </thead>

                <tbody>
                  {records.map((record, index) => (
                    <tr
                      key={record.id ?? record.attendance_id ?? index}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4 text-gray-500">{index + 1}</td>

                      <td className="px-5 py-4 font-medium text-gray-800">
                        {getStudentName(record)}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {record.admission_number ||
                          record.admission_no ||
                          record.registration_number ||
                          "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {getClassName(record)}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {record.attendance_date || record.date || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(
                            record.status,
                          )}`}
                        >
                          {record.status || "Unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {record.remark || record.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
