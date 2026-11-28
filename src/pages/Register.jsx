import { useState } from "react";
import { Link } from "react-router-dom";
import RegisterStudent from "./RegisterStudent";
import RegisterParent from "./RegisterParent";

export default function Register() {
  const [tab, setTab] = useState("student");

  return (
    <div className="min-h-screen bg-gray-100 px-3 py-6 sm:px-4 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/login"
          className="text-sm font-medium text-primary hover:opacity-80"
        >
          ← Back to login
        </Link>

        <div className="my-6 text-center">
          <h1 className="text-2xl font-bold text-gray-800">
            School Registration
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Create your school portal account.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-white p-2 shadow-sm">
          <button
            type="button"
            onClick={() => setTab("student")}
            className={`rounded-lg px-3 py-3 text-sm font-semibold ${
              tab === "student"
                ? "bg-primary text-white"
                : "bg-gray-50 text-gray-600"
            }`}
          >
            Student Registration
          </button>

          <button
            type="button"
            onClick={() => setTab("parent")}
            className={`rounded-lg px-3 py-3 text-sm font-semibold ${
              tab === "parent"
                ? "bg-primary text-white"
                : "bg-gray-50 text-gray-600"
            }`}
          >
            Parent Registration
          </button>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm sm:p-6">
          {tab === "student" ? <RegisterStudent /> : <RegisterParent />}
        </div>

        <p className="mt-5 text-center text-xs text-gray-500">
          Please ensure that all information provided is correct.
        </p>
      </div>
    </div>
  );
}
