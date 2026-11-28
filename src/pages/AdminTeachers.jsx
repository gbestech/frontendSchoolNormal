import { useEffect, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { adminApi } from "../api";

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeTeacher, setActiveTeacher] = useState(null);
  const [selectedClasses, setSelectedClasses] = useState([]);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    class_id: "",
  });

  const load = async () => {
    setLoading(true);

    try {
      const [t, c] = await Promise.all([
        adminApi.teachers(),
        adminApi.classes(),
      ]);

      setTeachers(t.data);
      setClasses(c.data);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load teachers and classes.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  // Get all classes currently assigned to a teacher.
  const getAssignedIds = (teacher) => {
    if (Array.isArray(teacher.assigned_classes)) {
      return teacher.assigned_classes.map((item) =>
        String(typeof item === "object" ? item.id : item),
      );
    }

    if (Array.isArray(teacher.class_ids)) {
      return teacher.class_ids.map(String);
    }

    // Fallback when the classes endpoint returns teacher_id.
    return classes
      .filter((c) => String(c.teacher_id) === String(teacher.id))
      .map((c) => String(c.id));
  };

  const openAssignment = (teacher) => {
    setActiveTeacher(teacher);
    setSelectedClasses(getAssignedIds(teacher));
  };

  const toggleClass = (classId) => {
    const id = String(classId);

    setSelectedClasses((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

 async function saveAssignments() {
   if (!activeTeacher) return;

   setSaving(true);

   try {
     await adminApi.assignTeacher(activeTeacher.id, selectedClasses);

     setActiveTeacher(null);
     setSelectedClasses([]);

     await load();
   } catch (err) {
     alert(err.response?.data?.error || "Unable to save class assignments.");
   } finally {
     setSaving(false);
   }
 }

  async function unassignAll(teacher) {
    const confirmed = window.confirm(
      `Remove all class assignments for ${teacher.full_name}?`,
    );

    if (!confirmed) return;

    try {
      await adminApi.assignTeacher(teacher.id, 0);
      await load();
    } catch (err) {
      alert(err.response?.data?.error || "Unable to remove assignments.");
    }
  }

  async function create(e) {
    e.preventDefault();
    setError("");

    try {
      const res = await adminApi.createTeacher(form);

      if (res.data.success) {
        setShowForm(false);

        setForm({
          full_name: "",
          email: "",
          phone: "",
          password: "",
          class_id: "",
        });

        await load();
      } else {
        setError(res.data.error || "Failed to create teacher.");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Network error");
    }
  }

  const inputCls =
    "w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:outline-none";

  return (
    <AppLayout title="Manage Teachers">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Teachers</h2>
            <p className="text-sm text-gray-500 mt-1">
              Manage teachers and their assigned classes.
            </p>
          </div>

          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-primary hover:bg-primary-dark text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-sm transition"
          >
            {showForm ? "Cancel" : "+ Add Teacher"}
          </button>
        </div>

        {/* Create Teacher Form */}
        {showForm && (
          <form
            onSubmit={create}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-4"
          >
            <h3 className="font-semibold text-gray-800">Create New Teacher</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">
                  Full Name *
                </label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => set("full_name", e.target.value)}
                  className={inputCls}
                  placeholder="Teacher's full name"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  className={inputCls}
                  placeholder="teacher@example.com"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">
                  Phone Number
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  className={inputCls}
                  placeholder="Phone number"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  className={inputCls}
                  placeholder="Minimum 6 characters"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">
                  Initial Class (Optional)
                </label>
                <select
                  value={form.class_id}
                  onChange={(e) => set("class_id", e.target.value)}
                  className={inputCls}
                >
                  <option value="">No class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              className="bg-primary hover:bg-primary-dark text-white text-sm font-semibold px-5 py-2.5 rounded-lg"
            >
              Create Teacher
            </button>
          </form>
        )}

        {/* Teacher List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-semibold text-gray-800">All Teachers</h3>

            <span className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-semibold">
              {teachers.length} Teachers
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-gray-500">Loading teachers...</p>
          ) : teachers.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-gray-500 text-sm">
                No teachers registered yet.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Click Add Teacher to create one.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4 text-left">Teacher</th>
                    <th className="px-5 py-4 text-left">Email</th>
                    <th className="px-5 py-4 text-left">Assigned Classes</th>
                    <th className="px-5 py-4 text-left">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {teachers.map((teacher) => {
                    const assignedIds = getAssignedIds(teacher);

                    const assignedNames = classes.filter((c) =>
                      assignedIds.includes(String(c.id)),
                    );

                    return (
                      <tr
                        key={teacher.id}
                        className="border-t border-gray-100 hover:bg-gray-50 transition"
                      >
                        <td className="px-5 py-4">
                          <div className="font-semibold text-gray-800">
                            {teacher.full_name}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {teacher.email}
                        </td>

                        <td className="px-5 py-4">
                          {assignedNames.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {assignedNames.map((c) => (
                                <span
                                  key={c.id}
                                  className="bg-green-50 text-green-700 border border-green-100 text-xs font-medium px-2.5 py-1 rounded-full"
                                >
                                  {c.name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gray-400 text-xs">
                              No class assigned
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => openAssignment(teacher)}
                              className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-100 px-3 py-2 rounded-lg text-xs font-semibold transition"
                            >
                              + Assign Classes
                            </button>

                            {assignedIds.length > 0 && (
                              <button
                                onClick={() => unassignAll(teacher)}
                                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 px-3 py-2 rounded-lg text-xs font-semibold transition"
                              >
                                Unassign All
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Multiple Class Assignment Modal */}
        {activeTeacher && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    Assign Classes
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {activeTeacher.full_name}
                  </p>
                </div>

                <button
                  onClick={() => setActiveTeacher(null)}
                  className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition"
                >
                  ✕
                </button>
              </div>

              <div className="p-6">
                <p className="text-sm text-gray-600 mb-4">
                  Select all classes this teacher should handle.
                </p>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {classes.map((c) => {
                    const checked = selectedClasses.includes(String(c.id));

                    return (
                      <label
                        key={c.id}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                          checked
                            ? "border-blue-300 bg-blue-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <span className="text-sm font-medium text-gray-700">
                          {c.name}
                        </span>

                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleClass(c.id)}
                          className="w-4 h-4 accent-blue-600"
                        />
                      </label>
                    );
                  })}

                  {classes.length === 0 && (
                    <p className="text-sm text-gray-500">
                      No classes available.
                    </p>
                  )}
                </div>

                <p className="text-xs text-gray-500 mt-4">
                  {selectedClasses.length} class(es) selected
                </p>
              </div>

              <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                <button
                  onClick={() => setActiveTeacher(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-200 transition"
                >
                  Cancel
                </button>

                <button
                  onClick={saveAssignments}
                  disabled={saving || classes.length === 0}
                  className="bg-primary hover:bg-primary-dark disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-semibold transition"
                >
                  {saving ? "Saving..." : "Save Assignments"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
