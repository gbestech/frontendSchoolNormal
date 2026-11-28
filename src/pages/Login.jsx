import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const res = await login(email.trim(), password);

      if (res.ok) {
        navigate("/dashboard", { replace: true });
      } else {
        setError(res.error || "Invalid email or password");
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to login. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-sidebar px-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-8 rounded-xl w-full max-w-sm shadow-lg space-y-4"
      >
        {/* SCHOOL LOGIN HEADER */}
        <div className="text-center">
          <div className="text-4xl">🕌</div>

          <h2 className="text-xl font-bold mt-2">Islamiyyah School</h2>

          <p className="text-xs text-gray-500 mt-1">
            Sign in to your school dashboard
          </p>
        </div>

        {/* EMAIL */}
        <div>
          <label className="text-sm font-semibold">Email Address</label>

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            autoComplete="username"
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>

        {/* PASSWORD */}
        <div>
          <label className="text-sm font-semibold">Password</label>

          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-md">
            {error}
          </div>
        )}

        {/* LOGIN BUTTON */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary hover:bg-primary-dark text-white py-2 rounded-md font-semibold disabled:opacity-60 transition"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        {/* ADMINISTRATION NOTICE */}
        <p className="text-xs text-center text-gray-500">
          Access is provided by the school administrator.
          <br />
          Contact your administrator if you need an account.
        </p>
      </form>
    </div>
  );
}
