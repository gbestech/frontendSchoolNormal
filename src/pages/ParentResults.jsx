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

const getAssessmentItems = (result) => {
  if (Array.isArray(result?.assessments)) {
    return result.assessments;
  }

  if (
    result?.assessment_scores &&
    typeof result.assessment_scores === "object"
  ) {
    return Object.entries(result.assessment_scores).map(([id, score]) => ({
      assessment_type_id: id,
      score,
    }));
  }

  return [];
};

const getAssessmentCategory = (assessment, assessmentTypes = []) => {
  const matchingType = assessmentTypes.find(
    (item) => String(item.id) === String(assessment.assessment_type_id),
  );

  return String(
    assessment.category ||
      assessment.assessment_category ||
      matchingType?.category ||
      assessment.assessment_name ||
      matchingType?.assessment_name ||
      "",
  ).toLowerCase();
};

const getSubjectScores = (result, assessmentTypes = []) => {
  const assessments = getAssessmentItems(result);

  let caScore = 0;
  let examScore = 0;
  let assignmentScore = 0;

  assessments.forEach((assessment) => {
    const score = Number(assessment.score || 0);
    const category = getAssessmentCategory(assessment, assessmentTypes);

    if (category.includes("exam")) {
      examScore += score;
    } else if (category.includes("assignment")) {
      assignmentScore += score;
    } else if (
      category.includes("ca") ||
      category.includes("continuous") ||
      category.includes("test")
    ) {
      caScore += score;
    }
  });

  if (result.ca_score !== undefined && result.ca_score !== null) {
    caScore = Number(result.ca_score || 0);
  }

  if (
    result.assignment_score !== undefined &&
    result.assignment_score !== null
  ) {
    assignmentScore = Number(result.assignment_score || 0);
  }

  if (result.exam_score !== undefined && result.exam_score !== null) {
    examScore = Number(result.exam_score || 0);
  }

  const suppliedTotal = Number(result.total_score);

  const total =
    result.total_score !== null &&
    result.total_score !== undefined &&
    result.total_score !== ""
      ? suppliedTotal
      : caScore + examScore + assignmentScore;

  return {
    ca: Number((caScore + assignmentScore).toFixed(2)),
    exam: Number(examScore.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
};

const getStudentAssessments = (
  assessments = [],
  studentId,
  sessionId,
  termId,
) => {
  return assessments.filter((item) => {
    if (
      studentId &&
      item.student_id != null &&
      Number(item.student_id) !== Number(studentId)
    ) {
      return false;
    }

    if (
      sessionId &&
      item.session_id != null &&
      Number(item.session_id) !== Number(sessionId)
    ) {
      return false;
    }

    if (
      termId &&
      item.term_id != null &&
      Number(item.term_id) !== Number(termId)
    ) {
      return false;
    }

    return true;
  });
};

// ======================================================
// IMAGE COMPONENT
// ======================================================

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

// ======================================================
// STUDENT PASSPORT
// ======================================================

function StudentPassport({ photo, name }) {
  return (
    <div className="parent-student-passport">
      <ReportImage
        src={photo}
        alt={`${name || "Student"} passport`}
        className="parent-student-passport-image"
        fallback={
          <div className="parent-student-passport-placeholder">
            {name ? name.charAt(0).toUpperCase() : "?"}
          </div>
        }
      />
    </div>
  );
}

// ======================================================
// AFFECTIVE AND PSYCHOMOTOR TABLE
// ======================================================

function DomainAssessmentTable({ title, assessments = [], sessionId, termId }) {
  const filtered = assessments.filter((item) => {
    if (
      sessionId &&
      item.session_id != null &&
      Number(item.session_id) !== Number(sessionId)
    ) {
      return false;
    }

    if (
      termId &&
      item.term_id != null &&
      Number(item.term_id) !== Number(termId)
    ) {
      return false;
    }

    return true;
  });

  const isAffective = title.toLowerCase().includes("affective");

  const traitHeading = isAffective ? "Behaviour / Trait" : "Skill / Trait";

  return (
    <div className="parent-domain-panel">
      <div className="parent-report-section-heading">{title}</div>

      <div className="parent-report-table-wrap">
        <table className="parent-report-table parent-domain-table">
          <thead>
            <tr>
              <th>{traitHeading}</th>
              <th>Rating</th>
              <th>Teacher's Remark</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((item, index) => (
              <tr
                key={
                  item.id ||
                  `${item.trait_id || item.trait_name || item.name}-${index}`
                }
              >
                <td className="parent-report-subject">
                  {item.trait_name ||
                    item.behaviour_name ||
                    item.skill_name ||
                    item.name ||
                    "—"}
                </td>

                <td className="parent-report-strong">
                  {formatScore(item.rating)}
                </td>

                <td className="parent-domain-remark">
                  {item.teacher_remark || item.remark || "—"}
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={3}>
                  No {title.toLowerCase()} records available for this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ======================================================
// SIGNATURE
// ======================================================

function ReportSignature({ image, label, name }) {
  return (
    <div className="parent-report-signature-item">
      <div className="parent-report-signature-image">
        {image ? (
          <ReportImage
            src={image}
            alt={`${label} signature`}
            className="parent-report-signature-img"
          />
        ) : null}
      </div>

      <div className="parent-signature-line" />

      <strong>{label}</strong>

      {name && <span className="parent-signature-name">{name}</span>}
    </div>
  );
}

// ======================================================
// PARENT RESULT REPORT
// ======================================================

function ParentResultReport({
  child,
  results = [],
  session,
  term,
  grading = [],
  schoolSettings = {},
  assessmentTypes = [],
  affectiveAssessments = [],
  psychomotorAssessments = [],
  teacherComments = [],
}) {
  const logo = schoolSettings.logo || schoolSettings.logo_url;

  const passport =
    child?.passport_photo ||
    results.find((item) => item.passport_photo)?.passport_photo ||
    "";

  const reportRows = results.map((result) => {
    const scores = getSubjectScores(result, assessmentTypes);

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

  const className = firstResult.class_name || child?.class_name || "—";

  const sessionName = session?.session_name || firstResult.session_name || "—";

  const termName = term?.term_name || firstResult.term_name || "—";

  const position = firstResult.position;

  const teacherCommentRecord = teacherComments.find((item) => {
    if (
      item.student_id != null &&
      Number(item.student_id) !== Number(child?.student_id)
    ) {
      return false;
    }

    if (
      session?.id &&
      item.session_id != null &&
      Number(item.session_id) !== Number(session.id)
    ) {
      return false;
    }

    if (
      term?.id &&
      item.term_id != null &&
      Number(item.term_id) !== Number(term.id)
    ) {
      return false;
    }

    if (
      firstResult.class_id &&
      item.class_id != null &&
      Number(item.class_id) !== Number(firstResult.class_id)
    ) {
      return false;
    }

    return true;
  });

  const teacherName =
    firstResult.teacher_name || teacherCommentRecord?.teacher_name || "";

  const teacherSignature =
    firstResult.teacher_signature ||
    teacherCommentRecord?.teacher_signature ||
    "";

  const teacherComment = teacherCommentRecord?.comment || "";

  const principalComment = firstResult.principal_comment || "";

  const principalName =
    schoolSettings.principal_name || "Principal / Head Teacher";

  const principalSignature = schoolSettings.principal_signature || "";

  const selectedAffective = getStudentAssessments(
    affectiveAssessments,
    child?.student_id,
    session?.id,
    term?.id,
  );

  const selectedPsychomotor = getStudentAssessments(
    psychomotorAssessments,
    child?.student_id,
    session?.id,
    term?.id,
  );

  return (
    <div className="parent-result-report">
      {/* SCHOOL HEADER */}

      <div className="parent-report-heading">
        <div className="parent-report-school-brand">
          <ReportImage
            src={logo}
            alt="School logo"
            className="parent-report-logo"
            fallback={<div className="parent-report-logo-placeholder">SC</div>}
          />

          <div className="parent-report-school-details">
            <h1>
              {schoolSettings.school_name ||
                schoolSettings.site_name ||
                "SCHOOL NAME"}
            </h1>

            {schoolSettings.address && <p>{schoolSettings.address}</p>}

            {(schoolSettings.phone || schoolSettings.email) && (
              <p>
                {[schoolSettings.phone, schoolSettings.email]
                  .filter(Boolean)
                  .join(" | ")}
              </p>
            )}

            {schoolSettings.motto && (
              <p className="parent-report-motto">{schoolSettings.motto}</p>
            )}
          </div>
        </div>

        <div className="parent-report-title">
          <h2>SCHOOL RESULT SHEET</h2>
          <p>ACADEMIC PERFORMANCE REPORT</p>
        </div>
      </div>

      {/* STUDENT INFORMATION */}

      <div className="parent-report-student-section">
        <StudentPassport photo={passport} name={child?.full_name} />

        <div className="parent-report-student-details">
          <div>
            <span>Student Name</span>
            <strong>{child?.full_name || "—"}</strong>
          </div>

          <div>
            <span>Admission Number</span>
            <strong>{child?.admission_no || "—"}</strong>
          </div>

          <div>
            <span>Class</span>
            <strong>{className}</strong>
          </div>

          <div>
            <span>Academic Session</span>
            <strong>{sessionName}</strong>
          </div>

          <div>
            <span>Academic Term</span>
            <strong>{termName}</strong>
          </div>

          <div>
            <span>Relationship</span>
            <strong>{child?.relationship || "Parent"}</strong>
          </div>
        </div>
      </div>

      {/* ACADEMIC RESULTS */}

      <div className="parent-report-section-heading">ACADEMIC PERFORMANCE</div>

      <div className="parent-report-table-wrap">
        <table className="parent-report-table parent-academic-table">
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
              <tr key={`${result.student_id}-${result.subject_id}-${index}`}>
                <td>{index + 1}</td>

                <td className="parent-report-subject">
                  {result.subject_name || "—"}
                </td>

                <td>{formatScore(result.ca)}</td>
                <td>{formatScore(result.exam)}</td>

                <td className="parent-report-strong">
                  {formatScore(result.total)}
                </td>

                <td className="parent-report-strong">{result.finalGrade}</td>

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

      <div className="parent-report-section-heading">OVERALL PERFORMANCE</div>

      <div className="parent-report-summary">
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
          <strong>
            {position
              ? `${position}${position === 1 ? "st" : position === 2 ? "nd" : position === 3 ? "rd" : "th"}`
              : "—"}
          </strong>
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

      {/* TWO-COLUMN ASSESSMENT DOMAINS */}

      <div className="parent-report-domains">
        <DomainAssessmentTable
          title="AFFECTIVE DOMAIN"
          assessments={selectedAffective}
          sessionId={session?.id}
          termId={term?.id}
        />

        <DomainAssessmentTable
          title="PSYCHOMOTOR DOMAIN"
          assessments={selectedPsychomotor}
          sessionId={session?.id}
          termId={term?.id}
        />
      </div>

      {/* COMMENTS */}

      <div className="parent-report-comments">
        <div>
          <div className="parent-report-section-heading">
            CLASS TEACHER'S COMMENT
          </div>

          <div className="parent-report-comment">
            {teacherComment || "No class teacher's comment available."}
          </div>
        </div>

        <div>
          <div className="parent-report-section-heading">
            PRINCIPAL'S COMMENT
          </div>

          <div className="parent-report-comment">
            {principalComment || "No principal's comment available."}
          </div>
        </div>
      </div>

      {/* SIGNATURES */}

      <div className="parent-report-signatures">
        <ReportSignature
          image={teacherSignature}
          label="Class Teacher's Signature"
          name={teacherName}
        />

        <ReportSignature
          image={principalSignature}
          label="Principal / Head Teacher's Signature"
          name={principalName}
        />
      </div>

      <p className="parent-report-note">
        This result sheet is subject to the school's review and approval.
      </p>
    </div>
  );
}

// ======================================================
// PARENT RESULTS PAGE
// ======================================================

export default function ParentResults() {
  const [children, setChildren] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [terms, setTerms] = useState([]);
  const [results, setResults] = useState([]);
  const [grading, setGrading] = useState([]);
  const [assessmentTypes, setAssessmentTypes] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState({});

  const [affectiveAssessments, setAffectiveAssessments] = useState([]);
  const [psychomotorAssessments, setPsychomotorAssessments] = useState([]);
  const [teacherComments, setTeacherComments] = useState([]);

  const [studentId, setStudentId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState("");

  // LOAD PARENT RESULTS

  const loadResults = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.post("/parent_results.php", {
        student_id: studentId,
        session_id: sessionId,
        term_id: termId,
      });

      const data = response.data;

      if (!data.success) {
        throw new Error(data.error || "Unable to load results.");
      }

      const childList = data.children || [];

      setChildren(childList);
      setSessions(data.sessions || []);
      setTerms(data.terms || []);
      setResults(data.results || []);
      setGrading(data.grading || []);
      setAssessmentTypes(data.assessment_types || []);
      setSchoolSettings(data.school_settings || data.settings || {});

      setAffectiveAssessments(data.affective_assessments || []);
      setPsychomotorAssessments(data.psychomotor_assessments || []);
      setTeacherComments(data.teacher_comments || []);

      if (!studentId && childList.length > 0) {
        setStudentId(String(childList[0].student_id));
      }
    } catch (err) {
      console.error("Parent results error:", err);

      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to connect to the server.",
      );
    } finally {
      setLoading(false);
    }
  }, [studentId, sessionId, termId]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  // SELECTED CHILD AND PERIOD

  const selectedChild = useMemo(
    () =>
      children.find((child) => String(child.student_id) === String(studentId)),
    [children, studentId],
  );

  const selectedSession = useMemo(
    () => sessions.find((item) => String(item.id) === String(sessionId)),
    [sessions, sessionId],
  );

  const selectedTerm = useMemo(
    () => terms.find((item) => String(item.id) === String(termId)),
    [terms, termId],
  );

  const filteredTerms = useMemo(
    () =>
      terms.filter(
        (item) => !sessionId || Number(item.session_id) === Number(sessionId),
      ),
    [terms, sessionId],
  );

  // SUMMARY

  const reportSummary = useMemo(() => {
    const rows = results.map((result) =>
      getSubjectScores(result, assessmentTypes),
    );

    const total = rows.reduce((sum, item) => sum + item.total, 0);

    const average = rows.length > 0 ? total / rows.length : 0;

    return {
      subjects: rows.length,
      total,
      average,
    };
  }, [results, assessmentTypes]);

  // DOWNLOAD PDF

  async function downloadResult() {
    const element = document.getElementById("parent-result-report");

    if (!element || !results.length || !selectedChild) {
      setError("There is no result available to download.");
      return;
    }

    try {
      setDownloading(true);
      setError("");

      const module = await import("html2pdf.js");
      const html2pdf = module.default || module;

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

      await html2pdf()
        .set({
          margin: [4, 4, 4, 4],
          filename: `${makeFilePart(selectedChild.full_name)}-${makeFilePart(
            selectedTerm?.term_name ||
              results[0]?.term_name ||
              "academic-result",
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
      setError("Unable to download the result. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  // PRINT

  function printResult() {
    if (!results.length) {
      setError("There is no result available to print.");
      return;
    }

    window.print();
  }

  // SHARED REPORT PROPS

  const reportProps = {
    child: selectedChild,
    results,
    session: selectedSession,
    term: selectedTerm,
    grading,
    schoolSettings,
    assessmentTypes,
    affectiveAssessments,
    psychomotorAssessments,
    teacherComments,
  };

  // PAGE

  return (
    <AppLayout title="Children's Results">
      <style>{`
        /* =========================================
           A4 RESULT SHEET
        ========================================= */

        .parent-result-report {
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

        .parent-result-report *,
        .parent-result-report *::before,
        .parent-result-report *::after {
          box-sizing: border-box;
        }

        .parent-report-heading {
          margin-bottom: 5px;
        }

        .parent-report-school-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          text-align: center;
          padding: 3px;
        }

        .parent-report-logo,
        .parent-report-logo-placeholder {
          width: 58px;
          height: 58px;
          object-fit: contain;
          flex-shrink: 0;
        }

        .parent-report-logo-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eff6ff;
          color: #1d4ed8;
          font-size: 20px;
          font-weight: 800;
        }

        .parent-report-school-details {
          flex: 1;
          min-width: 0;
        }

        .parent-report-school-details h1 {
          margin: 0 0 3px;
          color: #172554;
          font-size: 17px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .parent-report-school-details p {
          margin: 2px 0;
          font-size: 8px;
        }

        .parent-report-motto {
          font-style: italic;
          font-weight: 600;
        }

        .parent-report-title {
          margin-top: 5px;
          padding: 6px;
          background: #eff6ff;
          text-align: center;
        }

        .parent-report-title h2 {
          margin: 0;
          color: #1d4ed8;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.4px;
        }

        .parent-report-title p {
          margin: 3px 0 0;
          color: #374151;
          font-size: 7px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        /* STUDENT DETAILS */

        .parent-report-student-section {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 7px 0;
          padding: 7px;
          background: #f8fafc;
        }

        .parent-student-passport {
          width: 65px;
          height: 75px;
          overflow: hidden;
          flex-shrink: 0;
          background: #e5e7eb;
        }

        .parent-student-passport-image {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }

        .parent-student-passport-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          font-size: 25px;
          font-weight: 800;
        }

        .parent-report-student-details {
          flex: 1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 7px 10px;
        }

        .parent-report-student-details div {
          min-width: 0;
        }

        .parent-report-student-details span {
          display: block;
          margin-bottom: 2px;
          color: #64748b;
          font-size: 6.5px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .parent-report-student-details strong {
          display: block;
          overflow-wrap: anywhere;
          color: #111827;
          font-size: 8px;
        }

        /* SECTION HEADINGS */

        .parent-report-section-heading {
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

        /* TABLES */

        .parent-report-table-wrap {
          width: 100%;
          overflow: visible;
        }

        .parent-report-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 7px;
        }

        .parent-report-table th,
        .parent-report-table td {
          padding: 4px 3px;
          text-align: center;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }

        .parent-report-table thead th {
          background: #dbeafe;
          color: #172554;
          font-weight: 800;
        }

        .parent-report-table tbody tr:nth-child(even) {
          background: #f8fafc;
        }

        .parent-report-table .parent-report-subject {
          text-align: left;
          font-weight: 700;
        }

        .parent-report-table .parent-report-strong {
          font-weight: 800;
        }

        .parent-report-table tfoot th {
          padding: 5px 3px;
          background: #e5e7eb;
          color: #172554;
          font-weight: 800;
        }

        .parent-academic-table th:first-child {
          width: 6%;
        }

        .parent-academic-table th:nth-child(2) {
          width: 29%;
        }

        .parent-academic-table th:nth-child(3),
        .parent-academic-table th:nth-child(4),
        .parent-academic-table th:nth-child(5) {
          width: 10%;
        }

        .parent-academic-table th:nth-child(6) {
          width: 10%;
        }

        .parent-academic-table th:nth-child(7) {
          width: 25%;
        }

        /* OVERALL PERFORMANCE */

        .parent-report-summary {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 4px;
        }

        .parent-report-summary div {
          min-width: 0;
          padding: 6px 3px;
          background: #eff6ff;
          text-align: center;
        }

        .parent-report-summary span {
          display: block;
          min-height: 15px;
          margin-bottom: 3px;
          color: #64748b;
          font-size: 6.5px;
          font-weight: 600;
        }

        .parent-report-summary strong {
          display: block;
          color: #172554;
          font-size: 9px;
          overflow-wrap: anywhere;
        }

        /* =========================================
           AFFECTIVE LEFT - PSYCHOMOTOR RIGHT
        ========================================= */

        .parent-report-domains {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 7px;
          align-items: start;
          margin-top: 6px;
        }

        .parent-domain-panel {
          min-width: 0;
          width: 100%;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .parent-domain-panel .parent-report-section-heading {
          margin-top: 0;
          margin-bottom: 4px;
          padding: 5px 2px;
          font-size: 7px;
        }

        .parent-domain-table {
          width: 100%;
          table-layout: fixed;
          font-size: 6.5px;
        }

        .parent-domain-table th,
        .parent-domain-table td {
          padding: 4px 2px;
          vertical-align: middle;
        }

        .parent-domain-table th:first-child,
        .parent-domain-table td:first-child {
          width: 40%;
          text-align: left;
        }

        .parent-domain-table th:nth-child(2),
        .parent-domain-table td:nth-child(2) {
          width: 17%;
          text-align: center;
        }

        .parent-domain-table th:last-child,
        .parent-domain-table td:last-child {
          width: 43%;
          text-align: left;
        }

        .parent-domain-remark {
          text-align: left !important;
          font-style: italic;
        }

        /* COMMENTS */

        .parent-report-comments {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
          margin-top: 5px;
        }

        .parent-report-comments > div {
          min-width: 0;
        }

        .parent-report-comments .parent-report-section-heading {
          margin-top: 5px;
        }

        .parent-report-comment {
          min-height: 35px;
          padding: 6px;
          background: #f8fafc;
          color: #111827;
          font-size: 7px;
          line-height: 1.4;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        /* SIGNATURES */

        .parent-report-signatures {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          margin-top: 12px;
          page-break-inside: avoid;
          break-inside: avoid;
        }

        .parent-report-signature-item {
          width: 45%;
          text-align: center;
          font-size: 7px;
        }

        .parent-report-signature-image {
          height: 35px;
          display: flex;
          justify-content: center;
          align-items: flex-end;
        }

        .parent-report-signature-img {
          max-width: 120px;
          max-height: 33px;
          object-fit: contain;
        }

        .parent-signature-line {
          height: 1px;
          margin-bottom: 4px;
          background: #374151;
        }

        .parent-report-signature-item strong {
          display: block;
        }

        .parent-signature-name {
          display: block;
          margin-top: 2px;
          color: #475569;
          font-size: 7px;
        }

        .parent-report-note {
          margin-top: 8px;
          color: #6b7280;
          font-size: 6.5px;
          text-align: center;
        }

        /* SCREEN PREVIEW */

        @media screen and (max-width: 700px) {
          .parent-result-report {
            width: 190mm;
            max-width: none;
          }
        }

        /* PRINT */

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

          #parent-result-report,
          #parent-result-report * {
            visibility: visible !important;
          }

          #parent-result-report {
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

          .parent-result-report {
            width: 100% !important;
            max-width: none !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 2mm !important;
            font-size: 7px !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .parent-report-table-wrap {
            overflow: visible !important;
          }

          .parent-report-domains {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 6px !important;
          }

          .parent-report-comments {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }

          .parent-report-table tr,
          .parent-domain-panel,
          .parent-report-signatures {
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
                Academic Results
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                View, preview, print and download your children's academic
                reports.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                disabled={!results.length || loading}
                className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Preview
              </button>

              <button
                type="button"
                onClick={downloadResult}
                disabled={!results.length || downloading || loading}
                className="rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {downloading ? "Preparing PDF..." : "Download PDF"}
              </button>

              <button
                type="button"
                onClick={printResult}
                disabled={!results.length || loading}
                className="rounded-xl bg-gray-800 px-4 py-3 font-semibold text-white hover:bg-gray-900 disabled:opacity-50"
              >
                Print
              </button>
            </div>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="no-print rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* LOADING */}

        {loading && children.length === 0 ? (
          <div className="no-print rounded-xl bg-white p-10 text-center">
            <p className="text-gray-500">Loading children's results...</p>
          </div>
        ) : children.length === 0 ? (
          <div className="no-print rounded-xl bg-white p-10 text-center">
            <div className="mb-3 text-5xl">👨‍👩‍👧</div>

            <h3 className="font-bold text-gray-800">No children linked yet</h3>

            <p className="mt-2 text-sm text-gray-500">
              Link your child using the invite code provided by the school.
            </p>
          </div>
        ) : (
          <>
            {/* FILTERS */}

            <div className="no-print rounded-2xl bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-bold text-gray-800">
                Select Child and Academic Period
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Child
                  </label>

                  <select
                    value={studentId}
                    onChange={(event) => setStudentId(event.target.value)}
                    className="w-full rounded-xl bg-gray-100 p-3 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {children.map((child) => (
                      <option key={child.student_id} value={child.student_id}>
                        {child.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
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
                    <option value="">All Sessions</option>

                    {sessions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.session_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Academic Term
                  </label>

                  <select
                    value={termId}
                    onChange={(event) => setTermId(event.target.value)}
                    className="w-full rounded-xl bg-gray-100 p-3 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Terms</option>

                    {filteredTerms.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.term_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* SUMMARY */}

            <div className="no-print grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Selected Child</p>

                <h3 className="mt-2 font-bold text-gray-800">
                  {selectedChild?.full_name || "—"}
                </h3>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Subjects with Results</p>

                <h3 className="mt-2 text-2xl font-bold text-gray-800">
                  {reportSummary.subjects}
                </h3>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Average Score</p>

                <h3 className="mt-2 text-2xl font-bold text-green-600">
                  {formatScore(reportSummary.average)}%
                </h3>
              </div>
            </div>

            {/* RESULT REPORT */}

            {loading ? (
              <div className="no-print rounded-xl bg-white p-8 text-center text-gray-500">
                Updating results...
              </div>
            ) : results.length === 0 ? (
              <div className="no-print rounded-xl bg-white p-8 text-center">
                <h3 className="font-bold text-gray-800">
                  No published results available
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  There are no published results for the selected child and
                  academic period.
                </p>
              </div>
            ) : (
              <div id="parent-result-report">
                <ParentResultReport {...reportProps} />
              </div>
            )}
          </>
        )}
      </div>

      {/* PREVIEW MODAL */}

      {previewOpen && results.length > 0 && selectedChild && (
        <div className="no-print fixed inset-0 z-50 overflow-y-auto bg-black/70 p-2 sm:p-5">
          <div className="mx-auto my-4 max-w-5xl rounded-2xl bg-white">
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-t-2xl bg-white p-4 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Result Preview
                </h2>

                <p className="text-xs text-gray-500">
                  {selectedChild.full_name}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={downloadResult}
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
                <ParentResultReport {...reportProps} />
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
