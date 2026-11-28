// import AppLayout from "../layouts/AppLayout";
// import { useAuth } from "../context/AuthContext";

// export default function TestDashboard() {
//   const { user } = useAuth();

//   const role = String(user?.role || "")
//     .trim()
//     .toLowerCase();

//   const assignedClasses = Array.isArray(user?.assigned_classes)
//     ? user.assigned_classes
//     : [];

//   // Dashboard information based on the logged-in user's role
//   const dashboardConfig = {
//     teacher: {
//       title: "Teacher Dashboard",
//       welcome: "Welcome to your teacher dashboard.",
//       roleLabel: "Teacher",
//       icon: "👨‍🏫",
//     },
//     parent: {
//       title: "Parent Dashboard",
//       welcome: "Welcome to your parent dashboard.",
//       roleLabel: "Parent",
//       icon: "👨‍👩‍👧",
//     },
//     student: {
//       title: "Student Dashboard",
//       welcome: "Welcome to your student dashboard.",
//       roleLabel: "Student",
//       icon: "🎓",
//     },
//   };

//   const config = dashboardConfig[role] || {
//     title: "Dashboard",
//     welcome: "Welcome to your dashboard.",
//     roleLabel: "User",
//     icon: "👤",
//   };

//   return (
//     <AppLayout title={config.title}>
//       <div className="space-y-6">
//         {/* Welcome Section */}
//         <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
//           <p className="text-sm text-gray-500 mb-2">Welcome</p>

//           <h1 className="text-2xl font-bold text-gray-800">
//             {user?.full_name || "User"}
//           </h1>

//           <p className="text-sm text-gray-500 mt-2">{config.welcome}</p>
//         </div>

//         {/* Role Information */}
//         <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
//           <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
//             <div className="flex items-center justify-between">
//               <div>
//                 <p className="text-sm text-gray-500">Account Role</p>

//                 <h2 className="text-2xl font-bold text-gray-800 capitalize mt-2">
//                   {user?.role || "User"}
//                 </h2>
//               </div>

//               <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center text-2xl">
//                 {config.icon}
//               </div>
//             </div>
//           </div>

//           {/* Teacher-only assigned classes */}
//           {role === "teacher" && (
//             <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm text-gray-500">Assigned Classes</p>

//                   <h2 className="text-3xl font-bold text-blue-600 mt-2">
//                     {assignedClasses.length}
//                   </h2>

//                   <p className="text-xs text-gray-500 mt-1">
//                     {assignedClasses.length === 1
//                       ? "Class assigned"
//                       : "Classes assigned"}
//                   </p>
//                 </div>

//                 <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center text-2xl">
//                   📚
//                 </div>
//               </div>
//             </div>
//           )}
//         </div>

//         {/* Teacher-only Assigned Classes */}
//         {role === "teacher" && (
//           <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
//             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
//               <div>
//                 <h2 className="text-lg font-bold text-gray-800">
//                   My Assigned Classes
//                 </h2>

//                 <p className="text-sm text-gray-500 mt-1">
//                   View the classes assigned to you by the administrator.
//                 </p>
//               </div>

//               <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold w-fit">
//                 {assignedClasses.length}{" "}
//                 {assignedClasses.length === 1 ? "Class" : "Classes"}
//               </span>
//             </div>

//             {assignedClasses.length > 0 ? (
//               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
//                 {assignedClasses.map((classItem, index) => {
//                   const className =
//                     typeof classItem === "string"
//                       ? classItem
//                       : classItem?.name ||
//                         classItem?.class_name ||
//                         classItem?.class ||
//                         classItem?.title ||
//                         "Class name unavailable";

//                   const classId =
//                     typeof classItem === "object" ? classItem?.id : null;

//                   return (
//                     <div
//                       key={classId || index}
//                       className="border border-blue-100 bg-blue-50 rounded-xl p-5 hover:shadow-md transition"
//                     >
//                       <div className="flex items-center gap-3">
//                         <div className="w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center text-xl font-bold shrink-0">
//                           {className.charAt(0).toUpperCase()}
//                         </div>

//                         <div className="min-w-0">
//                           <p className="text-xs text-gray-500 mb-1">
//                             Assigned Class
//                           </p>

//                           <h3 className="text-base font-bold text-gray-800 break-words">
//                             {className}
//                           </h3>
//                         </div>
//                       </div>

//                       {classId && (
//                         <div className="border-t border-blue-200 mt-4 pt-3">
//                           <p className="text-xs text-gray-500">Class ID</p>

//                           <p className="text-sm font-semibold text-gray-700">
//                             {classId}
//                           </p>
//                         </div>
//                       )}
//                     </div>
//                   );
//                 })}
//               </div>
//             ) : (
//               <div className="text-center py-10">
//                 <div className="text-4xl mb-3">🏫</div>

//                 <h3 className="font-semibold text-gray-700">
//                   No Assigned Classes
//                 </h3>

//                 <p className="text-sm text-gray-500 mt-2">
//                   No class has been assigned to you yet. Please contact your
//                   school administrator.
//                 </p>
//               </div>
//             )}
//           </div>
//         )}

//         {/* Parent Dashboard Message */}
//         {role === "parent" && (
//           <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
//             <div className="text-4xl mb-3">👨‍👩‍👧</div>

//             <h2 className="text-lg font-bold text-gray-800">My Children</h2>

//             <p className="text-sm text-gray-500 mt-2">
//               View your children's information, academic results and attendance
//               from the parent menu.
//             </p>
//           </div>
//         )}

//         {/* Student Dashboard Message */}
//         {role === "student" && (
//           <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
//             <div className="text-4xl mb-3">🎓</div>

//             <h2 className="text-lg font-bold text-gray-800">My Learning</h2>

//             <p className="text-sm text-gray-500 mt-2">
//               View your academic information, results, timetable and attendance
//               from the student menu.
//             </p>
//           </div>
//         )}
//       </div>
//     </AppLayout>
//   );
// }
