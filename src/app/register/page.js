"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "buyer",
    companyName: "",
    address: "",
    businessType: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    const registrationData = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      phone: formData.phone,
      role: formData.role,
    };

    if (formData.role === "vendor") {
      registrationData.companyName = formData.companyName;
      registrationData.address = formData.address;
      registrationData.businessType = formData.businessType;
    }

    try {
      const data = await apiRequest("/api/users/register", {
        method: "POST",
        body: JSON.stringify(registrationData),
      });

      if (!data.success) {
        throw new Error(data.message || "Registration failed");
      }

      router.push("/login");
    } catch (error) {
      setError(error.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-xl">
        <Link
          href="/"
          className="mb-8 block text-center text-3xl font-bold text-forest"
        >
          b2b<span className="text-ochre">.</span>market
        </Link>

        <div className="rounded-lg border border-border bg-white p-8">
          <h1 className="text-2xl font-bold text-foreground">
            Create your account
          </h1>

          <p className="mt-2 text-sm text-muted">
            {formData.role === "vendor"
              ? "Register your business and start selling."
              : "Create your buyer account and get started."}
          </p>

          <form onSubmit={handleRegister} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Full name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none focus:border-forest"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
                className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none focus:border-forest"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none focus:border-forest"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Phone number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                required
                className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none focus:border-forest"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Account type
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
                className="w-full rounded-md border border-border bg-white px-4 py-3 text-sm outline-none focus:border-forest"
              >
                <option value="buyer">Buyer</option>
                <option value="vendor">Vendor</option>
              </select>
            </div>

            {formData.role === "vendor" && (
              <>
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Company name
                  </label>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    placeholder="Enter your company name"
                    required
                    className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Business address
                  </label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter your business address"
                    rows={3}
                    required
                    className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Business type
                  </label>
                  <input
                    type="text"
                    name="businessType"
                    value={formData.businessType}
                    onChange={handleChange}
                    placeholder="e.g. Wholesale, Retail, Manufacturing"
                    required
                    className="w-full rounded-md border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                  />
                </div>
              </>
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
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-forest hover:underline"
            >
              Login
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
