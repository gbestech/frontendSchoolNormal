import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

const statusStyles = {
  present: "bg-green-100 text-green-700",
  absent: "bg-red-100 text-red-700",
  late: "bg-amber-100 text-amber-700",
  excused: "bg-blue-100 text-blue-700",
  permission: "bg-blue-100 text-blue-700",
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function ParentAttendance() {
  const [children, setChildren] = useState([]);
  const [records, setRecords] = useState([]);

  const [childId, setChildId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // =====================================
  // LOAD ATTENDANCE
  // =====================================
  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/parent_attendance.php", {
        params: {
          child_id: childId,
          from_date: fromDate,
          to_date: toDate,
        },
      });

      const data = response.data;

      if (!data?.success) {
        throw new Error(
          data?.message || "Unable to load your children's attendance.",
        );
      }

      setChildren(Array.isArray(data.children) ? data.children : []);
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      console.error("Parent attendance error:", err);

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
  }, [childId, fromDate, toDate]);

  // =====================================
  // INITIAL LOAD AND FILTER CHANGES
  // =====================================
  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // =====================================
  // REFRESH
  // =====================================
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAttendance();
  };

  // =====================================
  // SUMMARY
  // =====================================
  const summary = useMemo(() => {
    const result = {
      total: records.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    records.forEach((record) => {
      const status = String(record.status || "").toLowerCase();

      if (status === "present") result.present++;
      if (status === "absent") result.absent++;
      if (status === "late") result.late++;

      if (status === "excused" || status === "permission") {
        result.excused++;
      }
    });

    return result;
  }, [records]);

  // Attendance rate counts present and late records.
  // Excused records are excluded from the expected attendance days.
  const attendanceRate = useMemo(() => {
    const expectedDays = summary.total - summary.excused;

    if (expectedDays <= 0) return 0;

    return Math.round(((summary.present + summary.late) / expectedDays) * 100);
  }, [summary]);

  // =====================================
  // SELECTED CHILD
  // =====================================
  const selectedChild = children.find(
    (child) => String(child.id) === String(childId),
  );

  // =====================================
  // STATUS STYLE
  // =====================================
  const getStatusStyle = (status) => {
    const value = String(status || "").toLowerCase();

    return statusStyles[value] || "bg-gray-100 text-gray-600";
  };

  // =====================================
  // PAGE
  // =====================================
  return (
    <AppLayout title="Children's Attendance">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Children's Attendance
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Monitor your children's school attendance records.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh Attendance"}
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading && records.length === 0 && children.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading attendance records...
          </div>
        )}

        {/* NO CHILDREN */}
        {!loading && !error && children.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-3xl text-indigo-600">
              <span>👨‍👩‍👧</span>
            </div>

            <h2 className="text-lg font-bold text-gray-800">
              No children linked yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              Link your child using the invite code provided by the school
              before viewing attendance records.
            </p>

            <a
              href="/parent/link"
              className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Link a Child
            </a>
          </div>
        )}

        {/* ATTENDANCE CONTENT */}
        {children.length > 0 && (
          <>
            {/* FILTERS */}
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800">
                Attendance Filters
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Select a child or choose a date range.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* CHILD */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-600">
                    Select Child
                  </label>

                  <select
                    value={childId}
                    onChange={(e) => setChildId(e.target.value)}
                    className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">All Children</option>

                    {children.map((child) => (
                      <option key={child.id} value={child.id}>
                        {child.student_name}
                        {child.admission_no ? ` (${child.admission_no})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* FROM DATE */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-600">
                    From Date
                  </label>

                  <input
                    type="date"
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* TO DATE */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-600">
                    To Date
                  </label>

                  <input
                    type="date"
                    value={toDate}
                    min={fromDate || undefined}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {(childId || fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setChildId("");
                    setFromDate("");
                    setToDate("");
                  }}
                  className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Clear filters
                </button>
              )}
            </section>

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                {
                  label: "Total Records",
                  value: summary.total,
                  style: "bg-indigo-50 text-indigo-700",
                },
                {
                  label: "Present",
                  value: summary.present,
                  style: "bg-green-50 text-green-700",
                },
                {
                  label: "Absent",
                  value: summary.absent,
                  style: "bg-red-50 text-red-700",
                },
                {
                  label: "Late",
                  value: summary.late,
                  style: "bg-amber-50 text-amber-700",
                },
                {
                  label: "Excused",
                  value: summary.excused,
                  style: "bg-blue-50 text-blue-700",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-2xl p-4 ${item.style}`}
                >
                  <p className="text-sm font-medium opacity-80">{item.label}</p>

                  <p className="mt-2 text-3xl font-bold">{item.value}</p>
                </div>
              ))}
            </div>

            {/* ATTENDANCE RATE */}
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold text-gray-800">
                    Attendance Rate
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Based on present and late records, excluding excused days.
                  </p>
                </div>

                <p className="text-3xl font-bold text-indigo-600">
                  {attendanceRate}%
                </p>
              </div>

              <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${attendanceRate}%` }}
                />
              </div>
            </section>

            {/* ATTENDANCE TABLE */}
            <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="p-5">
                <h2 className="text-lg font-semibold text-gray-800">
                  Attendance History
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {selectedChild
                    ? `Attendance records for ${selectedChild.student_name}`
                    : "Attendance records for all linked children"}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {records.length} record(s) found
                </p>
              </div>

              {loading ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  Loading attendance...
                </div>
              ) : records.length === 0 ? (
                <div className="p-10 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-2xl">
                    📅
                  </div>

                  <h3 className="font-semibold text-gray-700">
                    No attendance records found
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    Attendance records for the selected child or date range will
                    appear here when they have been submitted by the school.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-4 font-semibold">S/N</th>

                        {!childId && (
                          <th className="px-5 py-4 font-semibold">Child</th>
                        )}

                        <th className="px-5 py-4 font-semibold">
                          Admission No.
                        </th>

                        <th className="px-5 py-4 font-semibold">Class</th>

                        <th className="px-5 py-4 font-semibold">Date</th>

                        <th className="px-5 py-4 font-semibold">Status</th>

                        <th className="px-5 py-4 font-semibold">Remark</th>
                      </tr>
                    </thead>

                    <tbody>
                      {records.map((record, index) => (
                        <tr
                          key={record.id ?? `${record.student_id}-${index}`}
                          className="transition hover:bg-gray-50"
                        >
                          <td className="px-5 py-4 text-gray-500">
                            {index + 1}
                          </td>

                          {!childId && (
                            <td className="px-5 py-4 font-medium text-gray-800">
                              {record.student_name || "—"}
                            </td>
                          )}

                          <td className="px-5 py-4 text-gray-600">
                            {record.admission_no || "—"}
                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {record.class_name || "—"}
                            {record.class_level
                              ? ` (${record.class_level})`
                              : ""}
                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {formatDate(record.attendance_date)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(
                                record.status,
                              )}`}
                            >
                              {record.status || "Unknown"}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {record.remarks || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}
