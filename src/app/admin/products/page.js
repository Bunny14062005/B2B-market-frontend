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
  price: "",
  quantity: "",
  category: "",
  vendor: "",
};

const getVendorId = (vendor) => {
  if (!vendor) return "";

  if (typeof vendor === "object") {
    return String(vendor.vendor_id || vendor._id || vendor.id || "");
  }

  return String(vendor);
};

export default function AdminProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [admin, setAdmin] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [selectedProduct, setSelectedProduct] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [productData, vendorData, categoryData] = await Promise.all([
        apiRequest("/api/products"),
        apiRequest("/api/vendors"),
        apiRequest("/api/categories"),
      ]);

      setProducts(productData.products || []);
      setVendors(vendorData.vendors || []);
      setCategories(categoryData.categories || []);
    } catch (err) {
      setError(err.message || "Unable to load products");
    } finally {
      setLoading(false);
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
      loadData();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router, loadData]);

  // Only show categories assigned to the selected vendor.
  const filteredCategories = useMemo(() => {
    if (!form.vendor) return [];

    return categories.filter(
      (category) => Number(category.vendor_id) === Number(form.vendor),
    );
  }, [categories, form.vendor]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return products;

    return products.filter((product) => {
      return (
        product.name?.toLowerCase().includes(term) ||
        product.category?.toLowerCase().includes(term) ||
        product.vendor?.companyName?.toLowerCase().includes(term) ||
        String(product._id).includes(term)
      );
    });
  }, [products, search]);

  const totalStock = products.reduce(
    (total, product) => total + Number(product.quantity || 0),
    0,
  );

  const openAddForm = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (product) => {
    const vendorId = getVendorId(product.vendor || product.vendor_id);

    setEditingProduct(product);

    setForm({
      name: product.name || "",
      price: String(product.price ?? ""),
      quantity: String(product.quantity ?? ""),
      category: product.category || "",
      vendor: vendorId,
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingProduct(null);
    setForm(emptyForm);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,

      // A category selected for one vendor must not
      // remain selected when a different vendor is chosen.
      ...(name === "vendor" ? { category: "" } : {}),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.category || !form.vendor) {
      setError("Please complete all product fields.");
      return;
    }

    // Validate the selected category against the selected vendor.
    const categoryBelongsToVendor = filteredCategories.some(
      (category) => category.name === form.category,
    );

    if (!categoryBelongsToVendor) {
      setError("Please select a category assigned to this vendor.");
      return;
    }

    if (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0) {
      setError("Price must be greater than zero.");
      return;
    }

    if (
      !Number.isSafeInteger(Number(form.quantity)) ||
      Number(form.quantity) < 0
    ) {
      setError("Quantity must be a non-negative whole number.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      price: Number(form.price),
      quantity: Number(form.quantity),
      category: form.category,
      vendor: Number(form.vendor),
    };

    try {
      setSaving(true);

      if (editingProduct) {
        await apiRequest(`/api/products/${editingProduct._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setSuccess("Product updated successfully.");
      } else {
        await apiRequest("/api/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("Product created successfully.");
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${product.name}"?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/api/products/${product._id}`, {
        method: "DELETE",
      });

      setSuccess("Product archived successfully.");
      setSelectedProduct(null);
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to archive product.");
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
              const active = item.href === "/admin/products";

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
              Products Management
            </h2>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#19372E]"
          >
            + Add Product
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

          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-6">
              <p className="text-sm text-[#777D76]">Available Products</p>
              <p className="mt-3 text-3xl font-bold text-[#24483D]">
                {products.length}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD3] bg-white p-6">
              <p className="text-sm text-[#777D76]">Total Stock Units</p>
              <p className="mt-3 text-3xl font-bold text-[#24483D]">
                {totalStock.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD3] bg-white p-6">
              <p className="text-sm text-[#777D76]">Categories Used</p>
              <p className="mt-3 text-3xl font-bold text-[#24483D]">
                {new Set(products.map((product) => product.category)).size}
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-white">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E5DFD3] p-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-bold text-[#24483D]">All Products</h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Manage your wholesale product catalogue
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products..."
                  className="w-full rounded-lg border border-[#E5DFD3] px-4 py-2.5 text-sm outline-none focus:border-[#24483D] sm:w-64"
                />

                <button
                  onClick={loadData}
                  className="rounded-lg border border-[#E5DFD3] px-4 py-2.5 text-sm font-medium text-[#24483D] hover:bg-[#F5F1E8]"
                >
                  Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm text-[#777D76]">
                Loading products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-semibold text-[#24483D]">
                  No products found
                </p>
                <p className="mt-2 text-sm text-[#777D76]">
                  Add a product or change your search.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-212.5 text-left text-sm">
                  <thead className="bg-[#F5F1E8] text-xs uppercase tracking-wide text-[#777D76]">
                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4">Vendor</th>
                      <th className="px-5 py-4">Price</th>
                      <th className="px-5 py-4">Stock</th>
                      <th className="px-5 py-4">Rating</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E5DFD3]">
                    {filteredProducts.map((product) => (
                      <tr key={product._id} className="hover:bg-[#FCFBF8]">
                        <td className="px-5 py-4">
                          <button
                            onClick={() => setSelectedProduct(product)}
                            className="text-left font-semibold text-[#24483D] hover:underline"
                          >
                            {product.name}
                          </button>
                          <p className="mt-1 text-xs text-[#777D76]">
                            ID: {product._id}
                          </p>
                        </td>

                        <td className="px-5 py-4">{product.category || "—"}</td>

                        <td className="px-5 py-4">
                          {product.vendor?.companyName || "—"}
                        </td>

                        <td className="px-5 py-4 font-semibold">
                          ₹{Number(product.price).toLocaleString("en-IN")}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={
                              Number(product.quantity) > 0
                                ? "text-green-700"
                                : "text-red-600"
                            }
                          >
                            {product.quantity}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-[#D6A65D]">★</span>{" "}
                          {Number(product.averageRating || 0).toFixed(1)}
                          <span className="text-xs text-[#777D76]">
                            {" "}
                            ({product.numReviews || 0})
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => openEditForm(product)}
                              className="font-medium text-[#24483D] hover:underline"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => handleArchive(product)}
                              className="font-medium text-red-600 hover:underline"
                            >
                              Archive
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-[#E5DFD3] px-5 py-4 text-xs text-[#777D76]">
              Showing {filteredProducts.length} of {products.length} available
              products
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
                  {editingProduct ? "Edit Product" : "Add Product"}
                </h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Enter the product information below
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
                  Product Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                  maxLength={150}
                  placeholder="Enter product name"
                  className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 outline-none focus:border-[#24483D]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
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
                    className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 outline-none focus:border-[#24483D]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Quantity
                  </label>
                  <input
                    name="quantity"
                    type="number"
                    min="0"
                    step="1"
                    value={form.quantity}
                    onChange={handleFormChange}
                    required
                    placeholder="Enter stock"
                    className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 outline-none focus:border-[#24483D]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Vendor</label>
                <select
                  name="vendor"
                  value={form.vendor}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 outline-none focus:border-[#24483D]"
                >
                  <option value="">Select vendor</option>
                  {vendors.map((vendor) => {
                    const vendorId = getVendorId(vendor);

                    return (
                      <option key={vendorId} value={vendorId}>
                        {vendor.company_name || vendor.companyName}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Category
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleFormChange}
                  required
                  disabled={!form.vendor || filteredCategories.length === 0}
                  className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 outline-none focus:border-[#24483D] disabled:cursor-not-allowed disabled:bg-gray-100"
                >
                  <option value="">
                    {!form.vendor
                      ? "Select a vendor first"
                      : filteredCategories.length === 0
                        ? "No categories assigned to this vendor"
                        : "Select category"}
                  </option>

                  {filteredCategories.map((category) => (
                    <option
                      key={category.category_id || category._id}
                      value={category.name}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>

                <p className="mt-1 text-xs text-[#777D76]">
                  Only categories assigned to the selected vendor are shown.
                </p>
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
                  disabled={saving}
                  className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#19372E] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-[#777D76]">Product Details</p>
                <h3 className="mt-1 text-xl font-bold text-[#24483D]">
                  {selectedProduct.name}
                </h3>
              </div>

              <button
                onClick={() => setSelectedProduct(null)}
                className="text-2xl text-[#777D76]"
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {[
                ["Product ID", selectedProduct._id],
                ["Category", selectedProduct.category],
                ["Vendor", selectedProduct.vendor?.companyName],
                ["Vendor Contact", selectedProduct.vendor?.contactName],
                ["Vendor Email", selectedProduct.vendor?.email],
                ["Vendor Phone", selectedProduct.vendor?.phone],
                [
                  "Price",
                  `₹${Number(selectedProduct.price).toLocaleString("en-IN")}`,
                ],
                ["Available Stock", selectedProduct.quantity],
                [
                  "Average Rating",
                  Number(selectedProduct.averageRating || 0).toFixed(1),
                ],
                ["Number of Reviews", selectedProduct.numReviews || 0],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-4 border-b border-[#E5DFD3] pb-3 text-sm"
                >
                  <span className="text-[#777D76]">{label}</span>
                  <span className="text-right font-medium text-[#343A36]">
                    {value ?? "—"}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setSelectedProduct(null);
                openEditForm(selectedProduct);
              }}
              className="mt-6 w-full rounded-lg bg-[#24483D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#19372E]"
            >
              Edit Product
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
