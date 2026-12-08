"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

const emptyForm = {
  name: "",
  description: "",
};

const getCategoryId = (category) =>
  category.category_id ?? category.id ?? category._id;

export default function VendorCategoriesPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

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
      loadCategories();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/api/categories");

      if (!Array.isArray(data.categories)) {
        throw new Error("Invalid category response from server.");
      }

      setCategories(data.categories);
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.clear();
    router.replace("/login");
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (category) => {
    setEditingId(getCategoryId(category));

    setForm({
      name: category.name || "",
      description: category.description || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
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

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
      };

      if (!payload.name) {
        setError("Category name is required.");
        return;
      }

      if (editingId) {
        await apiRequest(`/api/categories/${editingId}`, {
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

  const deleteCategory = async (category) => {
    const categoryId = getCategoryId(category);

    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(categoryId);
      setError("");
      setSuccess("");

      await apiRequest(`/api/categories/${categoryId}`, {
        method: "DELETE",
      });

      setSuccess("Category deleted successfully.");
      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to delete category.");
    } finally {
      setDeletingId(null);
    }
  };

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
              const active = item.href === "/vendor/categories";

              return (
                <Link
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
                </Link>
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
            <p className="text-sm text-[#777D76]">Vendor Portal / Categories</p>

            <h2 className="mt-2 text-3xl font-semibold text-[#24483D]">
              Category Management
            </h2>

            <p className="mt-2 text-sm text-[#777D76]">
              Create and manage the categories for your own products.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#19382F]"
          >
            + Add Category
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {success}
          </div>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E5DFD3] bg-white p-5">
            <p className="text-sm text-[#777D76]">My Categories</p>
            <p className="mt-3 text-3xl font-semibold text-[#24483D]">
              {categories.length}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5DFD3] bg-white p-5">
            <p className="text-sm text-[#777D76]">Category Ownership</p>
            <p className="mt-3 text-lg font-semibold text-[#24483D]">
              Your Vendor Account
            </p>
          </div>
        </div>

        {showForm && (
          <section className="mb-6 rounded-xl border border-[#E5DFD3] bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#24483D]">
                {editingId ? "Edit Category" : "Create New Category"}
              </h3>

              <button
                onClick={closeForm}
                className="text-sm text-[#777D76] hover:text-[#24483D]"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-5">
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
                    placeholder="e.g. Electronics"
                    className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                  />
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
                    placeholder="Describe the products in this category..."
                    className="w-full resize-y rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                  />
                </div>

                <p className="text-xs text-[#777D76]">
                  This category will automatically belong to your vendor
                  account. Other vendors cannot manage it.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white hover:bg-[#19382F] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Category"}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-[#E5DFD3] px-5 py-3 text-sm font-medium text-[#777D76] hover:bg-[#F5F1E8]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-[#E5DFD3] bg-white p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-[#24483D]">
                My Categories
              </h3>
              <p className="mt-1 text-sm text-[#777D76]">
                Manage the categories available for your products.
              </p>
            </div>

            <button
              onClick={loadCategories}
              disabled={loading}
              className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-sm font-medium text-[#24483D] hover:bg-[#F5F1E8] disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-[#777D76]">
              Loading categories...
            </p>
          ) : categories.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#777D76]">
                You haven't created any categories yet.
              </p>

              <button
                onClick={openAddForm}
                className="mt-4 text-sm font-semibold text-[#24483D] hover:underline"
              >
                Create your first category
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-150 text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-[#777D76]">
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 font-medium">Description</th>
                    <th className="px-3 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {categories.map((category) => (
                    <tr
                      key={getCategoryId(category)}
                      className="border-b border-[#E5DFD3] last:border-0"
                    >
                      <td className="px-3 py-4 font-medium text-[#343A36]">
                        {category.name}
                      </td>

                      <td className="max-w-md px-3 py-4 text-[#777D76]">
                        {category.description || "No description"}
                      </td>

                      <td className="px-3 py-4 text-right">
                        <div className="flex justify-end gap-4">
                          <button
                            onClick={() => openEditForm(category)}
                            className="font-medium text-[#24483D] hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => deleteCategory(category)}
                            disabled={deletingId === getCategoryId(category)}
                            className="font-medium text-red-600 hover:underline disabled:opacity-50"
                          >
                            {deletingId === getCategoryId(category)
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && categories.length > 0 && (
            <p className="mt-4 text-xs text-[#777D76]">
              Showing {categories.length} categories.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
