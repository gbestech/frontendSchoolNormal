import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

const getImageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${window.location.origin}${path.startsWith("/") ? "" : "/"}${path}`;
};

const getError = (err, fallback) =>
  err.response?.data?.message ||
  err.response?.data?.error ||
  err.message ||
  fallback;

export default function TeacherResults() {
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [assessmentTypes, setAssessmentTypes] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [currentTerm, setCurrentTerm] = useState(null);
  const [classId, setClassId] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [assessmentTypeId, setAssessmentTypeId] = useState("");
  const [students, setStudents] = useState([]);
  const [maxMarks, setMaxMarks] = useState(100);
  const [classStudents, setClassStudents] = useState([]);
  const [classSubjects, setClassSubjects] = useState([]);
  const [comments, setComments] = useState({});
  const [commentSaving, setCommentSaving] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [signature, setSignature] = useState("");
  const [signatureFile, setSignatureFile] = useState(null);
  const [signaturePreview, setSignaturePreview] = useState("");
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [submission, setSubmission] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [isClassTeacher, setIsClassTeacher] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingClass, setLoadingClass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const selectedAssignment = useMemo(
    () =>
      assignments.find(
        (item) => String(item.assignment_id) === String(assignmentId),
      ),
    [assignments, assignmentId],
  );

  const selectedAssessment = useMemo(
    () =>
      assessmentTypes.find(
        (item) => String(item.id) === String(assessmentTypeId),
      ),
    [assessmentTypes, assessmentTypeId],
  );

  const selectedClass = useMemo(
    () => classes.find((item) => String(item.id) === String(classId)),
    [classes, classId],
  );

  const filteredStudents = useMemo(() => {
    const value = search.trim().toLowerCase();
    if (!value) return students;
    return students.filter(
      (student) =>
        String(student.student_name || "")
          .toLowerCase()
          .includes(value) ||
        String(student.admission_no || "")
          .toLowerCase()
          .includes(value),
    );
  }, [students, search]);

  const enteredCount = useMemo(
    () =>
      students.filter(
        (student) =>
          student.score !== "" &&
          student.score !== null &&
          student.score !== undefined,
      ).length,
    [students],
  );

  const resultsLocked = ["submitted", "approved"].includes(
    String(submission?.status || "").toLowerCase(),
  );

  const submissionStatus = String(submission?.status || "draft").toLowerCase();

  const loadOptions = useCallback(async () => {
    try {
      setLoadingOptions(true);
      setError("");
      setSuccess("");
      const response = await api.get("/teacher_results.php?action=options");
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load result options.",
        );
      }
      const data = response.data;
      const classList = data.classes || [];
      const assessmentList = data.assessments || [];

      const rawAssignments = data.assignments || [];
      const uniqueAssignmentsMap = new Map();
      rawAssignments.forEach((item) => {
        const key = `${item.class_id}-${item.subject_id}`;
        if (!uniqueAssignmentsMap.has(key)) {
          uniqueAssignmentsMap.set(key, item);
        }
      });
      const assignmentList = Array.from(uniqueAssignmentsMap.values());

      setClasses(classList);
      setAssignments(assignmentList);
      setAssessmentTypes(assessmentList);
      setCurrentSession(data.academic_session || null);
      setCurrentTerm(data.academic_term || null);

      const firstClass = classList.length ? String(classList[0].id) : "";
      const firstAssignment = assignmentList.length
        ? String(assignmentList[0].assignment_id)
        : "";

      setClassId(firstClass);
      setAssignmentId(firstAssignment);
      setAssessmentTypeId(
        assessmentList.length ? String(assessmentList[0].id) : "",
      );

      if (!data.academic_session || !data.academic_term) {
        throw new Error(
          "There is no current academic session or term. Please contact the administrator.",
        );
      }
    } catch (err) {
      console.error("Teacher result options error:", err);
      setClasses([]);
      setAssignments([]);
      setAssessmentTypes([]);
      setCurrentSession(null);
      setCurrentTerm(null);
      setClassId("");
      setAssignmentId("");
      setAssessmentTypeId("");
      setError(getError(err, "Unable to load result options."));
    } finally {
      setLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const loadClassData = useCallback(async () => {
    if (!classId || !currentSession || !currentTerm) {
      setClassStudents([]);
      setClassSubjects([]);
      setComments({});
      setCommentDrafts({});
      setSignature("");
      setSignaturePreview("");
      setSubmission(null);
      setIsClassTeacher(false);
      return;
    }

    try {
      setLoadingClass(true);
      setError("");
      const params = new URLSearchParams({
        action: "class_skeleton",
        class_id: classId,
      });
      const response = await api.get(
        `/teacher_results.php?${params.toString()}`,
      );
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load class results.",
        );
      }
      const data = response.data;
      setClassStudents(data.students || []);
      setClassSubjects(data.subjects || []);
      setIsClassTeacher(Boolean(data.is_class_teacher));

      const commentMap = {};
      (data.comments || []).forEach((item) => {
        commentMap[String(item.student_id)] = item.comment || "";
      });
      setComments(commentMap);
      setCommentDrafts(commentMap);
      setSignature(data.teacher_signature || "");
      setSignaturePreview(getImageUrl(data.teacher_signature));
      setSubmission(data.submission || null);
    } catch (err) {
      console.error("Class result loading error:", err);
      setClassStudents([]);
      setClassSubjects([]);
      setComments({});
      setCommentDrafts({});
      setSignature("");
      setSignaturePreview("");
      setSubmission(null);
      setIsClassTeacher(false);
      setError(getError(err, "Unable to load class result information."));
    } finally {
      setLoadingClass(false);
    }
  }, [classId, currentSession, currentTerm]);

  useEffect(() => {
    loadClassData();
  }, [loadClassData]);

  const loadStudents = useCallback(async () => {
    if (
      !selectedAssignment ||
      !currentSession ||
      !currentTerm ||
      !assessmentTypeId
    ) {
      setStudents([]);
      return;
    }

    try {
      setLoadingStudents(true);
      setError("");
      const params = new URLSearchParams({
        action: "students",
        class_id: selectedAssignment.class_id,
        subject_id: selectedAssignment.subject_id,
        assessment_type_id: assessmentTypeId,
      });
      const response = await api.get(
        `/teacher_results.php?${params.toString()}`,
      );
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to load students.");
      }
      const studentList = (response.data.students || []).map((student) => ({
        ...student,
        score:
          student.score === null || student.score === undefined
            ? ""
            : String(student.score),
      }));
      setStudents(studentList);
      setMaxMarks(
        Number(
          response.data.assessment?.max_marks ||
            selectedAssessment?.max_marks ||
            100,
        ),
      );
    } catch (err) {
      console.error("Teacher result students error:", err);
      setStudents([]);
      setError(getError(err, "Unable to load students."));
    } finally {
      setLoadingStudents(false);
    }
  }, [
    selectedAssignment,
    currentSession,
    currentTerm,
    assessmentTypeId,
    selectedAssessment,
  ]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleClassChange = (value) => {
    setClassId(value);
    setStudents([]);
    setSuccess("");
    setError("");
    setSearch("");
    const matchingAssignment = assignments.find(
      (item) => String(item.class_id) === String(value),
    );
    setAssignmentId(
      matchingAssignment ? String(matchingAssignment.assignment_id) : "",
    );
  };

  const handleAssignmentChange = (value) => {
    setAssignmentId(value);
    setStudents([]);
    setSearch("");
    setSuccess("");
    setError("");
    const assignment = assignments.find(
      (item) => String(item.assignment_id) === String(value),
    );
    if (assignment) {
      setClassId(String(assignment.class_id));
    }
  };

  const updateScore = (studentId, value) => {
    setStudents((previous) =>
      previous.map((student) =>
        Number(student.student_id) === Number(studentId)
          ? { ...student, score: value }
          : student,
      ),
    );
  };

  const markAll = (value) => {
    setStudents((previous) =>
      previous.map((student) => ({
        ...student,
        score: value,
      })),
    );
  };

  const saveResults = async () => {
    if (!selectedAssignment || !assessmentTypeId) {
      setError("Please select a class, subject and assessment.");
      return;
    }
    if (resultsLocked) {
      setError("These results have already been submitted or approved.");
      return;
    }
    if (!students.length) {
      setError("There are no students to save.");
      return;
    }
    const invalidScore = students.find((student) => {
      if (student.score === "") return false;
      const score = Number(student.score);
      return !Number.isFinite(score) || score < 0 || score > maxMarks;
    });
    if (invalidScore) {
      setError(
        `Enter a valid score between 0 and ${maxMarks} for every student.`,
      );
      return;
    }
    if (!students.some((student) => student.score !== "")) {
      setError("Enter at least one student's score before saving.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");
      const payload = {
        class_id: Number(selectedAssignment.class_id),
        subject_id: Number(selectedAssignment.subject_id),
        assessment_type_id: Number(assessmentTypeId),
        records: students.map((student) => ({
          student_id: Number(student.student_id),
          score: student.score,
        })),
      };
      const response = await api.post(
        "/teacher_results.php?action=save",
        payload,
      );
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to save results.");
      }
      setSuccess(
        `${response.data.message} ${response.data.saved_count} score(s) saved.`,
      );
      await loadStudents();
      await loadClassData(); // Refresh the skeleton scores
    } catch (err) {
      console.error("Save teacher results error:", err);
      setError(getError(err, "Unable to save results."));
    } finally {
      setSaving(false);
    }
  };

  const updateCommentDraft = (studentId, value) => {
    setCommentDrafts((previous) => ({
      ...previous,
      [String(studentId)]: value,
    }));
  };

  const saveComment = async (studentId) => {
    if (!classId || !isClassTeacher) {
      setError("Only the class teacher can write student comments.");
      return;
    }
    if (resultsLocked) {
      setError("These results have already been submitted or approved.");
      return;
    }

    try {
      setCommentSaving((previous) => ({
        ...previous,
        [String(studentId)]: true,
      }));
      setError("");
      setSuccess("");
      const response = await api.post(
        "/teacher_results.php?action=save_comment",
        {
          class_id: Number(classId),
          student_id: Number(studentId),
          comment: commentDrafts[String(studentId)] || "",
        },
      );
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to save comment.");
      }
      setComments((previous) => ({
        ...previous,
        [String(studentId)]: commentDrafts[String(studentId)] || "",
      }));
      setSuccess("Student comment saved successfully.");
    } catch (err) {
      setError(getError(err, "Unable to save student comment."));
    } finally {
      setCommentSaving((previous) => ({
        ...previous,
        [String(studentId)]: false,
      }));
    }
  };

  const handleSignatureChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Signature must be PNG, JPG, JPEG or WEBP.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Signature image must not exceed 5 MB.");
      event.target.value = "";
      return;
    }
    setSignatureFile(file);
    setSignaturePreview(URL.createObjectURL(file));
    setError("");
    setSuccess("");
  };

  const uploadSignature = async () => {
    if (!signatureFile) {
      setError("Please select your signature image.");
      return;
    }
    if (!isClassTeacher) {
      setError("Only the class teacher can upload the class signature.");
      return;
    }
    if (resultsLocked) {
      setError("These results have already been submitted or approved.");
      return;
    }

    try {
      setUploadingSignature(true);
      setError("");
      setSuccess("");
      const formData = new FormData();
      formData.append("signature", signatureFile);
      formData.append("class_id", classId);
      const response = await api.post(
        "/teacher_results.php?action=upload_signature",
        formData,
      );
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to upload signature.",
        );
      }
      setSignature(response.data.signature || "");
      setSignaturePreview(getImageUrl(response.data.signature));
      setSignatureFile(null);
      setSuccess(response.data.message || "Signature uploaded successfully.");
      await loadClassData();
    } catch (err) {
      console.error("Signature upload error:", err);
      setError(getError(err, "Unable to upload signature."));
    } finally {
      setUploadingSignature(false);
    }
  };

  const submitClassResults = async () => {
    if (!classId) {
      setError("Please select a class.");
      return;
    }
    if (!isClassTeacher) {
      setError("Only the assigned class teacher can submit class results.");
      return;
    }
    if (!signature) {
      setError("Upload your class teacher signature before submitting.");
      return;
    }
    if (resultsLocked) {
      setError("These results have already been submitted or approved.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to submit this class result to the administrator? You will not be able to edit scores or comments after submission.",
    );
    if (!confirmed) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");
      const response = await api.post("/teacher_results.php?action=submit", {
        class_id: Number(classId),
      });
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to submit class results.",
        );
      }
      setSubmission(response.data.submission || { status: "submitted" });
      setSuccess(
        response.data.message ||
          "Class results submitted successfully for admin approval.",
      );
      await loadClassData();
    } catch (err) {
      console.error("Class result submission error:", err);
      setError(getError(err, "Unable to submit class results."));
    } finally {
      setSubmitting(false);
    }
  };

  const statusLabel = {
    draft: "Draft - Not Submitted",
    submitted: "Submitted - Awaiting Admin Approval",
    approved: "Approved",
    rejected: "Rejected - Changes Required",
  };

  const statusColor = {
    draft: "bg-gray-100 text-gray-700",
    submitted: "bg-amber-100 text-amber-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
  };

  return (
    <AppLayout title="Enter Results">
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Enter Results</h1>
            <p className="mt-1 text-sm text-gray-500">
              Enter assessment scores, manage class comments and submit
              completed class results for approval.
            </p>
          </div>
          <button
            type="button"
            onClick={loadOptions}
            disabled={loadingOptions}
            className="rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
          >
            {loadingOptions ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {loadingOptions ? (
          <div className="rounded-2xl bg-white p-8 text-center text-gray-500 shadow-sm">
            Loading result options...
          </div>
        ) : !currentSession || !currentTerm ? (
          <div className="rounded-2xl bg-amber-50 p-6 text-amber-800">
            <h2 className="font-semibold">
              Academic Session or Term Not Available
            </h2>
            <p className="mt-1 text-sm">
              There is currently no active academic session or open term. Please
              contact the administrator.
            </p>
          </div>
        ) : classes.length === 0 ? (
          <div className="rounded-2xl bg-amber-50 p-6 text-amber-800">
            <h2 className="font-semibold">No assigned classes</h2>
            <p className="mt-1 text-sm">
              Your account has no subject or class-teacher assignments. Contact
              the administrator.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Selected Class</p>
                <p className="mt-2 font-semibold text-gray-800">
                  {selectedClass?.name || "Not selected"}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Academic Session</p>
                <p className="mt-2 font-semibold text-gray-800">
                  {currentSession.session_name}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Current Term</p>
                <p className="mt-2 font-semibold text-gray-800">
                  {currentTerm.term_name}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Students in Class</p>
                <p className="mt-2 text-2xl font-bold text-blue-600">
                  {classStudents.length}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-800">
                Class Result Management
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Select Class
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full rounded-xl bg-gray-50 px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select class</option>
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {Number(item.is_class_teacher) === 1
                          ? " (Class Teacher)"
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Academic Session
                  </label>
                  <div className="rounded-xl bg-blue-50 px-3 py-3 text-sm font-semibold text-blue-800">
                    {currentSession.session_name}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Academic Term
                  </label>
                  <div className="rounded-xl bg-blue-50 px-3 py-3 text-sm font-semibold text-blue-800">
                    {currentTerm.term_name}
                  </div>
                </div>
              </div>
              {classId && (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {isClassTeacher ? (
                    <span className="rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-800">
                      You are the class teacher
                    </span>
                  ) : (
                    <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                      Subject Teacher
                    </span>
                  )}
                  {submission && (
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        statusColor[submissionStatus] || statusColor.draft
                      }`}
                    >
                      {statusLabel[submissionStatus] || submissionStatus}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* COMPLETE CLASS RESULT SKELETON */}
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-gray-800">
                  Complete Class Result Skeleton
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  View all students and subjects assigned to this class. Subject
                  teachers can view the complete class while entering scores
                  only for their assigned subjects.
                </p>
              </div>

              {loadingClass ? (
                <div className="py-10 text-center text-gray-500">
                  Loading complete class results...
                </div>
              ) : !classId ? (
                <div className="py-10 text-center text-gray-500">
                  Select a class to view its result skeleton.
                </div>
              ) : classStudents.length === 0 ? (
                <div className="py-10 text-center text-gray-500">
                  No students are currently registered in this class.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-gray-600">
                        <th className="rounded-l-lg px-4 py-3">#</th>
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Admission Number</th>
                        {classSubjects.map((subject) => (
                          <th
                            key={subject.subject_id}
                            className="px-4 py-3 text-center"
                          >
                            {subject.subject_name}
                          </th>
                        ))}
                        <th className="rounded-r-lg px-4 py-3">
                          Class Comment
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map((student, index) => (
                        <tr
                          key={student.student_id}
                          className="hover:bg-gray-50"
                        >
                          <td className="px-4 py-4 text-gray-500">
                            {index + 1}
                          </td>
                          <td className="px-4 py-4 font-medium text-gray-800">
                            {student.student_name}
                          </td>
                          <td className="px-4 py-4 text-gray-500">
                            {student.admission_no || "—"}
                          </td>
                          {classSubjects.map((subject) => {
                            // --- FIX: Read from subject_totals instead of scores ---
                            const subjectData =
                              student.subject_totals?.[
                                String(subject.subject_id)
                              ];
                            return (
                              <td
                                key={subject.subject_id}
                                className="px-4 py-4 text-center font-medium text-gray-700"
                              >
                                {subjectData?.has_scores
                                  ? Number(subjectData.total_score).toFixed(1)
                                  : "—"}
                              </td>
                            );
                          })}
                          <td className="px-4 py-4">
                            {comments[String(student.student_id)] ? (
                              <span className="text-xs text-green-700">
                                Comment saved
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">
                                Not entered
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {classSubjects.length > 0 && (
                <p className="mt-4 text-xs text-gray-500">
                  Scores shown are the sum of all active assessments for each
                  subject. Use the subject score section below to enter or
                  review individual scores.
                </p>
              )}
            </div>

            {/* SUBJECT SCORE ENTRY */}
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-gray-800">
                  Subject Assessment Scores
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter scores for subjects assigned to you. Saved scores appear
                  automatically.
                </p>
              </div>

              {assignments.length === 0 ? (
                <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  You have no subject assignments. You can still view your class
                  result skeleton and, if you are the class teacher, manage
                  comments and submit results.
                </div>
              ) : (
                <>
                  <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Class and Subject
                      </label>
                      <select
                        value={assignmentId}
                        onChange={(e) => handleAssignmentChange(e.target.value)}
                        className="w-full rounded-xl bg-gray-50 px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select assignment</option>
                        {assignments.map((item) => (
                          <option
                            key={item.assignment_id}
                            value={item.assignment_id}
                          >
                            {item.class_name} — {item.subject_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Assessment
                      </label>
                      <select
                        value={assessmentTypeId}
                        onChange={(e) => setAssessmentTypeId(e.target.value)}
                        className="w-full rounded-xl bg-gray-50 px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select assessment</option>
                        {assessmentTypes.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.assessment_name} ({item.category})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {selectedAssessment && (
                    <p className="mb-4 text-sm text-gray-500">
                      Maximum score:{" "}
                      <strong className="text-gray-800">
                        {selectedAssessment.max_marks}
                      </strong>
                    </p>
                  )}

                  {selectedAssignment && (
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
                        {selectedAssignment.class_name}
                      </span>
                      <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
                        {selectedAssignment.subject_name}
                      </span>
                      <span className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
                        {enteredCount} / {students.length} scores entered
                      </span>
                    </div>
                  )}

                  <div className="mb-4">
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search student name or admission number..."
                      className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {loadingStudents ? (
                    <div className="py-10 text-center text-gray-500">
                      Loading students...
                    </div>
                  ) : !selectedAssignment || !assessmentTypeId ? (
                    <div className="py-10 text-center text-gray-500">
                      Select a subject assignment and assessment to load
                      students.
                    </div>
                  ) : students.length === 0 ? (
                    <div className="py-10 text-center text-gray-500">
                      No students were found in this class.
                    </div>
                  ) : filteredStudents.length === 0 ? (
                    <div className="py-10 text-center text-gray-500">
                      No students match your search.
                    </div>
                  ) : (
                    <>
                      {!resultsLocked && (
                        <div className="mb-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => markAll(String(maxMarks))}
                            disabled={loadingStudents}
                            className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                          >
                            Give All Full Marks
                          </button>
                          <button
                            type="button"
                            onClick={() => markAll("")}
                            disabled={loadingStudents}
                            className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
                          >
                            Clear Scores
                          </button>
                        </div>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left text-sm">
                          <thead>
                            <tr className="bg-gray-50 text-gray-600">
                              <th className="rounded-l-lg px-4 py-3">#</th>
                              <th className="px-4 py-3">Student Name</th>
                              <th className="px-4 py-3">Admission Number</th>
                              <th className="px-4 py-3">Score</th>
                              <th className="rounded-r-lg px-4 py-3">
                                Maximum
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredStudents.map((student, index) => (
                              <tr
                                key={student.student_id}
                                className="hover:bg-gray-50"
                              >
                                <td className="px-4 py-4 text-gray-500">
                                  {index + 1}
                                </td>
                                <td className="px-4 py-4 font-medium text-gray-800">
                                  {student.student_name}
                                </td>
                                <td className="px-4 py-4 text-gray-500">
                                  {student.admission_no || "—"}
                                </td>
                                <td className="px-4 py-3">
                                  <input
                                    type="number"
                                    min="0"
                                    max={maxMarks}
                                    step="0.01"
                                    value={student.score}
                                    disabled={resultsLocked}
                                    onChange={(e) =>
                                      updateScore(
                                        student.student_id,
                                        e.target.value,
                                      )
                                    }
                                    placeholder="Enter score"
                                    className="w-32 rounded-lg bg-gray-50 px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
                                  />
                                </td>
                                <td className="px-4 py-4 text-gray-500">
                                  {maxMarks}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-gray-500">
                          {enteredCount} of {students.length} students have
                          scores.
                        </p>
                        <button
                          type="button"
                          onClick={saveResults}
                          disabled={
                            saving ||
                            loadingStudents ||
                            students.length === 0 ||
                            resultsLocked
                          }
                          className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {resultsLocked
                            ? "Results Locked"
                            : saving
                              ? "Saving Results..."
                              : "Save Results"}
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            {/* CLASS TEACHER COMMENTS */}
            {isClassTeacher && (
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-gray-800">
                    Individual Student Performance Comments
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Write a separate performance comment for each student. These
                    comments will appear on the official result sheet.
                  </p>
                </div>

                {loadingClass ? (
                  <div className="py-6 text-center text-gray-500">
                    Loading student comments...
                  </div>
                ) : classStudents.length === 0 ? (
                  <div className="py-6 text-center text-gray-500">
                    No students available.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {classStudents.map((student, index) => (
                      <div
                        key={student.student_id}
                        className="rounded-xl bg-gray-50 p-4"
                      >
                        <div className="mb-3">
                          <p className="font-semibold text-gray-800">
                            {index + 1}. {student.student_name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {student.admission_no || "No admission number"}
                          </p>
                        </div>

                        <textarea
                          rows={3}
                          value={
                            commentDrafts[String(student.student_id)] || ""
                          }
                          disabled={resultsLocked}
                          onChange={(e) =>
                            updateCommentDraft(
                              student.student_id,
                              e.target.value,
                            )
                          }
                          placeholder="Write this student's performance comment..."
                          className="w-full resize-y rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                        />

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-gray-500">
                            {comments[String(student.student_id)]
                              ? "Saved comment available"
                              : "No saved comment"}
                          </span>
                          <button
                            type="button"
                            onClick={() => saveComment(student.student_id)}
                            disabled={
                              resultsLocked ||
                              commentSaving[String(student.student_id)]
                            }
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {commentSaving[String(student.student_id)]
                              ? "Saving..."
                              : "Save Comment"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CLASS TEACHER SIGNATURE */}
            {isClassTeacher && (
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-800">
                  Class Teacher's Signature
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Upload your handwritten signature. It will be reused on the
                  result sheets for this class.
                </p>

                <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="flex h-28 w-48 items-center justify-center overflow-hidden rounded-xl bg-gray-50 p-3">
                    {signaturePreview ? (
                      <img
                        src={signaturePreview}
                        alt="Class teacher signature"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-gray-400">
                        No signature uploaded
                      </span>
                    )}
                  </div>

                  <div className="flex-1 space-y-3">
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      disabled={resultsLocked}
                      onChange={handleSignatureChange}
                      className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 disabled:opacity-50"
                    />
                    <p className="text-xs text-gray-500">
                      PNG, JPG, JPEG or WEBP. Maximum 5 MB.
                    </p>
                    {signatureFile && (
                      <p className="text-xs text-green-700">
                        Selected: {signatureFile.name}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={uploadSignature}
                      disabled={
                        uploadingSignature || !signatureFile || resultsLocked
                      }
                      className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {uploadingSignature
                        ? "Uploading Signature..."
                        : signature
                          ? "Replace Signature"
                          : "Upload Signature"}
                    </button>
                  </div>
                </div>
                {signature && (
                  <p className="mt-4 text-sm font-medium text-green-700">
                    Your signature is saved.
                  </p>
                )}
              </div>
            )}

            {/* SUBMIT CLASS RESULTS */}
            {isClassTeacher && (
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-800">
                  Submit Class Results for Approval
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  When all subject scores and student comments are complete,
                  submit the class results to the administrator for review.
                </p>

                <div className="mt-5 rounded-xl bg-gray-50 p-4">
                  <p className="text-sm font-medium text-gray-700">
                    Submission Status
                  </p>
                  <div className="mt-2">
                    <span
                      className={`inline-block rounded-full px-3 py-1.5 text-xs font-semibold ${
                        statusColor[submissionStatus] || statusColor.draft
                      }`}
                    >
                      {statusLabel[submissionStatus] || submissionStatus}
                    </span>
                  </div>
                  {submission?.submitted_at && (
                    <p className="mt-3 text-xs text-gray-500">
                      Submitted: {submission.submitted_at}
                    </p>
                  )}
                  {submission?.principal_comment && (
                    <div className="mt-4 rounded-lg bg-amber-50 p-3">
                      <p className="text-sm font-semibold text-amber-800">
                        Administrator's Comment
                      </p>
                      <p className="mt-1 text-sm text-amber-700">
                        {submission.principal_comment}
                      </p>
                    </div>
                  )}
                </div>

                {!signature && (
                  <p className="mt-4 text-sm text-red-600">
                    Upload your class teacher signature before submitting.
                  </p>
                )}

                {resultsLocked ? (
                  <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                    Your class results have been submitted or approved. Score
                    and comment editing is currently locked.
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={submitClassResults}
                    disabled={submitting || !signature || loadingClass}
                    className="mt-5 w-full rounded-xl bg-green-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {submitting
                      ? "Submitting Class Results..."
                      : "Submit Class Results to Admin"}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
