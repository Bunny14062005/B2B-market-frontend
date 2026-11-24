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

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const StarRating = ({ rating }) => (
  <span className="whitespace-nowrap text-amber-500">
    {"★".repeat(Number(rating) || 0)}
    <span className="text-gray-300">
      {"★".repeat(5 - (Number(rating) || 0))}
    </span>
    <span className="ml-2 text-xs text-[#777D76]">{rating}/5</span>
  </span>
);

export default function AdminReviewsPage() {
  const router = useRouter();

  const [admin, setAdmin] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("All");
  const [selectedReview, setSelectedReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      setError("");
      const data = await apiRequest("/api/reviews");
      setReviews(data.reviews || []);
    } catch (err) {
      setError(err.message || "Unable to load reviews");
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
      const parsedUser = JSON.parse(userData);

      if (parsedUser.role !== "admin") {
        router.replace("/login");
        return;
      }

      setAdmin(parsedUser);
      loadReviews();
    } catch {
      router.replace("/login");
    }
  }, [router, loadReviews]);

  const filteredReviews = useMemo(() => {
    const term = search.trim().toLowerCase();

    return reviews.filter((review) => {
      const matchesRating =
        ratingFilter === "All" ||
        Number(review.rating) === Number(ratingFilter);

      const matchesSearch =
        !term ||
        String(review.product?.name || "")
          .toLowerCase()
          .includes(term) ||
        String(review.user?.name || "")
          .toLowerCase()
          .includes(term) ||
        String(review.user?.role || "")
          .toLowerCase()
          .includes(term) ||
        String(review.comment || "")
          .toLowerCase()
          .includes(term);

      return matchesRating && matchesSearch;
    });
  }, [reviews, search, ratingFilter]);

  const stats = useMemo(() => {
    const total = reviews.length;

    const average =
      total > 0
        ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
          total
        : 0;

    return {
      total,
      average: average.toFixed(1),
      fiveStars: reviews.filter((review) => Number(review.rating) === 5).length,
      fourStars: reviews.filter((review) => Number(review.rating) === 4).length,
      threeStars: reviews.filter((review) => Number(review.rating) === 3)
        .length,
      twoStars: reviews.filter((review) => Number(review.rating) === 2).length,
      oneStar: reviews.filter((review) => Number(review.rating) === 1).length,
    };
  }, [reviews]);

  const deleteReview = async (reviewId) => {
    if (!window.confirm("Are you sure you want to delete this review?")) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const data = await apiRequest(`/api/reviews/${reviewId}`, {
        method: "DELETE",
      });

      setSuccess(data.message || "Review deleted successfully");
      setSelectedReview(null);
      await loadReviews();
    } catch (err) {
      setError(err.message || "Unable to delete review");
    } finally {
      setActionLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.push("/login");
  };

  if (!admin) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[#777D76]">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1E8]">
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
              const active = item.href === "/admin/reviews";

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
            onClick={logout}
            className="mt-4 w-full rounded-lg border border-white/20 px-4 py-2.5 text-sm text-white transition hover:bg-white/10"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="md:ml-64">
        <header className="border-b border-[#E5DFD3] bg-white px-5 py-6 md:px-9">
          <p className="text-sm text-[#777D76]">Admin / Reviews</p>
          <h2 className="mt-2 text-2xl font-bold text-[#343A36]">
            Reviews Management
          </h2>
          <p className="mt-1 text-sm text-[#777D76]">
            Monitor product ratings and customer feedback.
          </p>
        </header>

        <div className="space-y-6 p-5 md:p-9">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total Reviews", value: stats.total },
              { label: "Average Rating", value: `${stats.average} / 5` },
              { label: "Five-Star Reviews", value: stats.fiveStars },
              { label: "One-Star Reviews", value: stats.oneStar },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[#E5DFD3] bg-white p-5"
              >
                <p className="text-sm text-[#777D76]">{stat.label}</p>
                <p className="mt-3 text-3xl font-bold text-[#24483D]">
                  {stat.value}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-xl border border-[#E5DFD3] bg-white p-5">
            <h3 className="font-semibold text-[#343A36]">
              Rating Distribution
            </h3>

            <div className="mt-4 space-y-3">
              {[
                { label: "5 Stars", value: stats.fiveStars },
                { label: "4 Stars", value: stats.fourStars },
                { label: "3 Stars", value: stats.threeStars },
                { label: "2 Stars", value: stats.twoStars },
                { label: "1 Star", value: stats.oneStar },
              ].map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-[65px_1fr_35px] items-center gap-3 text-sm"
                >
                  <span className="text-[#777D76]">{item.label}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F5F1E8]">
                    <div
                      className="h-full rounded-full bg-[#D6A65D]"
                      style={{
                        width: `${
                          stats.total > 0 ? (item.value / stats.total) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-right font-medium text-[#343A36]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-white">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E5DFD3] p-5 lg:flex-row lg:items-center">
              <div>
                <h3 className="font-semibold text-[#343A36]">All Reviews</h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  {filteredReviews.length} review(s) found
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  placeholder="Search product or reviewer..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-sm outline-none focus:border-[#24483D]"
                />

                <select
                  value={ratingFilter}
                  onChange={(e) => setRatingFilter(e.target.value)}
                  className="rounded-lg border border-[#E5DFD3] bg-white px-4 py-2 text-sm outline-none focus:border-[#24483D]"
                >
                  <option value="All">All Ratings</option>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={String(rating)}>
                      {rating} Stars
                    </option>
                  ))}
                </select>

                <button
                  onClick={loadReviews}
                  className="rounded-lg bg-[#24483D] px-4 py-2 text-sm font-medium text-white hover:bg-[#19372E]"
                >
                  Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-[#777D76]">
                Loading reviews...
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#777D76]">
                No reviews found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-212.5 text-left text-sm">
                  <thead className="bg-[#F5F1E8] text-xs uppercase text-[#777D76]">
                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Reviewer</th>
                      <th className="px-5 py-4">Role</th>
                      <th className="px-5 py-4">Rating</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E5DFD3]">
                    {filteredReviews.map((review) => (
                      <tr key={review._id} className="hover:bg-[#FAF8F3]">
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#343A36]">
                            {review.product?.name || "—"}
                          </p>
                          <p className="mt-1 text-xs text-[#777D76]">
                            {review.product?.category || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-medium text-[#343A36]">
                          {review.user?.name || "—"}
                        </td>
                        <td className="px-5 py-4 capitalize text-[#777D76]">
                          {review.user?.role || review.role || "—"}
                        </td>
                        <td className="px-5 py-4">
                          <StarRating rating={review.rating} />
                        </td>
                        <td className="px-5 py-4 text-[#777D76]">
                          {formatDate(review.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => setSelectedReview(review)}
                            className="font-medium text-[#24483D] hover:underline"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>

      {selectedReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5DFD3] p-5">
              <div>
                <h3 className="text-lg font-bold text-[#343A36]">
                  Review Details
                </h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Review #{selectedReview._id}
                </p>
              </div>

              <button
                onClick={() => setSelectedReview(null)}
                className="rounded-lg px-3 py-2 text-xl text-[#777D76] hover:bg-[#F5F1E8]"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-5">
              <section>
                <p className="text-xs text-[#777D76]">Product</p>
                <p className="mt-1 font-semibold text-[#343A36]">
                  {selectedReview.product?.name || "—"}
                </p>
                <p className="mt-1 text-sm text-[#777D76]">
                  Category: {selectedReview.product?.category || "—"}
                </p>
              </section>

              <section className="grid grid-cols-2 gap-4 rounded-lg bg-[#F5F1E8] p-4">
                <div>
                  <p className="text-xs text-[#777D76]">Reviewer</p>
                  <p className="mt-1 text-sm font-medium text-[#343A36]">
                    {selectedReview.user?.name || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#777D76]">Role</p>
                  <p className="mt-1 text-sm font-medium capitalize text-[#343A36]">
                    {selectedReview.user?.role || selectedReview.role || "—"}
                  </p>
                </div>
              </section>

              <section>
                <p className="text-xs text-[#777D76]">Rating</p>
                <div className="mt-2">
                  <StarRating rating={selectedReview.rating} />
                </div>
              </section>

              <section>
                <p className="text-xs text-[#777D76]">Comment</p>
                <p className="mt-2 min-h-20 whitespace-pre-wrap rounded-lg bg-[#F5F1E8] p-4 text-sm leading-6 text-[#343A36]">
                  {selectedReview.comment || "No comment provided."}
                </p>
              </section>

              <section>
                <p className="text-xs text-[#777D76]">Created At</p>
                <p className="mt-1 text-sm text-[#343A36]">
                  {formatDate(selectedReview.createdAt)}
                </p>
              </section>

              <div className="flex flex-col-reverse justify-between gap-3 border-t border-[#E5DFD3] pt-4 sm:flex-row">
                <button
                  onClick={() => setSelectedReview(null)}
                  className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-sm font-medium text-[#343A36] hover:bg-[#F5F1E8]"
                >
                  Close
                </button>

                <button
                  disabled={actionLoading}
                  onClick={() => deleteReview(selectedReview._id)}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {actionLoading ? "Deleting..." : "Delete Review"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
