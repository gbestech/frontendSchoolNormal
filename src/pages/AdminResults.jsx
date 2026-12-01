import React, { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

const templates = [
  {
    value: "classic",
    label: "Classic",
    description: "Formal traditional school report",
  },
  {
    value: "modern",
    label: "Modern",
    description: "Clean report with coloured headings",
  },
  {
    value: "compact",
    label: "Compact",
    description: "Space-saving result sheet",
  },
];

const suggestedComments = [
  "Excellent performance. Keep it up.",
  "Very good effort. Continue working hard.",
  "A good performance. There is still room for improvement.",
  "A good attempt. More effort is needed.",
  "Needs to improve concentration and complete assignments regularly.",
  "Performance is below expectation. Parent support and extra practice are recommended.",
  "Shows promising ability. Keep practising to achieve better results.",
  "Consistent effort is encouraged for improved academic performance.",
];

const formatScore = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number) ? String(Number(number.toFixed(1))) : "—";
};

const getGrade = (score, grades = []) => {
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore) || !Array.isArray(grades)) {
    return { grade: "—", remark: "No grading range configured" };
  }
  const matched = grades.find((item) => {
    const minimum = Number(item.min_score);
    const maximum = Number(item.max_score);
    return (
      Number.isFinite(minimum) &&
      Number.isFinite(maximum) &&
      numericScore >= minimum &&
      numericScore <= maximum
    );
  });
  if (!matched) return { grade: "—", remark: "No grading range configured" };
  return { grade: matched.grade || "—", remark: matched.remark || "—" };
};

const getPositionLabel = (position) => {
  const number = Number(position);
  if (!Number.isFinite(number) || number < 1) return "—";
  const remainder = number % 100;
  if (remainder >= 11 && remainder <= 13) return `${number}th`;
  switch (number % 10) {
    case 1:
      return `${number}st`;
    case 2:
      return `${number}nd`;
    case 3:
      return `${number}rd`;
    default:
      return `${number}th`;
  }
};

