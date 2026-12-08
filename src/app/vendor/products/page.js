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

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const emptyForm = {
  name: "",
  price: "",
  quantity: "",
  category: "",
};

export default function VendorProductsPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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
      loadProducts();
      loadCategories();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/api/products/vendor/my-products");
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      setCategoriesLoading(true);
      setCategoryError("");

      const data = await apiRequest("/api/categories");

      const categoryList = data.categories || [];

      if (!Array.isArray(categoryList)) {
        throw new Error("Invalid category response from server.");
      }

      const categoryNames = categoryList
        .map((category) => category.name)
        .filter((name) => typeof name === "string" && name.trim());

      setCategories([...new Set(categoryNames)]);
    } catch (err) {
      setCategories([]);
      setCategoryError(err.message || "Unable to load categories.");
    } finally {
      setCategoriesLoading(false);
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
    setCategoryError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (product) => {
    const productCategory =
      typeof product.category === "object"
        ? product.category?.name || ""
        : product.category || "";

    setEditingId(product._id);

    setForm({
      name: product.name || "",
      price: String(product.price ?? ""),
      quantity: String(product.quantity ?? ""),
      category: productCategory,
    });

    setError("");
    setCategoryError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setCategoryError("");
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

      const vendorId =
        typeof user?.vendor === "object"
          ? user.vendor?.vendor_id || user.vendor?.id || user.vendor?._id
          : user?.vendor;

      const payload = {
        name: form.name.trim(),
        price: Number(form.price),
        quantity: Number(form.quantity),
        category: form.category,
        vendor: vendorId,
      };

      if (
        !payload.name ||
        !payload.category ||
        !categories.includes(payload.category) ||
        !Number.isFinite(payload.price) ||
        payload.price <= 0 ||
        !Number.isSafeInteger(payload.quantity) ||
        payload.quantity < 0 ||
        !payload.vendor
      ) {
        setError(
          "Please enter valid product details and select one of your assigned categories.",
        );
        return;
      }

      if (editingId) {
        await apiRequest(`/api/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setSuccess("Product updated successfully.");
      } else {
        await apiRequest("/api/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("Product added successfully.");
      }

      closeForm();
      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  const changeAvailability = async (product) => {
    const action = product.isAvailable ? "archive" : "restore";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${product.name}"?`,
    );

    if (!confirmed) return;

    try {
      setActionId(product._id);
      setError("");
      setSuccess("");

      if (product.isAvailable) {
        await apiRequest(`/api/products/${product._id}`, {
          method: "DELETE",
        });
      } else {
        await apiRequest(`/api/products/${product._id}/availability`, {
          method: "PATCH",
          body: JSON.stringify({ isAvailable: true }),
        });
      }

      setSuccess(
        product.isAvailable
          ? "Product archived successfully."
          : "Product restored successfully.",
      );

      await loadProducts();
    } catch (err) {
      setError(err.message || `Unable to ${action} product.`);
    } finally {
      setActionId(null);
    }
  };

  const filteredProducts = products.filter((product) => {
    const productCategory =
      typeof product.category === "object"
        ? product.category?.name
        : product.category;

    const matchesSearch = [product.name, productCategory].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(search.toLowerCase()),
    );

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "available" && product.isAvailable) ||
      (statusFilter === "archived" && !product.isAvailable);

    return matchesSearch && matchesStatus;
  });

  const availableCount = products.filter(
    (product) => product.isAvailable,
  ).length;

  const archivedCount = products.length - availableCount;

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
              const active = item.href === "/vendor/products";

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
            <p className="text-sm text-[#777D76]">Vendor Portal / Products</p>
            <h2 className="mt-2 text-3xl font-semibold text-[#24483D]">
              Product Management
            </h2>
            <p className="mt-2 text-sm text-[#777D76]">
              Manage your products, pricing and availability.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#19382F]"
          >
            + Add Product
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

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Total Products", value: products.length },
            { label: "Available", value: availableCount },
            { label: "Archived", value: archivedCount },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#E5DFD3] bg-white p-5"
            >
              <p className="text-sm text-[#777D76]">{stat.label}</p>
              <p className="mt-3 text-3xl font-semibold text-[#24483D]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {showForm && (
          <section className="mb-6 rounded-xl border border-[#E5DFD3] bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#24483D]">
                {editingId ? "Edit Product" : "Add New Product"}
              </h3>

              <button
                onClick={closeForm}
                className="text-sm text-[#777D76] hover:text-[#24483D]"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium">
                    Product Name
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    required
                    maxLength={150}
                    placeholder="Enter product name"
                    className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Price (₹)
                  </label>
                  <input
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={handleFormChange}
                    required
                    placeholder="Enter price"
                    className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Stock Quantity
                  </label>
                  <input
                    name="quantity"
                    type="number"
                    min="0"
                    step="1"
                    value={form.quantity}
                    onChange={handleFormChange}
                    required
                    placeholder="Enter quantity"
                    className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium">
                    Category
                  </label>

                  <select
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                    required
                    disabled={categoriesLoading || categories.length === 0}
                    className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm outline-none focus:border-[#24483D] disabled:cursor-not-allowed disabled:bg-gray-100"
                  >
                    <option value="">
                      {categoriesLoading
                        ? "Loading your categories..."
                        : categories.length === 0
                          ? "No categories assigned to your account"
                          : "Select a category"}
                    </option>

                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>

                  <p className="mt-2 text-xs text-[#777D76]">
                    Only categories assigned to your vendor account are shown.
                  </p>

                  {categoryError && (
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-red-600">
                      <span>{categoryError}</span>
                      <button
                        type="button"
                        onClick={loadCategories}
                        className="font-semibold underline"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={
                    saving || categoriesLoading || categories.length === 0
                  }
                  className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white hover:bg-[#19382F] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Product"}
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
            <h3 className="text-lg font-semibold text-[#24483D]">
              My Products
            </h3>

            <button
              onClick={loadProducts}
              className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-sm font-medium text-[#24483D] hover:bg-[#F5F1E8]"
            >
              Refresh
            </button>
          </div>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product or category..."
              className="min-w-0 flex-1 rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm outline-none focus:border-[#24483D]"
            >
              <option value="all">All Products</option>
              <option value="available">Available</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-[#777D76]">
              Loading products...
            </p>
          ) : filteredProducts.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#777D76]">
              No products found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-187.5 text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-[#777D76]">
                    <th className="px-3 py-3 font-medium">Product</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th>
                    <th className="px-3 py-3 text-right font-medium">Stock</th>
                    <th className="px-3 py-3 text-center font-medium">
                      Status
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map((product) => (
                    <tr
                      key={product._id}
                      className="border-b border-[#E5DFD3] last:border-0"
                    >
                      <td className="px-3 py-4 font-medium text-[#343A36]">
                        {product.name}
                      </td>

                      <td className="px-3 py-4 text-[#777D76]">
                        {typeof product.category === "object"
                          ? product.category?.name
                          : product.category}
                      </td>

                      <td className="px-3 py-4 text-right">
                        {formatCurrency(product.price)}
                      </td>

                      <td className="px-3 py-4 text-right">
                        {product.quantity}
                      </td>

                      <td className="px-3 py-4 text-center">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            product.isAvailable
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {product.isAvailable ? "Available" : "Archived"}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-right">
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={() => openEditForm(product)}
                            className="text-sm font-medium text-[#24483D] hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => changeAvailability(product)}
                            disabled={actionId === product._id}
                            className={`text-sm font-medium hover:underline disabled:opacity-50 ${
                              product.isAvailable
                                ? "text-red-600"
                                : "text-green-700"
                            }`}
                          >
                            {actionId === product._id
                              ? "Please wait..."
                              : product.isAvailable
                                ? "Archive"
                                : "Restore"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (
            <p className="mt-4 text-xs text-[#777D76]">
              Showing {filteredProducts.length} of {products.length} products.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
