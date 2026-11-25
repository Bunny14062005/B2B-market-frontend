"use client";

import { useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/api/users/forgot-password", {
        method: "PUT",
        body: JSON.stringify({ email }),
      });

      setMessage(data.message);
    } catch (error) {
      setError(error.message || "Unable to process your request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/login"
          className="mb-10 block text-center text-3xl font-bold text-forest"
        >
          b2b<span className="text-ochre">.</span>market
        </Link>

        <div className="rounded-lg border border-border bg-white p-8">
          <h1 className="text-2xl font-bold text-foreground">
            Forgot Password?
          </h1>

          <p className="mt-2 text-sm text-muted">
            Enter your registered email address. We'll send you a link to reset
            your password.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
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
                placeholder="Enter your registered email"
                required
                className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none transition focus:border-forest"
              />
            </div>

            {message && (
              <p className="rounded-md bg-green-50 p-3 text-sm text-green-700">
                {message}
              </p>
            )}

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
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-muted">
            Remember your password?{" "}
            <Link
              href="/login"
              className="font-semibold text-forest hover:underline"
            >
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
