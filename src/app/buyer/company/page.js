"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", icon: "⌂", href: "/buyer/dashboard" },
  { label: "Browse Products", icon: "▦", href: "/buyer/products" },
  { label: "My Cart", icon: "🛒", href: "/buyer/cart" },
  { label: "My Orders", icon: "▤", href: "/buyer/orders" },
  { label: "Reviews", icon: "☆", href: "/buyer/reviews" },
  {
    label: "Company Profile",
    icon: "▣",
    href: "/buyer/company",
    active: true,
  },
];

const initialForm = {
  companyName: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
  businessType: "",
};

export default function BuyerCompanyProfile() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileExists, setProfileExists] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const data = await apiRequest("/api/buyers/me");
      const buyer = data.buyer;

      setForm({
        companyName: buyer.company_name || "",
        contactName: buyer.contact_name || "",
        email: buyer.email || user?.email || "",
        phone: buyer.phone || "",
        address: buyer.address || "",
        businessType: buyer.business_type || "",
      });

      setProfileExists(true);
      setIsEditing(false);
    } catch (err) {
      const message = (err.message || "").toLowerCase();

      if (message.includes("not found") || message.includes("does not exist")) {
        setForm({
          ...initialForm,
          email: user?.email || "",
        });
        setProfileExists(false);
        setIsEditing(false);
        setError("");
      } else {
        setError(err.message || "Unable to load company profile.");
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const storedUser = sessionStorage.getItem("user");

    if (!token || !storedUser) {
      router.replace("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser);

      if (parsedUser.role !== "buyer") {
        router.replace("/login");
        return;
      }

      setUser(parsedUser);
    } catch {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user, loadProfile]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleEdit = () => {
    setError("");
    setSuccess("");
    setIsEditing(true);
  };

  const handleCancel = async () => {
    setIsEditing(false);
    setError("");
    setSuccess("");
    await loadProfile();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const requiredFields = [
      form.companyName,
      form.contactName,
      form.phone,
      form.address,
      form.businessType,
    ];

    if (requiredFields.some((field) => !field.trim())) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const method = profileExists ? "PUT" : "POST";

      const data = await apiRequest("/api/buyers/me", {
        method,
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          contactName: form.contactName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          businessType: form.businessType.trim(),
        }),
      });

      const buyer = data.buyer;

      setForm({
        companyName: buyer.company_name || "",
        contactName: buyer.contact_name || "",
        email: buyer.email || user.email || "",
        phone: buyer.phone || "",
        address: buyer.address || "",
        businessType: buyer.business_type || "",
      });

      setProfileExists(true);
      setIsEditing(false);

      setSuccess(
        profileExists
          ? "Your company profile has been updated successfully."
          : "Your company profile has been created successfully.",
      );
    } catch (err) {
      setError(err.message || "Unable to save company profile.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-2 w-full rounded-md border border-border bg-white px-4 py-3 text-sm text-foreground outline-none focus:border-forest disabled:bg-background disabled:text-muted";

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted">Loading company profile...</p>
      </main>
    );
  }

  const fieldsDisabled = profileExists && !isEditing;

  return (
    <main className="min-h-screen bg-background md:flex">
      <aside className="flex w-full flex-col border-b border-border bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="border-b border-border px-6 py-6">
          <h1 className="text-2xl font-bold text-forest">
            b2b<span className="text-ochre">.</span>market
          </h1>
          <p className="mt-1 text-xs text-muted">Buyer Portal</p>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navigation.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                href={item.href}
                className={`flex w-full items-center gap-3 rounded-md px-4 py-3 text-left text-sm font-medium ${
                  item.active
                    ? "bg-forest text-white"
                    : "text-muted hover:bg-background"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center gap-3 rounded-md px-4 py-3 text-left text-sm font-medium text-muted opacity-60"
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </button>
            ),
          )}
        </nav>

        <div className="border-t border-border p-4">
          <button
            onClick={handleLogout}
            className="w-full rounded-md border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
          >
            Logout
          </button>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8">
            <p className="text-sm font-medium text-muted">Buyer Portal</p>
            <h2 className="mt-2 text-3xl font-bold text-foreground">
              Company Profile
            </h2>
            <p className="mt-2 text-sm text-muted">
              View and manage your business contact information.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {loading ? (
            <div className="rounded-lg border border-border bg-white p-8 text-center text-sm text-muted">
              Loading company information...
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-lg border border-border bg-white p-6 md:p-8"
            >
              <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    Business Information
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {profileExists
                      ? "Keep your company details up to date."
                      : "Create your company profile to get started."}
                  </p>
                </div>

                {profileExists && !isEditing && (
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="rounded-md bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#19382F]"
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-foreground">
                    Company Name *
                  </label>
                  <input
                    name="companyName"
                    value={form.companyName}
                    onChange={handleChange}
                    disabled={fieldsDisabled}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-foreground">
                    Contact Person *
                  </label>
                  <input
                    name="contactName"
                    value={form.contactName}
                    onChange={handleChange}
                    disabled={fieldsDisabled}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-foreground">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    disabled
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-muted">
                    Your login email cannot be changed here.
                  </p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-foreground">
                    Phone Number *
                  </label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    disabled={fieldsDisabled}
                    className={inputClass}
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-sm font-semibold text-foreground">
                    Business Type *
                  </label>
                  <input
                    name="businessType"
                    value={form.businessType}
                    onChange={handleChange}
                    disabled={fieldsDisabled}
                    className={inputClass}
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-sm font-semibold text-foreground">
                    Business Address *
                  </label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    disabled={fieldsDisabled}
                    rows={4}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {(!profileExists || isEditing) && (
                <div className="mt-8 flex flex-wrap gap-3 border-t border-border pt-6">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-[#19382F] disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : profileExists
                        ? "Save Changes"
                        : "Create Company Profile"}
                  </button>

                  {profileExists && isEditing && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={saving}
                      className="rounded-md border border-border px-6 py-3 text-sm font-semibold text-foreground hover:bg-background"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
