import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { adminApi } from "../api";

export default function AdminUsers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const role = searchParams.get("role") || "";

  const load = async () => {
    setLoading(true);
    try {
      const r = await adminApi.users(role || undefined);
      setUsers(r.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [role]);

  async function remove(id) {
    if (!confirm("Delete this user permanently?")) return;
    try {
      await adminApi.deleteUser(id);
      await load();
    } catch (err) {
      alert(err.response?.data?.error || "Delete failed");
    }
  }

  const tabs = [
    { value: "", label: "All" },
    { value: "student", label: "Students" },
    { value: "parent", label: "Parents" },
    { value: "teacher", label: "Teachers" },
    { value: "admin", label: "Admins" },
  ];

  return (
    <AppLayout title="Manage Users">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-sm font-semibold text-gray-700">
            Users ({users.length})
          </h2>
          <div className="flex gap-1">
            {tabs.map((t) => (
              <button
                key={t.value}
                onClick={() =>
                  setSearchParams(t.value ? { role: t.value } : {})
                }
                className={`px-3 py-1.5 text-xs rounded-md font-semibold transition ${
                  role === t.value
                    ? "bg-primary text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-gray-500">Loading...</p>
        ) : users.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            No users in this category.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-2 text-left">Name</th>
                <th className="px-5 py-2 text-left">Email</th>
                <th className="px-5 py-2 text-left">Role</th>
                <th className="px-5 py-2 text-left">Status</th>
                <th className="px-5 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-t border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-5 py-3 font-medium">{u.full_name}</td>
                  <td className="px-5 py-3 text-gray-600">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className="text-xs bg-gray-100 px-2 py-0.5 rounded capitalize">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${
                        u.status === "active"
                          ? "bg-green-100 text-green-700"
                          : u.status === "pending"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-red-100 text-red-700"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => remove(u.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AppLayout>
  );
}
