"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", icon: "⌂", href: "/buyer/dashboard" },
  {
    label: "Browse Products",
    icon: "▦",
    href: "/buyer/products",
    active: true,
  },
  { label: "My Cart", icon: "🛒", href: "/buyer/cart" },
  { label: "My Orders", icon: "▤", href: "/buyer/orders" },
  { label: "Reviews", icon: "☆", href: "/buyer/reviews" },
];

const getCategoryName = (product) => {
  if (typeof product.category === "string") {
    return product.category.trim();
  }

  return (
    product.category?.name ||
    product.category?.categoryName ||
    ""
  ).trim();
};

export default function BuyerProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchProducts = useCallback(async () => {
    try {
      setError("");

      const data = await apiRequest("/api/products");

      if (!data.success) {
        throw new Error(data.message || "Unable to load products");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const user = sessionStorage.getItem("user");

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(user);

      if (parsedUser.role !== "buyer") {
        router.replace("/login");
        return;
      }
    } catch {
      router.replace("/login");
      return;
    }

    fetchProducts();
  }, [router, fetchProducts]);

  const categories = useMemo(() => {
    const categoryMap = new Map();

    products.forEach((product) => {
      const categoryName = getCategoryName(product);

      if (categoryName) {
        const key = categoryName.toLowerCase();

        if (!categoryMap.has(key)) {
          categoryMap.set(key, categoryName);
        }
      }
    });

    return Array.from(categoryMap.values()).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "All Categories") {
      return products;
    }

    return products.filter(
      (product) =>
        getCategoryName(product).toLowerCase() ===
        selectedCategory.toLowerCase(),
    );
  }, [products, selectedCategory]);

  const handleAddToCart = async (productId) => {
    setError("");
    setSuccess("");
    setAddingId(productId);

    try {
      const data = await apiRequest("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({
          productId,
          quantity: 1,
        }),
      });

      setSuccess(data.message || "Product added to cart successfully");
    } catch (err) {
      setError(err.message || "Failed to add product to cart");
    } finally {
      setAddingId(null);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-sand md:flex">
      <aside className="flex w-full flex-col border-b border-border bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="border-b border-border px-6 py-6">
          <h1 className="text-2xl font-bold text-forest">
            b2b<span className="text-ochre">.</span>market
          </h1>
          <p className="mt-1 text-xs text-muted">Buyer Portal</p>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navigation.map((item) => (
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
          ))}
        </nav>

        <div className="border-t border-border p-4">
          <button
            onClick={handleLogout}
            className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-muted">
              Buyer Portal / Browse Products
            </p>

            <h1 className="text-3xl font-bold text-graphite">
              Browse Products
            </h1>

            <p className="mt-2 text-sm text-muted">
              Explore products from different vendors and browse by category.
            </p>
          </div>

          {error && (
            <p className="mb-5 rounded-md bg-red-50 p-4 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-md bg-green-50 p-4">
              <p className="text-sm text-green-700">{success}</p>

              <Link
                href="/buyer/cart"
                className="rounded-md bg-forest px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#19382F]"
              >
                View Cart
              </Link>
            </div>
          )}

          {loading && (
            <p className="py-10 text-center text-sm text-muted">
              Loading products...
            </p>
          )}

          {!loading && !error && products.length === 0 && (
            <div className="rounded-lg border border-border bg-white p-10 text-center">
              <p className="text-muted">No products are available right now.</p>
            </div>
          )}

          {!loading && products.length > 0 && (
            <>
              <section className="mb-8 rounded-lg border border-border bg-white p-5">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-graphite">
                    Browse by Category
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Select a category to view matching products from all
                    vendors.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All Categories")}
                    className={`rounded-md border px-4 py-2.5 text-sm font-medium transition ${
                      selectedCategory === "All Categories"
                        ? "border-forest bg-forest text-white"
                        : "border-border bg-white text-muted hover:border-forest hover:text-forest"
                    }`}
                  >
                    All Categories
                  </button>

                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`rounded-md border px-4 py-2.5 text-sm font-medium transition ${
                        selectedCategory === category
                          ? "border-forest bg-forest text-white"
                          : "border-border bg-white text-muted hover:border-forest hover:text-forest"
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </section>

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-graphite">
                    {selectedCategory === "All Categories"
                      ? "All Products"
                      : selectedCategory}
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    {filteredProducts.length}{" "}
                    {filteredProducts.length === 1 ? "product" : "products"}{" "}
                    found
                  </p>
                </div>

                {selectedCategory !== "All Categories" && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All Categories")}
                    className="text-sm font-medium text-forest hover:underline"
                  >
                    Clear category filter
                  </button>
                )}
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-lg border border-border bg-white p-10 text-center">
                  <p className="font-medium text-graphite">
                    No products found in this category.
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    Try selecting another category.
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <article
                      key={product._id}
                      className="rounded-lg border border-border bg-white p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-muted">
                            {getCategoryName(product) || "Uncategorized"}
                          </p>

                          <h2 className="mt-2 text-lg font-bold text-foreground">
                            {product.name}
                          </h2>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            product.isAvailable
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {product.isAvailable ? "Available" : "Unavailable"}
                        </span>
                      </div>

                      <p className="mt-5 text-2xl font-bold text-forest">
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </p>

                      <div className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
                        <div className="flex justify-between gap-3">
                          <span className="text-muted">Stock</span>
                          <span className="font-medium">
                            {product.quantity} units
                          </span>
                        </div>

                        <div className="flex justify-between gap-3">
                          <span className="text-muted">Vendor</span>
                          <span className="text-right font-medium">
                            {product.vendor?.companyName || "Not available"}
                          </span>
                        </div>

                        <div className="flex justify-between gap-3">
                          <span className="text-muted">Rating</span>
                          <span className="font-medium">
                            {Number(product.averageRating || 0).toFixed(1)} / 5
                            ({product.numReviews || 0} reviews)
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddToCart(product._id)}
                        disabled={
                          !product.isAvailable ||
                          product.quantity <= 0 ||
                          addingId !== null
                        }
                        className="mt-6 w-full rounded-md bg-forest px-4 py-3 text-sm font-semibold text-white hover:bg-[#19382F] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {addingId === product._id ? "Adding..." : "Add to Cart"}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
