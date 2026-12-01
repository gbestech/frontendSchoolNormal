import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { api } from "../api";

const formatScore = (value) => {
  if (value === null || value === undefined || value === "") return "—";

  const number = Number(value);

  return Number.isFinite(number) ? String(Number(number.toFixed(2))) : "—";
};

const makeFilePart = (value) =>
  String(value || "result")
    .trim()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

const getAssetUrl = (path) => {
  if (!path || typeof path !== "string") return "";

  let value = path.trim();

  if (!value) return "";

  if (/^(https?:|data:|blob:)/i.test(value)) {
    return value;
  }

  value = value.replace(/\\/g, "/");

  if (value.startsWith("/islamiyyah/")) {
    return `http://localhost${value}`;
  }

  if (value.startsWith("/uploads/")) {
    return `http://localhost/islamiyyah${value}`;
  }

  if (value.startsWith("uploads/")) {
    return `http://localhost/islamiyyah/${value}`;
  }

  return `http://localhost/islamiyyah/${value.replace(/^\/+/, "")}`;
};

const getGrade = (score, grading = []) => {
  const numericScore = Number(score);

  if (!Number.isFinite(numericScore)) {
    return { grade: "—", remark: "—" };
  }

  const matched = grading.find(
    (item) =>
      numericScore >= Number(item.min_score) &&
      numericScore <= Number(item.max_score),
  );

  return {
    grade: matched?.grade || "—",
    remark: matched?.remark || "—",
  };
};

