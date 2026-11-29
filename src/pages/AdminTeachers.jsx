import { useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { adminApi, staffApi, roleApi } from "../api";

const emptyForm = {
  full_name: "",
  email: "",
  phone: "",
  password: "",
  role_id: "",
  staff_id: "",
  job_title: "",
  department: "",
  employment_type: "Full-time",
  employment_date: "",
  gender: "",
  address: "",
  class_id: "",
};

const emptyRoleForm = {
  name: "",
  description: "",
};

const getRows = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.staff)) return data.staff;
  if (Array.isArray(data?.roles)) return data.roles;
  if (Array.isArray(data?.teachers)) return data.teachers;
  if (Array.isArray(data?.classes)) return data.classes;

  return [];
};

const getError = (err) =>
  err.response?.data?.error ||
  err.response?.data?.message ||
  err.message ||
  "Request failed";

const getRoleName = (person, roles) => {
  if (typeof person.role === "string") return person.role;
  if (person.role?.name) return person.role.name;

  const roleId = person.role_id ?? person.role?.id;

  const matchedRole = roles.find((role) => String(role.id) === String(roleId));

  return matchedRole?.name || "Staff";
};

const isTeacher = (person, roles) =>
  getRoleName(person, roles).toLowerCase().includes("teacher");

export default function AdminTeachers() {
  const [staff, setStaff] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [classes, setClasses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showRoleForm, setShowRoleForm] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeTeacher, setActiveTeacher] = useState(null);
  const [selectedClasses, setSelectedClasses] = useState([]);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [form, setForm] = useState(emptyForm);
  const [roleForm, setRoleForm] = useState(emptyRoleForm);

  // Load each endpoint independently.
  const load = async () => {
    setLoading(true);
    setError("");

    const errors = [];

    const requests = [
      {
        name: "Staff",
        run: () => staffApi.getAll(),
        update: (response) => setStaff(getRows(response)),
      },
      {
        name: "Roles",
        run: () => roleApi.getAll(),
        update: (response) => setRoles(getRows(response)),
      },
      {
        name: "Classes",
        run: () => adminApi.classes(),
        update: (response) => setClasses(getRows(response)),
      },
      {
        name: "Teachers",
        run: () => adminApi.teachers(),
        update: (response) => setTeachers(getRows(response)),
      },
    ];

    await Promise.all(
      requests.map(async (request) => {
        try {
          const response = await request.run();
          request.update(response);
        } catch (err) {
          const message = getError(err);
          errors.push(`${request.name}: ${message}`);
          console.error(`${request.name} API error:`, err);
        }
      }),
    );

    if (errors.length) {
      setError(errors.join(" | "));
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const setField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const allStaff = useMemo(() => {
    const combined = [...staff];

    teachers.forEach((teacher) => {
      const exists = combined.some(
        (person) => String(person.id) === String(teacher.id),
      );

      if (!exists) combined.push(teacher);
    });

    return combined;
  }, [staff, teachers]);

  const filteredStaff = useMemo(() => {
    return allStaff.filter((person) => {
      const roleName = getRoleName(person, roles);

      const searchable = [
        person.full_name,
        person.email,
        person.phone,
        person.staff_id,
        person.job_title,
        person.department,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchable.includes(search.toLowerCase());

      const matchesRole =
        roleFilter === "all" ||
        roleName.toLowerCase() === roleFilter.toLowerCase();

      return matchesSearch && matchesRole;
    });
  }, [allStaff, roles, search, roleFilter]);

  const teacherCount = allStaff.filter((person) =>
    isTeacher(person, roles),
  ).length;

  const getAssignedIds = (teacher) => {
    if (Array.isArray(teacher.assigned_classes)) {
      return teacher.assigned_classes.map((item) =>
        String(typeof item === "object" ? item.id : item),
      );
    }

    if (Array.isArray(teacher.class_ids)) {
      return teacher.class_ids.map(String);
    }

    return classes
      .filter((item) => String(item.teacher_id) === String(teacher.id))
      .map((item) => String(item.id));
  };

  const openAssignment = (teacher) => {
    setActiveTeacher(teacher);
    setSelectedClasses(getAssignedIds(teacher));
  };

  const toggleClass = (classId) => {
    const id = String(classId);

    setSelectedClasses((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  async function saveAssignments() {
    if (!activeTeacher) return;

    setSaving(true);
    setError("");

    try {
      await adminApi.assignTeacher(activeTeacher.id, selectedClasses);

      setActiveTeacher(null);
      setSelectedClasses([]);

      setSuccess("Class assignments saved successfully.");

      await load();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function unassignAll(teacher) {
    const confirmed = window.confirm(
      `Remove all class assignments for ${teacher.full_name}?`,
    );

    if (!confirmed) return;

    setError("");

    try {
      await adminApi.assignTeacher(teacher.id, 0);

      setSuccess("All class assignments removed.");

      await load();
    } catch (err) {
      setError(getError(err));
    }
  }

  const resetForm = () => {
    setForm(emptyForm);
  };

  // Create a new role.
  async function createRole(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const name = roleForm.name.trim();
    const description = roleForm.description.trim();

    if (!name) {
      setError("Please enter a role name.");
      return;
    }

    const duplicate = roles.some(
      (role) => role.name?.toLowerCase() === name.toLowerCase(),
    );

    if (duplicate) {
      setError("This role already exists.");
      return;
    }

    setSaving(true);

    try {
      const response = await roleApi.create({
        name,
        description,
      });

      const result = response?.data ?? response;

      if (result?.success === false) {
        throw new Error(result.message || "Unable to create role.");
      }

      const newRole = result?.role ?? result?.data?.role ?? null;

      setRoleForm(emptyRoleForm);
      setShowRoleForm(false);

      await load();

      // Automatically select the newly created role when available.
      if (newRole?.id) {
        setForm((prev) => ({
          ...prev,
          role_id: String(newRole.id),
        }));
      }

      setSuccess(`Role "${name}" created successfully.`);
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  // Register staff member.
  async function createStaff(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.role_id) {
      setError("Please select a staff role.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    const selectedRole = roles.find(
      (role) => String(role.id) === String(form.role_id),
    );

    if (!selectedRole) {
      setError("The selected role could not be found.");
      return;
    }

    const roleIsTeacher = selectedRole.name?.toLowerCase().includes("teacher");

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      role_id: Number(form.role_id),
      staff_id: form.staff_id.trim(),
      job_title: form.job_title.trim(),
      department: form.department.trim(),
      employment_type: form.employment_type,
      employment_date: form.employment_date,
      gender: form.gender,
      address: form.address.trim(),
    };

    setSaving(true);

    try {
      const response = await staffApi.create(payload);
      const result = response?.data ?? response;

      if (result?.success === false) {
        throw new Error(
          result.message || result.error || "Unable to register staff.",
        );
      }

      const newUserId =
        result?.user_id ??
        result?.staff_id ??
        result?.id ??
        result?.data?.user_id ??
        result?.data?.id;

      if (roleIsTeacher && form.class_id && newUserId) {
        await adminApi.assignTeacher(newUserId, [form.class_id]);
      }

      const registeredName = form.full_name;

      setShowForm(false);
      resetForm();

      setSuccess(
        `${registeredName} registered successfully as ${selectedRole.name}.`,
      );

      await load();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg bg-gray-50 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary";

  const labelCls = "mb-1.5 block text-sm font-medium text-gray-600";

  const selectedRole = roles.find(
    (role) => String(role.id) === String(form.role_id),
  );

  const roleIsTeacher = selectedRole?.name?.toLowerCase().includes("teacher");

  return (
    <AppLayout title="Manage Staff">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Staff Management
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Register teachers and other school staff, create roles and assign
              classes.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setShowRoleForm((value) => !value);
                setShowForm(false);
                setError("");
                setSuccess("");
              }}
              className="rounded-lg bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              {showRoleForm ? "Cancel Role Creation" : "+ Create Role"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm((value) => !value);
                setShowRoleForm(false);
                setError("");
                setSuccess("");
              }}
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              {showForm ? "Cancel Registration" : "+ Register Staff"}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Create Role Form */}
        {showRoleForm && (
          <form
            onSubmit={createRole}
            className="space-y-4 rounded-xl bg-white p-5 shadow-sm sm:p-6"
          >
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                Create New Role
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Add a new staff role that can be selected during staff
                registration.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelCls}>Role Name *</label>
                <input
                  required
                  value={roleForm.name}
                  onChange={(e) =>
                    setRoleForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className={inputCls}
                  placeholder="e.g. Bursar, Librarian, Accountant"
                />
              </div>

              <div>
                <label className={labelCls}>Description</label>
                <input
                  value={roleForm.description}
                  onChange={(e) =>
                    setRoleForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className={inputCls}
                  placeholder="Brief description of this role"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
              >
                {saving ? "Creating..." : "Save Role"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRoleForm(false);
                  setRoleForm(emptyRoleForm);
                  setError("");
                }}
                className="rounded-lg bg-gray-100 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Staff</p>
            <h3 className="mt-2 text-2xl font-bold text-gray-800">
              {allStaff.length}
            </h3>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Teachers</p>
            <h3 className="mt-2 text-2xl font-bold text-gray-800">
              {teacherCount}
            </h3>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Other Staff</p>
            <h3 className="mt-2 text-2xl font-bold text-gray-800">
              {Math.max(0, allStaff.length - teacherCount)}
            </h3>
          </div>
        </div>

        {/* Registration Form */}
        {showForm && (
          <form
            onSubmit={createStaff}
            className="space-y-5 rounded-xl bg-white p-5 shadow-sm sm:p-6"
          >
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                Register New Staff
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Enter the staff member's account and employment details.
              </p>
            </div>

            <div>
              <h4 className="mb-3 font-semibold text-gray-700">
                Account Information
              </h4>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>Full Name *</label>
                  <input
                    required
                    value={form.full_name}
                    onChange={(e) => setField("full_name", e.target.value)}
                    className={inputCls}
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className={labelCls}>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    className={inputCls}
                    placeholder="staff@example.com"
                  />
                </div>

                <div>
                  <label className={labelCls}>Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    className={inputCls}
                    placeholder="Phone number"
                  />
                </div>

                <div>
                  <label className={labelCls}>Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setField("password", e.target.value)}
                    className={inputCls}
                    placeholder="Minimum 6 characters"
                  />
                </div>

                <div>
                  <label className={labelCls}>Staff Role *</label>
                  <select
                    required
                    value={form.role_id}
                    onChange={(e) => {
                      setField("role_id", e.target.value);
                      setField("class_id", "");
                    }}
                    className={inputCls}
                  >
                    <option value="">Select role</option>

                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>

                  {roles.length === 0 && (
                    <p className="mt-1 text-xs text-red-500">
                      No roles loaded. Create a role or check the Roles API.
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelCls}>Staff ID</label>
                  <input
                    value={form.staff_id}
                    onChange={(e) => setField("staff_id", e.target.value)}
                    className={inputCls}
                    placeholder="Staff identification number"
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-gray-100" />

            <div>
              <h4 className="mb-3 font-semibold text-gray-700">
                Employment Information
              </h4>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>Job Title</label>
                  <input
                    value={form.job_title}
                    onChange={(e) => setField("job_title", e.target.value)}
                    className={inputCls}
                    placeholder="e.g. Head of Department"
                  />
                </div>

                <div>
                  <label className={labelCls}>Department</label>
                  <input
                    value={form.department}
                    onChange={(e) => setField("department", e.target.value)}
                    className={inputCls}
                    placeholder="e.g. Administration"
                  />
                </div>

                <div>
                  <label className={labelCls}>Employment Type</label>
                  <select
                    value={form.employment_type}
                    onChange={(e) =>
                      setField("employment_type", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Temporary">Temporary</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Employment Date</label>
                  <input
                    type="date"
                    value={form.employment_date}
                    onChange={(e) =>
                      setField("employment_date", e.target.value)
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
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {roleIsTeacher && (
                  <div>
                    <label className={labelCls}>Initial Class (Optional)</label>

                    <select
                      value={form.class_id}
                      onChange={(e) => setField("class_id", e.target.value)}
                      className={inputCls}
                    >
                      <option value="">No class assigned</option>

                      {classes.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className={labelCls}>Address</label>
                  <textarea
                    rows={3}
                    value={form.address}
                    onChange={(e) => setField("address", e.target.value)}
                    className={inputCls}
                    placeholder="Staff residential address"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || roles.length === 0}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Registering..." : "Register Staff"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="rounded-lg bg-gray-100 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Registered Staff */}
        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-bold text-gray-800">Registered Staff</h3>
              <p className="mt-1 text-xs text-gray-500">
                Manage staff members and teacher class assignments.
              </p>
            </div>

            <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {filteredStaff.length} Staff Members
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={inputCls}
              placeholder="Search name, email, staff ID or department..."
            />

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={inputCls}
            >
              <option value="all">All Roles</option>

              {roles.map((role) => (
                <option key={role.id} value={role.name}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="p-8 text-sm text-gray-500">Loading staff...</p>
          ) : filteredStaff.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-gray-500">No staff members found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Staff Member</th>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Department</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStaff.map((person) => {
                    const teacher = isTeacher(person, roles);
                    const assignedIds = teacher ? getAssignedIds(person) : [];

                    const assignedNames = classes.filter((item) =>
                      assignedIds.includes(String(item.id)),
                    );

                    return (
                      <tr key={person.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-800">
                            {person.full_name || "Unnamed Staff"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {person.email || person.phone || "No contact"}
                          </p>

                          {person.staff_id && (
                            <p className="mt-1 text-xs text-gray-400">
                              ID: {person.staff_id}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                            {getRoleName(person, roles)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {person.department || person.job_title || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              String(person.status).toLowerCase() ===
                                "inactive" || String(person.status) === "0"
                                ? "bg-red-50 text-red-600"
                                : "bg-green-50 text-green-700"
                            }`}
                          >
                            {person.status || "Active"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          {teacher ? (
                            <div className="space-y-2">
                              <div className="flex flex-wrap gap-1">
                                {assignedNames.length > 0 ? (
                                  assignedNames.map((item) => (
                                    <span
                                      key={item.id}
                                      className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-700"
                                    >
                                      {item.name}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-xs text-gray-400">
                                    No class assigned
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => openAssignment(person)}
                                  className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                                >
                                  Assign Classes
                                </button>

                                {assignedIds.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => unassignAll(person)}
                                    className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                                  >
                                    Unassign All
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">
                              Staff account
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Class Assignment Modal */}
        {activeTeacher && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between p-5">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    Assign Classes
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    {activeTeacher.full_name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTeacher(null)}
                  className="rounded-full bg-gray-100 px-3 py-2 text-gray-600 hover:bg-gray-200"
                >
                  ✕
                </button>
              </div>

              <div className="p-5">
                <p className="mb-4 text-sm text-gray-600">
                  Select all classes this teacher should handle.
                </p>

                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {classes.map((item) => {
                    const checked = selectedClasses.includes(String(item.id));

                    return (
                      <label
                        key={item.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl p-3 transition ${
                          checked
                            ? "bg-blue-50"
                            : "bg-gray-50 hover:bg-gray-100"
                        }`}
                      >
                        <span className="text-sm font-medium text-gray-700">
                          {item.name}
                        </span>

                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleClass(item.id)}
                          className="h-4 w-4 accent-blue-600"
                        />
                      </label>
                    );
                  })}

                  {classes.length === 0 && (
                    <p className="text-sm text-gray-500">
                      No classes available.
                    </p>
                  )}
                </div>

                <p className="mt-4 text-xs text-gray-500">
                  {selectedClasses.length} class(es) selected
                </p>
              </div>

              <div className="flex justify-end gap-3 bg-gray-50 p-5">
                <button
                  type="button"
                  onClick={() => setActiveTeacher(null)}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-200"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={saveAssignments}
                  disabled={saving || classes.length === 0}
                  className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Assignments"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
