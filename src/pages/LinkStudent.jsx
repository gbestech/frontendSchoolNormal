import { useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { userApi } from "../api";
import { useAuth } from "../context/AuthContext";

export default function LinkStudent() {
  const { reload } = useAuth();
  const [inviteCode, setInviteCode] = useState("");
  const [relationship, setRelationship] = useState("Parent");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await userApi.linkStudent(inviteCode.trim(), relationship);
      if (res.data.success) {
        setSuccess("Student linked successfully!");
        setInviteCode("");
        await reload();
      } else {
        setError(res.data.error || "Failed to link student");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppLayout title="Link Student">
      <div className="max-w-xl bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold">Link a Student</h2>
        <p className="text-xs text-gray-500 mt-1 mb-5">
          Enter the invite code your child received when they registered.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-semibold mb-1 block">
              Invite Code *
            </label>
            <input
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. A1B2C3D4"
              maxLength={12}
              className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono uppercase focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="text-sm font-semibold mb-1 block">
              Relationship
            </label>
            <select
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:outline-none"
            >
              <option>Parent</option>
              <option>Father</option>
              <option>Mother</option>
              <option>Guardian</option>
            </select>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && (
            <div className="p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
              ✅ {success}{" "}
              <Link to="/parent/children" className="underline font-medium">
                View children
              </Link>
            </div>
          )}

          <button
            disabled={loading}
            className="bg-primary hover:bg-primary-dark text-white px-5 py-2 rounded-md font-semibold disabled:opacity-60 transition"
          >
            {loading ? "Linking..." : "Link Student"}
          </button>
        </form>

        <div className="mt-6 p-4 bg-gray-50 rounded-md text-xs text-gray-600">
          <p className="font-semibold mb-1">💡 Don't have an invite code?</p>
          <p>
            Ask your child to check their dashboard — it shows the code on their
            overview page. Or contact the school admin.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
