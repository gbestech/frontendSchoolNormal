import { useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import DynamicField from "../components/DynamicField";
import { publicApi, api } from "../api";

const PAGE_SIZE = 15;

const initialForm = {
  full_name: "",
  email: "",
  phone: "",
  password: "",
  class_id: "",
  date_of_birth: "",
  gender: "",
  passport_photo: null,
  state_of_origin: "",
  nationality: "Nigerian",
  residential_address: "",
  previous_school: "",
  guardian_name: "",
  guardian_relationship: "",
  guardian_phone: "",
  guardian_email: "",
  guardian_address: "",
  custom: {},
};

// Convert stored PHP image path into a browser-accessible URL.
function getStudentPhotoUrl(path) {
  if (!path) return "";

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `http://localhost${path.startsWith("/") ? path : `/${path}`}`;
}

export default function RegisterStudent() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [customFields, setCustomFields] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [existingPhoto, setExistingPhoto] = useState("");

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [result, setResult] = useState(null);

  const [activeTab, setActiveTab] = useState("students");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [transferClass, setTransferClass] = useState("");
  const [photoError, setPhotoError] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);

  const inputCls =
    "w-full rounded-lg bg-gray-50 px-3 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-primary";

  const labelCls = "mb-1.5 block text-sm font-semibold text-gray-700";

  const currentClass = (student) =>
    student.class_name || student.class || "Not assigned";

  // Revoke preview URL when it changes or component unmounts.
  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // INITIAL DATA
  useEffect(() => {
    loadStudents();
    loadClasses();

    publicApi
      .customFields("student")
      .then((res) => {
        setCustomFields(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("CUSTOM FIELDS ERROR:", err);
      });
  }, []);

  // LOAD STUDENTS
  async function loadStudents() {
    setFetching(true);

    try {
      const response = await api.get("/admin_students.php");
      const data = response.data;

      if (Array.isArray(data)) {
        setStudents(data);
      } else if (Array.isArray(data.students)) {
        setStudents(data.students);
      } else {
        setStudents([]);
        setError(data.error || "Unexpected student list response.");
      }
    } catch (err) {
      console.error("STUDENT API ERROR:", err);

      setStudents([]);
      setError(
        err.response?.data?.error || err.message || "Unable to load students.",
      );
    } finally {
      setFetching(false);
    }
  }

  // LOAD CLASSES
  async function loadClasses() {
    try {
      const response = await publicApi.classes();
      setClasses(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("CLASSES API ERROR:", err);
      setClasses([]);
    }
  }

  // FORM HANDLERS
  function setField(key, value) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function setCustom(id, value) {
    setForm((prev) => ({
      ...prev,
      custom: {
        ...prev.custom,
        [id]: value,
      },
    }));
  }

  function handlePhoneChange(value) {
    const hasPlus = value.startsWith("+");
    const digits = value.replace(/\D/g, "").slice(0, 11);

    setField("phone", `${hasPlus ? "+" : ""}${digits}`);
  }

  function handleGuardianPhoneChange(value) {
    const hasPlus = value.startsWith("+");
    const digits = value.replace(/\D/g, "").slice(0, 11);

    setField("guardian_phone", `${hasPlus ? "+" : ""}${digits}`);
  }

  // PASSPORT PHOTO HANDLER
  function handlePhotoChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Passport photo must be JPG, PNG or WEBP.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Passport photo must not exceed 2MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setField("passport_photo", file);

    // This preview takes priority over the existing photo.
    setPhotoPreview(URL.createObjectURL(file));
  }

  // RESET FORM
  function resetForm() {
    setForm({
      ...initialForm,
      custom: {},
    });

    setPhotoPreview("");
    setExistingPhoto("");
    setEditingId(null);
    setResult(null);
  }

  // OPEN REGISTRATION FORM
  function openRegisterForm() {
    resetForm();
    setError("");
    setSuccess("");
    setActiveTab("register");
    setShowForm(true);
  }

  // OPEN EDIT FORM
  function editStudent(student) {
    setEditingId(student.id);

    setForm({
      ...initialForm,

      full_name: student.full_name || "",
      email: student.email || "",
      phone: student.phone || "",
      password: "",

      class_id: student.class_id ? String(student.class_id) : "",

      date_of_birth: student.date_of_birth || "",
      gender: student.gender || "",

      passport_photo: null,

      state_of_origin: student.state_of_origin || "",
      nationality: student.nationality || "Nigerian",
      residential_address: student.residential_address || "",
      previous_school: student.previous_school || "",

      guardian_name: student.guardian_name || "",
      guardian_relationship: student.guardian_relationship || "",
      guardian_phone: student.guardian_phone || "",
      guardian_email: student.guardian_email || "",
      guardian_address: student.guardian_address || "",

      custom: {},
    });

    // Keep the current passport path for display.
    setExistingPhoto(student.passport_photo || "");

    // Clear any previous temporary preview.
    setPhotoPreview("");

    setResult(null);
    setError("");
    setSuccess("");

    setShowDetails(false);
    setShowForm(true);
  }

  // SAVE STUDENT
  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setResult(null);

    const phoneDigits = form.phone.replace(/\D/g, "");
    const guardianDigits = form.guardian_phone.replace(/\D/g, "");

    if (form.phone && (phoneDigits.length === 0 || phoneDigits.length > 11)) {
      setError("Enter a valid student phone number.");
      return;
    }

    if (
      form.guardian_phone &&
      (guardianDigits.length === 0 || guardianDigits.length > 11)
    ) {
      setError("Enter a valid guardian phone number.");
      return;
    }

    if (
      form.guardian_email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guardian_email)
    ) {
      setError("Enter a valid guardian email address.");
      return;
    }

    setLoading(true);

    try {
      // EDIT EXISTING STUDENT
      if (editingId) {
        const formData = new FormData();

        const fields = {
          id: editingId,
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone,
          class_id: form.class_id,
          date_of_birth: form.date_of_birth,
          gender: form.gender,
          state_of_origin: form.state_of_origin,
          nationality: form.nationality,
          residential_address: form.residential_address,
          previous_school: form.previous_school,
          guardian_name: form.guardian_name,
          guardian_relationship: form.guardian_relationship,
          guardian_phone: form.guardian_phone,
          guardian_email: form.guardian_email,
          guardian_address: form.guardian_address,
        };

        Object.entries(fields).forEach(([key, value]) => {
          formData.append(key, value ?? "");
        });

        // Only send a passport if the administrator selected a new one.
        // Otherwise, the backend should retain the existing passport.
        if (form.passport_photo instanceof File) {
          formData.append("passport_photo", form.passport_photo);
        }

        const response = await api.post(
          "/admin_students.php?action=update",
          formData,
        );

        if (!response.data.success) {
          throw new Error(
            response.data.error ||
              response.data.message ||
              "Unable to update student.",
          );
        }

        setSuccess(response.data.message || "Student updated successfully.");

        setShowForm(false);
        resetForm();

        await loadStudents();
      } else {
        // NEW STUDENT REGISTRATION
        const formData = new FormData();

        const fields = {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone,
          password: form.password,
          class_id: form.class_id,
          date_of_birth: form.date_of_birth,
          gender: form.gender,
          state_of_origin: form.state_of_origin,
          nationality: form.nationality,
          residential_address: form.residential_address,
          previous_school: form.previous_school,
          guardian_name: form.guardian_name,
          guardian_relationship: form.guardian_relationship,
          guardian_phone: form.guardian_phone,
          guardian_email: form.guardian_email,
          guardian_address: form.guardian_address,
        };

        Object.entries(fields).forEach(([key, value]) => {
          formData.append(key, value ?? "");
        });

        formData.append("custom", JSON.stringify(form.custom || {}));

        if (form.passport_photo instanceof File) {
          formData.append("passport_photo", form.passport_photo);
        }

        const response = await publicApi.registerStudent(formData);

        if (!response.data.success) {
          throw new Error(
            response.data.error ||
              response.data.message ||
              "Registration failed.",
          );
        }

        setResult(response.data);
        setSuccess("Student registered successfully!");

        resetForm();
        setCurrentPage(1);

        await loadStudents();
      }
    } catch (err) {
      console.error("SAVE STUDENT ERROR:", err);

      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          "Unable to save student.",
      );
    } finally {
      setLoading(false);
    }
  }

  // DELETE STUDENT
  async function deleteStudent(student) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.full_name}?\n\nThis action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(student.id);
    setError("");
    setSuccess("");

    try {
      const response = await api.delete(`/admin_students.php?id=${student.id}`);

      if (!response.data.success) {
        throw new Error(response.data.error || "Unable to delete student.");
      }

      setSuccess(response.data.message || "Student deleted successfully.");

      setShowDetails(false);
      setSelectedStudent(null);

      await loadStudents();
    } catch (err) {
      console.error("DELETE STUDENT ERROR:", err);

      setError(
        err.response?.data?.error || err.message || "Unable to delete student.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  // SEARCH AND PAGINATION
  const filteredStudents = useMemo(() => {
    const term = search.toLowerCase().trim();

    return students.filter((student) =>
      [
        student.full_name,
        student.email,
        student.admission_no,
        student.phone,
        student.class_name,
        student.parent_name,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [students, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / PAGE_SIZE),
  );

  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;

    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, currentPage]);

  const startItem = filteredStudents.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0;

  const endItem = Math.min(currentPage * PAGE_SIZE, filteredStudents.length);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // STUDENT DETAILS
  function viewStudent(student) {
    setSelectedStudent(student);
    setPhotoError(false);
    setShowDetails(true);
  }

  // TRANSFER
  function openTransfer(student) {
    setSelectedStudent(student);
    setTransferClass("");
    setShowDetails(false);
    setShowTransfer(true);
  }

  async function transferStudent(e) {
    e.preventDefault();

    if (!selectedStudent || !transferClass) {
      setError("Please select a new class.");
      return;
    }

    setTransferring(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post("/admin_students.php?action=transfer", {
        student_id: selectedStudent.id,
        class_id: Number(transferClass),
      });

      if (!response.data.success) {
        throw new Error(response.data.error || "Transfer failed.");
      }

      setSuccess(response.data.message || "Student transferred successfully.");

      setShowTransfer(false);
      setSelectedStudent(null);

      await loadStudents();
    } catch (err) {
      console.error("TRANSFER ERROR:", err);

      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to transfer student.",
      );
    } finally {
      setTransferring(false);
    }
  }

  // PAGE
  return (
    <AppLayout title="Student Management">
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Student Management
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Register, edit, view and manage student records.
            </p>
          </div>

          <button
            onClick={openRegisterForm}
            className="rounded-lg bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark"
          >
            + Register Student
          </button>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}

            <button
              onClick={() => setError("")}
              className="float-right font-bold"
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}

            <button
              onClick={() => setSuccess("")}
              className="float-right font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* REGISTRATION RESULT */}
        {result && (
          <div className="rounded-xl bg-green-50 p-4">
            <p className="font-semibold text-green-800">
              Student registered successfully!
            </p>

            <div className="mt-2 space-y-1 text-sm text-green-800">
              <p>
                Admission No: <strong>{result.admission_no}</strong>
              </p>

              <p>
                Invite Code:{" "}
                <code className="rounded bg-primary px-2 py-1 text-white">
                  {result.invite_code}
                </code>
              </p>
            </div>
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Students</p>

            <h3 className="mt-2 text-3xl font-bold text-gray-800">
              {students.length}
            </h3>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Classes</p>

            <h3 className="mt-2 text-3xl font-bold text-blue-600">
              {classes.length}
            </h3>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Students Without Class</p>

            <h3 className="mt-2 text-3xl font-bold text-orange-600">
              {students.filter((s) => !s.class_id).length}
            </h3>
          </div>
        </div>

        {/* TABS */}
        <div className="flex gap-3">
          <button
            onClick={() => setActiveTab("students")}
            className={`rounded-lg px-4 py-3 text-sm font-semibold ${
              activeTab === "students"
                ? "bg-blue-50 text-primary"
                : "text-gray-500"
            }`}
          >
            All Students
          </button>

          <button
            onClick={openRegisterForm}
            className={`rounded-lg px-4 py-3 text-sm font-semibold ${
              activeTab === "register"
                ? "bg-blue-50 text-primary"
                : "text-gray-500"
            }`}
          >
            Register Student
          </button>
        </div>

        {/* STUDENT LIST */}
        {activeTab === "students" && (
          <div className="overflow-hidden rounded-xl bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row">
              <div>
                <h3 className="font-bold text-gray-800">Registered Students</h3>

                <p className="mt-1 text-xs text-gray-500">
                  View and manage student records.
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search students..."
                  className="w-full rounded-lg bg-gray-50 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary sm:w-64"
                />

                <button
                  onClick={loadStudents}
                  className="rounded-lg bg-gray-100 px-3 py-2 text-sm hover:bg-gray-200"
                  title="Refresh students"
                >
                  ↻
                </button>
              </div>
            </div>

            {fetching ? (
              <div className="p-10 text-center text-gray-500">
                Loading students...
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="p-10 text-center">
                <div className="mb-3 text-4xl">🎓</div>

                <p className="font-semibold text-gray-700">No students found</p>

                <p className="mt-1 text-sm text-gray-500">
                  Register a student or change your search.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="p-4">Student</th>
                        <th className="p-4">Admission No.</th>
                        <th className="p-4">Class</th>
                        <th className="p-4">Gender</th>
                        <th className="p-4">Phone</th>
                        <th className="p-4">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {paginatedStudents.map((student) => (
                        <tr key={student.id} className="hover:bg-gray-50">
                          <td className="p-4">
                            <p className="font-semibold text-gray-800">
                              {student.full_name}
                            </p>

                            <p className="text-xs text-gray-500">
                              {student.email}
                            </p>
                          </td>

                          <td className="p-4 font-mono text-xs">
                            {student.admission_no || "—"}
                          </td>

                          <td className="p-4">
                            <span className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-700">
                              {currentClass(student)}
                            </span>
                          </td>

                          <td className="p-4 capitalize">
                            {student.gender || "—"}
                          </td>

                          <td className="p-4">{student.phone || "—"}</td>

                          <td className="p-4">
                            <div className="flex flex-wrap gap-3">
                              <button
                                onClick={() => viewStudent(student)}
                                className="text-blue-600 hover:underline"
                              >
                                View
                              </button>

                              <button
                                onClick={() => editStudent(student)}
                                className="text-indigo-600 hover:underline"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => openTransfer(student)}
                                className="text-green-600 hover:underline"
                              >
                                Transfer
                              </button>

                              <button
                                onClick={() => deleteStudent(student)}
                                disabled={deletingId === student.id}
                                className="text-red-600 hover:underline disabled:opacity-50"
                              >
                                {deletingId === student.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* PAGINATION */}
                <div className="flex flex-col items-center justify-between gap-4 p-4 sm:flex-row">
                  <p className="text-xs text-gray-500">
                    Showing {startItem}–{endItem} of {filteredStudents.length}{" "}
                    students
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg bg-gray-100 px-3 py-2 text-sm disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <span className="text-sm text-gray-600">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="rounded-lg bg-gray-100 px-3 py-2 text-sm disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* REGISTER / EDIT MODAL */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-5">
          <div className="my-auto flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
            {/* MODAL HEADER */}
            <div className="flex shrink-0 items-center justify-between px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  {editingId ? "Edit Student" : "Student Registration"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {editingId
                    ? "Update the student's information and passport photograph."
                    : "Complete the student's information below."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                  setError("");
                }}
                className="text-2xl text-gray-500 hover:text-gray-800"
              >
                ×
              </button>
            </div>

            {/* SCROLLABLE FORM */}
            <form
              onSubmit={handleSubmit}
              className="min-h-0 space-y-5 overflow-y-auto px-5 pb-5"
            >
              {/* PASSPORT PHOTO - CREATE AND EDIT */}
              <div className="rounded-xl bg-gray-50 p-4">
                <h3 className="mb-3 text-sm font-bold text-gray-800">
                  Student Passport Photograph
                </h3>

                <div className="flex flex-col items-center gap-3 sm:flex-row">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-200">
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="New student passport preview"
                        className="h-full w-full object-cover"
                      />
                    ) : existingPhoto ? (
                      <img
                        src={getStudentPhotoUrl(existingPhoto)}
                        alt="Existing student passport"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="text-center text-gray-400">
                        <span className="text-3xl">📷</span>
                        <p className="text-xs">No photo</p>
                      </div>
                    )}
                  </div>

                  <div className="w-full">
                    <label className={labelCls}>
                      {editingId
                        ? "Upload / Replace Passport Photo"
                        : "Upload Passport Photo"}
                    </label>

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
                    />

                    <p className="mt-2 text-xs text-gray-400">
                      JPG, PNG or WEBP. Maximum file size: 2MB.
                    </p>

                    {editingId && existingPhoto && !photoPreview && (
                      <p className="mt-1 text-xs text-green-700">
                        Existing passport photo is saved. Select another image
                        above to replace it.
                      </p>
                    )}

                    {photoPreview && (
                      <p className="mt-1 text-xs text-green-700">
                        New passport photo selected.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* PERSONAL INFORMATION */}
              <section>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-primary">
                  Personal Information
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Full Name *</label>

                    <input
                      required
                      value={form.full_name}
                      onChange={(e) => setField("full_name", e.target.value)}
                      placeholder="Enter student's full name"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Email Address *</label>

                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setField("email", e.target.value)}
                      placeholder="student@example.com"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Phone Number</label>

                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder="08012345678"
                      className={inputCls}
                    />
                  </div>

                  {!editingId && (
                    <div>
                      <label className={labelCls}>Password *</label>

                      <input
                        type="password"
                        required
                        minLength={6}
                        value={form.password}
                        onChange={(e) => setField("password", e.target.value)}
                        placeholder="Minimum 6 characters"
                        className={inputCls}
                      />
                    </div>
                  )}

                  <div>
                    <label className={labelCls}>Class *</label>

                    <select
                      required
                      value={form.class_id}
                      onChange={(e) => setField("class_id", e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Select class</option>

                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.level ? `(${c.level})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Date of Birth</label>

                    <input
                      type="date"
                      value={form.date_of_birth}
                      onChange={(e) =>
                        setField("date_of_birth", e.target.value)
                      }
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Gender</label>

                    <select
                      value={form.gender}
                      onChange={(e) => setField("gender", e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>State of Origin</label>

                    <input
                      value={form.state_of_origin}
                      onChange={(e) =>
                        setField("state_of_origin", e.target.value)
                      }
                      placeholder="e.g. Kano"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Nationality</label>

                    <input
                      value={form.nationality}
                      onChange={(e) => setField("nationality", e.target.value)}
                      placeholder="Nationality"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Previous School</label>

                    <input
                      value={form.previous_school}
                      onChange={(e) =>
                        setField("previous_school", e.target.value)
                      }
                      placeholder="Name of previous school"
                      className={inputCls}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelCls}>Residential Address</label>

                    <textarea
                      rows={2}
                      value={form.residential_address}
                      onChange={(e) =>
                        setField("residential_address", e.target.value)
                      }
                      placeholder="Enter student's residential address"
                      className={inputCls}
                    />
                  </div>
                </div>
              </section>

              {/* GUARDIAN INFORMATION - CREATE AND EDIT */}
              <section>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-primary">
                  Parent / Guardian Information
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Guardian Full Name</label>

                    <input
                      value={form.guardian_name}
                      onChange={(e) =>
                        setField("guardian_name", e.target.value)
                      }
                      placeholder="Parent or guardian name"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Relationship</label>

                    <select
                      value={form.guardian_relationship}
                      onChange={(e) =>
                        setField("guardian_relationship", e.target.value)
                      }
                      className={inputCls}
                    >
                      <option value="">Select relationship</option>
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Uncle">Uncle</option>
                      <option value="Aunt">Aunt</option>
                      <option value="Guardian">Guardian</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Guardian Phone</label>

                    <input
                      type="tel"
                      value={form.guardian_phone}
                      onChange={(e) =>
                        handleGuardianPhoneChange(e.target.value)
                      }
                      placeholder="08012345678"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Guardian Email</label>

                    <input
                      type="email"
                      value={form.guardian_email}
                      onChange={(e) =>
                        setField("guardian_email", e.target.value)
                      }
                      placeholder="guardian@example.com"
                      className={inputCls}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelCls}>Guardian Address</label>

                    <textarea
                      rows={2}
                      value={form.guardian_address}
                      onChange={(e) =>
                        setField("guardian_address", e.target.value)
                      }
                      placeholder="Enter guardian's address"
                      className={inputCls}
                    />
                  </div>
                </div>
              </section>

              {/* CUSTOM FIELDS */}
              {!editingId && customFields.length > 0 && (
                <section>
                  <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-primary">
                    Additional Information
                  </h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {customFields.map((field) => (
                      <DynamicField
                        key={field.id}
                        field={field}
                        value={form.custom[field.id]}
                        onChange={(value) => setCustom(field.id, value)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* ACTIONS */}
              <div className="flex flex-col-reverse justify-end gap-2 pt-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                    setError("");
                  }}
                  className="rounded-lg bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-200"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {loading
                    ? editingId
                      ? "Updating..."
                      : "Registering..."
                    : editingId
                      ? "Save Changes"
                      : "Register Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STUDENT DETAILS MODAL */}
      {showDetails && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
          <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
            {/* HEADER */}
            <div className="flex shrink-0 items-center justify-between px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Student Details
                </h2>

                <p className="text-xs text-gray-500">
                  Student profile and registration information
                </p>
              </div>

              <button
                onClick={() => setShowDetails(false)}
                className="text-2xl text-gray-500 hover:text-gray-800"
              >
                ×
              </button>
            </div>

            {/* SCROLLABLE CONTENT */}
            <div className="min-h-0 space-y-4 overflow-y-auto px-5 pb-5">
              {/* STUDENT PROFILE AND PASSPORT */}
              <div className="flex items-center gap-4 rounded-xl bg-gray-50 p-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-100 text-3xl font-bold text-blue-700">
                  {selectedStudent.passport_photo && !photoError ? (
                    <img
                      src={getStudentPhotoUrl(selectedStudent.passport_photo)}
                      alt={`${selectedStudent.full_name} passport`}
                      className="h-full w-full object-cover"
                      onError={() => setPhotoError(true)}
                    />
                  ) : (
                    selectedStudent.full_name?.charAt(0)?.toUpperCase() || "S"
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="truncate text-lg font-bold text-gray-800">
                    {selectedStudent.full_name}
                  </h3>

                  <p className="mt-1 break-all text-xs text-gray-500">
                    {selectedStudent.email}
                  </p>

                  <p className="mt-2 font-mono text-sm font-semibold text-primary">
                    {selectedStudent.admission_no || "No admission number"}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {currentClass(selectedStudent)}
                  </p>
                </div>
              </div>

              {/* PERSONAL INFORMATION */}
              <section>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-primary">
                  Personal Information
                </h3>

                <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                  <Detail label="Phone" value={selectedStudent.phone} />

                  <Detail label="Gender" value={selectedStudent.gender} />

                  <Detail
                    label="Date of Birth"
                    value={selectedStudent.date_of_birth}
                  />

                  <Detail
                    label="State of Origin"
                    value={selectedStudent.state_of_origin}
                  />

                  <Detail
                    label="Nationality"
                    value={selectedStudent.nationality}
                  />

                  <Detail
                    label="Previous School"
                    value={selectedStudent.previous_school}
                  />

                  <Detail label="Status" value={selectedStudent.status} />

                  <Detail
                    label="Enrolled Date"
                    value={selectedStudent.enrolled_at}
                  />

                  <div className="col-span-2">
                    <Detail
                      label="Residential Address"
                      value={selectedStudent.residential_address}
                    />
                  </div>
                </div>
              </section>

              <div className="h-px bg-gray-100" />

              {/* GUARDIAN INFORMATION */}
              <section>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-primary">
                  Parent / Guardian Information
                </h3>

                <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                  <Detail
                    label="Guardian Name"
                    value={
                      selectedStudent.guardian_name ||
                      selectedStudent.parent_name
                    }
                  />

                  <Detail
                    label="Relationship"
                    value={selectedStudent.guardian_relationship}
                  />

                  <Detail
                    label="Guardian Phone"
                    value={selectedStudent.guardian_phone}
                  />

                  <Detail
                    label="Guardian Email"
                    value={selectedStudent.guardian_email}
                  />

                  <div className="col-span-2">
                    <Detail
                      label="Guardian Address"
                      value={selectedStudent.guardian_address}
                    />
                  </div>
                </div>
              </section>

              <div className="h-px bg-gray-100" />

              {/* ACTION BUTTONS */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => editStudent(selectedStudent)}
                  className="flex-1 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white"
                >
                  Edit Student
                </button>

                <button
                  onClick={() => openTransfer(selectedStudent)}
                  className="flex-1 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white"
                >
                  Transfer Class
                </button>

                <button
                  onClick={() => deleteStudent(selectedStudent)}
                  disabled={deletingId === selectedStudent.id}
                  className="w-full rounded-lg bg-red-600 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {deletingId === selectedStudent.id
                    ? "Deleting..."
                    : "Delete Student"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRANSFER MODAL */}
      {showTransfer && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
            <div className="flex justify-between p-5">
              <h2 className="text-lg font-bold">Transfer Student</h2>

              <button
                onClick={() => setShowTransfer(false)}
                className="text-2xl text-gray-500"
              >
                ×
              </button>
            </div>

            <form onSubmit={transferStudent} className="space-y-4 p-5">
              <div>
                <p className="font-semibold">{selectedStudent.full_name}</p>

                <p className="text-xs text-gray-500">
                  Admission No: {selectedStudent.admission_no || "—"}
                </p>
              </div>

              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Current Class</p>

                <p className="font-semibold">{currentClass(selectedStudent)}</p>
              </div>

              <div>
                <label className={labelCls}>Select New Class *</label>

                <select
                  required
                  value={transferClass}
                  onChange={(e) => setTransferClass(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Select new class</option>

                  {classes
                    .filter(
                      (c) => String(c.id) !== String(selectedStudent.class_id),
                    )
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.level ? `(${c.level})` : ""}
                      </option>
                    ))}
                </select>
              </div>

              <p className="text-xs text-orange-600">
                The student's current class will be replaced with the new class.
              </p>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowTransfer(false)}
                  className="rounded-lg bg-gray-100 px-4 py-2 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={transferring}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {transferring ? "Transferring..." : "Confirm Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-gray-500">{label}</p>

      <p className="mt-1 break-words text-sm font-semibold text-gray-800">
        {value || "—"}
      </p>
    </div>
  );
}