const getSubjectScores = (result, assessmentTypes = []) => {
  const assessments = Array.isArray(result?.assessments)
    ? result.assessments
    : [];

  let ca = Number(result.ca_score || 0);
  let exam = Number(result.exam_score || 0);
  let assignment = Number(result.assignment_score || 0);

  if (
    result.ca_score == null &&
    result.exam_score == null &&
    result.assignment_score == null
  ) {
    ca = 0;
    exam = 0;
    assignment = 0;

    assessments.forEach((item) => {
      const type = assessmentTypes.find(
        (assessment) =>
          String(assessment.id) === String(item.assessment_type_id),
      );

      const category = String(
        item.category || type?.category || type?.assessment_name || "",
      ).toLowerCase();

      const score = Number(item.score || 0);

      if (category.includes("exam")) {
        exam += score;
      } else if (category.includes("assignment")) {
        assignment += score;
      } else {
        ca += score;
      }
    });
  }

  const suppliedTotal = Number(result.total_score);

  const total =
    result.total_score !== null &&
    result.total_score !== undefined &&
    result.total_score !== ""
      ? suppliedTotal
      : ca + exam + assignment;

  return {
    ca: Number((ca + assignment).toFixed(2)),
    exam: Number(exam.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
};

function ReportImage({ src, alt, className, fallback }) {
  const [failed, setFailed] = useState(false);
  const imageUrl = getAssetUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    return fallback || null;
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      className={className}
      crossOrigin="anonymous"
      onError={() => setFailed(true)}
    />
  );
}

function StudentPassport({ photo, name }) {
  return (
    <div className="student-report-passport">
      <ReportImage
        src={photo}
        alt={`${name || "Student"} passport`}
        className="student-report-passport-image"
        fallback={
          <div className="student-report-passport-placeholder">
            {name ? name.charAt(0).toUpperCase() : "?"}
          </div>
        }
      />
    </div>
  );
}

function DomainAssessmentTable({ title, assessments = [] }) {
  const isAffective = title.toLowerCase().includes("affective");

  return (
    <div className="student-domain-panel">
      <div className="student-report-section-heading">{title}</div>

      <div className="student-report-table-wrap">
        <table className="student-report-table student-domain-table">
          <thead>
            <tr>
              <th>{isAffective ? "Behaviour / Trait" : "Skill / Trait"}</th>
              <th>Rating</th>
              <th>Teacher's Remark</th>
            </tr>
          </thead>

          <tbody>
            {assessments.map((item, index) => (
              <tr key={item.assessment_id || index}>
                <td className="student-report-subject">
                  {item.trait_name || item.name || "—"}
                </td>

                <td className="student-report-strong">
                  {item.rating_label || formatScore(item.rating)}
                </td>

                <td className="student-domain-remark">
                  {item.teacher_remark || "—"}
                </td>
              </tr>
            ))}

            {assessments.length === 0 && (
              <tr>
                <td colSpan={3}>No {title.toLowerCase()} records available.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReportSignature({ image, label, name }) {
  return (
    <div className="student-report-signature-item">
      <div className="student-report-signature-image">
        {image && (
          <ReportImage
            src={image}
            alt={`${label} signature`}
            className="student-report-signature-img"
          />
        )}
      </div>

      <div className="student-signature-line" />

      <strong>{label}</strong>

      {name && <span className="student-signature-name">{name}</span>}
    </div>
  );
}

function StudentResultReport({
  student,
  results,
  session,
  term,
  grading,
  school,
  affective,
  psychomotor,
  teacherComment,
}) {
  const logo = school.logo || school.logo_url;

  const reportRows = results.map((result) => {
    const scores = getSubjectScores(result);

    const calculatedGrade = getGrade(scores.total, grading);

    return {
      ...result,
      ...scores,
      finalGrade:
        result.grade && result.grade !== "—"
          ? result.grade
          : calculatedGrade.grade,
      finalRemark:
        result.remark && result.remark !== "—"
          ? result.remark
          : calculatedGrade.remark,
    };
  });

  const totals = reportRows.reduce(
    (accumulator, result) => ({
      ca: accumulator.ca + result.ca,
      exam: accumulator.exam + result.exam,
      total: accumulator.total + result.total,
    }),
    { ca: 0, exam: 0, total: 0 },
  );

  const subjectCount = reportRows.length;
  const average = subjectCount > 0 ? totals.total / subjectCount : 0;
  const overallGrade = getGrade(average, grading);

  const firstResult = reportRows[0] || {};

  const className = firstResult.class_name || "—";

  const teacherName =
    firstResult.teacher_name || teacherComment?.teacher_name || "";

  const teacherSignature =
    firstResult.teacher_signature || teacherComment?.teacher_signature || "";

  const principalComment = firstResult.principal_comment || "";

  return (
    <div className="student-result-report">
      {/* SCHOOL HEADER */}

      <div className="student-report-heading">
        <div className="student-report-school-brand">
          <ReportImage
            src={logo}
            alt="School logo"
            className="student-report-logo"
            fallback={<div className="student-report-logo-placeholder">SC</div>}
          />

          <div className="student-report-school-details">
            <h1>{school.school_name || school.site_name || "SCHOOL NAME"}</h1>

            {school.address && <p>{school.address}</p>}

            {(school.phone || school.email) && (
              <p>{[school.phone, school.email].filter(Boolean).join(" | ")}</p>
            )}

            {school.motto && (
              <p className="student-report-motto">{school.motto}</p>
            )}
          </div>
        </div>

        <div className="student-report-title">
          <h2>SCHOOL RESULT SHEET</h2>
          <p>ACADEMIC PERFORMANCE REPORT</p>
        </div>
      </div>

      {/* STUDENT INFORMATION */}

      <div className="student-report-student-section">
        <StudentPassport
          photo={student.passport_photo}
          name={student.full_name}
        />

        <div className="student-report-student-details">
          <div>
            <span>Student Name</span>
            <strong>{student.full_name || "—"}</strong>
          </div>

          <div>
            <span>Admission Number</span>
            <strong>{student.admission_no || "—"}</strong>
          </div>

          <div>
            <span>Class</span>
            <strong>{className}</strong>
          </div>

          <div>
            <span>Academic Session</span>
            <strong>{session?.session_name || "—"}</strong>
          </div>

          <div>
            <span>Academic Term</span>
            <strong>{term?.term_name || "—"}</strong>
          </div>

          <div>
            <span>Student Status</span>
            <strong>{student.status || "Active"}</strong>
          </div>
        </div>
      </div>

      {/* ACADEMIC RESULTS */}

      <div className="student-report-section-heading">ACADEMIC PERFORMANCE</div>

      <div className="student-report-table-wrap">
        <table className="student-report-table student-academic-table">
          <thead>
            <tr>
              <th>S/N</th>
              <th>SUBJECT</th>
              <th>CA</th>
              <th>EXAM</th>
              <th>TOTAL</th>
              <th>GRADE</th>
              <th>REMARK</th>
            </tr>
          </thead>

          <tbody>
            {reportRows.map((result, index) => (
              <tr key={`${result.subject_id}-${index}`}>
                <td>{index + 1}</td>

                <td className="student-report-subject">
                  {result.subject_name || "—"}
                </td>

                <td>{formatScore(result.ca)}</td>
                <td>{formatScore(result.exam)}</td>

                <td className="student-report-strong">
                  {formatScore(result.total)}
                </td>

                <td className="student-report-strong">{result.finalGrade}</td>

                <td>{result.finalRemark}</td>
              </tr>
            ))}

            {reportRows.length === 0 && (
              <tr>
                <td colSpan={7}>No published subject results available.</td>
              </tr>
            )}
          </tbody>

          {reportRows.length > 0 && (
            <tfoot>
              <tr>
                <th colSpan={2}>TOTAL</th>
                <th>{formatScore(totals.ca)}</th>
                <th>{formatScore(totals.exam)}</th>
                <th>{formatScore(totals.total)}</th>
                <th>—</th>
                <th>—</th>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* OVERALL PERFORMANCE */}

      <div className="student-report-section-heading">OVERALL PERFORMANCE</div>

      <div className="student-report-summary">
        <div>
          <span>Subjects</span>
          <strong>{subjectCount}</strong>
        </div>

        <div>
          <span>Total Score</span>
          <strong>{formatScore(totals.total)}</strong>
        </div>

        <div>
          <span>Average</span>
          <strong>{formatScore(average)}%</strong>
        </div>

        <div>
          <span>Position</span>
          <strong>{firstResult.position || "—"}</strong>
        </div>

        <div>
          <span>Overall Grade</span>
          <strong>{overallGrade.grade}</strong>
        </div>

        <div>
          <span>Overall Remark</span>
          <strong>{overallGrade.remark}</strong>
        </div>
      </div>

      {/* ASSESSMENT DOMAINS */}

      <div className="student-report-domains">
        <DomainAssessmentTable
          title="AFFECTIVE DOMAIN"
          assessments={affective}
        />

        <DomainAssessmentTable
          title="PSYCHOMOTOR DOMAIN"
          assessments={psychomotor}
        />
      </div>

      {/* COMMENTS */}

      <div className="student-report-comments">
        <div>
          <div className="student-report-section-heading">
            CLASS TEACHER'S COMMENT
          </div>

          <div className="student-report-comment">
            {teacherComment?.comment || "No class teacher's comment available."}
          </div>
        </div>

        <div>
          <div className="student-report-section-heading">
            PRINCIPAL'S COMMENT
          </div>

          <div className="student-report-comment">
            {principalComment || "No principal's comment available."}
          </div>
        </div>
      </div>

      {/* SIGNATURES */}

      <div className="student-report-signatures">
        <ReportSignature
          image={teacherSignature}
          label="Class Teacher's Signature"
          name={teacherName}
        />

        <ReportSignature
          image={school.principal_signature}
          label="Principal / Head Teacher's Signature"
          name={school.principal_name || ""}
        />
      </div>

      <p className="student-report-note">
        This result sheet is subject to the school's review and approval.
      </p>
    </div>
  );
}

export default function StudentResults() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student_results.php");

      if (!response.data?.success) {
        throw new Error(response.data?.error || "Unable to load your results.");
      }

      setData(response.data);
    } catch (err) {
      console.error("Student results error:", err);

      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to load your results.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sessions = data?.sessions || [];
  const terms = data?.terms || [];
  const allResults = data?.results || [];

  const student = data?.student || {};
  const school = data?.school_settings || {};

  const grading = data?.grading || [];

  // SELECT DEFAULT SESSION

  useEffect(() => {
    if (!sessions.length || sessionId) return;

    setSessionId(String(sessions[0].id));
  }, [sessions, sessionId]);

  const availableTerms = useMemo(
    () =>
      terms.filter(
        (term) => !sessionId || String(term.session_id) === String(sessionId),
      ),
    [terms, sessionId],
  );

  // SELECT DEFAULT TERM

  useEffect(() => {
    if (!availableTerms.length) {
      setTermId("");
      return;
    }

    const exists = availableTerms.some(
      (term) => String(term.id) === String(termId),
    );

    if (!exists) {
      setTermId(String(availableTerms[0].id));
    }
  }, [availableTerms, termId]);

  const selectedSession = sessions.find(
    (item) => String(item.id) === String(sessionId),
  );

  const selectedTerm = terms.find((item) => String(item.id) === String(termId));

  // FILTER RESULTS

  const selectedResults = useMemo(
    () =>
      allResults.filter(
        (result) =>
          String(result.session_id) === String(sessionId) &&
          String(result.term_id) === String(termId),
      ),
    [allResults, sessionId, termId],
  );

  const publishedResults = useMemo(
    () => selectedResults.filter((result) => Number(result.is_published) === 1),
    [selectedResults],
  );

  // ASSESSMENTS

  const affective = useMemo(
    () =>
      (data?.affective_assessments || []).filter(
        (item) =>
          String(item.session_id) === String(sessionId) &&
          String(item.term_id) === String(termId) &&
          (item.student_id == null ||
            Number(item.student_id) === Number(student.user_id)),
      ),
    [data, sessionId, termId, student.user_id],
  );

  const psychomotor = useMemo(
    () =>
      (data?.psychomotor_assessments || []).filter(
        (item) =>
          String(item.session_id) === String(sessionId) &&
          String(item.term_id) === String(termId) &&
          (item.student_id == null ||
            Number(item.student_id) === Number(student.user_id)),
      ),
    [data, sessionId, termId, student.user_id],
  );

  const teacherComment = useMemo(
    () =>
      (data?.teacher_comments || []).find(
        (item) =>
          String(item.session_id) === String(sessionId) &&
          String(item.term_id) === String(termId) &&
          Number(item.student_id) === Number(student.student_id),
      ),
    [data, sessionId, termId, student.student_id],
  );

  // DOWNLOAD PDF - SAME METHOD AS PARENT RESULTS

  async function downloadPdf() {
    const element = document.getElementById("student-result-report");

    if (!element || !publishedResults.length) {
      setError("There is no published result available to download.");
      return;
    }

    try {
      setDownloading(true);
      setError("");

      const images = Array.from(element.querySelectorAll("img"));

      await Promise.all(
        images.map((img) => {
          if (img.complete && img.naturalWidth > 0) {
            return Promise.resolve();
          }

          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        }),
      );

      const module = await import("html2pdf.js");
      const html2pdf = module.default || module;

      await html2pdf()
        .set({
          margin: [4, 4, 4, 4],
          filename: `${makeFilePart(student.full_name)}-${makeFilePart(
            selectedTerm?.term_name || "academic-result",
          )}.pdf`,
          image: {
            type: "jpeg",
            quality: 0.98,
          },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            scrollY: 0,
          },
          jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait",
          },
          pagebreak: {
            mode: ["css", "legacy"],
          },
        })
        .from(element)
        .save();
    } catch (err) {
      console.error("PDF download error:", err);
      setError(
        "Unable to download the result. Please install html2pdf.js and try again.",
      );
    } finally {
      setDownloading(false);
    }
  }

  function printResult() {
    if (!publishedResults.length) {
      setError("There is no published result available to print.");
      return;
    }

    window.print();
  }

  const reportProps = {
    student,
    results: publishedResults,
    session: selectedSession,
    term: selectedTerm,
    grading,
    school,
    affective,
    psychomotor,
    teacherComment,
  };

  if (loading) {
    return (
      <AppLayout title="My Results">
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="mt-4 text-gray-500">Loading your results...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error && !data) {
    return (
      <AppLayout title="My Results">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="text-5xl">📄</div>

          <h2 className="mt-4 text-xl font-bold text-gray-800">
            Unable to load results
          </h2>

          <p className="mt-2 text-gray-500">{error}</p>

          <button
            onClick={load}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="My Results">
      <style>{`
        .student-result-report {
          box-sizing: border-box;
          width: 190mm;
          max-width: 100%;
          min-height: 277mm;
          margin: auto;
          padding: 5mm;
          background: white;
          color: #111827;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 8px;
          line-height: 1.25;
        }

        .student-result-report *,
        .student-result-report *::before,
        .student-result-report *::after {
          box-sizing: border-box;
        }

        .student-report-heading {
          margin-bottom: 5px;
        }

        .student-report-school-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          text-align: center;
          padding: 3px;
        }

        .student-report-logo,
        .student-report-logo-placeholder {
          width: 58px;
          height: 58px;
          object-fit: contain;
          flex-shrink: 0;
        }

        .student-report-logo-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eff6ff;
          color: #1d4ed8;
          font-size: 20px;
          font-weight: 800;
        }

        .student-report-school-details {
          flex: 1;
          min-width: 0;
        }

        .student-report-school-details h1 {
          margin: 0 0 3px;
          color: #172554;
          font-size: 17px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .student-report-school-details p {
          margin: 2px 0;
          font-size: 8px;
        }

        .student-report-motto {
          font-style: italic;
          font-weight: 600;
        }

        .student-report-title {
          margin-top: 5px;
          padding: 6px;
          background: #eff6ff;
          text-align: center;
        }

        .student-report-title h2 {
          margin: 0;
          color: #1d4ed8;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.4px;
        }

        .student-report-title p {
          margin: 3px 0 0;
          color: #374151;
          font-size: 7px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .student-report-student-section {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 7px 0;
          padding: 7px;
          background: #f8fafc;
        }

        .student-report-passport {
          width: 65px;
          height: 75px;
          overflow: hidden;
          flex-shrink: 0;
          background: #e5e7eb;
        }

        .student-report-passport-image {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }

        .student-report-passport-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          font-size: 25px;
          font-weight: 800;
        }

        .student-report-student-details {
          flex: 1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 7px 10px;
        }

        .student-report-student-details div {
          min-width: 0;
        }

        .student-report-student-details span {
          display: block;
          margin-bottom: 2px;
          color: #64748b;
          font-size: 6.5px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .student-report-student-details strong {
          display: block;
          overflow-wrap: anywhere;
          color: #111827;
          font-size: 8px;
        }

        .student-report-section-heading {
          margin: 7px 0 4px;
          padding: 5px;
          background: #1d4ed8;
          color: white;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.5px;
          text-align: center;
          break-after: avoid;
        }

        .student-report-table-wrap {
          width: 100%;
          overflow: visible;
        }

        .student-report-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 7px;
        }

        .student-report-table th,
        .student-report-table td {
          padding: 4px 3px;
          text-align: center;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }

        .student-report-table thead th {
          background: #dbeafe;
          color: #172554;
          font-weight: 800;
        }

        .student-report-table tbody tr:nth-child(even) {
          background: #f8fafc;
        }

        .student-report-table .student-report-subject {
          text-align: left;
          font-weight: 700;
        }

        .student-report-table .student-report-strong {
          font-weight: 800;
        }

        .student-report-table tfoot th {
          padding: 5px 3px;
          background: #e5e7eb;
          color: #172554;
          font-weight: 800;
        }

        .student-academic-table th:first-child {
          width: 6%;
        }

        .student-academic-table th:nth-child(2) {
          width: 29%;
        }

        .student-academic-table th:nth-child(3),
        .student-academic-table th:nth-child(4),
        .student-academic-table th:nth-child(5) {
          width: 10%;
        }

        .student-academic-table th:nth-child(6) {
          width: 10%;
        }

        .student-academic-table th:nth-child(7) {
          width: 25%;
        }

        .student-report-summary {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 4px;
        }

        .student-report-summary div {
          min-width: 0;
          padding: 6px 3px;
          background: #eff6ff;
          text-align: center;
        }

        .student-report-summary span {
          display: block;
          min-height: 15px;
          margin-bottom: 3px;
          color: #64748b;
          font-size: 6.5px;
          font-weight: 600;
        }

        .student-report-summary strong {
          display: block;
          color: #172554;
          font-size: 9px;
          overflow-wrap: anywhere;
        }

        .student-report-domains {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 7px;
          align-items: start;
          margin-top: 6px;
        }

        .student-domain-panel {
          min-width: 0;
          width: 100%;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .student-domain-panel .student-report-section-heading {
          margin-top: 0;
          margin-bottom: 4px;
          padding: 5px 2px;
          font-size: 7px;
        }

        .student-domain-table {
          width: 100%;
          table-layout: fixed;
          font-size: 6.5px;
        }

        .student-domain-table th,
        .student-domain-table td {
          padding: 4px 2px;
          vertical-align: middle;
        }

        .student-domain-table th:first-child,
        .student-domain-table td:first-child {
          width: 40%;
          text-align: left;
        }

        .student-domain-table th:nth-child(2),
        .student-domain-table td:nth-child(2) {
          width: 17%;
          text-align: center;
        }

        .student-domain-table th:last-child,
        .student-domain-table td:last-child {
          width: 43%;
          text-align: left;
        }

        .student-domain-remark {
          text-align: left !important;
          font-style: italic;
        }

        .student-report-comments {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
          margin-top: 5px;
        }

        .student-report-comments > div {
          min-width: 0;
        }

        .student-report-comments .student-report-section-heading {
          margin-top: 5px;
        }

        .student-report-comment {
          min-height: 35px;
          padding: 6px;
          background: #f8fafc;
          color: #111827;
          font-size: 7px;
          line-height: 1.4;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .student-report-signatures {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          margin-top: 12px;
          page-break-inside: avoid;
          break-inside: avoid;
        }

        .student-report-signature-item {
          width: 45%;
          text-align: center;
          font-size: 7px;
        }

        .student-report-signature-image {
          height: 35px;
          display: flex;
          justify-content: center;
          align-items: flex-end;
        }

        .student-report-signature-img {
          max-width: 120px;
          max-height: 33px;
          object-fit: contain;
        }

        .student-signature-line {
          height: 1px;
          margin-bottom: 4px;
          background: #374151;
        }

        .student-report-signature-item strong {
          display: block;
        }

        .student-signature-name {
          display: block;
          margin-top: 2px;
          color: #475569;
          font-size: 7px;
        }

        .student-report-note {
          margin-top: 8px;
          color: #6b7280;
          font-size: 6.5px;
          text-align: center;
        }

        @media screen and (max-width: 700px) {
          .student-result-report {
            width: 190mm;
            max-width: none;
          }
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 4mm;
          }

          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          body * {
            visibility: hidden !important;
          }

          #student-result-report,
          #student-result-report * {
            visibility: visible !important;
          }

          #student-result-report {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          .no-print {
            display: none !important;
          }

          .student-result-report {
            width: 100% !important;
            max-width: none !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 2mm !important;
            font-size: 7px !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .student-report-table-wrap {
            overflow: visible !important;
          }

          .student-report-domains,
          .student-report-comments {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }

          .student-report-table tr,
          .student-domain-panel,
          .student-report-signatures {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      <div className="space-y-6">
        {/* PAGE HEADER */}

        <div className="no-print rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                My Academic Results
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                View, preview, print and download your academic report.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                disabled={!publishedResults.length}
                className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Preview
              </button>

              <button
                type="button"
                onClick={downloadPdf}
                disabled={!publishedResults.length || downloading}
                className="rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {downloading ? "Preparing PDF..." : "Download PDF"}
              </button>

              <button
                type="button"
                onClick={printResult}
                disabled={!publishedResults.length}
                className="rounded-xl bg-gray-800 px-4 py-3 font-semibold text-white hover:bg-gray-900 disabled:opacity-50"
              >
                Print
              </button>

              <button
                type="button"
                onClick={load}
                className="rounded-xl bg-gray-100 px-4 py-3 font-semibold text-gray-700 hover:bg-gray-200"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="no-print rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* ACADEMIC PERIOD FILTERS */}

        <div className="no-print rounded-2xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold text-gray-800">
            Select Academic Period
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Academic Session
              </label>

              <select
                value={sessionId}
                onChange={(event) => {
                  setSessionId(event.target.value);
                  setTermId("");
                }}
                className="w-full rounded-xl bg-gray-100 p-3 outline-none focus:ring-2 focus:ring-blue-500"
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
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Academic Term
              </label>

              <select
                value={termId}
                onChange={(event) => setTermId(event.target.value)}
                className="w-full rounded-xl bg-gray-100 p-3 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select term</option>

                {availableTerms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.term_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {!sessions.length ? (
          <div className="no-print rounded-2xl bg-white p-10 text-center shadow-sm">
            <div className="mb-3 text-5xl">📚</div>

            <h3 className="font-bold text-gray-800">
              No Academic Sessions Found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Your academic results have not been recorded yet.
            </p>
          </div>
        ) : !sessionId || !termId ? (
          <div className="no-print rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-gray-500">
              Select an academic session and term to view your result.
            </p>
          </div>
        ) : selectedResults.length === 0 ? (
          <div className="no-print rounded-2xl bg-white p-10 text-center shadow-sm">
            <div className="mb-3 text-5xl">📄</div>

            <h3 className="font-bold text-gray-800">No Results Found</h3>

            <p className="mt-2 text-sm text-gray-500">
              No results are available for this academic period.
            </p>
          </div>
        ) : publishedResults.length === 0 ? (
          <div className="no-print rounded-2xl bg-white p-10 text-center shadow-sm">
            <div className="mb-3 text-5xl">🔒</div>

            <h3 className="font-bold text-gray-800">
              Result Not Published Yet
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Your result for this session and term has not been published.
              Please check again later.
            </p>
          </div>
        ) : (
          <>
            {/* SUMMARY CARDS */}

            <div className="no-print grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Student</p>

                <h3 className="mt-2 font-bold text-gray-800">
                  {student.full_name || "—"}
                </h3>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Subjects with Results</p>

                <h3 className="mt-2 text-2xl font-bold text-gray-800">
                  {publishedResults.length}
                </h3>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Academic Period</p>

                <h3 className="mt-2 font-bold text-gray-800">
                  {selectedSession?.session_name} - {selectedTerm?.term_name}
                </h3>
              </div>
            </div>

            {/* RESULT REPORT */}

            <div id="student-result-report">
              <StudentResultReport {...reportProps} />
            </div>
          </>
        )}
      </div>

      {/* PREVIEW MODAL */}

      {previewOpen && publishedResults.length > 0 && (
        <div className="no-print fixed inset-0 z-50 overflow-y-auto bg-black/70 p-2 sm:p-5">
          <div className="mx-auto my-4 max-w-5xl rounded-2xl bg-white">
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-t-2xl bg-white p-4 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Result Preview
                </h2>

                <p className="text-xs text-gray-500">{student.full_name}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={downloadPdf}
                  disabled={downloading}
                  className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white"
                >
                  {downloading ? "Preparing..." : "Download PDF"}
                </button>

                <button
                  type="button"
                  onClick={printResult}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white"
                >
                  Print
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="rounded-lg bg-gray-200 px-4 py-2 font-semibold text-gray-800"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="overflow-x-auto bg-gray-100 p-2 sm:p-6">
              <div className="min-w-[650px]">
                <StudentResultReport {...reportProps} />
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
