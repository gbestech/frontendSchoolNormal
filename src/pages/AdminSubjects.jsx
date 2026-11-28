import { useEffect, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { subjectApi } from "../api";

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [assigning, setAssigning] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await subjectApi.getAll();

      setSubjects(response.data.subjects || []);
      setClasses(response.data.classes || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to load subjects. Please check your connection.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setName("");
    setDescription("");
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please enter a subject name.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const data = {
        name: name.trim(),
        description: description.trim(),
      };

      if (editingId) {
        await subjectApi.update({
          ...data,
          id: editingId,
        });

        setSuccess("Subject updated successfully.");
      } else {
        await subjectApi.create(data);
        setSuccess("Subject created successfully.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to save subject.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (subject) => {
    setEditingId(subject.id);
    setName(subject.name);
    setDescription(subject.description || "");
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleDelete = async (subject) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${subject.name}? Its class assignments will also be removed.`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await subjectApi.delete(subject.id);

      setSuccess("Subject deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to delete subject.");
    }
  };

  const openAssignment = (subject) => {
    setSelectedSubject(subject);
    setSelectedClasses((subject.classes || []).map((item) => Number(item.id)));
    setError("");
    setSuccess("");
  };

  const toggleClass = (classId) => {
    const id = Number(classId);

    setSelectedClasses((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  };

  const handleAssign = async () => {
    if (!selectedSubject) return;

    try {
      setAssigning(true);
      setError("");
      setSuccess("");

      await subjectApi.assignClasses(selectedSubject.id, selectedClasses);

      setSelectedSubject(null);
      setSelectedClasses([]);

      setSuccess("Subject assigned to classes successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to assign subject to classes.",
      );
    } finally {
      setAssigning(false);
    }
  };

  return (
    <AppLayout title="Manage Subjects">
      <div className="space-y-6">
        {/* Page Heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Subjects</h1>
            <p className="mt-1 text-sm text-gray-500">
              Create subjects and assign them to school classes.
            </p>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
              setError("");
              setSuccess("");
            }}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Create Subject
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Create / Edit Form */}
        {showForm && (
          <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">
                {editingId ? "Edit Subject" : "Create New Subject"}
              </h2>

              <button
                onClick={resetForm}
                className="rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Subject Name
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Mathematics"
                  className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Description (Optional)
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter subject description..."
                  rows="3"
                  className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Subject"
                      : "Save Subject"}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl bg-gray-100 px-6 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Subjects</p>
            <h3 className="mt-2 text-3xl font-bold text-gray-800">
              {subjects.length}
            </h3>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Available Classes</p>
            <h3 className="mt-2 text-3xl font-bold text-gray-800">
              {classes.length}
            </h3>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Assigned Subjects</p>
            <h3 className="mt-2 text-3xl font-bold text-gray-800">
              {subjects.filter((s) => s.classes?.length > 0).length}
            </h3>
          </div>
        </div>

        {/* Subjects List */}
        <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-gray-800">All Subjects</h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage your school's subjects and class assignments.
            </p>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading subjects...
            </div>
          ) : subjects.length === 0 ? (
            <div className="rounded-xl bg-gray-50 px-4 py-12 text-center">
              <div className="text-4xl">📚</div>
              <h3 className="mt-3 font-semibold text-gray-700">
                No subjects created yet
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Click Create Subject to add your first subject.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {subjects.map((subject, index) => (
                <div key={subject.id} className="rounded-xl bg-gray-50 p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-xl">
                        📘
                      </div>

                      <div>
                        <h3 className="font-bold text-gray-800">
                          {index + 1}. {subject.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {subject.description || "No description provided."}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {subject.classes?.length > 0 ? (
                            subject.classes.map((item) => (
                              <span
                                key={item.id}
                                className="rounded-lg bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700"
                              >
                                {item.name}
                              </span>
                            ))
                          ) : (
                            <span className="rounded-lg bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700">
                              Not assigned to any class
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => openAssignment(subject)}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Assign Classes
                      </button>

                      <button
                        onClick={() => handleEdit(subject)}
                        className="rounded-lg bg-amber-100 px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-200"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(subject)}
                        className="rounded-lg bg-red-100 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-200"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assign Classes Modal */}
        {selectedSubject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-800">
                    Assign Classes
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {selectedSubject.name}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedSubject(null)}
                  className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
                >
                  ✕
                </button>
              </div>

              {classes.length === 0 ? (
                <div className="rounded-xl bg-orange-50 p-4 text-sm text-orange-700">
                  No classes are available. Create classes first.
                </div>
              ) : (
                <>
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-700">
                      Select classes
                    </p>

                    <button
                      onClick={() =>
                        setSelectedClasses(
                          selectedClasses.length === classes.length
                            ? []
                            : classes.map((item) => Number(item.id)),
                        )
                      }
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                    >
                      {selectedClasses.length === classes.length
                        ? "Clear All"
                        : "Select All"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {classes.map((item) => (
                      <label
                        key={item.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl p-3 ${
                          selectedClasses.includes(Number(item.id))
                            ? "bg-blue-50"
                            : "bg-gray-50 hover:bg-gray-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedClasses.includes(Number(item.id))}
                          onChange={() => toggleClass(item.id)}
                          className="h-4 w-4 accent-blue-600"
                        />

                        <span className="text-sm font-medium text-gray-700">
                          {item.name}
                        </span>
                      </label>
                    ))}
                  </div>
                </>
              )}

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => setSelectedSubject(null)}
                  className="rounded-xl bg-gray-100 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-200"
                >
                  Cancel
                </button>

                <button
                  onClick={handleAssign}
                  disabled={assigning || classes.length === 0}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {assigning ? "Saving..." : "Save Assignments"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
