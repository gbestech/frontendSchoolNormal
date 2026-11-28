import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";

export default function ParentChildren() {
  const { user } = useAuth();
  const children = user?.children || [];

  return (
    <AppLayout title="My Children">
      {children.length === 0 ? (
        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center">
          <div className="text-4xl mb-2">👨‍👩‍👧</div>

          <h2 className="text-lg font-semibold text-gray-800">
            No children linked yet
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            No student has been linked to your parent account yet. Please
            contact the school administrator.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">
              Linked Students ({children.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3 text-left">Name</th>
                  <th className="px-5 py-3 text-left">Admission No</th>
                  <th className="px-5 py-3 text-left">Class</th>
                  <th className="px-5 py-3 text-left">Relationship</th>
                </tr>
              </thead>

              <tbody>
                {children.map((child) => (
                  <tr
                    key={child.id}
                    className="border-t border-gray-100 hover:bg-gray-50"
                  >
                    <td className="px-5 py-3 font-medium text-gray-800">
                      {child.full_name}
                    </td>

                    <td className="px-5 py-3 font-mono text-xs">
                      {child.admission_no || "—"}
                    </td>

                    <td className="px-5 py-3">{child.class_name || "—"}</td>

                    <td className="px-5 py-3">
                      <span className="inline-block bg-primary/10 text-primary text-xs px-2 py-1 rounded">
                        {child.relationship || "Parent"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
