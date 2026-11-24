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
  { label: "Reviews", icon: "☆", href: "/buyer/reviews", active: true },
  { label: "Company Profile", icon: "▣", href: "/buyer/company" },
];

export default function BuyerReviews() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [eligibleProducts, setEligibleProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReview, setEditingReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [ordersData, reviewsData] = await Promise.all([
        apiRequest("/api/orders"),
        apiRequest("/api/reviews"),
      ]);

      const orders = ordersData.orders || [];
      const allReviews = reviewsData.reviews || [];

      const myReviews = allReviews.filter(
        (review) =>
          String(review.user?._id || review.user?.id) === String(user.id),
      );

      setReviews(myReviews);

      const reviewedProductIds = new Set(
        myReviews.map((review) => String(review.product?._id)),
      );

      const productsMap = new Map();

      orders
        .filter((order) => order.status === "Delivered")
        .forEach((order) => {
          (order.items || []).forEach((item) => {
            const product = item.product;

            if (product?._id && !reviewedProductIds.has(String(product._id))) {
              productsMap.set(String(product._id), product);
            }
          });
        });

      setEligibleProducts(Array.from(productsMap.values()));
    } catch (err) {
      setError(err.message || "Unable to load reviews.");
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
      loadData();
    }
  }, [user, loadData]);

  const resetForm = () => {
    setSelectedProduct("");
    setRating(5);
    setComment("");
    setEditingReview(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!editingReview && !selectedProduct) {
      setError("Please select a product.");
      return;
    }

    if (!comment.trim()) {
      setError("Please enter your review comment.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingReview) {
        await apiRequest(`/api/reviews/${editingReview._id}`, {
          method: "PUT",
          body: JSON.stringify({
            rating,
            comment: comment.trim(),
          }),
        });

        setSuccess("Your review has been updated.");
      } else {
        await apiRequest("/api/reviews", {
          method: "POST",
          body: JSON.stringify({
            product: selectedProduct,
            rating,
            comment: comment.trim(),
          }),
        });

        setSuccess("Your review has been submitted.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save your review.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (review) => {
    setEditingReview(review);
    setRating(review.rating);
    setComment(review.comment || "");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (reviewId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review?",
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/api/reviews/${reviewId}`, {
        method: "DELETE",
      });

      setSuccess("Your review has been deleted.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to delete your review.");
    }
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted">Loading reviews...</p>
      </main>
    );
  }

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
          <div className="mb-4 px-3">
            <p className="text-sm font-semibold text-foreground">{user.name}</p>
            <p className="mt-1 text-xs text-muted">{user.email}</p>
          </div>

          <button
            onClick={handleLogout}
            className="w-full rounded-md border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
          >
            Logout
          </button>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="text-sm font-medium text-muted">Buyer Portal</p>
            <h2 className="mt-2 text-3xl font-bold text-foreground">
              My Reviews
            </h2>
            <p className="mt-2 text-sm text-muted">
              Share your experience and manage your product reviews.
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

          <div className="mb-8 grid gap-5 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">My Reviews</p>
              <p className="mt-3 text-3xl font-bold text-forest">
                {reviews.length}
              </p>
              <p className="mt-2 text-xs text-muted">
                Reviews you have submitted
              </p>
            </div>

            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">Products Available to Review</p>
              <p className="mt-3 text-3xl font-bold text-forest">
                {eligibleProducts.length}
              </p>
              <p className="mt-2 text-xs text-muted">
                Products from delivered orders
              </p>
            </div>
          </div>

          <div className="mb-8 rounded-lg border border-border bg-white p-6">
            <h3 className="text-lg font-bold text-foreground">
              {editingReview ? "Edit Your Review" : "Write a Review"}
            </h3>

            <p className="mt-2 text-sm text-muted">
              You can review products from your delivered orders.
            </p>

            {editingReview ? (
              <div className="mt-5 rounded-md bg-background p-4">
                <p className="text-sm font-semibold text-foreground">
                  {editingReview.product?.name || "Product"}
                </p>
              </div>
            ) : (
              <div className="mt-5">
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Select Product
                </label>

                <select
                  value={selectedProduct}
                  onChange={(event) => setSelectedProduct(event.target.value)}
                  className="w-full rounded-md border border-border bg-white px-4 py-3 text-sm outline-none focus:border-forest"
                >
                  <option value="">Choose a delivered product</option>
                  {eligibleProducts.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5">
              <label className="mb-3 block text-sm font-medium text-foreground">
                Your Rating
              </label>

              <div className="mb-5 flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    className={`text-3xl ${
                      value <= rating ? "text-ochre" : "text-gray-300"
                    }`}
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                  >
                    ★
                  </button>
                ))}
                <span className="self-center text-sm text-muted">
                  {rating}/5
                </span>
              </div>

              <label className="mb-2 block text-sm font-medium text-foreground">
                Review Comment
              </label>

              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Share your experience with this product..."
                className="w-full rounded-md border border-border bg-white px-4 py-3 text-sm outline-none focus:border-forest"
              />

              <p className="mt-1 text-right text-xs text-muted">
                {comment.length}/1000 characters
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={
                    saving || (!editingReview && eligibleProducts.length === 0)
                  }
                  className="rounded-md bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-[#19382F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingReview
                      ? "Update Review"
                      : "Submit Review"}
                </button>

                {editingReview && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-md border border-border px-5 py-3 text-sm font-semibold text-foreground hover:bg-background"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            {!editingReview && eligibleProducts.length === 0 && (
              <p className="mt-4 text-sm text-muted">
                No products are currently available to review. Products become
                eligible after their orders are marked Delivered.
              </p>
            )}
          </div>

          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">
                My Submitted Reviews
              </h3>

              <button
                onClick={loadData}
                className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-white"
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="rounded-lg border border-border bg-white p-8 text-center text-sm text-muted">
                Loading your reviews...
              </div>
            ) : reviews.length === 0 ? (
              <div className="rounded-lg border border-border bg-white p-8 text-center">
                <p className="font-semibold text-foreground">
                  You haven't submitted any reviews yet.
                </p>
                <p className="mt-2 text-sm text-muted">
                  Your reviews will appear here after you submit them.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div
                    key={review._id}
                    className="rounded-lg border border-border bg-white p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-foreground">
                          {review.product?.name || "Product"}
                        </h4>

                        <p className="mt-2 text-xl text-ochre">
                          {"★".repeat(review.rating)}
                          <span className="text-gray-300">
                            {"★".repeat(5 - review.rating)}
                          </span>
                        </p>
                      </div>

                      <span className="text-xs text-muted">
                        {review.createdAt
                          ? new Date(review.createdAt).toLocaleDateString()
                          : ""}
                      </span>
                    </div>

                    <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted">
                      {review.comment}
                    </p>

                    <div className="mt-5 flex gap-3 border-t border-border pt-4">
                      <button
                        onClick={() => handleEdit(review)}
                        className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-background"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(review._id)}
                        className="rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
