import { useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { teacherSubjectApi } from "../api";

export default function AdminTeacherSubjects() {
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [classSubjects, setClassSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [teacherId, setTeacherId] = useState("");
  const [classId, setClassId] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await teacherSubjectApi.getAll();
      const data = response.data;

      setTeachers(data.teachers || []);
      setClasses(data.classes || []);
      setTeacherClasses(data.teacher_classes || []);
      setClassSubjects(data.class_subjects || []);
      setAssignments(data.assignments || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to load teacher subject assignments.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Only show classes assigned to the selected teacher.
  const assignedClasses = useMemo(() => {
    if (!teacherId) return [];

    const classIds = teacherClasses
      .filter((item) => Number(item.teacher_id) === Number(teacherId))
      .map((item) => Number(item.class_id));

    return classes.filter((item) => classIds.includes(Number(item.id)));
  }, [teacherId, teacherClasses, classes]);

  // Only show subjects assigned to the selected class.
  const availableSubjects = useMemo(() => {
    if (!classId) return [];

    return classSubjects.filter(
      (item) => Number(item.class_id) === Number(classId),
    );
  }, [classId, classSubjects]);

  const selectedTeacher = teachers.find(
    (teacher) => Number(teacher.id) === Number(teacherId),
  );

  const selectedClass = classes.find(
    (item) => Number(item.id) === Number(classId),
  );

  // Load existing subject assignments when teacher or class changes.
  useEffect(() => {
    if (!teacherId || !classId) {
      setSelectedSubjects([]);
      return;
    }

    const existing = assignments
      .filter(
        (item) =>
          Number(item.teacher_id) === Number(teacherId) &&
          Number(item.class_id) === Number(classId),
      )
      .map((item) => Number(item.subject_id));

    setSelectedSubjects(existing);
  }, [teacherId, classId, assignments]);

  const handleTeacherChange = (value) => {
    setTeacherId(value);
    setClassId("");
    setSelectedSubjects([]);
    setSuccess("");
    setError("");
  };

  const handleClassChange = (value) => {
    setClassId(value);
    setSuccess("");
    setError("");
  };

  const toggleSubject = (subjectId) => {
    const id = Number(subjectId);

    setSelectedSubjects((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const handleSave = async () => {
    if (!teacherId || !classId) {
      setError("Please select a teacher and class.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await teacherSubjectApi.assign(teacherId, classId, selectedSubjects);

      setSuccess("Subjects assigned to teacher successfully.");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to save subject assignments.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Assign Subjects to Teachers">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Assign Subjects to Teachers
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Select a teacher, choose one of their assigned classes, and assign
            the subjects they will teach.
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
          <div className="rounded-2xl bg-white p-8 text-center text-gray-500 shadow-sm">
            Loading teacher and subject information...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Select Teacher
                </label>

                <select
                  value={teacherId}
                  onChange={(e) => handleTeacherChange(e.target.value)}
                  className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose a teacher</option>

                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </option>
                  ))}
                </select>

                {selectedTeacher && (
                  <p className="mt-3 text-sm text-gray-500">
                    Selected:{" "}
                    <span className="font-semibold text-gray-800">
                      {selectedTeacher.full_name}
                    </span>
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Select Assigned Class
                </label>

                <select
                  value={classId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  disabled={!teacherId}
                  className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Choose a class</option>

                  {assignedClasses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>

                {teacherId && assignedClasses.length === 0 && (
                  <p className="mt-3 text-sm text-orange-600">
                    This teacher has no assigned classes. Assign a class to the
                    teacher first.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    Available Subjects
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Tick all subjects this teacher will teach.
                  </p>
                </div>

                {classId && (
                  <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                    {selectedSubjects.length} selected
                  </span>
                )}
              </div>

              {!teacherId ? (
                <div className="rounded-xl bg-gray-50 p-8 text-center text-sm text-gray-500">
                  Select a teacher to continue.
                </div>
              ) : !classId ? (
                <div className="rounded-xl bg-gray-50 p-8 text-center text-sm text-gray-500">
                  Select one of the teacher's assigned classes.
                </div>
              ) : availableSubjects.length === 0 ? (
                <div className="rounded-xl bg-orange-50 p-6 text-center text-sm text-orange-700">
                  No subjects have been assigned to{" "}
                  {selectedClass?.name || "this class"} yet. Go to Manage
                  Subjects and assign subjects to this class first.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {availableSubjects.map((subject) => {
                    const checked = selectedSubjects.includes(
                      Number(subject.subject_id),
                    );

                    return (
                      <label
                        key={subject.subject_id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl p-4 transition ${
                          checked
                            ? "bg-blue-50"
                            : "bg-gray-50 hover:bg-gray-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSubject(subject.subject_id)}
                          className="h-5 w-5 accent-blue-600"
                        />

                        <span className="text-sm font-medium text-gray-800">
                          {subject.subject_name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {teacherId && classId && availableSubjects.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">
                    {selectedTeacher?.full_name} — {selectedClass?.name}
                  </p>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Subject Assignments"}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-blue-50 p-5">
              <h3 className="font-semibold text-blue-900">Important</h3>
              <p className="mt-1 text-sm leading-6 text-blue-800">
                Saving replaces the existing subject selection for this teacher
                in the selected class. It does not affect their subject
                assignments in other classes.
              </p>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
