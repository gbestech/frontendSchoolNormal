
import axios from "axios";

export const api = axios.create({
    baseURL: "http://localhost/islamiyyah/api",
    withCredentials: true,
});

// Automatically handle FormData uploads.
api.interceptors.request.use(
    (config) => {
        if (
            typeof FormData !== "undefined" &&
            config.data instanceof FormData
        ) {
            if (config.headers?.delete) {
                config.headers.delete("Content-Type");
            } else if (config.headers) {
                delete config.headers["Content-Type"];
                delete config.headers["content-type"];
            }
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// ==============================
// AUTH API
// ==============================
export const authApi = {
    login: (email, password) =>
        api.post("/login.php", { email, password }),

    logout: () =>
        api.post("/logout.php"),

    me: () =>
        api.get("/me.php"),
};

// ==============================
// PUBLIC API
// ==============================
export const publicApi = {
    roles: () =>
        api.get("/roles.php"),

    classes: () =>
        api.get("/classes.php"),

    customFields: (role) =>
        api.get(`/custom_fields.php?role=${encodeURIComponent(role)}`),

    registerStudent: (data) =>
        api.post("/register_student.php", data),

    registerParent: (data) =>
        api.post("/register_parent.php", data),
};

// ==============================
// USER API
// ==============================
export const userApi = {
    changePassword: (current_password, new_password) =>
        api.post("/change_password.php", {
            current_password,
            new_password,
        }),

    linkStudent: (invite_code, relationship) =>
        api.post("/link_student.php", {
            invite_code,
            relationship,
        }),
};

// ==============================
// ADMIN API
// ==============================
export const adminApi = {
    stats: () =>
        api.get("/admin_stats.php"),

    users: (role) =>
        api.get(
            "/admin_users.php" +
            (role ? `?role=${encodeURIComponent(role)}` : "")
        ),

    deleteUser: (id) =>
        api.delete(`/admin_users.php?id=${id}`),

    // Existing teacher management
    teachers: () =>
        api.get("/admin_teachers.php"),

    createTeacher: (data) =>
        api.post("/admin_teachers.php", data),

    assignTeacher: (user_id, classIds) => {
        const class_ids = Array.isArray(classIds)
            ? classIds.map(Number).filter((id) => id > 0)
            : Number(classIds) > 0
                ? [Number(classIds)]
                : [];

        return api.post("/admin_teachers.php?action=assign", {
            user_id: Number(user_id),
            class_ids,
        });
    },

    // Classes
    classes: () =>
        api.get("/admin_classes.php"),

    createClass: (data) =>
        api.post("/admin_classes.php", data),

    updateClass: (id, data) =>
        api.put(`/admin_classes.php?id=${id}`, data),

    deleteClass: (id) =>
        api.delete(`/admin_classes.php?id=${id}`),

    // ==============================
    // SCHOOL SETTINGS
    // ==============================
    getSettings: () =>
        api.get("/admin_settings.php"),

    saveSettings: (data) =>
        api.post("/admin_settings.php", data),

    // ==============================
    // ACADEMIC SESSIONS
    // ==============================
    sessions: () =>
        api.get("/admin_sessions.php"),

    createSession: (data) =>
        api.post("/admin_sessions.php", data),

    updateSession: (id, data) =>
        api.put(`/admin_sessions.php?id=${id}`, data),

    activateSession: (id) =>
        api.post("/admin_sessions.php?action=activate", { id }),

    closeSession: (id) =>
        api.post("/admin_sessions.php?action=close", { id }),

    // ==============================
    // ACADEMIC TERMS
    // ==============================
    terms: () =>
        api.get("/admin_terms.php"),

    createTerm: (data) =>
        api.post("/admin_terms.php", data),

    updateTerm: (id, data) =>
        api.put(`/admin_terms.php?id=${id}`, data),

    deleteTerm: (id) =>
        api.delete(`/admin_terms.php?id=${id}`),

    activateTerm: (id) =>
        api.post("/admin_terms.php?action=activate", { id }),

    closeTerm: (id) =>
        api.post("/admin_terms.php?action=close", { id }),

    // ==============================
    // CA AND EXAMINATIONS
    // ==============================
    assessments: () =>
        api.get("/admin_assessments.php"),

    createAssessment: (data) =>
        api.post("/admin_assessments.php", data),

    updateAssessment: (id, data) =>
        api.put(`/admin_assessments.php?id=${id}`, data),

    deleteAssessment: (id) =>
        api.delete(`/admin_assessments.php?id=${id}`),

    // ==============================
    // GRADING SYSTEM
    // ==============================
    grading: () =>
        api.get("/admin_grading.php"),

    createGrade: (data) =>
        api.post("/admin_grading.php", data),

    updateGrade: (id, data) =>
        api.put(`/admin_grading.php?id=${id}`, data),

    deleteGrade: (id) =>
        api.delete(`/admin_grading.php?id=${id}`),

    // ==============================
    // AFFECTIVE BEHAVIOUR
    // ==============================
    affective: () =>
        api.get("/admin_affective_traits.php"),

    createAffectiveTrait: (data) =>
        api.post("/admin_affective_traits.php", data),

    updateAffectiveTrait: (id, data) =>
        api.put(`/admin_affective_traits.php?id=${id}`, data),

    deleteAffectiveTrait: (id) =>
        api.delete(`/admin_affective_traits.php?id=${id}`),

    // ==============================
    // PSYCHOMOTOR SKILLS
    // ==============================
    psychomotor: () =>
        api.get("/admin_psychomotor_traits.php"),

    createPsychomotorTrait: (data) =>
        api.post("/admin_psychomotor_traits.php", data),

    updatePsychomotorTrait: (id, data) =>
        api.put(`/admin_psychomotor_traits.php?id=${id}`, data),

    deletePsychomotorTrait: (id) =>
        api.delete(`/admin_psychomotor_traits.php?id=${id}`),

    // ==============================
    // ASSESSMENT RATING SCALE
    // ==============================
    ratingLevels: () =>
        api.get("/admin_rating_levels.php"),

    createRatingLevel: (data) =>
        api.post("/admin_rating_levels.php", data),

    updateRatingLevel: (id, data) =>
        api.put(`/admin_rating_levels.php?id=${id}`, data),

    deleteRatingLevel: (id) =>
        api.delete(`/admin_rating_levels.php?id=${id}`),

    // ==============================
    // RESULT SETTINGS
    // ==============================
    getResultSettings: () =>
        api.get("/admin_result_settings.php"),

    saveResultSettings: (data) =>
        api.post("/admin_result_settings.php", data),

    // ==============================
    // ATTENDANCE SETTINGS
    // ==============================
    getAttendanceSettings: () =>
        api.get("/admin_attendance_settings.php"),

    saveAttendanceSettings: (data) =>
        api.post("/admin_attendance_settings.php", data),

    // ==============================
    // NOTIFICATION SETTINGS
    // ==============================
    getNotificationSettings: () =>
        api.get("/admin_notification_settings.php"),

    saveNotificationSettings: (data) =>
        api.post("/admin_notification_settings.php", data),

    // ==============================
    // FEE CATEGORIES
    // ==============================
    feeCategories: () =>
        api.get("/admin_fee_categories.php"),

    createFeeCategory: (data) =>
        api.post("/admin_fee_categories.php", data),

    updateFeeCategory: (id, data) =>
        api.put(`/admin_fee_categories.php?id=${id}`, data),

    deleteFeeCategory: (id) =>
        api.delete(`/admin_fee_categories.php?id=${id}`),
};

// ==============================
// STAFF MANAGEMENT API
// ==============================
export const staffApi = {
    // Get all staff members.
    getAll: (params = {}) =>
        api.get("/admin_staff.php", { params }),

    // Get one staff member.
    getOne: (id) =>
        api.get(`/admin_staff.php?id=${id}`),

    // Create staff member.
    create: (data) =>
        api.post("/admin_staff.php", data),

    // Update staff member.
    update: (id, data) =>
        api.put(`/admin_staff.php?id=${id}`, data),

    // Delete staff member.
    delete: (id) =>
        api.delete(`/admin_staff.php?id=${id}`),

    // Assign classes to teaching staff.
    assignClasses: (user_id, classIds) => {
        const class_ids = Array.isArray(classIds)
            ? classIds.map(Number).filter((id) => id > 0)
            : Number(classIds) > 0
                ? [Number(classIds)]
                : [];

        return api.post("/admin_staff.php?action=assign", {
            user_id: Number(user_id),
            class_ids,
        });
    },
};

// ==============================
// ROLE MANAGEMENT API
// Uses existing roles.php
// ==============================
export const roleApi = {
    // Get available roles.
    getAll: () =>
        api.get("/roles.php"),

    // Create a role.
    create: (data) =>
        api.post("/roles.php", data),

    // Update a role.
    update: (id, data) =>
        api.put(`/roles.php?id=${id}`, data),

    // Delete a role.
    delete: (id) =>
        api.delete(`/roles.php?id=${id}`),
};

// ==============================
// PERMISSION MANAGEMENT API
// ==============================
export const permissionApi = {
    // Get all available permissions.
    getAll: () =>
        api.get("/admin_permissions.php"),

    // Get permissions assigned to a role.
    getRolePermissions: (role_id) =>
        api.get(`/admin_permissions.php?role_id=${role_id}`),

    // Get permissions assigned to an individual user.
    getUserPermissions: (user_id) =>
        api.get(`/admin_permissions.php?user_id=${user_id}`),

    // Save permissions for a role.
    saveRolePermissions: (role_id, permissions) =>
        api.post("/admin_permissions.php?action=save_role", {
            role_id: Number(role_id),
            permissions,
        }),

    // Save individual user permissions.
    saveUserPermissions: (user_id, permissions) =>
        api.post("/admin_permissions.php?action=save_user", {
            user_id: Number(user_id),
            permissions,
        }),

    // Remove individual user permission overrides.
    resetUserPermissions: (user_id) =>
        api.delete(
            `/admin_permissions.php?action=reset_user&user_id=${user_id}`
        ),
};

// ==============================
// SUBJECT API
// ==============================
export const subjectApi = {
    getAll: () =>
        api.get("/admin_subjects.php"),

    create: (data) =>
        api.post("/admin_subjects.php", data),

    update: (data) =>
        api.put("/admin_subjects.php", data),

    delete: (id) =>
        api.delete(`/admin_subjects.php?id=${id}`),

    assignClasses: (subject_id, class_ids) =>
        api.post("/admin_subjects.php?action=assign", {
            subject_id: Number(subject_id),
            class_ids: Array.isArray(class_ids)
                ? class_ids.map(Number).filter((id) => id > 0)
                : [],
        }),
};

// ==============================
// TEACHER SUBJECT API
// ==============================
export const teacherSubjectApi = {
    getAll: () =>
        api.get("/admin_teacher_subjects.php"),

    assign: (teacher_id, class_id, subject_ids) =>
        api.post("/admin_teacher_subjects.php", {
            teacher_id: Number(teacher_id),
            class_id: Number(class_id),
            subject_ids: subject_ids.map(Number),
        }),

    remove: (teacher_id, class_id, subject_id) =>
        api.delete(
            `/admin_teacher_subjects.php?teacher_id=${teacher_id}&class_id=${class_id}&subject_id=${subject_id}`
        ),
};
