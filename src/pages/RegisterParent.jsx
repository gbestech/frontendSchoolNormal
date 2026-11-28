import { useEffect, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { publicApi, api } from "../api";

export default function RegisterParent() {
  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [linkForm, setLinkForm] = useState({
    student_id: "",
    relationship: "Parent",
  });

  const [selectedParent, setSelectedParent] = useState(null);

  const [showModal, setShowModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [linking, setLinking] = useState(false);
  const [unlinking, setUnlinking] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =====================================
  // LOAD PARENTS AND AVAILABLE STUDENTS
  // =====================================

  const loadParents = async () => {
    try {
      setFetching(true);

      const response = await api.get("/admin_parents.php");

      setParents(response.data.parents || []);
      setStudents(response.data.students || []);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to load parent records.");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    loadParents();
  }, []);

  // =====================================
  // REGISTER PARENT
  // =====================================

  const handleRegister = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await publicApi.registerParent(form);

      if (response.data.success) {
        setSuccess("Parent registered successfully.");

        setForm({
          full_name: "",
          email: "",
          phone: "",
          password: "",
        });

        await loadParents();
      } else {
        setError(response.data.error || "Registration failed.");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Unable to register parent.");
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // OPEN LINK STUDENT MODAL
  // =====================================

  const openLinkModal = (parent) => {
    setSelectedParent(parent);

    setLinkForm({
      student_id: "",
      relationship: "Parent",
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // =====================================
  // LINK STUDENT
  // =====================================

  const handleLinkStudent = async (e) => {
    e.preventDefault();

    if (!selectedParent || !linkForm.student_id) {
      setError("Please select a student.");
      return;
    }

    setLinking(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post("/admin_parents.php?action=link", {
        parent_id: selectedParent.id,
        student_id: linkForm.student_id,
        relationship: linkForm.relationship,
      });

      if (response.data.success) {
        setSuccess("Student linked successfully.");

        setShowModal(false);
        setSelectedParent(null);

        await loadParents();
      } else {
        setError(response.data.error || "Unable to link student.");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Unable to link student.");
    } finally {
      setLinking(false);
    }
  };

  // =====================================
  // UNLINK STUDENT
  // =====================================

  const handleUnlinkStudent = async (parent, student) => {
    const confirmed = window.confirm(
      `Are you sure you want to unlink ${student.full_name} from ${parent.full_name}?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setUnlinking(student.id);

    try {
      const response = await api.post("/admin_parents.php?action=unlink", {
        parent_id: parent.id,
        student_id: student.id,
      });

      if (response.data.success) {
        setSuccess(`${student.full_name} has been unlinked successfully.`);

        await loadParents();
      } else {
        setError(response.data.error || "Unable to unlink student.");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Unable to unlink student.");
    } finally {
      setUnlinking(null);
    }
  };

  // =====================================
  // FORM INPUT HANDLERS
  // =====================================

  const handleFormChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleLinkChange = (e) => {
    setLinkForm({
      ...linkForm,
      [e.target.name]: e.target.value,
    });
  };

  // =====================================
  // PAGE
  // =====================================

  return (
    <AppLayout title="Parent Management">
      <div className="space-y-6">
        {/* PAGE HEADING */}

        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Parent Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Register parents and manage their linked students.
          </p>
        </div>

        {/* ALERTS */}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-3 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
            <button
              type="button"
              onClick={() => setSuccess("")}
              className="ml-3 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* REGISTER PARENT */}

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-800">
            Register New Parent
          </h2>

          <form
            onSubmit={handleRegister}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Full Name
              </label>

              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleFormChange}
                placeholder="Enter parent's full name"
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleFormChange}
                placeholder="Enter email address"
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Phone Number
              </label>

              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleFormChange}
                placeholder="Enter phone number"
                className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Password
              </label>

              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleFormChange}
                placeholder="Create password"
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Registering..." : "Register Parent"}
              </button>
            </div>
          </form>
        </div>

        {/* PARENT LIST */}

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Registered Parents
              </h2>

              <p className="text-sm text-gray-500">
                {parents.length} registered parent(s)
              </p>
            </div>

            <button
              type="button"
              onClick={loadParents}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Refresh
            </button>
          </div>

          {fetching ? (
            <p className="py-8 text-center text-gray-500">Loading parents...</p>
          ) : parents.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No parents registered yet.
            </p>
          ) : (
            <div className="space-y-5">
              {parents.map((parent) => (
                <div
                  key={parent.id}
                  className="rounded-xl border border-gray-200 p-4"
                >
                  {/* PARENT DETAILS */}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {parent.full_name}
                      </h3>

                      <p className="text-sm text-gray-500">{parent.email}</p>

                      <p className="text-sm text-gray-500">
                        {parent.phone || "No phone number"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openLinkModal(parent)}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      + Link Student
                    </button>
                  </div>

                  {/* LINKED STUDENTS */}

                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <h4 className="mb-3 text-sm font-semibold text-gray-700">
                      Linked Students ({parent.students?.length || 0})
                    </h4>

                    {!parent.students?.length ? (
                      <p className="text-sm text-gray-400">
                        No students linked to this parent.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {parent.students.map((student) => (
                          <div
                            key={student.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-3"
                          >
                            <div>
                              <p className="font-medium text-gray-800">
                                {student.full_name}
                              </p>

                              <p className="text-xs text-gray-500">
                                Admission No: {student.admission_no || "N/A"}
                              </p>

                              <p className="text-xs text-gray-500">
                                Class: {student.class_name || "Not assigned"}
                              </p>

                              <p className="text-xs text-gray-500">
                                Relationship: {student.relationship || "Parent"}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={unlinking === student.id}
                              onClick={() =>
                                handleUnlinkStudent(parent, student)
                              }
                              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {unlinking === student.id
                                ? "Unlinking..."
                                : "Unlink Student"}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* =================================
          LINK STUDENT MODAL
      ================================= */}

      {showModal && selectedParent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  Link Student
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Parent: {selectedParent.full_name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-2xl text-gray-400 hover:text-gray-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleLinkStudent} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Select Student
                </label>

                <select
                  name="student_id"
                  value={linkForm.student_id}
                  onChange={handleLinkChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500"
                >
                  <option value="">-- Select a student --</option>

                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.full_name}
                      {student.admission_no ? ` (${student.admission_no})` : ""}
                      {student.class_name ? ` - ${student.class_name}` : ""}
                    </option>
                  ))}
                </select>

                {students.length === 0 && (
                  <p className="mt-2 text-sm text-orange-600">
                    No available students. All registered students may already
                    be linked to parents.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Relationship
                </label>

                <select
                  name="relationship"
                  value={linkForm.relationship}
                  onChange={handleLinkChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500"
                >
                  <option value="Parent">Parent</option>
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Guardian">Guardian</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    linking || students.length === 0 || !linkForm.student_id
                  }
                  className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {linking ? "Linking..." : "Link Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
