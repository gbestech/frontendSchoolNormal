import { Routes, Route } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";

// Authentication
import Login from "./pages/Login";
import RoleRedirect from "./pages/RoleRedirect";

// Dashboards
import AdminDashboard from "./pages/AdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import ParentDashboard from "./pages/ParentDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import StaffDashboard from "./pages/StaffDashboard";

// General
import Placeholder from "./pages/Placeholder";

// Registration
import RegisterStudent from "./pages/RegisterStudent";
import RegisterParent from "./pages/RegisterParent";

// Parent pages
import LinkStudent from "./pages/LinkStudent";
import ParentChildren from "./pages/ParentChildren";
import ParentResults from "./pages/ParentResults";
import ParentAttendance from "./pages/ParentAttendance";

// Teacher pages
import TeacherProfile from "./pages/TeacherProfile";
import TeacherClasses from "./pages/TeacherClasses";
import TeacherSubjects from "./pages/TeacherSubjects";
import TeacherStudents from "./pages/TeacherStudents";
import TeacherAttendance from "./pages/TeacherAttendance";
import TeacherResults from "./pages/TeacherResults";
import TeacherAssessments from "./pages/TeacherAssessments";

// Admin management pages
import AdminUsers from "./pages/AdminUsers";
import AdminTeachers from "./pages/AdminTeachers";
import AdminClasses from "./pages/AdminClasses";
import AdminSubjects from "./pages/AdminSubjects";
import AdminTeacherSubjects from "./pages/AdminTeacherSubjects";

// Admin settings
import AdminSettings from "./pages/AdminSettings";
import AdminSessions from "./pages/AdminSessions";
import AdminTerms from "./pages/AdminTerms";
import AdminAssessments from "./pages/AdminAssessments";
import AdminGrading from "./pages/AdminGrading";
import AdminAffective from "./pages/AdminAffective";
import AdminPsychomotor from "./pages/AdminPsychomotor";
import AdminFeeCategories from "./pages/AdminFeeCategories";
import AdminResultSettings from "./pages/AdminResultSettings";
import AdminAttendanceSettings from "./pages/AdminAttendanceSettings";
import AdminNotificationSettings from "./pages/AdminNotificationSettings";
import AdminRatingLevels from "./pages/AdminRatingLevels";

// Admin attendance and results
import AdminAttendance from "./pages/AdminAttendance";
import AdminResults from "./pages/AdminResults";

// Admin permissions and profile
import AdminPermissions from "./pages/AdminPermissions";
import ChangePassword from "./pages/ChangePassword";
import AdminProfile from "./pages/AdminProfile";

// Student pages
import StudentDetails from "./pages/StudentDetails";
import StudentResults from "./pages/StudentResults";

