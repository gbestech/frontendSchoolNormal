import { useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

export default function ChangePassword() {
  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [receivedFields, setReceivedFields] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
    setReceivedFields(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setReceivedFields(null);

    if (
      form.current_password === "" ||
      form.new_password === "" ||
      form.confirm_password === ""
    ) {
      setError("Please enter all three password fields.");
      return;
    }

    if (form.new_password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (form.new_password !== form.confirm_password) {
      setError("Your new password and confirmation do not match.");
      return;
    }

    if (form.current_password === form.new_password) {
      setError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        current_password: form.current_password,
        new_password: form.new_password,
        confirm_password: form.confirm_password,
      };

      const response = await api.post("/change_password.php", payload, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.data?.success) {
        setError(response.data?.message || "Unable to change your password.");

        if (response.data?.received_fields) {
          setReceivedFields(response.data.received_fields);
        }

        return;
      }

      setSuccess(
        response.data.message || "Your password has been changed successfully.",
      );

      setForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (err) {
      const responseData = err.response?.data;

      setError(
        responseData?.message ||
          "Unable to connect to the server. Please try again.",
      );

      if (responseData?.received_fields) {
        setReceivedFields(responseData.received_fields);
      }

      console.error("Change password error:", responseData || err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Change Password
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Update your account password securely.
            </p>
          </div>

          <Link
            to="/teacher/dashboard"
            className="text-sm font-semibold text-blue-600 hover:text-blue-800"
          >
            Back to Dashboard
          </Link>
        </div>

        {success && (
          <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {receivedFields && (
          <div className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
            <p className="mb-2 font-bold">Password fields received by PHP:</p>

            <p>
              Current Password:{" "}
              {receivedFields.current_password ? "Received" : "Missing"}
            </p>

            <p>
              New Password:{" "}
              {receivedFields.new_password ? "Received" : "Missing"}
            </p>

            <p>
              Confirm Password:{" "}
              {receivedFields.confirm_password ? "Received" : "Missing"}
            </p>
          </div>
        )}

        <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-gray-800">
              Account Security
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Enter your current password and choose a new one.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Current Password
              </label>

              <input
                type={showPasswords ? "text" : "password"}
                name="current_password"
                value={form.current_password}
                onChange={handleChange}
                autoComplete="current-password"
                placeholder="Enter your current password"
                disabled={saving}
                required
                className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                New Password
              </label>

              <input
                type={showPasswords ? "text" : "password"}
                name="new_password"
                value={form.new_password}
                onChange={handleChange}
                autoComplete="new-password"
                placeholder="Enter your new password"
                disabled={saving}
                required
                minLength={8}
                className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />

              <p className="mt-1 text-xs text-gray-500">
                Minimum of 8 characters.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Confirm New Password
              </label>

              <input
                type={showPasswords ? "text" : "password"}
                name="confirm_password"
                value={form.confirm_password}
                onChange={handleChange}
                autoComplete="new-password"
                placeholder="Enter your new password again"
                disabled={saving}
                required
                className="w-full rounded-lg bg-gray-50 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={showPasswords}
                onChange={(e) => setShowPasswords(e.target.checked)}
                className="h-4 w-4"
              />
              Show passwords
            </label>

            <div className="flex flex-wrap justify-end gap-3 pt-3">
              <Link
                to="/teacher/dashboard"
                className="rounded-lg bg-gray-100 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Updating..." : "Change Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