function normalizeImageUrl(path, type = "student") {
  if (!path || typeof path !== "string") return "";
  const cleanPath = path.trim().replace(/\\/g, "/");
  if (!cleanPath) return "";
  if (/^https?:\/\//i.test(cleanPath)) return cleanPath;
  let relativePath = cleanPath.replace(/^\/+/, "");
  if (relativePath.startsWith("islamiyyah/"))
    return `http://localhost/${relativePath}`;
  if (relativePath.startsWith("uploads/"))
    return `http://localhost/islamiyyah/${relativePath}`;
  if (type === "logo") {
    if (relativePath.startsWith("school/"))
      return `http://localhost/islamiyyah/uploads/${relativePath}`;
    return `http://localhost/islamiyyah/uploads/school/${relativePath}`;
  }
  if (type === "student") {
    if (relativePath.startsWith("students/"))
      return `http://localhost/islamiyyah/uploads/${relativePath}`;
    if (!relativePath.includes("/"))
      return `http://localhost/islamiyyah/uploads/students/${relativePath}`;
    return `http://localhost/islamiyyah/uploads/${relativePath}`;
  }
  if (type === "signature") {
    if (
      relativePath.startsWith("teacher-signatures/") ||
      relativePath.startsWith("signatures/") ||
      relativePath.startsWith("teachers/")
    ) {
      return `http://localhost/islamiyyah/uploads/${relativePath}`;
    }
    if (!relativePath.includes("/"))
      return `http://localhost/islamiyyah/uploads/teacher-signatures/${relativePath}`;
    return `http://localhost/islamiyyah/uploads/${relativePath}`;
  }
  return `http://localhost/islamiyyah/uploads/${relativePath}`;
}

function getSchoolLogoUrl(path) {
  return normalizeImageUrl(path, "logo");
}
function getStudentPhotoUrl(path) {
  return normalizeImageUrl(path, "student");
}
function getSignatureUrl(path) {
  return normalizeImageUrl(path, "signature");
}

const getStatusLabel = (status) => {
  const labels = {
    draft: "Draft",
    submitted: "Submitted for Approval",
    approved: "Approved",
    rejected: "Rejected",
  };
  return labels[String(status || "draft").toLowerCase()] || "Draft";
};



function ResultReport({
  students,
  assessmentTypes,
  selectedClass,
  selectedSession,
  selectedTerm,
  template,
  grades,
  schoolSettings = {},
  classTeacher = {},
  principalSignature = "",
  submission = {},
}) {
  const isModern = template === "modern";
  const isCompact = template === "compact";

  const maxSubjects = Math.max(
    0,
    ...students.map(
      (student) => Object.keys(student.subjectResults || {}).length,
    ),
  );

  const isDense = maxSubjects > 12;

  const headingColor = isModern ? "#1d4ed8" : "#172554";
  const logoUrl = getSchoolLogoUrl(schoolSettings.logo);
  const teacherSignatureUrl = getSignatureUrl(classTeacher.signature);
  const principalSignatureUrl = getSignatureUrl(principalSignature);

  const handleImageError = (event, label) => {
    console.error(`${label} failed to load:`, event.currentTarget.src);
    event.currentTarget.style.display = "none";
  };

  return (
    <div className="result-report-list">
      {students.map((student) => {
        const subjectResults = Object.values(student.subjectResults || {});

        const studentPhotoUrl = getStudentPhotoUrl(student.passport_photo);

        const affectiveAssessments = Array.isArray(student.affectiveAssessments)
          ? student.affectiveAssessments
          : [];

        const psychomotorAssessments = Array.isArray(
          student.psychomotorAssessments,
        )
          ? student.psychomotorAssessments
          : [];

        return (
          <section
            key={student.student_id}
            id={`student-result-${student.student_id}`}
            className={`result-report template-${template} ${
              isDense ? "result-report-dense" : ""
            }`}
            style={{ "--heading-color": headingColor }}
          >
            <header className="report-school-header">
              {logoUrl && (
                <img
                  className="report-school-logo"
                  src={logoUrl}
                  crossOrigin="anonymous"
                  alt="School logo"
                  loading="eager"
                  onError={(e) => handleImageError(e, "School logo")}
                />
              )}

              <div className="report-school-details">
                <h1>{schoolSettings.school_name || "SCHOOL NAME"}</h1>

                {schoolSettings.address && <p>{schoolSettings.address}</p>}

                <p>
                  {[schoolSettings.phone, schoolSettings.email]
                    .filter(Boolean)
                    .join(" | ")}
                </p>

                {schoolSettings.motto && (
                  <p className="report-motto">{schoolSettings.motto}</p>
                )}
              </div>
            </header>

            <div className="report-title-block">
              <h2>STUDENT ACADEMIC REPORT</h2>
              <p>OFFICIAL TERM RESULT</p>
            </div>

            <div className="report-student-information">
              <div className="report-student-meta">
                <div>
                  <strong>Student:</strong> {student.student_name}
                </div>

                <div>
                  <strong>Admission No.:</strong> {student.admission_no || "—"}
                </div>

                <div>
                  <strong>Class:</strong> {selectedClass?.name || "—"}
                </div>

                <div>
                  <strong>Session:</strong>{" "}
                  {selectedSession?.session_name || "—"}
                </div>

                <div>
                  <strong>Term:</strong> {selectedTerm?.term_name || "—"}
                </div>

                <div>
                  <strong>Position:</strong>{" "}
                  {getPositionLabel(student.position)}
                </div>
              </div>

              <div className="report-student-photo">
                {studentPhotoUrl && (
                  <img
                    src={studentPhotoUrl}
                    crossOrigin="anonymous"
                    alt={`${student.student_name} passport`}
                    loading="eager"
                    onError={(e) => {
                      handleImageError(e, "Student passport photo");

                      const placeholder =
                        e.currentTarget.parentElement.querySelector(
                          ".report-no-photo",
                        );

                      if (placeholder) {
                        placeholder.style.display = "flex";
                      }
                    }}
                  />
                )}

                <div
                  className="report-no-photo"
                  style={{
                    display: studentPhotoUrl ? "none" : "flex",
                  }}
                >
                  No Photo
                </div>
              </div>
            </div>

            {/* SUBJECT RESULTS */}
            <table className="report-table">
              <thead>
                <tr>
                  <th>Subject</th>

                  {assessmentTypes.map((assessment) => (
                    <th key={assessment.id}>{assessment.assessment_name}</th>
                  ))}

                  <th>Total</th>
                  <th>Grade</th>
                  <th>Remark</th>
                </tr>
              </thead>

              <tbody>
                {subjectResults.map((result) => {
                  const calculated = getGrade(result.total_score, grades);

                  const grade =
                    result.grade && result.grade !== "—"
                      ? result.grade
                      : calculated.grade;

                  const remark =
                    result.remark &&
                    result.remark !== "No grading range configured"
                      ? result.remark
                      : calculated.remark;

                  return (
                    <tr key={`${student.student_id}-${result.subject_id}`}>
                      <td className="subject-name">{result.subject_name}</td>

                      {assessmentTypes.map((assessment) => (
                        <td key={assessment.id}>
                          {formatScore(
                            result.assessment_scores?.[String(assessment.id)],
                          )}
                        </td>
                      ))}

                      <td className="score-strong">
                        {formatScore(result.total_score)}
                      </td>

                      <td className="score-strong">{grade}</td>
                      <td>{remark}</td>
                    </tr>
                  );
                })}

                {subjectResults.length === 0 && (
                  <tr>
                    <td colSpan={assessmentTypes.length + 4}>
                      No subject results available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* AFFECTIVE AND PSYCHOMOTOR */}
            <div className="report-domain-row">
              <div className="report-domain-section affective-domain">
                <h3>AFFECTIVE DOMAIN</h3>

                <table className="report-table report-domain-table">
                  <thead>
                    <tr>
                      <th>Behaviour / Trait</th>
                      <th>Rating</th>
                      <th>Teacher's Remark</th>
                    </tr>
                  </thead>

                  <tbody>
                    {affectiveAssessments.length > 0 ? (
                      affectiveAssessments.map((item, index) => (
                        <tr key={item.trait_id || index}>
                          <td className="subject-name">
                            {item.trait_name || "—"}
                          </td>

                          <td>
                            <span className="domain-rating-badge">
                              {formatScore(item.rating)}
                            </span>
                          </td>

                          <td className="domain-remark">
                            {item.teacher_remark || "—"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="domain-empty">
                          No affective assessment recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="report-domain-section psychomotor-domain">
                <h3>PSYCHOMOTOR DOMAIN</h3>

                <table className="report-table report-domain-table">
                  <thead>
                    <tr>
                      <th>Skill / Trait</th>
                      <th>Rating</th>
                      <th>Teacher's Remark</th>
                    </tr>
                  </thead>

                  <tbody>
                    {psychomotorAssessments.length > 0 ? (
                      psychomotorAssessments.map((item, index) => (
                        <tr key={item.trait_id || index}>
                          <td className="subject-name">
                            {item.trait_name || "—"}
                          </td>

                          <td>
                            <span className="domain-rating-badge">
                              {formatScore(item.rating)}
                            </span>
                          </td>

                          <td className="domain-remark">
                            {item.teacher_remark || "—"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="domain-empty">
                          No psychomotor assessment recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SUMMARY */}
            <div className="report-summary-grid">
              <div>
                <span>Total Score</span>
                <strong>{formatScore(student.total)}</strong>
              </div>

              <div>
                <span>Average</span>
                <strong>{formatScore(student.average)}%</strong>
              </div>

              <div>
                <span>Position</span>
                <strong>{getPositionLabel(student.position)}</strong>
              </div>

              <div>
                <span>Overall Grade</span>
                <strong>{student.grade}</strong>
              </div>

              <div>
                <span>Overall Remark</span>
                <strong>{student.remark}</strong>
              </div>
            </div>

            {/* COMMENTS */}
            <div className="report-comment">
              <strong>CLASS TEACHER'S COMMENT</strong>

              <p>
                {student.teacher_comment || "No class teacher comment entered."}
              </p>
            </div>

            <div className="report-comment">
              <strong>PRINCIPAL'S COMMENT</strong>

              <p>
                {submission.principal_comment ||
                  "No principal comment entered."}
              </p>
            </div>

            {/* SIGNATURES */}
            <div className="report-footer">
              <div className="signature-block">
                <div className="signature-image-space">
                  {teacherSignatureUrl && (
                    <img
                      src={teacherSignatureUrl}
                      alt="Class teacher signature"
                      loading="eager"
                      onError={(e) =>
                        handleImageError(e, "Class teacher signature")
                      }
                    />
                  )}
                </div>

                <strong>{classTeacher.teacher_name || "Class Teacher"}</strong>

                <span>Class Teacher's Signature</span>
              </div>

              <div className="signature-block">
                <div className="signature-image-space">
                  {principalSignatureUrl && (
                    <img
                      src={principalSignatureUrl}
                      alt="Principal signature"
                      loading="eager"
                      onError={(e) =>
                        handleImageError(e, "Principal signature")
                      }
                    />
                  )}
                </div>

                <strong>
                  {schoolSettings.principal_name || "Principal / Head Teacher"}
                </strong>

                <span>Principal / Head Teacher's Signature</span>
              </div>
            </div>

            <p className="report-note">
              {String(submission.status || "").toLowerCase() === "approved"
                ? "This result has been reviewed and approved by the school administration."
                : "This result is subject to the school's review and approval."}
            </p>

            {/* A4 REPORT STYLING */}
            <style>{`
              .result-report {
                box-sizing: border-box;
                width: 190mm;
                height: 277mm;
                min-height: 277mm;
                margin: 0 auto;
                padding: ${isCompact || isDense ? "4mm" : "6mm"};
                background: #ffffff;
                color: #111827;
                font-family: Arial, Helvetica, sans-serif;
                font-size: ${isCompact || isDense ? "8px" : "9px"};
                font-weight: 700;
                line-height: 1.25;
                overflow: hidden;
                page-break-after: always;
                break-after: page;
              }

              .result-report:last-child {
                page-break-after: auto;
                break-after: auto;
              }

              .report-school-header {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                text-align: center;
                padding-bottom: 5px;
              }

              .report-school-logo {
                width: 55px;
                height: 55px;
                object-fit: contain;
                flex-shrink: 0;
              }

              .report-school-details {
                flex: 1;
              }

              .report-school-details h1 {
                margin: 0 0 3px;
                color: ${headingColor};
                font-size: ${isDense ? "16px" : "19px"};
                font-weight: 900;
                text-transform: uppercase;
              }

              .report-school-details p {
                margin: 2px 0;
                font-size: 9px;
                font-weight: 700;
              }

              .report-school-details .report-motto {
                font-style: italic;
                font-weight: 800;
              }

              .report-title-block {
                margin: 5px 0 7px;
                padding: 5px;
                text-align: center;
                background: ${isModern ? "#eff6ff" : "#f3f4f6"};
              }

              .report-title-block h2 {
                margin: 0;
                color: ${headingColor};
                font-size: 14px;
                font-weight: 900;
                letter-spacing: 1px;
              }

              .report-title-block p {
                margin: 2px 0 0;
                font-size: 8px;
                font-weight: 800;
                letter-spacing: 1px;
              }

              .report-student-information {
                display: grid;
                grid-template-columns: 1fr 65px;
                gap: 8px;
                align-items: center;
                margin: 6px 0 8px;
              }

              .report-student-meta {
                display: grid;
                grid-template-columns: 1fr 1fr 1fr;
                gap: 5px 8px;
                margin: 0;
                padding: 6px;
                background: #f8fafc;
                font-size: 9px;
                font-weight: 700;
              }

              .report-student-meta strong {
                font-weight: 900;
              }

              .report-student-photo {
                width: 65px;
                height: 72px;
                overflow: hidden;
                background: #f3f4f6;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
              }

              .report-student-photo img {
                display: block;
                width: 100%;
                height: 100%;
                object-fit: cover;
              }

              .report-no-photo {
                width: 100%;
                height: 100%;
                align-items: center;
                justify-content: center;
                font-size: 8px;
                font-weight: 800;
                color: #9ca3af;
                text-align: center;
              }

              .report-table {
                width: 100%;
                border-collapse: collapse;
                table-layout: fixed;
                font-size: ${isDense ? "7.5px" : isCompact ? "8px" : "9px"};
                font-weight: 700;
              }

              .report-table th,
              .report-table td {
                padding: ${isDense ? "3px 2px" : "4px 3px"};
                text-align: center;
                vertical-align: middle;
                overflow-wrap: anywhere;
              }

              .report-table th {
                background: ${isModern ? "#dbeafe" : "#e5e7eb"};
                color: ${headingColor};
                font-size: ${isDense ? "7.5px" : "8.5px"};
                font-weight: 900;
              }

              .report-table td {
                border-bottom: 1px solid #e5e7eb;
                font-weight: 700;
              }

              .report-table .subject-name {
                text-align: left;
                font-size: ${isDense ? "8px" : "9px"};
                font-weight: 900;
                width: 22%;
              }

              .report-table .score-strong {
                font-weight: 900;
              }

              .report-domain-row {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 7px;
                margin-top: 8px;
                page-break-inside: avoid;
                break-inside: avoid;
              }

              .report-domain-section h3 {
                margin: 0 0 4px;
                padding: 4px;
                font-size: 9px;
                font-weight: 900;
                text-align: center;
                letter-spacing: 0.4px;
              }

              .affective-domain h3 {
                background: #ccfbf1;
                color: #115e59;
              }

              .psychomotor-domain h3 {
                background: #fef3c7;
                color: #92400e;
              }

              .report-domain-table {
                border: 1px solid #e5e7eb;
              }

              .report-domain-table th {
                background: #f9fafb;
                font-size: 7.5px;
                font-weight: 900;
                padding: 3px 2px;
              }

              .report-domain-table td {
                padding: 3px;
                text-align: left;
                font-size: 8px;
                font-weight: 700;
              }

              .domain-rating-badge {
                display: inline-block;
                padding: 1px 5px;
                border-radius: 10px;
                font-weight: 900;
                font-size: 8px;
              }

              .affective-domain .domain-rating-badge {
                background: #dcfce7;
                color: #166534;
              }

              .psychomotor-domain .domain-rating-badge {
                background: #fef3c7;
                color: #92400e;
              }

              .domain-remark {
                color: #4b5563;
                font-style: italic;
                font-weight: 700;
              }

              .report-domain-table .domain-empty {
                text-align: center;
                color: #9ca3af;
                font-style: italic;
                font-weight: 700;
                padding: 5px;
              }

              .report-summary-grid {
                display: grid;
                grid-template-columns: repeat(5, 1fr);
                gap: 4px;
                margin-top: 8px;
              }

              .report-summary-grid div {
                padding: 5px 3px;
                background: #f3f4f6;
                text-align: center;
                min-width: 0;
              }

              .report-summary-grid span {
                display: block;
                margin-bottom: 2px;
                color: #6b7280;
                font-size: 7px;
                font-weight: 800;
              }

              .report-summary-grid strong {
                display: block;
                font-size: 9px;
                font-weight: 900;
                overflow-wrap: anywhere;
              }

              .report-comment {
                margin-top: 7px;
                padding: 5px;
                background: #f8fafc;
                font-size: 9px;
                font-weight: 700;
                page-break-inside: avoid;
              }

              .report-comment strong {
                font-size: 9px;
                font-weight: 900;
              }

              .report-comment p {
                min-height: 12px;
                margin: 3px 0 0;
                line-height: 1.3;
                white-space: pre-wrap;
                font-size: 9px;
                font-weight: 700;
              }

              .report-footer {
                display: flex;
                justify-content: space-between;
                gap: 20px;
                margin-top: ${isDense ? "12px" : "18px"};
                page-break-inside: avoid;
              }

              .signature-block {
                width: 44%;
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                font-size: 9px;
                font-weight: 800;
              }

              .signature-image-space {
                width: 130px;
                height: 32px;
                display: flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 4px;
              }

              .signature-image-space img {
                max-width: 125px;
                max-height: 30px;
                object-fit: contain;
              }

              .signature-block strong {
                width: 100%;
                padding-top: 3px;
                border-top: 1px solid #374151;
                font-size: 9px;
                font-weight: 900;
              }

              .signature-block span {
                margin-top: 2px;
                font-size: 8px;
                font-weight: 700;
              }

              .report-note {
                margin-top: 8px;
                text-align: center;
                color: #6b7280;
                font-size: 8px;
                font-weight: 700;
              }

              @media screen {
                .result-report {
                  box-shadow: 0 2px 12px #00000014;
                }
              }

              @media print {
                @page {
                  size: A4 portrait;
                  margin: 5mm;
                }

                .result-report {
                  width: 190mm !important;
                  height: 277mm !important;
                  min-height: 277mm !important;
                  margin: 0 auto !important;
                  padding: 0 !important;
                  box-shadow: none !important;
                  overflow: hidden !important;
                }
              }
            `}</style>
          </section>
        );
      })}
    </div>
  );
}

export default function AdminResults() {
  const [classes, setClasses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [terms, setTerms] = useState([]);
  const [grades, setGrades] = useState([]);
  const [assessmentTypes, setAssessmentTypes] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState({});
  const [results, setResults] = useState([]);
  const [studentAssessments, setStudentAssessments] = useState({});
  const [classId, setClassId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [search, setSearch] = useState("");
  const [template, setTemplate] = useState("modern");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [expandedStudentId, setExpandedStudentId] = useState(null);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [savingCommentId, setSavingCommentId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submission, setSubmission] = useState({
    status: "draft",
    principal_comment: "",
    is_published: 0,
  });
  const [classTeacher, setClassTeacher] = useState({});
  const [principalSignature, setPrincipalSignature] = useState("");
  const [principalComment, setPrincipalComment] = useState("");

  const loadOptions = useCallback(async () => {
    try {
      setLoadingOptions(true);
      setError("");
      const response = await api.get("/admin_results.php", {
        params: { action: "options" },
      });
      const data = response.data;
      if (!data.success)
        throw new Error(data.message || "Unable to load result options.");

      const classList = data.classes || [];
      const sessionList = data.sessions || [];
      const termList = data.terms || [];
      const gradeList = data.grades || [];
      const assessmentList = data.assessment_types || [];

      setClasses(classList);
      setSessions(sessionList);
      setTerms(termList);
      setGrades(gradeList);
      setAssessmentTypes(assessmentList);

      try {
        const settingsResponse = await api.get("/admin_settings.php");
        if (settingsResponse.data?.success) {
          setSchoolSettings(settingsResponse.data.settings || {});
        }
      } catch (settingsError) {
        console.error("Unable to load school settings:", settingsError);
      }

      const activeSession =
        sessionList.find((item) => Number(item.is_active) === 1) ||
        sessionList[0];
      if (activeSession) {
        setSessionId(String(activeSession.id));
        const sessionTerms = termList.filter(
          (item) => Number(item.session_id) === Number(activeSession.id),
        );
        const activeTerm =
          sessionTerms.find((item) => Number(item.is_active) === 1) ||
          sessionTerms.find(
            (item) => String(item.status || "").toLowerCase() === "open",
          ) ||
          sessionTerms[0];
        setTermId(activeTerm ? String(activeTerm.id) : "");
      } else {
        setSessionId("");
        setTermId("");
      }

      if (gradeList.length === 0) {
        setError(
          "No grading ranges were returned by the school grading system. Please check the Grading System settings.",
        );
      }
    } catch (err) {
      console.error("Result options error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load result options.",
      );
    } finally {
      setLoadingOptions(false);
    }
  }, []);

  const loadResults = useCallback(async () => {
    if (!classId || !sessionId || !termId) {
      setResults([]);
      setStudentAssessments({});
      setSubmission({
        status: "draft",
        principal_comment: "",
        is_published: 0,
      });
      setClassTeacher({});
      setPrincipalSignature("");
      setCommentDrafts({});
      setExpandedStudentId(null);
      return;
    }

    try {
      setLoadingResults(true);
      setError("");
      const response = await api.get("/admin_results.php", {
        params: {
          class_id: classId,
          session_id: sessionId,
          term_id: termId,
          search,
        },
      });

      if (!response.data.success)
        throw new Error(response.data.message || "Unable to load results.");

      const data = response.data;
      setResults(data.results || []);
      setStudentAssessments(data.student_assessments || {});
      setSubmission(
        data.submission || {
          status: "draft",
          principal_comment: "",
          is_published: 0,
        },
      );
      setPrincipalComment(data.submission?.principal_comment || "");
      setClassTeacher(data.class_teacher || {});
      setPrincipalSignature(data.principal_signature || "");
      setCommentDrafts({});
      setExpandedStudentId(null);

      if (Array.isArray(data.grades)) setGrades(data.grades);
      if (Array.isArray(data.assessment_types))
        setAssessmentTypes(data.assessment_types);
    } catch (err) {
      console.error("Load results error:", err);
      setResults([]);
      setStudentAssessments({});
      setError(
        err.response?.data?.message || err.message || "Unable to load results.",
      );
    } finally {
      setLoadingResults(false);
    }
  }, [classId, sessionId, termId, search]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);
  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const filteredTerms = useMemo(
    () => terms.filter((item) => Number(item.session_id) === Number(sessionId)),
    [terms, sessionId],
  );
  const selectedClass = classes.find(
    (item) => Number(item.id) === Number(classId),
  );
  const selectedSession = sessions.find(
    (item) => Number(item.id) === Number(sessionId),
  );
  const selectedTerm = terms.find((item) => Number(item.id) === Number(termId));

  const isApproved =
    String(submission.status || "draft").toLowerCase() === "approved";
  const isSubmitted =
    String(submission.status || "draft").toLowerCase() === "submitted";
  const isRejected =
    String(submission.status || "draft").toLowerCase() === "rejected";

  const subjects = useMemo(() => {
    const map = new Map();
    results.forEach((result) => {
      if (result.subject_id)
        map.set(String(result.subject_id), {
          id: String(result.subject_id),
          name: result.subject_name,
        });
    });
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [results]);

  const students = useMemo(() => {
    const studentMap = new Map();
    results.forEach((result) => {
      const studentId = String(result.student_id);
      if (!studentMap.has(studentId)) {
        const assessments = studentAssessments[studentId] || {};
        studentMap.set(studentId, {
          student_id: studentId,
          student_name: result.student_name,
          admission_no: result.admission_no,
          passport_photo: result.passport_photo || "",
          teacher_comment: result.teacher_comment || "",
          subjectResults: {},
          affectiveAssessments: Array.isArray(assessments.affective)
            ? assessments.affective
            : [],
          psychomotorAssessments: Array.isArray(assessments.psychomotor)
            ? assessments.psychomotor
            : [],
        });
      }
      const student = studentMap.get(studentId);
      if (!student.passport_photo && result.passport_photo)
        student.passport_photo = result.passport_photo;
      if (!student.teacher_comment && result.teacher_comment)
        student.teacher_comment = result.teacher_comment;
      student.subjectResults[String(result.subject_id)] = result;
    });

    const studentList = Array.from(studentMap.values()).map((student) => {
      const availableResults = Object.values(student.subjectResults);
      const total = availableResults.reduce(
        (sum, item) => sum + Number(item.total_score || 0),
        0,
      );
      const average =
        availableResults.length > 0 ? total / availableResults.length : 0;
      const overallGrade = getGrade(average, grades);
      return {
        ...student,
        total: Number(total.toFixed(2)),
        average: Number(average.toFixed(2)),
        grade: overallGrade.grade,
        remark: overallGrade.remark,
      };
    });

    studentList.sort((a, b) => {
      if (b.average !== a.average) return b.average - a.average;
      return a.student_name.localeCompare(b.student_name);
    });

    let previousAverage = null;
    let previousPosition = 0;
    studentList.forEach((student, index) => {
      if (previousAverage !== null && student.average === previousAverage) {
        student.position = previousPosition;
      } else {
        student.position = index + 1;
        previousPosition = index + 1;
      }
      previousAverage = student.average;
    });
    return studentList;
  }, [results, grades, studentAssessments]);

  const handleSaveStudentComment = async (student) => {
    if (!classId || !sessionId || !termId) {
      setError("Select a class, session and term first.");
      return;
    }
    if (isApproved) {
      setError("Comments cannot be changed after results are approved.");
      return;
    }
    const comment =
      commentDrafts[student.student_id] ?? student.teacher_comment ?? "";
    if (!comment.trim()) {
      setError("Please enter or select a class teacher comment.");
      return;
    }

    try {
      setSavingCommentId(student.student_id);
      setError("");
      setSuccess("");
      const response = await api.post("/admin_results.php", {
        action: "save_comment",
        student_id: Number(student.student_id),
        class_id: Number(classId),
        session_id: Number(sessionId),
        term_id: Number(termId),
        comment: comment.trim(),
      });

      if (!response.data?.success)
        throw new Error(
          response.data?.message || "Unable to save the student comment.",
        );
      setResults((previousResults) =>
        previousResults.map((item) =>
          String(item.student_id) === String(student.student_id)
            ? { ...item, teacher_comment: comment.trim() }
            : item,
        ),
      );
      setCommentDrafts((previous) => ({
        ...previous,
        [student.student_id]: comment.trim(),
      }));
      setSuccess(
        response.data.message || `Comment saved for ${student.student_name}.`,
      );
    } catch (err) {
      console.error("Save student comment error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save the student comment.",
      );
    } finally {
      setSavingCommentId(null);
    }
  };

  const summary = useMemo(() => {
    const totalStudents = students.length;
    const classAverage =
      totalStudents > 0
        ? students.reduce((sum, student) => sum + student.average, 0) /
          totalStudents
        : 0;
    return {
      students: totalStudents,
      subjects: subjects.length,
      average: classAverage,
      passed: students.filter((student) => student.average >= 40).length,
      below: students.filter((student) => student.average < 40).length,
    };
  }, [students, subjects]);

  const handleSessionChange = (value) => {
    setSessionId(value);
    const sessionTerms = terms.filter(
      (item) => Number(item.session_id) === Number(value),
    );
    const activeTerm =
      sessionTerms.find((item) => Number(item.is_active) === 1) ||
      sessionTerms.find(
        (item) => String(item.status || "").toLowerCase() === "open",
      ) ||
      sessionTerms[0];
    setTermId(activeTerm ? String(activeTerm.id) : "");
  };

  const handleReviewSubmission = async (decision) => {
    if (!classId || !sessionId || !termId) {
      setError("Select a class, session and term first.");
      return;
    }
    if (!isSubmitted) {
      setError("Only submitted results can be approved or rejected.");
      return;
    }

    const confirmation =
      decision === "approve"
        ? "Are you sure you want to approve these class results?"
        : "Are you sure you want to reject these class results?";
    if (!window.confirm(confirmation)) return;

    try {
      setReviewing(true);
      setError("");
      setSuccess("");
      const response = await api.post("/admin_results.php", {
        action: "review_submission",
        class_id: Number(classId),
        session_id: Number(sessionId),
        term_id: Number(termId),
        decision,
        principal_comment: principalComment,
      });

      if (!response.data?.success)
        throw new Error(
          response.data?.message || "Unable to review class results.",
        );
      setSuccess(response.data.message || "Review completed successfully.");
      await loadResults();
    } catch (err) {
      console.error("Review submission error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to complete the review.",
      );
    } finally {
      setReviewing(false);
    }
  };

  const handlePublishToggle = async (publishAction) => {
    if (!classId || !sessionId || !termId) {
      setError("Select a class, session and term first.");
      return;
    }

    const confirmMsg =
      publishAction === "publish"
        ? "Are you sure you want to publish these results? Students will be able to view them."
        : "Are you sure you want to unpublish these results? Students will no longer be able to view them.";

    if (!window.confirm(confirmMsg)) return;

    try {
      setReviewing(true);
      setError("");
      setSuccess("");

      const response = await api.post("/admin_results.php", {
        action:
          publishAction === "publish"
            ? "publish_class_results"
            : "unpublish_class_results",
        class_id: Number(classId),
        session_id: Number(sessionId),
        term_id: Number(termId),
      });

      if (!response.data?.success)
        throw new Error(response.data?.message || "Action failed.");
      setSuccess(response.data.message || "Action completed successfully.");
      await loadResults();
    } catch (err) {
      console.error("Publish toggle error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update publication status.",
      );
    } finally {
      setReviewing(false);
    }
  };

  const handleUnlockResults = async () => {
    if (!classId || !sessionId || !termId) {
      setError("Select a class, session and term first.");
      return;
    }
    if (
      !window.confirm(
        "Are you sure you want to unlock these results? This will allow the class teacher to edit them again, and will automatically unpublish them.",
      )
    )
      return;

    try {
      setReviewing(true);
      setError("");
      setSuccess("");

      const response = await api.post("/admin_results.php", {
        action: "unlock_class_results",
        class_id: Number(classId),
        session_id: Number(sessionId),
        term_id: Number(termId),
      });

      if (!response.data?.success)
        throw new Error(response.data?.message || "Unable to unlock results.");
      setSuccess(response.data.message || "Results unlocked successfully.");
      await loadResults();
    } catch (err) {
      console.error("Unlock error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to unlock results.",
      );
    } finally {
      setReviewing(false);
    }
  };

  const handlePrint = () => {
    if (!isApproved) {
      setError("Only approved results can be printed.");
      return;
    }
    window.print();
  };

  const waitForImages = async (report) => {
    const images = Array.from(report.querySelectorAll("img"));
    await Promise.all(
      images.map(async (img) => {
        if (img.complete && img.naturalWidth > 0) return;
        if (typeof img.decode === "function") {
          try {
            await img.decode();
            return;
          } catch (_) {}
        }
        if (img.complete) return;
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }),
    );
  };

  const downloadPdf = async (elementId, fileName) => {
    if (!isApproved) {
      setError("Only approved results can be downloaded.");
      return;
    }
    const exportArea = document.getElementById("result-print-area");
    if (!exportArea) {
      setError(
        "The result sheet is not ready for download. Please refresh and try again.",
      );
      return;
    }
    const reportElements =
      elementId === "result-print-area"
        ? Array.from(exportArea.querySelectorAll(".result-report"))
        : Array.from(exportArea.querySelectorAll(".result-report")).filter(
            (report) => report.id === elementId,
          );
    if (!reportElements.length) {
      setError(
        "No result sheet was found to download. Please refresh and try again.",
      );
      return;
    }

    const previousStyle = exportArea.getAttribute("style");
    try {
      setDownloading(true);
      setError("");
      Object.assign(exportArea.style, {
        position: "fixed",
        left: "0",
        top: "0",
        right: "auto",
        bottom: "auto",
        width: "190mm",
        height: "auto",
        minHeight: "0",
        margin: "0",
        padding: "0",
        display: "block",
        visibility: "visible",
        opacity: "1",
        overflow: "visible",
        transform: "none",
        zIndex: "2147483647",
        pointerEvents: "none",
        background: "#ffffff",
      });
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      if (document.fonts?.ready) await document.fonts.ready;

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 5;
      const availableWidth = pageWidth - margin * 2;
      const availableHeight = pageHeight - margin * 2;

      for (let index = 0; index < reportElements.length; index += 1) {
        const report = reportElements[index];
        await waitForImages(report);
        const canvas = await html2canvas(report, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          logging: false,
          scrollX: 0,
          scrollY: 0,
          windowWidth: Math.max(
            document.documentElement.clientWidth,
            report.scrollWidth,
          ),
          windowHeight: Math.max(
            document.documentElement.clientHeight,
            report.scrollHeight,
          ),
        });
        if (!canvas.width || !canvas.height)
          throw new Error("The result sheet could not be rendered.");
        const context = canvas.getContext("2d");
        const pixels = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        ).data;
        let hasVisibleContent = false;
        const sampleStep = Math.max(
          4,
          Math.floor((canvas.width * canvas.height) / 12000) * 4,
        );
        for (let pixel = 0; pixel < pixels.length; pixel += sampleStep) {
          if (
            pixels[pixel] < 245 ||
            pixels[pixel + 1] < 245 ||
            pixels[pixel + 2] < 245
          ) {
            hasVisibleContent = true;
            break;
          }
        }
        if (!hasVisibleContent)
          throw new Error("The report preview rendered as a blank page.");

        const scale = Math.min(
          availableWidth / canvas.width,
          availableHeight / canvas.height,
        );
        const imageWidth = canvas.width * scale;
        const imageHeight = canvas.height * scale;
        const x = (pageWidth - imageWidth) / 2;
        const y = margin;

        if (index > 0) pdf.addPage("a4", "portrait");
        pdf.addImage(
          canvas.toDataURL("image/jpeg", 0.96),
          "JPEG",
          x,
          y,
          imageWidth,
          imageHeight,
          undefined,
          "FAST",
        );
      }
      pdf.save(fileName);
    } catch (downloadError) {
      console.error("PDF download error:", downloadError);
      setError(
        downloadError?.message ||
          "Unable to create the PDF. Please refresh the page and try again.",
      );
    } finally {
      if (previousStyle === null) exportArea.removeAttribute("style");
      else exportArea.setAttribute("style", previousStyle);
      setDownloading(false);
    }
  };

  const makeFilePart = (value) =>
    String(value || "result")
      .trim()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();

  const handleDownloadAll = () => {
    if (!students.length || !isApproved) return;
    downloadPdf(
      "result-print-area",
      `${makeFilePart(selectedClass?.name)}-${makeFilePart(selectedSession?.session_name)}-${makeFilePart(selectedTerm?.term_name)}-all-results.pdf`,
    );
  };

  const handleDownloadStudent = (student) => {
    if (!isApproved) return;
    downloadPdf(
      `student-result-${student.student_id}`,
      `${makeFilePart(student.student_name)}-${makeFilePart(selectedTerm?.term_name)}-result.pdf`,
    );
  };

  if (loadingOptions)
    return (
      <AppLayout>
        <div className="p-6 text-gray-500">Loading result sheet...</div>
      </AppLayout>
    );

  return (
    <AppLayout>
      <div className="admin-results-page space-y-6 p-4 md:p-6">
        <style>{`
          @media print {
            @page { size: A4 portrait; margin: 5mm; }
            body * { visibility: hidden !important; }
            #result-print-area, #result-print-area * { visibility: visible !important; }
            #result-print-area { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; background: white !important; padding: 0 !important; margin: 0 !important; }
            .no-print { display: none !important; }
            .result-report { width: 190mm !important; min-height: 277mm !important; margin: 0 auto !important; box-shadow: none !important; }
            .report-table-wrap { overflow: visible !important; }
            .report-table, .report-table tr { page-break-inside: avoid; }
          }
        `}</style>

        <div className="no-print flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Result Sheets</h1>
            <p className="mt-1 text-sm text-gray-500">
              View, review, approve and print class academic results.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              disabled={!students.length}
              className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Preview Result Sheet
            </button>
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={!students.length || downloading || !isApproved}
              title={!isApproved ? "Approve results before downloading" : ""}
              className="rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloading ? "Preparing PDF..." : "Download All Results"}
            </button>
          </div>
        </div>

        {error && (
          <div className="no-print rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="no-print rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="no-print rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-gray-800">Class Result Approval</h2>
              <p className="mt-1 text-sm text-gray-500">
                {selectedClass?.name || "Select a class"} —{" "}
                {selectedSession?.session_name || "Select session"} —{" "}
                {selectedTerm?.term_name || "Select term"}
              </p>
            </div>
            <span
              className={`inline-flex w-fit rounded-full px-4 py-2 text-sm font-bold ${isApproved ? "bg-green-100 text-green-700" : isSubmitted ? "bg-blue-100 text-blue-700" : isRejected ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}`}
            >
              {getStatusLabel(submission.status)}
            </span>
          </div>

          {classTeacher.teacher_name && (
            <p className="mt-3 text-sm text-gray-600">
              Class Teacher: <strong>{classTeacher.teacher_name}</strong>
            </p>
          )}

          {isSubmitted && (
            <div className="mt-5 space-y-3">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Principal's Comment
                </label>
                <textarea
                  value={principalComment}
                  onChange={(e) => setPrincipalComment(e.target.value)}
                  rows={3}
                  placeholder="Enter principal's comment for this class..."
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleReviewSubmission("approve")}
                  disabled={reviewing}
                  className="rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {reviewing ? "Processing..." : "Approve Results"}
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewSubmission("reject")}
                  disabled={reviewing}
                  className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {reviewing ? "Processing..." : "Reject Results"}
                </button>
              </div>
            </div>
          )}

          {isApproved && (
            <p className="mt-3 text-sm font-medium text-green-700">
              These results have been approved. Official printing and PDF
              downloads are now available.
            </p>
          )}
          {isRejected && (
            <p className="mt-3 text-sm text-red-700">
              These results were rejected. The class teacher must correct and
              resubmit them.
            </p>
          )}
          {String(submission.status || "draft").toLowerCase() === "draft" && (
            <p className="mt-3 text-sm text-gray-500">
              These results have not yet been submitted by the class teacher.
              Approval will become available after submission.
            </p>
          )}
        </div>

        <div className="no-print rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-gray-800">
                School Grading System
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Grades and remarks are retrieved automatically from the school's
                grading settings.
              </p>
            </div>
            <div className="text-sm font-semibold text-gray-700">
              {grades.length} grading range(s) loaded
            </div>
          </div>
        </div>

        <div className="no-print grid grid-cols-1 gap-4 rounded-2xl bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-600">
              Class
            </label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full rounded-xl bg-gray-100 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select class</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-600">
              Academic Session
            </label>
            <select
              value={sessionId}
              onChange={(e) => handleSessionChange(e.target.value)}
              className="w-full rounded-xl bg-gray-100 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select session</option>
              {sessions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.session_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-600">
              Term
            </label>
            <select
              value={termId}
              onChange={(e) => setTermId(e.target.value)}
              className="w-full rounded-xl bg-gray-100 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select term</option>
              {filteredTerms.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.term_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-600">
              Search Student
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or admission number"
              className="w-full rounded-xl bg-gray-100 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Result Status</p>
            <p className="mt-2 text-xl font-bold text-gray-800">
              {!selectedClass
                ? "No Class Selected"
                : submission?.status
                  ? submission.status.charAt(0).toUpperCase() +
                    submission.status.slice(1)
                  : "Not Submitted"}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Editing Status</p>
            <p
              className={`mt-2 text-xl font-bold ${!selectedClass ? "text-gray-400" : submission?.status === "draft" ? "text-green-600" : "text-red-600"}`}
            >
              {!selectedClass
                ? "—"
                : submission?.status === "draft"
                  ? "🔓 Unlocked"
                  : "🔒 Locked"}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Publication Status</p>
            <p
              className={`mt-2 text-xl font-bold ${Number(submission?.is_published) === 1 ? "text-green-600" : "text-gray-500"}`}
            >
              {!selectedClass
                ? "—"
                : Number(submission?.is_published) === 1
                  ? "Published"
                  : "Not Published"}
            </p>
          </div>
        </div>

        <div className="no-print rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-800">
              Result Publication & Control
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Publish, unpublish or unlock results for the selected class,
              academic session and term.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!classId || !sessionId || !termId || reviewing}
              onClick={() => handlePublishToggle("publish")}
              className="rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              📢 Publish Results
            </button>
            <button
              type="button"
              disabled={!classId || !sessionId || !termId || reviewing}
              onClick={() => handlePublishToggle("unpublish")}
              className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              🔒 Unpublish Results
            </button>
            <button
              type="button"
              disabled={!classId || !sessionId || !termId || reviewing}
              onClick={handleUnlockResults}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              🔓 Unlock Results
            </button>
          </div>
          {(!classId || !sessionId || !termId) && (
            <p className="mt-3 text-xs text-amber-600">
              Select a class, academic session and term before managing results.
            </p>
          )}
        </div>

        <div className="no-print flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-bold text-gray-800">Result Sheet Design</h2>
            <p className="mt-1 text-sm text-gray-500">
              Select a layout before opening the preview.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {templates.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTemplate(item.value)}
                className={`rounded-xl px-4 py-3 text-sm font-semibold ${template === item.value ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="no-print rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-gray-800">Result Records</h2>
              <p className="mt-1 text-sm text-gray-500">
                {loadingResults
                  ? "Loading results..."
                  : `${results.length} subject result records loaded`}
              </p>
            </div>
            <button
              type="button"
              onClick={loadResults}
              disabled={loadingResults}
              className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
            >
              {loadingResults ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {!classId || !sessionId || !termId ? (
            <p className="py-10 text-center text-gray-500">
              Select a class, session and term to view results.
            </p>
          ) : loadingResults ? (
            <p className="py-10 text-center text-gray-500">
              Loading student results...
            </p>
          ) : students.length === 0 ? (
            <p className="py-10 text-center text-gray-500">
              No result records found for this selection.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="p-3">Position</th>
                    <th className="p-3">Student</th>
                    <th className="p-3">Admission No.</th>
                    <th className="p-3">Subjects</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Average</th>
                    <th className="p-3">Grade</th>
                    <th className="p-3">Remark</th>
                    <th className="p-3">Teacher Comment</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => {
                    const isExpanded =
                      String(expandedStudentId) === String(student.student_id);
                    const commentValue =
                      commentDrafts[student.student_id] ??
                      student.teacher_comment ??
                      "";
                    const subjectResults = Object.values(
                      student.subjectResults || {},
                    ).sort((a, b) =>
                      String(a.subject_name || "").localeCompare(
                        String(b.subject_name || ""),
                      ),
                    );

                    return (
                      <React.Fragment key={student.student_id}>
                        <tr className="odd:bg-white even:bg-gray-50">
                          <td className="p-3 font-semibold">
                            {getPositionLabel(student.position)}
                          </td>
                          <td className="p-3 font-medium text-gray-800">
                            {student.student_name}
                          </td>
                          <td className="p-3">{student.admission_no || "—"}</td>
                          <td className="p-3">
                            {Object.keys(student.subjectResults).length}
                          </td>
                          <td className="p-3 font-semibold">
                            {formatScore(student.total)}
                          </td>
                          <td className="p-3">
                            {formatScore(student.average)}
                          </td>
                          <td className="p-3 font-bold">{student.grade}</td>
                          <td className="p-3">{student.remark}</td>
                          <td className="p-3">
                            <span className="block max-w-[220px] whitespace-normal">
                              {student.teacher_comment || "No comment"}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedStudentId(
                                    isExpanded ? null : student.student_id,
                                  )
                                }
                                className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                              >
                                {isExpanded ? "Hide Details" : "View Scores"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadStudent(student)}
                                disabled={downloading || !isApproved}
                                title={
                                  !isApproved ? "Approve results first" : ""
                                }
                                className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                              >
                                Download PDF
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-blue-50/40">
                            <td colSpan={10} className="p-4 md:p-6">
                              <div className="space-y-6">
                                <div>
                                  <h3 className="text-base font-bold text-gray-800">
                                    {student.student_name} — Individual Subject
                                    Scores
                                  </h3>
                                  <p className="mt-1 text-sm text-gray-500">
                                    Admission Number:{" "}
                                    {student.admission_no || "—"}
                                  </p>
                                </div>
                                <div className="overflow-x-auto rounded-xl bg-white p-3">
                                  <table className="w-full min-w-[650px] text-left text-sm">
                                    <thead className="bg-gray-100 text-gray-600">
                                      <tr>
                                        <th className="p-3">Subject</th>
                                        {assessmentTypes.map((assessment) => (
                                          <th
                                            key={assessment.id}
                                            className="p-3 text-center"
                                          >
                                            {assessment.assessment_name}
                                          </th>
                                        ))}
                                        <th className="p-3 text-center">
                                          Total
                                        </th>
                                        <th className="p-3 text-center">
                                          Grade
                                        </th>
                                        <th className="p-3">Remark</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {subjectResults.map((result) => {
                                        const calculated = getGrade(
                                          result.total_score,
                                          grades,
                                        );
                                        const grade =
                                          result.grade && result.grade !== "—"
                                            ? result.grade
                                            : calculated.grade;
                                        const remark =
                                          result.remark &&
                                          result.remark !==
                                            "No grading range configured"
                                            ? result.remark
                                            : calculated.remark;
                                        return (
                                          <tr
                                            key={`${student.student_id}-${result.subject_id}`}
                                            className="odd:bg-white even:bg-gray-50"
                                          >
                                            <td className="p-3 font-semibold text-gray-800">
                                              {result.subject_name}
                                            </td>
                                            {assessmentTypes.map(
                                              (assessment) => (
                                                <td
                                                  key={assessment.id}
                                                  className="p-3 text-center"
                                                >
                                                  {formatScore(
                                                    result.assessment_scores?.[
                                                      String(assessment.id)
                                                    ],
                                                  )}
                                                </td>
                                              ),
                                            )}
                                            <td className="p-3 text-center font-bold">
                                              {formatScore(result.total_score)}
                                            </td>
                                            <td className="p-3 text-center font-bold">
                                              {grade}
                                            </td>
                                            <td className="p-3">{remark}</td>
                                          </tr>
                                        );
                                      })}
                                      {subjectResults.length === 0 && (
                                        <tr>
                                          <td
                                            colSpan={assessmentTypes.length + 4}
                                            className="p-5 text-center text-gray-500"
                                          >
                                            No subject scores found for this
                                            student.
                                          </td>
                                        </tr>
                                      )}
                                    </tbody>
                                  </table>
                                </div>

                                {/* AFFECTIVE + PSYCHOMOTOR SIDE BY SIDE */}
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                  <div className="rounded-xl bg-teal-50 p-4 border border-teal-100">
                                    <h3 className="mb-3 font-bold text-teal-800 flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                                      Affective Domain
                                    </h3>

                                    {student.affectiveAssessments?.length >
                                    0 ? (
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm bg-white rounded-lg overflow-hidden">
                                          <thead className="bg-teal-100 text-teal-900">
                                            <tr>
                                              <th className="px-2 py-2 font-semibold w-[42%] text-xs">
                                                Behaviour / Trait
                                              </th>
                                              <th className="px-2 py-2 font-semibold w-[18%] text-center text-xs">
                                                Rating
                                              </th>
                                              <th className="px-2 py-2 font-semibold w-[40%] text-xs">
                                                Remark
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {student.affectiveAssessments.map(
                                              (item, index) => (
                                                <tr
                                                  key={item.trait_id || index}
                                                  className="border-t border-teal-100"
                                                >
                                                  <td className="px-2 py-2 font-medium text-gray-800 text-xs">
                                                    {item.trait_name || "—"}
                                                  </td>
                                                  <td className="px-2 py-2 text-center">
                                                    <span className="inline-block bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded text-xs">
                                                      {formatScore(item.rating)}
                                                    </span>
                                                  </td>
                                                  <td className="px-2 py-2 text-gray-600 italic text-xs">
                                                    {item.teacher_remark || "—"}
                                                  </td>
                                                </tr>
                                              ),
                                            )}
                                          </tbody>
                                        </table>
                                      </div>
                                    ) : (
                                      <p className="text-sm text-gray-500 bg-white p-3 rounded-lg">
                                        No affective assessment recorded.
                                      </p>
                                    )}
                                  </div>

                                  <div className="rounded-xl bg-amber-50 p-4 border border-amber-100">
                                    <h3 className="mb-3 font-bold text-amber-800 flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                      Psychomotor Domain
                                    </h3>

                                    {student.psychomotorAssessments?.length >
                                    0 ? (
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm bg-white rounded-lg overflow-hidden">
                                          <thead className="bg-amber-100 text-amber-900">
                                            <tr>
                                              <th className="px-2 py-2 font-semibold w-[42%] text-xs">
                                                Skill / Trait
                                              </th>
                                              <th className="px-2 py-2 font-semibold w-[18%] text-center text-xs">
                                                Rating
                                              </th>
                                              <th className="px-2 py-2 font-semibold w-[40%] text-xs">
                                                Remark
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {student.psychomotorAssessments.map(
                                              (item, index) => (
                                                <tr
                                                  key={item.trait_id || index}
                                                  className="border-t border-amber-100"
                                                >
                                                  <td className="px-2 py-2 font-medium text-gray-800 text-xs">
                                                    {item.trait_name || "—"}
                                                  </td>
                                                  <td className="px-2 py-2 text-center">
                                                    <span className="inline-block bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-xs">
                                                      {formatScore(item.rating)}
                                                    </span>
                                                  </td>
                                                  <td className="px-2 py-2 text-gray-600 italic text-xs">
                                                    {item.teacher_remark || "—"}
                                                  </td>
                                                </tr>
                                              ),
                                            )}
                                          </tbody>
                                        </table>
                                      </div>
                                    ) : (
                                      <p className="text-sm text-gray-500 bg-white p-3 rounded-lg">
                                        No psychomotor assessment recorded.
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="rounded-xl bg-white p-4 md:p-5">
                                  <div className="mb-4">
                                    <h3 className="font-bold text-gray-800">
                                      Class Teacher's Comment
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                      Select a suggested comment or write your
                                      own comment for this student.
                                    </p>
                                  </div>
                                  <div className="mb-4">
                                    <p className="mb-2 text-sm font-semibold text-gray-700">
                                      Suggested Comments
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {suggestedComments.map(
                                        (suggestion, index) => (
                                          <button
                                            key={index}
                                            type="button"
                                            disabled={isApproved}
                                            onClick={() => {
                                              setCommentDrafts((previous) => ({
                                                ...previous,
                                                [student.student_id]:
                                                  suggestion,
                                              }));
                                              setError("");
                                              setSuccess("");
                                            }}
                                            className="rounded-lg bg-gray-100 px-3 py-2 text-left text-xs text-gray-700 hover:bg-blue-100 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                          >
                                            {suggestion}
                                          </button>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                                      Enter or Edit Comment
                                    </label>
                                    <textarea
                                      rows={4}
                                      value={commentValue}
                                      disabled={isApproved}
                                      onChange={(e) => {
                                        setCommentDrafts((previous) => ({
                                          ...previous,
                                          [student.student_id]: e.target.value,
                                        }));
                                      }}
                                      placeholder="Write the class teacher's comment for this student..."
                                      className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                                    />
                                  </div>
                                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-xs text-gray-500">
                                      {isApproved
                                        ? "This result has been approved. Comments are locked."
                                        : "The comment will appear on this student's report sheet after saving."}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSaveStudentComment(student)
                                      }
                                      disabled={
                                        isApproved ||
                                        savingCommentId === student.student_id
                                      }
                                      className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {savingCommentId === student.student_id
                                        ? "Saving Comment..."
                                        : "Save Comment"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div
          id="result-print-area"
          style={{
            position: "absolute",
            left: "-10000px",
            top: 0,
            width: "190mm",
            background: "#fff",
            pointerEvents: "none",
          }}
        >
          <ResultReport
            students={students}
            assessmentTypes={assessmentTypes}
            selectedClass={selectedClass}
            selectedSession={selectedSession}
            selectedTerm={selectedTerm}
            template={template}
            grades={grades}
            schoolSettings={schoolSettings}
            classTeacher={classTeacher}
            principalSignature={principalSignature}
            submission={submission}
          />
        </div>

        {previewOpen && (
          <div className="no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 md:p-6">
            <div className="flex max-h-[95vh] w-full max-w-[1500px] flex-col overflow-hidden rounded-2xl bg-gray-100 shadow-2xl">
              <div className="flex flex-col gap-3 bg-white p-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-800">
                    Result Sheet Preview
                  </h2>
                  <p className="text-sm text-gray-500">
                    {
                      templates.find((item) => item.value === template)
                        ?.description
                    }
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="rounded-xl bg-gray-100 px-3 py-2 text-sm outline-none"
                  >
                    {templates.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label} Template
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleDownloadAll}
                    disabled={downloading || !students.length || !isApproved}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {downloading ? "Preparing PDF..." : "Download All PDF"}
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    disabled={!isApproved}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Print Result
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="rounded-xl bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-300"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
              <div className="overflow-auto p-4 md:p-6">
                <div className="mx-auto w-[190mm] max-w-full bg-white p-2 shadow-sm">
                  <ResultReport
                    students={students}
                    assessmentTypes={assessmentTypes}
                    selectedClass={selectedClass}
                    selectedSession={selectedSession}
                    selectedTerm={selectedTerm}
                    template={template}
                    grades={grades}
                    schoolSettings={schoolSettings}
                    classTeacher={classTeacher}
                    principalSignature={principalSignature}
                    submission={submission}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
