"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", icon: "⌂", href: "/admin/dashboard" },
  { label: "Users", icon: "♙", href: "/admin/users" },
  { label: "Buyers", icon: "♧", href: "/admin/buyers" },
  { label: "Vendors", icon: "▣", href: "/admin/vendors" },
  { label: "Products", icon: "▦", href: "/admin/products" },
  { label: "Categories", icon: "▤", href: "/admin/categories" },
  { label: "Orders", icon: "▥", href: "/admin/orders" },
  { label: "Reviews", icon: "☆", href: "/admin/reviews" },
  { label: "Company", icon: "▧", href: "/admin/company" },
];

const emptyForm = {
  companyName: "",
  email: "",
  phone: "",
  address: "",
  businessDescription: "",
};

export default function CompanyManagementPage() {
  const router = useRouter();

  const [adminName, setAdminName] = useState("Administrator");
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [modal, setModal] = useState("");
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 8;

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/company");
      setCompanies(data.companies || []);
    } catch (err) {
      setError(err.message || "Failed to load companies");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const userData = sessionStorage.getItem("user");

    if (!token || !userData) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(userData);

      if (user.role !== "admin") {
        router.replace("/login");
        return;
      }

      setAdminName(user.name || "Administrator");
      loadCompanies();
    } catch {
      router.replace("/login");
    }
  }, [router, loadCompanies]);

  const vendorCompanies = useMemo(
    () => companies.filter((company) => company.recordType === "vendor"),
    [companies],
  );

  const adminCompanies = useMemo(
    () => companies.filter((company) => company.recordType !== "vendor"),
    [companies],
  );

  const filteredCompanies = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return companies;

    return companies.filter((company) =>
      [
        company._id,
        company.companyName,
        company.contactName,
        company.email,
        company.phone,
        company.address,
        company.businessType,
        company.recordType === "vendor"
          ? "registered vendor"
          : "admin-created company",
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [companies, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCompanies.length / itemsPerPage),
  );

  const paginatedCompanies = filteredCompanies.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const openAddModal = () => {
    setForm(emptyForm);
    setSelectedCompany(null);
    setError("");
    setMessage("");
    setModal("add");
  };

  const openEditModal = (company) => {
    if (company.recordType === "vendor") return;

    setSelectedCompany(company);
    setForm({
      companyName: company.companyName || "",
      email: company.email || "",
      phone: company.phone || "",
      address: company.address || "",
      businessDescription: company.businessDescription || "",
    });
    setError("");
    setMessage("");
    setModal("edit");
  };

  const openDetailsModal = (company) => {
    setSelectedCompany(company);
    setModal("details");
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
    setError("");
    setMessage("");

    const cleanForm = {
      companyName: form.companyName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      businessDescription: form.businessDescription.trim(),
    };

    if (
      !cleanForm.companyName ||
      !cleanForm.email ||
      !cleanForm.phone ||
      !cleanForm.address
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (
      modal === "edit" &&
      (!selectedCompany || selectedCompany.recordType === "vendor")
    ) {
      setError("Vendor company profiles cannot be edited here.");
      return;
    }

    setSaving(true);

    try {
      const isEditing = modal === "edit";

      const data = await apiRequest(
        isEditing ? `/api/company/${selectedCompany._id}` : "/api/company",
        {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify(cleanForm),
        },
      );

      setModal("");
      setMessage(
        data.message ||
          (isEditing
            ? "Company updated successfully"
            : "Company created successfully"),
      );

      await loadCompanies();
    } catch (err) {
      setError(err.message || "Failed to save company");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (company) => {
    if (company.recordType === "vendor") return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${company.companyName}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const data = await apiRequest(`/api/company/${company._id}`, {
        method: "DELETE",
      });

      setMessage(data.message || "Company deleted successfully");
      await loadCompanies();
    } catch (err) {
      setError(err.message || "Failed to delete company");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.push("/login");
  };

  const closeModal = () => {
    setModal("");
    setSelectedCompany(null);
    setError("");
  };

  const inputClass =
    "mt-2 w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm text-[#343A36] outline-none transition focus:border-[#24483D]";

  const labelClass = "text-sm font-medium text-[#343A36]";

  return (
    <div className="min-h-screen bg-[#F5F1E8]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#24483D] text-white md:flex">
        <div className="px-7 py-6">
          <h1 className="text-xl font-bold tracking-wide">b2b.market</h1>
          <p className="mt-1 text-xs text-white/60">Admin Panel</p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const active = item.href === "/admin/company";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm transition ${
                    active
                      ? "bg-white/15 text-white"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex w-5 shrink-0 items-center justify-center text-sm leading-5">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-5">
          <p className="truncate text-sm font-medium">{adminName}</p>
          <p className="mt-1 text-xs text-white/55">Administrator</p>

          <button
            onClick={handleLogout}
            className="mt-4 w-full rounded-lg border border-white/20 px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="min-h-screen md:ml-64">
        <header className="border-b border-[#E5DFD3] bg-white px-6 py-5 md:px-9">
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#777D76]">
            Administration
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-[#343A36]">
            Company Management
          </h2>
          <p className="mt-1 text-sm text-[#777D76]">
            View vendor-registered companies and manage other company records.
          </p>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-8 md:px-9">
          {error && !modal && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              {message}
            </div>
          )}

          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5">
              <p className="text-sm text-[#777D76]">Total Companies</p>
              <p className="mt-2 text-3xl font-semibold text-[#24483D]">
                {companies.length}
              </p>
              <p className="mt-1 text-xs text-[#777D76]">All company records</p>
            </div>

            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5">
              <p className="text-sm text-[#777D76]">
                Registered Vendor Companies
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#24483D]">
                {vendorCompanies.length}
              </p>
              <p className="mt-1 text-xs text-[#777D76]">
                Companies registered by vendors
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5">
              <p className="text-sm text-[#777D76]">Admin-Created Companies</p>
              <p className="mt-2 text-3xl font-semibold text-[#343A36]">
                {adminCompanies.length}
              </p>
              <p className="mt-1 text-xs text-[#777D76]">
                Manually created records
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-white">
            <div className="flex flex-col gap-4 border-b border-[#E5DFD3] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#343A36]">
                  Registered Companies
                </h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Vendor registrations and admin-created company records.
                </p>
              </div>

              <button
                onClick={openAddModal}
                className="rounded-lg bg-[#24483D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#19382F]"
              >
                + Add Company
              </button>
            </div>

            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by company, email, phone or ID..."
                className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm outline-none focus:border-[#24483D] sm:max-w-md"
              />

              <button
                onClick={loadCompanies}
                disabled={loading}
                className="rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm font-medium text-[#343A36] transition hover:bg-[#F5F1E8] disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-[#777D76]">
                Loading companies...
              </div>
            ) : paginatedCompanies.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-medium text-[#343A36]">No companies found</p>
                <p className="mt-1 text-sm text-[#777D76]">
                  Try another search or add a new company.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-250 text-left">
                    <thead className="bg-[#F8F7F4] text-xs uppercase tracking-wide text-[#777D76]">
                      <tr>
                        <th className="px-5 py-4 font-semibold">ID</th>
                        <th className="px-5 py-4 font-semibold">Company</th>
                        <th className="px-5 py-4 font-semibold">Type</th>
                        <th className="px-5 py-4 font-semibold">Email</th>
                        <th className="px-5 py-4 font-semibold">Phone</th>
                        <th className="px-5 py-4 font-semibold">Address</th>
                        <th className="px-5 py-4 text-right font-semibold">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#E5DFD3]">
                      {paginatedCompanies.map((company) => {
                        const isVendor = company.recordType === "vendor";

                        return (
                          <tr
                            key={`${company.recordType}-${company._id}`}
                            className="transition hover:bg-[#FAF9F6]"
                          >
                            <td className="px-5 py-4 text-sm text-[#777D76]">
                              #{company._id}
                            </td>

                            <td className="px-5 py-4">
                              <p className="font-medium text-[#343A36]">
                                {company.companyName}
                              </p>
                              {isVendor && company.contactName && (
                                <p className="mt-1 text-xs text-[#777D76]">
                                  Contact: {company.contactName}
                                </p>
                              )}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                  isVendor
                                    ? "bg-[#E8F0EA] text-[#24483D]"
                                    : "bg-[#F2EEE5] text-[#756342]"
                                }`}
                              >
                                {isVendor
                                  ? "Registered Vendor"
                                  : "Admin-Created"}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-[#777D76]">
                              {company.email}
                            </td>

                            <td className="px-5 py-4 text-sm text-[#777D76]">
                              {company.phone}
                            </td>

                            <td className="max-w-50 truncate px-5 py-4 text-sm text-[#777D76]">
                              {company.address}
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => openDetailsModal(company)}
                                  className="rounded-lg border border-[#E5DFD3] px-3 py-2 text-xs font-medium text-[#343A36] hover:bg-[#F5F1E8]"
                                >
                                  View
                                </button>

                                {!isVendor && (
                                  <>
                                    <button
                                      onClick={() => openEditModal(company)}
                                      className="rounded-lg border border-[#24483D]/20 px-3 py-2 text-xs font-medium text-[#24483D] hover:bg-[#24483D]/5"
                                    >
                                      Edit
                                    </button>

                                    <button
                                      onClick={() => handleDelete(company)}
                                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                                    >
                                      Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#E5DFD3] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-[#777D76]">
                    Showing {(currentPage - 1) * itemsPerPage + 1}–
                    {Math.min(
                      currentPage * itemsPerPage,
                      filteredCompanies.length,
                    )}{" "}
                    of {filteredCompanies.length} companies
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                      disabled={currentPage === 1}
                      className="rounded-lg border border-[#E5DFD3] px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <span className="px-2 text-sm text-[#343A36]">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      onClick={() =>
                        setCurrentPage((page) => Math.min(totalPages, page + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="rounded-lg border border-[#E5DFD3] px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5DFD3] px-6 py-5">
              <div>
                <h3 className="text-lg font-semibold text-[#343A36]">
                  {modal === "add"
                    ? "Add Company"
                    : modal === "edit"
                      ? "Edit Company"
                      : "Company Details"}
                </h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  {modal === "details"
                    ? "Company information"
                    : "Enter the company information below."}
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg px-3 py-2 text-xl text-[#777D76] hover:bg-[#F5F1E8]"
              >
                ×
              </button>
            </div>

            {modal === "details" ? (
              <div className="space-y-5 p-6">
                {[
                  [
                    "Record Type",
                    selectedCompany?.recordType === "vendor"
                      ? "Registered Vendor"
                      : "Admin-Created Company",
                  ],
                  ["Company ID", `#${selectedCompany?._id}`],
                  ["Company Name", selectedCompany?.companyName],
                  ...(selectedCompany?.recordType === "vendor"
                    ? [
                        ["Contact Person", selectedCompany?.contactName],
                        ["Business Type", selectedCompany?.businessType],
                      ]
                    : []),
                  ["Email", selectedCompany?.email],
                  ["Phone", selectedCompany?.phone],
                  ["Address", selectedCompany?.address],
                  [
                    "Business Description",
                    selectedCompany?.businessDescription || "Not provided",
                  ],
                  [
                    "Created At",
                    selectedCompany?.createdAt
                      ? new Date(selectedCompany.createdAt).toLocaleString()
                      : "Not available",
                  ],
                  [
                    "Last Updated",
                    selectedCompany?.updatedAt
                      ? new Date(selectedCompany.updatedAt).toLocaleString()
                      : "Not available",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="grid gap-1 border-b border-[#E5DFD3] pb-4 sm:grid-cols-3"
                  >
                    <p className="text-sm font-medium text-[#777D76]">
                      {label}
                    </p>
                    <p className="text-sm text-[#343A36] sm:col-span-2">
                      {value || "Not provided"}
                    </p>
                  </div>
                ))}

                {selectedCompany?.recordType === "vendor" && (
                  <p className="rounded-lg bg-[#F5F1E8] p-3 text-sm text-[#24483D]">
                    This company profile is managed by its registered vendor. To
                    make changes, use the Vendors section.
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={closeModal}
                    className="rounded-lg bg-[#24483D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#19382F]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6">
                {error && (
                  <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Company Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="companyName"
                      value={form.companyName}
                      onChange={handleChange}
                      required
                      maxLength={150}
                      placeholder="Enter company name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      maxLength={255}
                      placeholder="company@example.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      required
                      maxLength={20}
                      placeholder="Enter phone number"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      required
                      placeholder="Enter business address"
                      className={inputClass}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className={labelClass}>Business Description</label>
                    <textarea
                      name="businessDescription"
                      value={form.businessDescription}
                      onChange={handleChange}
                      rows={4}
                      placeholder="Describe the company..."
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                </div>

                <div className="mt-7 flex justify-end gap-3 border-t border-[#E5DFD3] pt-5">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-lg border border-[#E5DFD3] px-5 py-2.5 text-sm font-medium text-[#343A36] hover:bg-[#F5F1E8]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#24483D] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#19382F] disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : modal === "add"
                        ? "Create Company"
                        : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
