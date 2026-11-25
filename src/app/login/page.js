"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/api/users/login", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (!data.token || !data.user) {
        throw new Error("Invalid login response from server");
      }

      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "admin") {
        router.push("/admin/dashboard");
      } else if (data.user.role === "buyer") {
        router.push("/buyer/dashboard");
      } else if (data.user.role === "vendor") {
        router.push("/vendor/dashboard");
      } else {
        throw new Error("Invalid user role");
      }
    } catch (error) {
      setError(error.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-10 block text-center text-3xl font-bold text-forest"
        >
          b2b<span className="text-ochre">.</span>market
        </Link>

        <div className="rounded-lg border border-border bg-white p-8">
          <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>

          <p className="mt-2 text-sm text-muted">
            Sign in to access your business account.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none transition focus:border-forest"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-foreground"
                >
                  Password
                </label>

                <Link
                  href="/forgot-password"
                  className="text-sm font-semibold text-forest hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none transition focus:border-forest"
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-forest px-4 py-3 font-semibold text-white transition hover:bg-[#19382F] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-muted">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-forest hover:underline"
            >
              Register
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          B2B Market · Business made simpler
        </p>
      </div>
    </main>
  );
}
