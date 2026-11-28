import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

const getAssetUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `http://localhost${path.startsWith("/") ? "" : "/"}${path}`;
};

const emptyRatings = {};

export default function TeacherAssessments() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [area, setArea] = useState("affective");
  const [session, setSession] = useState(null);
  const [term, setTerm] = useState(null);
  const [ratingLevels, setRatingLevels] = useState({
    affective: [],
    psychomotor: [],
  });
  const [traits, setTraits] = useState([]);
  const [students, setStudents] = useState([]);
  const [ratings, setRatings] = useState({});
  const [comments, setComments] = useState({});
  const [isClassTeacher, setIsClassTeacher] = useState(false);
  const [signature, setSignature] = useState("");
  const [signatureFile, setSignatureFile] = useState(null);
  const [search, setSearch] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOptions = useCallback(async () => {
    try {
      setLoadingOptions(true);
      setError("");

      const response = await api.get("/teacher_assessments.php", {
        params: { action: "options" },
      });

      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Unable to load assessment options.");
      }

      setClasses(data.classes || []);
      setSession(data.academic_session || null);
      setTerm(data.academic_term || null);
      setRatingLevels(
        data.rating_levels || {
          affective: [],
          psychomotor: [],
        },
      );
      setSignature(data.signature || "");

      if (data.classes?.length) {
        setClassId((previous) => {
          if (
            previous &&
            data.classes.some((item) => String(item.id) === String(previous))
          ) {
            return previous;
          }
          return String(data.classes[0].id);
        });
      } else {
        setClassId("");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load assessment options.",
      );
    } finally {
      setLoadingOptions(false);
    }
  }, []);

  const loadStudents = useCallback(async () => {
    if (!classId || !area) return;

    try {
      setLoadingStudents(true);
      setError("");
      setSuccess("");

      const response = await api.get("/teacher_assessments.php", {
        params: {
          action: "students",
          class_id: classId,
          area,
        },
      });

      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Unable to load students.");
      }

      setTraits(data.traits || []);
      setStudents(data.students || []);
      setIsClassTeacher(Boolean(data.is_class_teacher));

      const nextRatings = {};
      const nextComments = {};

      (data.students || []).forEach((student) => {
        nextRatings[student.student_id] = {
          ...(student.ratings || {}),
        };

        nextComments[student.student_id] = student.class_teacher_comment || "";
      });

      setRatings(nextRatings);
      setComments(nextComments);
    } catch (err) {
      setStudents([]);
      setTraits([]);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load students.",
      );
    } finally {
      setLoadingStudents(false);
    }
  }, [classId, area]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    if (!loadingOptions && classId) {
      loadStudents();
    }
  }, [loadingOptions, classId, area, loadStudents]);

  const filteredStudents = useMemo(() => {
    const termText = search.trim().toLowerCase();

    if (!termText) return students;

    return students.filter((student) =>
      `${student.student_name} ${student.admission_no}`
        .toLowerCase()
        .includes(termText),
    );
  }, [students, search]);

  const updateRating = (studentId, traitId, field, value) => {
    setRatings((previous) => ({
      ...previous,
      [studentId]: {
        ...(previous[studentId] || {}),
        [traitId]: {
          ...(previous[studentId]?.[traitId] || {}),
          [field]: value,
        },
      },
    }));
  };

  const saveAssessments = async () => {
    if (!classId || students.length === 0) {
      setError("There are no students to assess.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const records = students.map((student) => ({
        student_id: Number(student.student_id),
        ratings: traits.map((trait) => {
          const item = ratings[student.student_id]?.[trait.id] || {};

          return {
            trait_id: Number(trait.id),
            rating: item.rating ?? "",
            remark: item.remark ?? "",
          };
        }),
      }));

      const response = await api.post(
        "/teacher_assessments.php?action=save_assessments",
        {
          class_id: Number(classId),
          area,
          records,
        },
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Unable to save assessments.");
      }

      setSuccess(response.data.message || "Assessments saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save assessments.",
      );
    } finally {
      setSaving(false);
    }
  };

  const saveComments = async () => {
    if (!isClassTeacher) {
      setError("Only the assigned class teacher can save general comments.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const records = students.map((student) => ({
        student_id: Number(student.student_id),
        comment: comments[student.student_id] || "",
      }));

      const response = await api.post(
        "/teacher_assessments.php?action=save_comments",
        {
          class_id: Number(classId),
          records,
        },
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Unable to save comments.");
      }

      setSuccess(response.data.message || "Comments saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save comments.",
      );
    } finally {
      setSaving(false);
    }
  };

  const uploadSignature = async () => {
    if (!signatureFile) {
      setError("Please select a signature image first.");
      return;
    }

    try {
      setUploadingSignature(true);
      setError("");
      setSuccess("");

      const formData = new FormData();
      formData.append("signature", signatureFile);

      const response = await api.post(
        "/teacher_assessments.php?action=save_signature",
        formData,
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Signature upload failed.");
      }

      setSignature(response.data.signature || "");
      setSignatureFile(null);

      const fileInput = document.getElementById("teacher-signature-file");
      if (fileInput) fileInput.value = "";

      setSuccess(response.data.message || "Signature uploaded successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to upload signature.",
      );
    } finally {
      setUploadingSignature(false);
    }
  };

  const currentRatings = ratingLevels[area] || [];

  if (loadingOptions) {
    return (
      <AppLayout title="My Assessments">
        <div className="p-6 text-center text-gray-500">
          Loading assessment options...
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="My Assessments">
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Assessments</h1>
            <p className="mt-1 text-sm text-gray-500">
              Assess students' behaviour, skills and performance.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              loadOptions();
              if (classId) loadStudents();
            }}
            disabled={loadingStudents}
            className="rounded-xl bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {(error || success) && (
          <div
            className={`rounded-xl p-4 text-sm ${
              error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
            }`}
          >
            {error || success}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Academic Session
            </p>
            <p className="mt-2 text-lg font-bold text-gray-800">
              {session?.session_name || "Not available"}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Current Term
            </p>
            <p className="mt-2 text-lg font-bold text-gray-800">
              {term?.term_name || "Not available"}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <label className="mb-2 block text-sm font-semibold text-gray-700">
            Select Class
          </label>

          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
          >
            {classes.length === 0 && (
              <option value="">No assigned classes</option>
            )}

            {classes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setArea("affective")}
            className={`rounded-xl p-4 text-left transition ${
              area === "affective"
                ? "bg-blue-600 text-white shadow-md"
                : "bg-white text-gray-700 shadow-sm hover:bg-blue-50"
            }`}
          >
            <span className="text-2xl">🌟</span>
            <p className="mt-2 font-bold">Affective Assessment</p>
            <p
              className={`mt-1 text-xs ${
                area === "affective" ? "text-blue-100" : "text-gray-500"
              }`}
            >
              Behaviour, attitude and character
            </p>
          </button>

          <button
            type="button"
            onClick={() => setArea("psychomotor")}
            className={`rounded-xl p-4 text-left transition ${
              area === "psychomotor"
                ? "bg-purple-600 text-white shadow-md"
                : "bg-white text-gray-700 shadow-sm hover:bg-purple-50"
            }`}
          >
            <span className="text-2xl">🎯</span>
            <p className="mt-2 font-bold">Psychomotor Assessment</p>
            <p
              className={`mt-1 text-xs ${
                area === "psychomotor" ? "text-purple-100" : "text-gray-500"
              }`}
            >
              Practical skills and coordination
            </p>
          </button>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                {area === "affective"
                  ? "Affective Traits"
                  : "Psychomotor Traits"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Select a rating and enter an optional remark for each trait.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
              {traits.length} traits
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student by name or admission number..."
              className="min-w-0 flex-1 rounded-xl bg-gray-100 px-4 py-3 text-sm outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {loadingStudents ? (
            <div className="py-10 text-center text-gray-500">
              Loading students and assessments...
            </div>
          ) : students.length === 0 ? (
            <div className="py-10 text-center text-gray-500">
              No students found in this class.
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-10 text-center text-gray-500">
              No matching students found.
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {filteredStudents.map((student) => (
                <div
                  key={student.student_id}
                  className="rounded-xl bg-gray-50 p-4 md:p-5"
                >
                  <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-bold text-gray-800">
                        {student.student_name}
                      </h3>
                      <p className="text-xs text-gray-500">
                        Admission No: {student.admission_no}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-gray-500">
                      {traits.length} assessment areas
                    </span>
                  </div>

                  <div className="space-y-4">
                    {traits.map((trait) => {
                      const value =
                        ratings[student.student_id]?.[trait.id] || {};

                      return (
                        <div
                          key={trait.id}
                          className="rounded-xl bg-white p-4 shadow-sm"
                        >
                          <p className="mb-3 font-semibold text-gray-800">
                            {trait.trait_name}
                          </p>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-gray-500">
                                Rating
                              </label>
                              <select
                                value={value.rating ?? ""}
                                onChange={(e) =>
                                  updateRating(
                                    student.student_id,
                                    trait.id,
                                    "rating",
                                    e.target.value,
                                  )
                                }
                                className="w-full rounded-lg bg-gray-100 px-3 py-2.5 text-sm outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="">Select rating</option>
                                {currentRatings.map((level) => (
                                  <option
                                    key={level.rating_value}
                                    value={level.rating_value}
                                  >
                                    {level.rating_label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-gray-500">
                                Teacher Remark
                              </label>
                              <input
                                type="text"
                                value={value.remark ?? ""}
                                onChange={(e) =>
                                  updateRating(
                                    student.student_id,
                                    trait.id,
                                    "remark",
                                    e.target.value,
                                  )
                                }
                                placeholder="Optional remark..."
                                className="w-full rounded-lg bg-gray-100 px-3 py-2.5 text-sm outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {isClassTeacher && (
                    <div className="mt-4">
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        General Class Teacher Comment
                      </label>
                      <textarea
                        rows={3}
                        value={comments[student.student_id] || ""}
                        onChange={(e) =>
                          setComments((previous) => ({
                            ...previous,
                            [student.student_id]: e.target.value,
                          }))
                        }
                        placeholder="Enter the student's general comment..."
                        className="w-full rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={saveAssessments}
              disabled={saving || loadingStudents || students.length === 0}
              className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Assessments"}
            </button>

            {isClassTeacher && (
              <button
                type="button"
                onClick={saveComments}
                disabled={saving || loadingStudents || students.length === 0}
                className="rounded-xl bg-green-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-green-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Class Teacher Comments"}
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-gray-800">
            My Teacher Signature
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Upload your signature image for use on student result sheets.
          </p>

          {signature ? (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-gray-500">
                Current Signature
              </p>
              <img
                src={getAssetUrl(signature)}
                alt="Teacher signature"
                className="max-h-24 max-w-xs rounded-lg bg-gray-50 object-contain p-3"
              />
            </div>
          ) : (
            <p className="mt-4 text-sm text-amber-700">
              No signature uploaded yet.
            </p>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              id="teacher-signature-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setSignatureFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700"
            />

            <button
              type="button"
              onClick={uploadSignature}
              disabled={!signatureFile || uploadingSignature}
              className="shrink-0 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
            >
              {uploadingSignature ? "Uploading..." : "Upload Signature"}
            </button>
          </div>

          <p className="mt-2 text-xs text-gray-400">
            Accepted formats: JPG, PNG and WEBP. Maximum size: 2MB.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}