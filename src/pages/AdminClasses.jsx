import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { adminApi } from "../api";

export default function AdminClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    level: "",
    arms: "",
  });

  // =====================================
  // LOAD CLASSES
  // =====================================
  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adminApi.classes();

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.classes || [];

      setClasses(data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Unable to load classes. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // =====================================
  // TOAST
  // =====================================
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 3000);

    return () => clearTimeout(timer);
  }, [toast]);

  // =====================================
  // RESET FORM
  // =====================================
  function resetForm() {
    setForm({
      name: "",
      level: "",
      arms: "",
    });

    setEditingId(null);
    setError("");
    setShowForm(false);
  }

  // =====================================
  // OPEN CREATE FORM
  // =====================================
  function openCreateForm() {
    setForm({
      name: "",
      level: "",
      arms: "",
    });

    setEditingId(null);
    setError("");
    setShowForm(true);
  }

  // =====================================
  // EDIT CLASS ARM
  // =====================================
  function startEdit(classItem, groupName, level) {
    setForm({
      name: classItem.name,
      level: level || "",
      arms: "",
    });

    setEditingId(classItem.id);
    setShowForm(true);
    setError("");
  }

  // =====================================
  // SAVE CLASS
  // =====================================
  async function save(e) {
    e.preventDefault();
    setError("");

    const name = form.name.trim();
    const level = form.level.trim();

    if (!name) {
      setError("Please enter a class name.");
      return;
    }

    setSaving(true);

    try {
      // UPDATE EXISTING ARM
      if (editingId) {
        const response = await adminApi.updateClass(editingId, {
          name,
          level,
        });

        if (!response.data.success) {
          setError(response.data.error || "Unable to update class arm.");
          return;
        }

        setToast({
          type: "success",
          text: "Class arm updated successfully.",
        });
      } else {
        // CREATE MULTIPLE ARMS
        const arms = [
          ...new Set(
            form.arms
              .split(",")
              .map((arm) => arm.trim().toUpperCase())
              .filter(Boolean),
          ),
        ];

        if (arms.length === 0) {
          setError("Please enter at least one class arm.");
          return;
        }

        const results = await Promise.allSettled(
          arms.map((arm) =>
            adminApi.createClass({
              name: `${name} ${arm}`,
              level,
            }),
          ),
        );

        const successful = results.filter(
          (result) =>
            result.status === "fulfilled" && result.value.data.success,
        ).length;

        const failed = results.length - successful;

        if (successful === 0) {
          const failedResult = results.find(
            (result) =>
              result.status === "rejected" || !result.value?.data?.success,
          );

          setError(
            failedResult?.status === "rejected"
              ? failedResult.reason?.response?.data?.error ||
                  "Unable to create classes."
              : failedResult?.value?.data?.error || "Unable to create classes.",
          );

          return;
        }

        setToast({
          type: failed > 0 ? "warning" : "success",
          text:
            failed > 0
              ? `${successful} arms created, ${failed} failed.`
              : `${successful} class arms created successfully.`,
        });
      }

      resetForm();
      await load();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Network error. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // DELETE CLASS ARM
  // =====================================
  async function confirmRemove(id) {
    setDeletingId(id);
    setError("");

    try {
      const response = await adminApi.deleteClass(id);

      if (response.data && response.data.success === false) {
        throw new Error(response.data.error || "Unable to delete class arm.");
      }

      setConfirmDeleteId(null);

      setToast({
        type: "success",
        text: "Class arm deleted successfully.",
      });

      await load();
    } catch (err) {
      setToast({
        type: "error",
        text: err.response?.data?.error || err.message || "Delete failed.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  // =====================================
  // GROUP CLASSES BY NAME AND LEVEL
  // =====================================
  const groupedClasses = useMemo(() => {
    const groups = {};

    classes.forEach((classItem) => {
      const className = (classItem.name || "").trim();
      const parts = className.split(/\s+/);

      const arm = parts.length > 1 ? parts[parts.length - 1] : "";

      const baseName =
        parts.length > 1 ? parts.slice(0, -1).join(" ") : className;

      const level = classItem.level || "";

      const key = `${level.toLowerCase()}_${baseName.toLowerCase()}`;

      if (!groups[key]) {
        groups[key] = {
          name: baseName,
          level,
          arms: [],
        };
      }

      groups[key].arms.push({
        ...classItem,
        arm,
      });
    });

    return Object.values(groups).map((group) => ({
      ...group,
      arms: group.arms.sort((a, b) =>
        a.arm.localeCompare(b.arm, undefined, {
          numeric: true,
        }),
      ),
    }));
  }, [classes]);

  // =====================================
  // SEARCH
  // =====================================
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return groupedClasses;

    return groupedClasses.filter(
      (group) =>
        group.name.toLowerCase().includes(q) ||
        group.level.toLowerCase().includes(q) ||
        group.arms.some((arm) => arm.name.toLowerCase().includes(q)),
    );
  }, [groupedClasses, search]);

  const totalArms = classes.length;

  const totalStudents = classes.reduce(
    (total, item) => total + Number(item.student_count || 0),
    0,
  );

  const inputCls =
    "w-full rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none transition focus:bg-white focus:ring-2 focus:ring-primary/30";

  // =====================================
  // PAGE
  // =====================================
  return (
    <AppLayout title="Manage Classes">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* TOAST */}
        {toast && (
          <div
            className={`fixed right-4 top-4 z-50 rounded-xl px-5 py-3 text-sm font-medium text-white shadow-lg ${
              toast.type === "error"
                ? "bg-red-600"
                : toast.type === "warning"
                  ? "bg-amber-600"
                  : "bg-green-600"
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Classes</h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage school classes, arms and student allocation.
            </p>
          </div>

          <button
            type="button"
            onClick={() => (showForm ? resetForm() : openCreateForm())}
            className={`rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition ${
              showForm
                ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                : "bg-primary text-white hover:bg-primary-dark"
            }`}
          >
            {showForm ? "Cancel" : "+ Create Class"}
          </button>
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Class Groups</p>

                <h2 className="mt-2 text-3xl font-bold text-gray-800">
                  {groupedClasses.length}
                </h2>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-2xl">🏫</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Class Arms</p>

                <h2 className="mt-2 text-3xl font-bold text-gray-800">
                  {totalArms}
                </h2>
              </div>

              <div className="rounded-xl bg-purple-50 p-3 text-2xl">📚</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Students</p>

                <h2 className="mt-2 text-3xl font-bold text-gray-800">
                  {totalStudents}
                </h2>
              </div>

              <div className="rounded-xl bg-green-50 p-3 text-2xl">👨‍🎓</div>
            </div>
          </div>
        </div>

        {/* ERROR */}
        {error && !showForm && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={load}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* CREATE / EDIT FORM */}
        {showForm && (
          <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-gray-800">
                {editingId ? "Edit Class Arm" : "Create New Class"}
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                {editingId
                  ? "Update the selected class arm."
                  : "Enter a class name and the arms you want to create."}
              </p>
            </div>

            <form onSubmit={save} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Class Name
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <input
                    required
                    autoFocus
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    placeholder="e.g. JSS 1"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Level
                  </label>

                  <input
                    value={form.level}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        level: e.target.value,
                      }))
                    }
                    placeholder="e.g. Junior Secondary"
                    className={inputCls}
                  />
                </div>
              </div>

              {!editingId && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Class Arms
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <input
                    required
                    value={form.arms}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        arms: e.target.value,
                      }))
                    }
                    placeholder="e.g. A, B, C"
                    className={inputCls}
                  />

                  <p className="mt-2 text-xs text-gray-500">
                    Separate each arm with a comma. For example: A, B, C.
                  </p>
                </div>
              )}

              {editingId && (
                <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                  You are editing an individual class arm.
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Class Arm"
                      : "Create Class Arms"}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="rounded-xl bg-gray-100 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* CLASS LIST HEADER */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-800">All Classes</h2>

            <p className="mt-1 text-xs text-gray-500">
              {totalArms} class arms registered
            </p>
          </div>

          <div className="w-full sm:max-w-sm">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search classes or arms..."
              className={inputCls}
            />
          </div>
        </div>

        {/* LOADING */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-2xl bg-white shadow-sm"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-2xl bg-white px-5 py-14 text-center shadow-sm">
            <div className="mb-3 text-5xl">🏫</div>

            <h3 className="font-bold text-gray-800">
              {classes.length === 0
                ? "No classes created yet"
                : "No matching classes"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {classes.length === 0
                ? "Create your first class to get started."
                : "Try searching with another class name or arm."}
            </p>

            {classes.length === 0 && (
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                + Create First Class
              </button>
            )}
          </div>
        ) : (
          /* CLASS GROUPS */
          <div className="space-y-3">
            {filtered.map((group) => (
              <div
                key={`${group.level}_${group.name}`}
                className="rounded-2xl bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  {/* CLASS INFORMATION */}
                  <div className="flex-shrink-0 lg:w-44">
                    <h3 className="text-base font-bold text-gray-800">
                      {group.name}
                    </h3>

                    {group.level && (
                      <p className="mt-1 text-xs text-gray-500">
                        {group.level}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-gray-400">
                      {group.arms.length} arm(s)
                    </p>
                  </div>

                  {/* CLASS ARMS */}
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    {group.arms.map((classItem) => (
                      <div
                        key={classItem.id}
                        className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-3"
                      >
                        <div>
                          <span className="text-sm font-bold text-primary">
                            {classItem.arm || classItem.name}
                          </span>

                          <p className="mt-1 text-[10px] text-gray-500">
                            {classItem.student_count ?? 0} students
                          </p>
                        </div>

                        {/* EDIT */}
                        <button
                          type="button"
                          title="Edit class arm"
                          onClick={() =>
                            startEdit(classItem, group.name, group.level)
                          }
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-100 hover:text-blue-700"
                        >
                          ✎
                        </button>

                        {/* DELETE */}
                        {confirmDeleteId === classItem.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === classItem.id}
                              onClick={() => confirmRemove(classItem.id)}
                              className="rounded-lg bg-red-100 px-2 py-1 text-xs font-semibold text-red-700 disabled:opacity-50"
                            >
                              {deletingId === classItem.id ? "..." : "Yes"}
                            </button>

                            <button
                              type="button"
                              disabled={deletingId === classItem.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg px-2 py-1 text-xs text-gray-500 hover:bg-gray-200"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            title="Delete class arm"
                            onClick={() => setConfirmDeleteId(classItem.id)}
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-red-100 hover:text-red-600"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
