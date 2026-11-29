import { useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

export default function AdminPermissions() {
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [rolePermissions, setRolePermissions] = useState({});
  const [staff, setStaff] = useState([]);

  const [selectedRole, setSelectedRole] = useState("");
  const [selectedStaff, setSelectedStaff] = useState("");
  const [userOverrides, setUserOverrides] = useState({});

  const [activeTab, setActiveTab] = useState("roles");
  const [loading, setLoading] = useState(true);
  const [staffLoading, setStaffLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ============================================
  // LOAD ROLES, PERMISSIONS AND STAFF
  // ============================================

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin_permissions.php");

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            response.data?.error ||
            "Unable to load permissions.",
        );
      }

      const data = response.data;

      setRoles(data.roles || []);
      setPermissions(data.permissions || []);
      setRolePermissions(data.role_permissions || {});
      setStaff(data.staff || []);

      if (data.roles?.length) {
        setSelectedRole(String(data.roles[0].id));
      }

      if (data.staff?.length) {
        setSelectedStaff(String(data.staff[0].id));
      } else {
        setSelectedStaff("");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to load permission settings.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ============================================
  // GROUP PERMISSIONS BY MODULE
  // ============================================

  const groupedPermissions = useMemo(() => {
    return permissions.reduce((groups, permission) => {
      const module = permission.module || "Other";

      if (!groups[module]) {
        groups[module] = [];
      }

      groups[module].push(permission);

      return groups;
    }, {});
  }, [permissions]);

  // ============================================
  // CURRENT ROLE PERMISSIONS
  // ============================================

  const currentRolePermissions = (
    rolePermissions[Number(selectedRole)] || []
  ).map(Number);

  const isRolePermissionSelected = (permissionId) => {
    return currentRolePermissions.includes(Number(permissionId));
  };

  const toggleRolePermission = (permissionId) => {
    const roleId = Number(selectedRole);
    const id = Number(permissionId);

    setRolePermissions((previous) => {
      const current = (previous[roleId] || []).map(Number);

      const updated = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];

      return {
        ...previous,
        [roleId]: updated,
      };
    });

    setSuccess("");
  };

  const toggleModulePermissions = (modulePermissions, checked) => {
    const roleId = Number(selectedRole);
    const moduleIds = modulePermissions.map((item) => Number(item.id));

    setRolePermissions((previous) => {
      const current = (previous[roleId] || []).map(Number);

      const updated = checked
        ? [...new Set([...current, ...moduleIds])]
        : current.filter((id) => !moduleIds.includes(id));

      return {
        ...previous,
        [roleId]: updated,
      };
    });

    setSuccess("");
  };

  // ============================================
  // SAVE ROLE PERMISSIONS
  // ============================================

  const saveRolePermissions = async () => {
    if (!selectedRole) {
      setError("Please select a role.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.post("/admin_permissions.php", {
        action: "save_role_permissions",
        role_id: Number(selectedRole),
        permission_ids: currentRolePermissions,
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            response.data?.error ||
            "Unable to save role permissions.",
        );
      }

      setSuccess(
        response.data.message || "Role permissions saved successfully.",
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to save role permissions.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // LOAD INDIVIDUAL STAFF OVERRIDES
  // ============================================

  useEffect(() => {
    if (!selectedStaff) {
      setUserOverrides({});
      return;
    }

    const loadOverrides = async () => {
      try {
        setStaffLoading(true);
        setError("");
        setSuccess("");

        const response = await api.get(
          `/admin_permissions.php?user_id=${selectedStaff}`,
        );

        if (!response.data?.success) {
          throw new Error(
            response.data?.message ||
              response.data?.error ||
              "Unable to load staff permissions.",
          );
        }

        const overrides = {};

        (response.data.user_overrides || []).forEach((item) => {
          overrides[Number(item.permission_id)] = item.effect;
        });

        setUserOverrides(overrides);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.response?.data?.error ||
            err.message ||
            "Unable to load individual permissions.",
        );
      } finally {
        setStaffLoading(false);
      }
    };

    loadOverrides();
  }, [selectedStaff]);

  // ============================================
  // CHANGE INDIVIDUAL PERMISSION
  // ============================================

  const changeUserOverride = (permissionId, effect) => {
    const id = Number(permissionId);

    setUserOverrides((previous) => {
      const updated = { ...previous };

      if (effect === "inherit") {
        delete updated[id];
      } else {
        updated[id] = effect;
      }

      return updated;
    });

    setSuccess("");
  };

  // ============================================
  // SAVE INDIVIDUAL STAFF PERMISSIONS
  // ============================================

  const saveUserOverrides = async () => {
    if (!selectedStaff) {
      setError("Please select a staff member.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const overrides = Object.entries(userOverrides).map(
        ([permissionId, effect]) => ({
          permission_id: Number(permissionId),
          effect,
        }),
      );

      const response = await api.post("/admin_permissions.php", {
        action: "save_user_overrides",
        user_id: Number(selectedStaff),
        overrides,
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            response.data?.error ||
            "Unable to save individual permissions.",
        );
      }

      setSuccess(
        response.data.message ||
          "Individual staff permissions saved successfully.",
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to save individual permissions.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // RESET INDIVIDUAL OVERRIDES
  // ============================================

  const resetUserOverrides = async () => {
    if (!selectedStaff) {
      setError("Please select a staff member.");
      return;
    }

    const confirmed = window.confirm(
      "Reset all individual permission overrides for this staff member? Their role permissions will apply again.",
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.post("/admin_permissions.php", {
        action: "reset_user_overrides",
        user_id: Number(selectedStaff),
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            response.data?.error ||
            "Unable to reset permissions.",
        );
      }

      setUserOverrides({});

      setSuccess(
        response.data.message || "Individual overrides have been reset.",
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to reset individual permissions.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // RENDER PERMISSION MODULE
  // ============================================

  const renderPermissionModules = (mode) => {
    return Object.entries(groupedPermissions).map(
      ([module, modulePermissions]) => {
        const selectedCount =
          mode === "roles"
            ? modulePermissions.filter((permission) =>
                isRolePermissionSelected(permission.id),
              ).length
            : modulePermissions.filter(
                (permission) =>
                  userOverrides[Number(permission.id)] === "grant",
              ).length;

        return (
          <section key={module} className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold capitalize text-gray-800">
                  {module.replaceAll("_", " ")}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {modulePermissions.length} permissions
                </p>
              </div>

              {mode === "roles" ? (
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-600">
                  <input
                    type="checkbox"
                    checked={
                      modulePermissions.length > 0 &&
                      selectedCount === modulePermissions.length
                    }
                    onChange={(event) =>
                      toggleModulePermissions(
                        modulePermissions,
                        event.target.checked,
                      )
                    }
                    className="h-4 w-4 accent-green-600"
                  />
                  Select all
                </label>
              ) : (
                <span className="text-xs text-gray-500">
                  {selectedCount} granted individually
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {modulePermissions.map((permission) => (
                <div key={permission.id} className="rounded-xl bg-gray-50 p-3">
                  <div className="mb-2 flex items-start gap-2">
                    {mode === "roles" ? (
                      <input
                        type="checkbox"
                        checked={isRolePermissionSelected(permission.id)}
                        onChange={() => toggleRolePermission(permission.id)}
                        className="mt-1 h-4 w-4 accent-green-600"
                      />
                    ) : (
                      <span className="mt-1 text-xs text-gray-400">
                        <span className="sr-only">Individual permission</span>
                        <span aria-hidden="true">●</span>
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-gray-800">
                        {permission.permission_key}
                      </p>

                      {permission.description && (
                        <p className="mt-1 text-xs text-gray-500">
                          {permission.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {mode === "staff" && (
                    <select
                      value={userOverrides[Number(permission.id)] || "inherit"}
                      onChange={(event) =>
                        changeUserOverride(permission.id, event.target.value)
                      }
                      className="w-full rounded-lg bg-white px-3 py-2 text-xs text-gray-700 outline-none focus:ring-2 focus:ring-green-600"
                    >
                      <option value="inherit">Use role permission</option>
                      <option value="grant">Grant permission</option>
                      <option value="deny">Deny permission</option>
                    </select>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      },
    );
  };

  // ============================================
  // PAGE
  // ============================================

  return (
    <AppLayout title="Permission Management">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Permission Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage what roles and individual staff members can access.
          </p>
        </div>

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

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading permission settings...
          </div>
        ) : (
          <>
            {/* SUMMARY */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Available Roles</p>
                <p className="mt-2 text-2xl font-bold text-gray-800">
                  {roles.length}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Available Permissions</p>
                <p className="mt-2 text-2xl font-bold text-gray-800">
                  {permissions.length}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Staff Accounts</p>
                <p className="mt-2 text-2xl font-bold text-gray-800">
                  {staff.length}
                </p>
              </div>
            </div>

            {/* TABS */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("roles");
                  setError("");
                  setSuccess("");
                }}
                className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  activeTab === "roles"
                    ? "bg-primary text-white"
                    : "bg-white text-gray-600 hover:bg-gray-100"
                }`}
              >
                Role Permissions
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("staff");
                  setError("");
                  setSuccess("");
                }}
                className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  activeTab === "staff"
                    ? "bg-primary text-white"
                    : "bg-white text-gray-600 hover:bg-gray-100"
                }`}
              >
                Individual Staff Permissions
              </button>
            </div>

            {/* ROLE PERMISSIONS */}
            {activeTab === "roles" && (
              <div className="space-y-5">
                <section className="rounded-2xl bg-white p-5 shadow-sm">
                  <label
                    htmlFor="permissionRole"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Select Role
                  </label>

                  <select
                    id="permissionRole"
                    value={selectedRole}
                    onChange={(event) => {
                      setSelectedRole(event.target.value);
                      setError("");
                      setSuccess("");
                    }}
                    className="w-full max-w-md rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-green-600"
                  >
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name
                          .replaceAll("_", " ")
                          .replace(/\b\w/g, (letter) => letter.toUpperCase())}
                      </option>
                    ))}
                  </select>

                  <p className="mt-3 text-xs text-gray-500">
                    Select the permissions that should be available to everyone
                    assigned to this role.
                  </p>

                  <p className="mt-2 text-sm font-semibold text-green-700">
                    {currentRolePermissions.length} of {permissions.length}{" "}
                    permissions selected
                  </p>
                </section>

                {renderPermissionModules("roles")}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={saveRolePermissions}
                    disabled={saving || !selectedRole}
                    className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Role Permissions"}
                  </button>
                </div>
              </div>
            )}

            {/* INDIVIDUAL STAFF PERMISSIONS */}
            {activeTab === "staff" && (
              <div className="space-y-5">
                <section className="rounded-2xl bg-white p-5 shadow-sm">
                  <label
                    htmlFor="permissionStaff"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Select Staff Member
                  </label>

                  <select
                    id="permissionStaff"
                    value={selectedStaff}
                    onChange={(event) => {
                      setSelectedStaff(event.target.value);
                      setError("");
                      setSuccess("");
                    }}
                    className="w-full max-w-md rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-green-600"
                  >
                    <option value="">Select staff member</option>

                    {staff.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name} —{" "}
                        {person.job_title || person.role_name}
                      </option>
                    ))}
                  </select>

                  {selectedStaff && (
                    <div className="mt-4 rounded-xl bg-gray-50 p-4">
                      {(() => {
                        const person = staff.find(
                          (item) => String(item.id) === selectedStaff,
                        );

                        if (!person) return null;

                        return (
                          <>
                            <p className="font-semibold text-gray-800">
                              {person.full_name}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              {person.email}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              Role: {person.role_name}
                            </p>

                            {person.department && (
                              <p className="mt-1 text-sm text-gray-500">
                                Department: {person.department}
                              </p>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}

                  <p className="mt-3 text-xs text-gray-500">
                    Grant or deny a permission for this staff member only. Use
                    "Use role permission" to remove an individual override.
                  </p>
                </section>

                {!staff.length ? (
                  <div className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                    No staff accounts were found.
                  </div>
                ) : staffLoading ? (
                  <div className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                    Loading individual permissions...
                  </div>
                ) : (
                  <>
                    {renderPermissionModules("staff")}

                    <div className="flex flex-wrap justify-end gap-3">
                      <button
                        type="button"
                        onClick={resetUserOverrides}
                        disabled={saving || !selectedStaff}
                        className="rounded-xl bg-gray-100 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-60"
                      >
                        Reset Overrides
                      </button>

                      <button
                        type="button"
                        onClick={saveUserOverrides}
                        disabled={saving || !selectedStaff}
                        className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {saving ? "Saving..." : "Save Staff Permissions"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
