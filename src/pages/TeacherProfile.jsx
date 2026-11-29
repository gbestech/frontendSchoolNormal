import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";

// PHP/Apache project address.
// Do not use window.location.origin here because React runs on Vite.
const BACKEND_ROOT = "http://localhost/islamiyyah";

const getPhotoUrl = (photo) => {
  if (!photo || typeof photo !== "string") return "";

  const cleanPath = photo.trim();

  if (/^https?:\/\//i.test(cleanPath)) {
    return cleanPath;
  }

  if (cleanPath.startsWith("/")) {
    return `http://localhost${cleanPath}`;
  }

  return `${BACKEND_ROOT}/${cleanPath}`;
};

const initialForm = {
  full_name: "",
  email: "",
  phone: "",
  staff_id: "",
  gender: "",
  address: "",
  job_title: "Teacher",
  department: "",
  employment_type: "",
  employment_date: "",
};

export default function TeacherProfile() {
  const { user, refreshUser } = useAuth();

  const fileInputRef = useRef(null);

  const [form, setForm] = useState(initialForm);
  const [savedPhoto, setSavedPhoto] = useState("");
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teacher_profile.php");

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load your profile.",
        );
      }

      const profile = response.data.profile || response.data.data || {};

      setForm({
        full_name: profile.full_name || user?.full_name || "",
        email: profile.email || user?.email || "",
        phone: profile.phone || user?.phone || "",
        staff_id: profile.staff_id || "",
        gender: profile.gender || "",
        address: profile.address || "",
        job_title: profile.job_title || "Teacher",
        department: profile.department || "",
        employment_type: profile.employment_type || "",
        employment_date: profile.employment_date || "",
      });

      setSavedPhoto(getPhotoUrl(profile.photo));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePhotoChange = (e) => {
    const selectedFile = e.target.files?.[0];

    if (!selectedFile) return;

    setError("");
    setMessage("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Please select a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("Photo size must not exceed 5MB.");
      e.target.value = "";
      return;
    }

    if (photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }

    setPhoto(selectedFile);
    setPhotoPreview(URL.createObjectURL(selectedFile));
  };

  const clearSelectedPhoto = () => {
    if (photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }

    setPhoto(null);
    setPhotoPreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const formData = new FormData();

      formData.append("full_name", form.full_name.trim());
      formData.append("email", form.email.trim());
      formData.append("phone", form.phone.trim());
      formData.append("gender", form.gender);
      formData.append("address", form.address.trim());
      formData.append("job_title", form.job_title.trim());
      formData.append("department", form.department.trim());
      formData.append("employment_type", form.employment_type);
      formData.append("employment_date", form.employment_date);

      // Only attach a photo when a new one has been selected.
      if (photo) {
        formData.append("photo", photo, photo.name);
      }

      const response = await api.post("/teacher_profile.php", formData);

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to save your profile.",
        );
      }

      const updatedProfile = response.data.profile || response.data.data || {};

      setForm({
        full_name: updatedProfile.full_name || form.full_name,
        email: updatedProfile.email || form.email,
        phone: updatedProfile.phone || form.phone,
        staff_id: updatedProfile.staff_id || form.staff_id,
        gender: updatedProfile.gender || form.gender,
        address: updatedProfile.address || form.address,
        job_title: updatedProfile.job_title || form.job_title,
        department: updatedProfile.department || form.department,
        employment_type: updatedProfile.employment_type || form.employment_type,
        employment_date: updatedProfile.employment_date || form.employment_date,
      });

      if (updatedProfile.photo) {
        setSavedPhoto(getPhotoUrl(updatedProfile.photo));
      } else if (photo) {
        // The backend should return the saved photo path.
        // Reload the profile to obtain the actual saved path.
        const reloadResponse = await api.get("/teacher_profile.php");
        const reloadedProfile =
          reloadResponse.data?.profile || reloadResponse.data?.data || {};

        setSavedPhoto(getPhotoUrl(reloadedProfile.photo));
      }

      clearSelectedPhoto();
      setEditing(false);
      setMessage("Your profile has been saved successfully.");

      try {
        await refreshUser();
      } catch (refreshError) {
        console.error("Unable to refresh logged-in user:", refreshError);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    clearSelectedPhoto();
    setEditing(false);
    setMessage("");
    setError("");
    loadProfile();
  };

  const displayedPhoto = photoPreview || savedPhoto;

  if (loading) {
    return (
      <AppLayout>
        <div className="p-6 text-center text-gray-500">
          Loading your profile...
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
            <p className="mt-1 text-sm text-gray-500">
              View and update your personal and employment information.
            </p>
          </div>

          <Link
            to="/teacher/dashboard"
            className="text-sm font-semibold text-blue-600 hover:text-blue-800"
          >
            Back to Dashboard
          </Link>
        </div>

        {message && (
          <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Profile Photo */}
          <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100">
                {displayedPhoto ? (
                  <img
                    src={displayedPhoto}
                    alt="Teacher profile"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      console.error(
                        "Unable to load profile photo:",
                        e.currentTarget.src,
                      );
                    }}
                  />
                ) : (
                  <span className="text-4xl font-bold text-gray-400">
                    {(form.full_name || "T").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-lg font-bold text-gray-800">
                  Profile Photo
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  JPG, PNG, or WEBP. Maximum file size: 5MB.
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    disabled={saving}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Choose Photo
                  </button>

                  {photo && (
                    <button
                      type="button"
                      onClick={clearSelectedPhoto}
                      disabled={saving}
                      className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200"
                    >
                      Remove Selection
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Personal Information */}
          <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-5 text-lg font-bold text-gray-800">
              Personal Information
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Phone Number
                </label>
                <input
                  type="text"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Staff ID
                </label>
                <input
                  type="text"
                  name="staff_id"
                  value={form.staff_id}
                  readOnly
                  className="w-full rounded-lg bg-gray-100 px-4 py-3 text-gray-500 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Gender
                </label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                />
              </div>
            </div>
          </section>

          {/* Employment Information */}
          <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-5 text-lg font-bold text-gray-800">
              Employment Information
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Job Title
                </label>
                <input
                  type="text"
                  name="job_title"
                  value={form.job_title}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Department
                </label>
                <input
                  type="text"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Employment Type
                </label>
                <select
                  name="employment_type"
                  value={form.employment_type}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                >
                  <option value="">Select Employment Type</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Temporary">Temporary</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Employment Date
                </label>
                <input
                  type="date"
                  name="employment_date"
                  value={form.employment_date || ""}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70"
                />
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-wrap justify-end gap-3">
            {!editing ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setMessage("");
                  setError("");
                }}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Edit Profile
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="rounded-lg bg-gray-100 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
