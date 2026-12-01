import { useCallback, useEffect, useRef, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

const getPhotoUrl = (path) => {
  if (!path) return "";

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const baseURL = api.defaults?.baseURL || window.location.origin;

  try {
    const origin = new URL(baseURL, window.location.origin).origin;

    return new URL(path.startsWith("/") ? path : `/${path}`, origin).toString();
  } catch {
    return path;
  }
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

export default function StudentDetails() {
  const [student, setStudent] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
  });

  const [passportPhoto, setPassportPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const fileInputRef = useRef(null);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student_profile.php");

      if (!response.data?.success || !response.data?.student) {
        throw new Error(
          response.data?.error || "Unable to load student profile.",
        );
      }

      const data = response.data.student;

      setStudent(data);

      setFormData({
        full_name: data.full_name || "",
        email: data.email || "",
        phone: data.phone || "",
      });

      setPhotoPreview(getPhotoUrl(data.passport_photo));
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    return () => {
      if (photoPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError("Passport photograph must not exceed 3MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setPassportPhoto(file);

    const previewURL = URL.createObjectURL(file);
    setPhotoPreview(previewURL);
  };

  const handleEdit = () => {
    if (!student) return;

    setFormData({
      full_name: student.full_name || "",
      email: student.email || "",
      phone: student.phone || "",
    });

    setPassportPhoto(null);
    setPhotoPreview(getPhotoUrl(student.passport_photo));

    setError("");
    setSuccess("");
    setEditing(true);
  };

  const handleCancel = () => {
    setFormData({
      full_name: student?.full_name || "",
      email: student?.email || "",
      phone: student?.phone || "",
    });

    setPassportPhoto(null);
    setPhotoPreview(getPhotoUrl(student?.passport_photo));

    setError("");
    setEditing(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!formData.full_name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!formData.email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = new FormData();

      payload.append("full_name", formData.full_name.trim());
      payload.append("email", formData.email.trim());
      payload.append("phone", formData.phone.trim());

      if (passportPhoto) {
        payload.append("passport_photo", passportPhoto);
      }

      const response = await api.post("/student_profile.php", payload);

      if (!response.data?.success) {
        throw new Error(response.data?.error || "Unable to update profile.");
      }

      const updatedStudent = response.data.student;

      setStudent(updatedStudent);

      setFormData({
        full_name: updatedStudent.full_name || "",
        email: updatedStudent.email || "",
        phone: updatedStudent.phone || "",
      });

      setPhotoPreview(getPhotoUrl(updatedStudent.passport_photo));

      setPassportPhoto(null);
      setEditing(false);

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Something went wrong while updating your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="My Profile">
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="mt-4 text-gray-500">Loading your profile...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!student) {
    return (
      <AppLayout title="My Profile">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
          <div className="text-5xl">👤</div>

          <h2 className="mt-4 text-xl font-bold text-gray-800">
            Profile Not Available
          </h2>

          <p className="mt-2 text-gray-500">
            {error || "Your student profile could not be loaded."}
          </p>

          <button
            onClick={loadProfile}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="My Profile">
      <div className="space-y-6">
        {/* Messages */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span className="text-lg">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <span className="text-lg">✅</span>
            <span>{success}</span>
          </div>
        )}

        {/* Gradient Hero Header */}
        <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 shadow-lg">
          <div className="flex flex-col items-center gap-5 p-6 text-white sm:flex-row sm:p-8">
            {/* Avatar with camera button */}
            <div className="relative">
              <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 text-5xl ring-4 ring-white/25 backdrop-blur-sm">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt={student.full_name || "Student"}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="text-white/80">👤</span>
                )}
              </div>

              {editing && (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Change photo"
                    className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-white text-blue-700 shadow-lg ring-2 ring-white transition hover:bg-blue-50"
                  >
                    📷
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                Student Profile
              </p>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                {student.full_name || "Student"}
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                {student.email || "No email address"}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs sm:justify-start">
                <span
                  className={`rounded-full px-3 py-1 font-semibold ${
                    String(student.status).toLowerCase() === "active"
                      ? "bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/30"
                      : "bg-white/15 text-white/90 ring-1 ring-white/20"
                  }`}
                >
                  Status: {student.status || "Unknown"}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 font-semibold ring-1 ring-white/20">
                  Joined: {formatDate(student.created_at)}
                </span>
              </div>
            </div>

            {!editing && (
              <button
                type="button"
                onClick={handleEdit}
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
              >
                ✏️ Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Personal Information Card */}
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
          <div className="border-b border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-800">
              Personal Information
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your registered personal and account information.
            </p>
          </div>

          <form onSubmit={handleSave} className="p-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Full Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Full Name
                </label>

                {editing ? (
                  <input
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                  />
                ) : (
                  <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-800">
                    {student.full_name || "Not provided"}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Email Address
                </label>

                {editing ? (
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                  />
                ) : (
                  <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-800">
                    {student.email || "Not provided"}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Phone Number
                </label>

                {editing ? (
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                  />
                ) : (
                  <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-800">
                    {student.phone || "Not provided"}
                  </p>
                )}
              </div>

              {/* Account Status */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Account Status
                </label>

                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm capitalize text-gray-800">
                  {student.status || "Unknown"}
                </p>
              </div>

              {/* Account Created */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Account Created
                </label>

                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-800">
                  {formatDate(student.created_at)}
                </p>
              </div>
            </div>

            {/* Passport preview hint while editing */}
            {editing && passportPhoto && (
              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                Selected new photo: <strong>{passportPhoto.name}</strong> — it
                will be uploaded when you click <em>Save Changes</em>.
              </div>
            )}

            {/* Save and Cancel */}
            {editing && (
              <div className="mt-8 flex flex-wrap gap-3 border-t border-gray-100 pt-6">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="rounded-xl bg-gray-100 px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
