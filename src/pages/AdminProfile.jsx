import { useEffect, useRef, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

export default function AdminProfile() {
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    role: "",
    status: "",
    created_at: "",
    passport_photo: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/profile.php");

      if (response.data.success) {
        setProfile(response.data.profile);
        setPhotoPreview(response.data.profile?.passport_photo || "");
      } else {
        setError(response.data.message || "Unable to load profile");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Unable to load profile. Please login again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.put("/profile.php", {
        full_name: profile.full_name,
        email: profile.email,
        phone: profile.phone || "",
      });

      if (response.data.success) {
        setSuccess(response.data.message);
        setEditing(false);
        await fetchProfile();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Unable to update profile",
      );
    } finally {
      setSaving(false);
    }
  };

  // Trigger the hidden file input
  const openFilePicker = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  // Handle selected file + instant preview
  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    setError("");
    setPhotoPreview(URL.createObjectURL(file));
    uploadPhoto(file);
  };

  // Upload to backend
  const uploadPhoto = async (file) => {
    try {
      setUploadingPhoto(true);
      setError("");
      setSuccess("");

      const formData = new FormData();
      formData.append("passport_photo", file);

      const response = await api.post("/profile.php", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data.success) {
        setSuccess(response.data.message || "Profile photo updated.");
        const newPath =
          response.data.passport_photo ||
          response.data.profile?.passport_photo ||
          "";
        if (newPath) {
          setProfile((prev) => ({ ...prev, passport_photo: newPath }));
          setPhotoPreview(newPath);
        }
      } else {
        throw new Error(response.data.message || "Upload failed.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to upload profile photo.",
      );
      // Revert preview back to the last known saved photo
      setPhotoPreview(profile.passport_photo || "");
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Build a full URL for the passport image
  const getPhotoUrl = (path) => {
    if (!path || typeof path !== "string") return "";
    if (/^https?:\/\//i.test(path)) return path;
    if (path.startsWith("blob:")) return path; // local preview
    return `http://localhost${path.startsWith("/") ? "" : "/"}${path}`;
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="text-sm font-medium text-gray-500">
              Loading profile...
            </p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl p-4 md:p-6">
        <div className="mb-6 flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
          <p className="text-sm text-gray-500">
            View and manage your administrator information.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span className="text-lg">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <span className="text-lg">✅</span>
            <span>{success}</span>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
          {/* Gradient header with passport upload */}
          <div className="relative bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 p-6 text-white md:p-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                {/* Avatar / passport */}
                <div className="relative">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-2xl font-bold text-blue-700 shadow-lg ring-4 ring-white/20">
                    {photoPreview ? (
                      <img
                        src={getPhotoUrl(photoPreview)}
                        alt="Profile"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      profile.full_name?.charAt(0)?.toUpperCase() || "A"
                    )}
                  </div>

                  {/* Upload button on the avatar */}
                  <button
                    type="button"
                    onClick={openFilePicker}
                    disabled={uploadingPhoto}
                    title="Change photo"
                    className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-blue-700 shadow ring-2 ring-white transition hover:bg-blue-50 disabled:opacity-60"
                  >
                    {uploadingPhoto ? (
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                    ) : (
                      <span className="text-sm">📷</span>
                    )}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                    Administrator
                  </p>
                  <h2 className="mt-1 text-2xl font-bold md:text-3xl">
                    {profile.full_name || "Unnamed Admin"}
                  </h2>
                  <p className="mt-1 text-sm text-blue-100">
                    {profile.role || "—"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-white/15 px-3 py-1 font-semibold backdrop-blur-sm">
                  Status: {profile.status || "—"}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 font-semibold backdrop-blur-sm">
                  Joined:{" "}
                  {profile.created_at
                    ? new Date(profile.created_at).toLocaleDateString()
                    : "—"}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="p-6 md:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  Personal Information
                </h3>
                <p className="text-sm text-gray-500">
                  Update your contact details below.
                </p>
              </div>

              {!editing && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  ✏️ Edit Profile
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={profile.full_name || ""}
                  onChange={handleChange}
                  disabled={!editing}
                  required
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={profile.email || ""}
                  onChange={handleChange}
                  disabled={!editing}
                  required
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Phone Number
                </label>
                <input
                  type="text"
                  name="phone"
                  value={profile.phone || ""}
                  onChange={handleChange}
                  disabled={!editing}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Role
                </label>
                <input
                  type="text"
                  value={profile.role || ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-100 px-4 py-3 text-sm text-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Account Status
                </label>
                <input
                  type="text"
                  value={profile.status || ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-100 px-4 py-3 text-sm capitalize text-gray-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Registration Date
                </label>
                <input
                  type="text"
                  value={
                    profile.created_at
                      ? new Date(profile.created_at).toLocaleDateString()
                      : ""
                  }
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-100 px-4 py-3 text-sm text-gray-600"
                />
              </div>
            </div>

            {editing && (
              <div className="mt-8 flex flex-wrap gap-3 border-t border-gray-100 pt-6">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    fetchProfile();
                  }}
                  className="rounded-xl bg-gray-100 px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-200"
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
