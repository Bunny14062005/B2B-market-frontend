"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", href: "/vendor/dashboard", icon: "◫" },
  { label: "Company Profile", href: "/vendor/company", icon: "▤" },
  { label: "Products", href: "/vendor/products", icon: "□" },
  { label: "Categories", href: "/vendor/categories", icon: "▦" },
  { label: "Orders", href: "/vendor/orders", icon: "▣" },
  { label: "Reviews", href: "/vendor/reviews", icon: "☆" },
];

const initialForm = {
  companyName: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
  businessType: "",
};

export default function VendorCompanyPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const storedUser = sessionStorage.getItem("user");

    if (!token || !storedUser) {
      router.replace("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser);

      if (parsedUser.role !== "vendor") {
        router.replace("/login");
        return;
      }

      setUser(parsedUser);
      loadProfile();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/api/vendors/me");
      const vendor = data.vendor;

      setForm({
        companyName: vendor.company_name || "",
        contactName: vendor.contact_name || "",
        email: vendor.email || "",
        phone: vendor.phone || "",
        address: vendor.address || "",
        businessType: vendor.business_type || "",
      });
    } catch (err) {
      setError(err.message || "Unable to load company profile");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const data = await apiRequest("/api/vendors/me", {
        method: "PUT",
        body: JSON.stringify({
          companyName: form.companyName,
          contactName: form.contactName,
          phone: form.phone,
          address: form.address,
          businessType: form.businessType,
        }),
      });

      const vendor = data.vendor;

      setForm({
        companyName: vendor.company_name || "",
        contactName: vendor.contact_name || "",
        email: vendor.email || "",
        phone: vendor.phone || "",
        address: vendor.address || "",
        businessType: vendor.business_type || "",
      });

      setEditing(false);
      setSuccess("Company profile updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update company profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setError("");
    setSuccess("");
    loadProfile();
  };

  const logout = () => {
    sessionStorage.clear();
    router.replace("/login");
  };

  const fields = [
    { name: "companyName", label: "Company Name", type: "text" },
    { name: "contactName", label: "Contact Person", type: "text" },
    { name: "email", label: "Registered Email", type: "email" },
    { name: "phone", label: "Phone Number", type: "tel" },
    { name: "businessType", label: "Business Type", type: "text" },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F1E8] text-[#24483D]">
        Loading company profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#343A36] md:flex">
      <aside className="w-full border-b border-[#E5DFD3] bg-white md:fixed md:inset-y-0 md:left-0 md:w-64 md:border-b-0 md:border-r">
        <div className="flex h-20 items-center border-b border-[#E5DFD3] px-7">
          <h1 className="text-2xl font-bold tracking-tight text-[#24483D]">
            b2b.market
          </h1>
        </div>

        <div className="px-5 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-[#777D76]">
            Vendor Portal
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const active = item.href === "/vendor/company";

              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
                    active
                      ? "bg-[#24483D] text-white"
                      : "text-[#777D76] hover:bg-[#F5F1E8] hover:text-[#24483D]"
                  }`}
                >
                  <span className="w-5 text-center text-lg">{item.icon}</span>
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#E5DFD3] px-5 py-5 md:absolute md:bottom-0 md:left-0 md:w-full">
          <div className="mb-4 px-3">
            <p className="text-sm font-semibold text-[#343A36]">
              {user?.name || "Vendor"}
            </p>
            <p className="mt-1 truncate text-xs text-[#777D76]">
              {user?.email}
            </p>
          </div>

          <button
            onClick={logout}
            className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:ml-64 md:p-9">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-[#777D76]">
              Vendor Portal / Company Profile
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-[#24483D]">
              Company Profile
            </h2>
            <p className="mt-2 text-sm text-[#777D76]">
              Manage your registered business information.
            </p>
          </div>

          {!editing && (
            <button
              onClick={() => {
                setEditing(true);
                setError("");
                setSuccess("");
              }}
              className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#19382F]"
            >
              Edit Profile
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="max-w-4xl rounded-xl border border-[#E5DFD3] bg-white p-6 md:p-8"
        >
          <div className="mb-7 border-b border-[#E5DFD3] pb-5">
            <h3 className="text-lg font-semibold text-[#24483D]">
              Business Information
            </h3>
            <p className="mt-1 text-sm text-[#777D76]">
              Your company details registered on b2b.market.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {fields.map((field) => (
              <div key={field.name}>
                <label
                  htmlFor={field.name}
                  className="mb-2 block text-sm font-medium text-[#343A36]"
                >
                  {field.label}
                </label>

                <input
                  id={field.name}
                  name={field.name}
                  type={field.type}
                  value={form[field.name]}
                  onChange={handleChange}
                  disabled={!editing || field.name === "email"}
                  required
                  className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm text-[#343A36] outline-none transition focus:border-[#24483D] disabled:bg-[#F5F1E8] disabled:text-[#777D76]"
                />

                {field.name === "email" && (
                  <p className="mt-1 text-xs text-[#777D76]">
                    Your registered email cannot be changed here.
                  </p>
                )}
              </div>
            ))}

            <div className="md:col-span-2">
              <label
                htmlFor="address"
                className="mb-2 block text-sm font-medium text-[#343A36]"
              >
                Business Address
              </label>

              <textarea
                id="address"
                name="address"
                value={form.address}
                onChange={handleChange}
                disabled={!editing}
                required
                rows={4}
                className="w-full resize-y rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm text-[#343A36] outline-none transition focus:border-[#24483D] disabled:bg-[#F5F1E8] disabled:text-[#777D76]"
              />
            </div>
          </div>

          {editing && (
            <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-[#E5DFD3] pt-6">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="rounded-lg border border-[#E5DFD3] px-5 py-3 text-sm font-medium text-[#777D76] transition hover:bg-[#F5F1E8] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#19382F] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
