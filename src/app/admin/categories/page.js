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
  name: "",
  description: "",
  vendor_id: "",
};

export default function AdminCategoriesPage() {
  const router = useRouter();

  const [admin, setAdmin] = useState(null);
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);

      const data = await apiRequest("/api/categories");
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadVendors = useCallback(async () => {
    try {
      const data = await apiRequest("/api/vendors");
      setVendors(data.vendors || []);
    } catch (err) {
      setError(err.message || "Unable to load vendors.");
    }
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const storedUser = sessionStorage.getItem("user");

    if (!token || !storedUser) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(storedUser);

      if (user.role !== "admin") {
        router.replace("/login");
        return;
      }

      setAdmin(user);
      loadCategories();
      loadVendors();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router, loadCategories, loadVendors]);

  const getVendorName = (vendorId) => {
    const vendor = vendors.find(
      (item) => Number(item.vendor_id) === Number(vendorId),
    );

    return vendor?.company_name || "Unknown vendor";
  };

  const filteredCategories = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return categories;

    return categories.filter(
      (category) =>
        category.name?.toLowerCase().includes(term) ||
        category.description?.toLowerCase().includes(term) ||
        category.vendor_name?.toLowerCase().includes(term) ||
        String(category.vendor_id || "").includes(term) ||
        String(category.category_id || category._id).includes(term),
    );
  }, [categories, search]);

  const openAddForm = () => {
    setEditingCategory(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (category) => {
    setEditingCategory(category);

    setForm({
      name: category.name || "",
      description: category.description || "",
      vendor_id: String(category.vendor_id || ""),
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingCategory(null);
    setForm(emptyForm);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Category name is required.");
      return;
    }

    if (!form.vendor_id) {
      setError("Please select a vendor for this category.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      vendor_id: Number(form.vendor_id),
    };

    try {
      setSaving(true);

      if (editingCategory) {
        const id = editingCategory.category_id || editingCategory._id;

        await apiRequest(`/api/categories/${id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setSuccess("Category updated successfully.");
      } else {
        await apiRequest("/api/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("Category created successfully.");
      }

      closeForm();
      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`,
    );

    if (!confirmed) return;

    const id = category.category_id || category._id;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/api/categories/${id}`, {
        method: "DELETE",
      });

      setSuccess("Category deleted successfully.");
      setSelectedCategory(null);
      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to delete category.");
    }
  };

  const handleLogout = () => {
    sessionStorage.clear();
    router.push("/login");
  };

  if (!admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F1E8] text-[#24483D]">
        Loading admin panel...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#343A36]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#24483D] text-white md:flex">
        <div className="border-b border-white/10 px-7 py-6">
          <h1 className="text-2xl font-bold tracking-tight">b2b.market</h1>
          <p className="mt-1 text-sm text-white/60">Admin Panel</p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-white/45">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const active = item.href === "/admin/categories";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm transition ${
                    active
                      ? "bg-white/15 font-semibold text-white"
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
          <p className="truncate text-sm font-semibold">
            {admin.name || "Administrator"}
          </p>
          <p className="mt-1 truncate text-xs text-white/55">{admin.email}</p>

          <button
            onClick={handleLogout}
            className="mt-4 w-full rounded-lg border border-white/20 px-4 py-2.5 text-sm text-white transition hover:bg-white/10"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="min-h-screen md:ml-64">
        <header className="flex flex-col justify-between gap-4 border-b border-[#E5DFD3] bg-white px-6 py-5 sm:flex-row sm:items-center lg:px-10">
          <div>
            <p className="text-sm text-[#777D76]">Admin Workspace</p>
            <h2 className="mt-1 text-2xl font-bold text-[#24483D]">
              Categories Management
            </h2>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#19372E]"
          >
            + Add Category
          </button>
        </header>

        <div className="space-y-6 p-6 lg:p-10">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              {success}
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-6">
              <p className="text-sm text-[#777D76]">Total Categories</p>
              <p className="mt-3 text-3xl font-bold text-[#24483D]">
                {categories.length}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD3] bg-white p-6">
              <p className="text-sm text-[#777D76]">
                Categories With Descriptions
              </p>
              <p className="mt-3 text-3xl font-bold text-[#24483D]">
                {
                  categories.filter((category) => category.description?.trim())
                    .length
                }
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-white">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E5DFD3] p-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-bold text-[#24483D]">All Categories</h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Organize your wholesale product catalogue by vendor
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search categories..."
                  className="w-full rounded-lg border border-[#E5DFD3] px-4 py-2.5 text-sm outline-none focus:border-[#24483D] sm:w-64"
                />

                <button
                  onClick={() => {
                    loadCategories();
                    loadVendors();
                  }}
                  className="rounded-lg border border-[#E5DFD3] px-4 py-2.5 text-sm font-medium text-[#24483D] hover:bg-[#F5F1E8]"
                >
                  Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm text-[#777D76]">
                Loading categories...
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-semibold text-[#24483D]">
                  No categories found
                </p>
                <p className="mt-2 text-sm text-[#777D76]">
                  Add a category or change your search.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-200 text-left text-sm">
                  <thead className="bg-[#F5F1E8] text-xs uppercase tracking-wide text-[#777D76]">
                    <tr>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4">Assigned Vendor</th>
                      <th className="px-5 py-4">Description</th>
                      <th className="px-5 py-4">Category ID</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E5DFD3]">
                    {filteredCategories.map((category) => {
                      const id = category.category_id || category._id;

                      return (
                        <tr key={id} className="hover:bg-[#FCFBF8]">
                          <td className="px-5 py-4">
                            <button
                              onClick={() => setSelectedCategory(category)}
                              className="text-left font-semibold text-[#24483D] hover:underline"
                            >
                              {category.name}
                            </button>
                          </td>

                          <td className="px-5 py-4 font-medium text-[#24483D]">
                            {category.vendor_name ||
                              getVendorName(category.vendor_id)}
                          </td>

                          <td className="max-w-sm px-5 py-4 text-[#777D76]">
                            {category.description || "No description"}
                          </td>

                          <td className="px-5 py-4 text-[#777D76]">{id}</td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => openEditForm(category)}
                                className="font-medium text-[#24483D] hover:underline"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => handleDelete(category)}
                                className="font-medium text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-[#E5DFD3] px-5 py-4 text-xs text-[#777D76]">
              Showing {filteredCategories.length} of {categories.length}{" "}
              categories
            </div>
          </section>
        </div>
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-[#24483D]">
                  {editingCategory ? "Edit Category" : "Add Category"}
                </h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Assign this category to a vendor
                </p>
              </div>

              <button
                onClick={closeForm}
                className="text-2xl text-[#777D76] hover:text-[#343A36]"
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Category Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                  maxLength={100}
                  placeholder="Enter category name"
                  className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 outline-none focus:border-[#24483D]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Assign to Vendor
                </label>

                <select
                  name="vendor_id"
                  value={form.vendor_id}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 outline-none focus:border-[#24483D]"
                >
                  <option value="">Select a vendor</option>

                  {vendors.map((vendor) => (
                    <option key={vendor.vendor_id} value={vendor.vendor_id}>
                      {vendor.company_name} (ID: {vendor.vendor_id})
                    </option>
                  ))}
                </select>

                {vendors.length === 0 && (
                  <p className="mt-2 text-xs text-red-600">
                    No vendors available. Check your vendor records.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  rows={4}
                  maxLength={1000}
                  placeholder="Describe this category (optional)"
                  className="w-full resize-y rounded-lg border border-[#E5DFD3] px-4 py-3 outline-none focus:border-[#24483D]"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E5DFD3] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-[#E5DFD3] px-5 py-3 text-sm font-semibold text-[#343A36] hover:bg-[#F5F1E8]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || vendors.length === 0}
                  className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#19372E] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingCategory
                      ? "Save Changes"
                      : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-[#777D76]">Category Details</p>
                <h3 className="mt-1 text-xl font-bold text-[#24483D]">
                  {selectedCategory.name}
                </h3>
              </div>

              <button
                onClick={() => setSelectedCategory(null)}
                className="text-2xl text-[#777D76]"
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex justify-between gap-4 border-b border-[#E5DFD3] pb-3 text-sm">
                <span className="text-[#777D76]">Category ID</span>
                <span className="font-medium">
                  {selectedCategory.category_id || selectedCategory._id}
                </span>
              </div>

              <div className="flex justify-between gap-4 border-b border-[#E5DFD3] pb-3 text-sm">
                <span className="text-[#777D76]">Assigned Vendor</span>
                <span className="text-right font-medium">
                  {selectedCategory.vendor_name ||
                    getVendorName(selectedCategory.vendor_id)}
                </span>
              </div>

              <div className="border-b border-[#E5DFD3] pb-3 text-sm">
                <p className="mb-2 text-[#777D76]">Description</p>
                <p className="font-medium">
                  {selectedCategory.description || "No description provided"}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedCategory(null);
                openEditForm(selectedCategory);
              }}
              className="mt-6 w-full rounded-lg bg-[#24483D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#19372E]"
            >
              Edit Category
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