export default function App() {
  return (
    <Routes>
      {/* =====================================
          PUBLIC ROUTES
      ===================================== */}

      <Route path="/login" element={<Login />} />

      <Route path="/" element={<RoleRedirect />} />

      <Route path="/dashboard" element={<RoleRedirect />} />

      {/* =====================================
          GENERAL STAFF ROUTES
      ===================================== */}

      <Route
        path="/staff"
        element={
          <ProtectedRoute>
            <StaffDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/staff/change-password"
        element={
          <ProtectedRoute>
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* =====================================
          STUDENT ROUTES
      ===================================== */}

      <Route
        path="/student"
        element={
          <ProtectedRoute role="student">
            <StudentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/details"
        element={
          <ProtectedRoute role="student">
            <StudentDetails />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/results"
        element={
          <ProtectedRoute role="student">
            <StudentResults />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/timetable"
        element={
          <ProtectedRoute role="student">
            <Placeholder title="Timetable" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/attendance"
        element={
          <ProtectedRoute role="student">
            <Placeholder title="Attendance" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/fees"
        element={
          <ProtectedRoute role="student">
            <Placeholder title="Fees" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/change-password"
        element={
          <ProtectedRoute role="student">
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* =====================================
          PARENT ROUTES
      ===================================== */}

      <Route
        path="/parent"
        element={
          <ProtectedRoute role="parent">
            <ParentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/parent/children"
        element={
          <ProtectedRoute role="parent">
            <ParentChildren />
          </ProtectedRoute>
        }
      />

      <Route
        path="/parent/link"
        element={
          <ProtectedRoute role="parent">
            <LinkStudent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/parent/results"
        element={
          <ProtectedRoute role="parent">
            <ParentResults />
          </ProtectedRoute>
        }
      />

      <Route
        path="/parent/attendance"
        element={
          <ProtectedRoute role="parent">
            <ParentAttendance />
          </ProtectedRoute>
        }
      />

      <Route
        path="/parent/fees"
        element={
          <ProtectedRoute role="parent">
            <Placeholder title="Fees" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/parent/change-password"
        element={
          <ProtectedRoute role="parent">
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* =====================================
          TEACHER ROUTES
      ===================================== */}

      <Route
        path="/teacher"
        element={
          <ProtectedRoute role="teacher">
            <TeacherDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/profile"
        element={
          <ProtectedRoute role="teacher">
            <TeacherProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/classes"
        element={
          <ProtectedRoute role="teacher">
            <TeacherClasses />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/subjects"
        element={
          <ProtectedRoute role="teacher">
            <TeacherSubjects />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/students"
        element={
          <ProtectedRoute role="teacher">
            <TeacherStudents />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/attendance"
        element={
          <ProtectedRoute role="teacher">
            <TeacherAttendance />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/results"
        element={
          <ProtectedRoute role="teacher">
            <TeacherResults />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/assessments"
        element={
          <ProtectedRoute role="teacher">
            <TeacherAssessments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/ca-scores"
        element={
          <ProtectedRoute role="teacher">
            <Placeholder title="CA Scores" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/examinations"
        element={
          <ProtectedRoute role="teacher">
            <Placeholder title="Examinations" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/change-password"
        element={
          <ProtectedRoute role="teacher">
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* =====================================
          ADMIN ROUTES
      ===================================== */}

      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/profile"
        element={
          <ProtectedRoute role="admin">
            <AdminProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute role="admin">
            <AdminUsers />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/permissions"
        element={
          <ProtectedRoute role="admin">
            <AdminPermissions />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/teachers"
        element={
          <ProtectedRoute role="admin">
            <AdminTeachers />
          </ProtectedRoute>
        }
      />

      {/* ACADEMIC MANAGEMENT */}

      <Route
        path="/admin/classes"
        element={
          <ProtectedRoute role="admin">
            <AdminClasses />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/subjects"
        element={
          <ProtectedRoute role="admin">
            <AdminSubjects />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/teacher-subjects"
        element={
          <ProtectedRoute role="admin">
            <AdminTeacherSubjects />
          </ProtectedRoute>
        }
      />

      {/* ACADEMIC SETUP */}

      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute role="admin">
            <AdminSettings />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/sessions"
        element={
          <ProtectedRoute role="admin">
            <AdminSessions />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/terms"
        element={
          <ProtectedRoute role="admin">
            <AdminTerms />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/assessments"
        element={
          <ProtectedRoute role="admin">
            <AdminAssessments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/grading"
        element={
          <ProtectedRoute role="admin">
            <AdminGrading />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/affective"
        element={
          <ProtectedRoute role="admin">
            <AdminAffective />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/psychomotor"
        element={
          <ProtectedRoute role="admin">
            <AdminPsychomotor />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/rating-levels"
        element={
          <ProtectedRoute role="admin">
            <AdminRatingLevels />
          </ProtectedRoute>
        }
      />

      {/* ADMIN RESULTS */}

      <Route
        path="/admin/results"
        element={
          <ProtectedRoute role="admin">
            <AdminResults />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/result-settings"
        element={
          <ProtectedRoute role="admin">
            <AdminResultSettings />
          </ProtectedRoute>
        }
      />

      {/* ADMIN ATTENDANCE */}

      <Route
        path="/admin/attendance"
        element={
          <ProtectedRoute role="admin">
            <AdminAttendance />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/attendance-settings"
        element={
          <ProtectedRoute role="admin">
            <AdminAttendanceSettings />
          </ProtectedRoute>
        }
      />

      {/* FINANCE */}

      <Route
        path="/admin/fee-categories"
        element={
          <ProtectedRoute role="admin">
            <AdminFeeCategories />
          </ProtectedRoute>
        }
      />

      {/* NOTIFICATIONS */}

      <Route
        path="/admin/notification-settings"
        element={
          <ProtectedRoute role="admin">
            <AdminNotificationSettings />
          </ProtectedRoute>
        }
      />

      {/* OTHER ADMIN PAGES */}

      <Route
        path="/admin/custom-fields"
        element={
          <ProtectedRoute role="admin">
            <Placeholder title="Custom Fields" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/change-password"
        element={
          <ProtectedRoute role="admin">
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* =====================================
          ADMIN REGISTRATION
      ===================================== */}

      <Route
        path="/register-student"
        element={
          <ProtectedRoute role="admin">
            <RegisterStudent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/register-parent"
        element={
          <ProtectedRoute role="admin">
            <RegisterParent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/parents"
        element={
          <ProtectedRoute role="admin">
            <RegisterParent />
          </ProtectedRoute>
        }
      />

      {/* =====================================
          FALLBACK
      ===================================== */}

      <Route path="*" element={<RoleRedirect />} />
    </Routes>
  );
}
