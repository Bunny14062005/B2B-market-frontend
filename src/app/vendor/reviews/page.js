"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", href: "/vendor/dashboard", icon: "◫" },
  { label: "Company Profile", href: "/vendor/company", icon: "▤" },
  { label: "Products", href: "/vendor/products", icon: "□" },
  { label: "Orders", href: "/vendor/orders", icon: "▣" },
  { label: "Reviews", href: "/vendor/reviews", icon: "☆" },
];

const emptyForm = {
  product: "",
  rating: "5",
  comment: "",
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getReviewerName = (review) => review.user?.name || "Unknown user";

const getProductName = (review) => review.product?.name || "Unknown product";

export default function VendorReviewsPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [view, setView] = useState("received");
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
      loadData();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [reviewData, productData, ownProductData] = await Promise.all([
        apiRequest("/api/reviews"),
        apiRequest("/api/products"),
        apiRequest("/api/products/vendor/my-products"),
      ]);

      const allReviews = reviewData.reviews || [];
      const allProducts = productData.products || [];
      const ownProducts = ownProductData.products || [];

      setReviews(allReviews);
      setProducts(allProducts);

      setOwnProductIds(ownProducts.map((product) => Number(product._id)));
    } catch (err) {
      setError(err.message || "Unable to load reviews");
    } finally {
      setLoading(false);
    }
  };

  const [ownProductIds, setOwnProductIds] = useState([]);

  const logout = () => {
    sessionStorage.clear();
    router.replace("/login");
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      product: products.length ? String(products[0]._id) : "",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (review) => {
    setEditingId(review._id);
    setForm({
      product: String(review.product?._id || ""),
      rating: String(review.rating || 5),
      comment: review.comment || "",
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
        rating: Number(form.rating),
        comment: form.comment.trim(),
      };

      if (
        !Number.isInteger(payload.rating) ||
        payload.rating < 1 ||
        payload.rating > 5 ||
        payload.comment.length > 1000
      ) {
        setError("Please enter a valid rating and comment.");
        return;
      }

      if (editingId) {
        await apiRequest(`/api/reviews/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setSuccess("Review updated successfully.");
      } else {
        if (!form.product) {
          setError("Please select a product.");
          return;
        }

        await apiRequest("/api/reviews", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            product: Number(form.product),
          }),
        });

        setSuccess("Review submitted successfully.");
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save review");
    } finally {
      setSaving(false);
    }
  };

  const deleteReview = async (review) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete your review for "${getProductName(review)}"?`,
    );

    if (!confirmed) return;

    try {
      setActionId(review._id);
      setError("");
      setSuccess("");

      await apiRequest(`/api/reviews/${review._id}`, {
        method: "DELETE",
      });

      setSuccess("Review deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to delete review");
    } finally {
      setActionId(null);
    }
  };

  const ownReviews = useMemo(() => {
    return reviews.filter(
      (review) => Number(review.user?._id) === Number(user?.id),
    );
  }, [reviews, user]);

  const receivedReviews = useMemo(() => {
    return reviews.filter((review) =>
      ownProductIds.includes(Number(review.product?._id)),
    );
  }, [reviews, ownProductIds]);

  const displayedReviews = view === "received" ? receivedReviews : ownReviews;

  const filteredReviews = displayedReviews.filter((review) => {
    const searchText = [
      getProductName(review),
      getReviewerName(review),
      review.comment,
      review.role,
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesRating =
      ratingFilter === "all" || Number(review.rating) === Number(ratingFilter);

    return matchesSearch && matchesRating;
  });

  const averageRating = receivedReviews.length
    ? (
        receivedReviews.reduce(
          (total, review) => total + Number(review.rating || 0),
          0,
        ) / receivedReviews.length
      ).toFixed(1)
    : "0.0";

  const ratingCounts = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: receivedReviews.filter((review) => Number(review.rating) === rating)
      .length,
  }));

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
              const active = item.href === "/vendor/reviews";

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
            <p className="text-sm text-[#777D76]">Vendor Portal / Reviews</p>
            <h2 className="mt-2 text-3xl font-semibold text-[#24483D]">
              Reviews & Ratings
            </h2>
            <p className="mt-2 text-sm text-[#777D76]">
              Monitor product feedback and manage your reviews.
            </p>
          </div>

          <button
            onClick={openAddForm}
            disabled={products.length === 0}
            className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#19382F] disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Write a Review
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

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Reviews Received",
              value: receivedReviews.length,
            },
            {
              label: "Average Rating",
              value: `${averageRating} / 5`,
            },
            {
              label: "Reviews Written",
              value: ownReviews.length,
            },
            {
              label: "Five-Star Reviews",
              value: ratingCounts.find((item) => item.rating === 5)?.count || 0,
            },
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

        <section className="mb-6 rounded-xl border border-[#E5DFD3] bg-white p-6">
          <h3 className="mb-5 text-lg font-semibold text-[#24483D]">
            Rating Distribution
          </h3>

          <div className="space-y-3">
            {ratingCounts.map((item) => {
              const percentage = receivedReviews.length
                ? (item.count / receivedReviews.length) * 100
                : 0;

              return (
                <div
                  key={item.rating}
                  className="flex items-center gap-3 text-sm"
                >
                  <span className="w-12 text-[#777D76]">{item.rating} ★</span>

                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F5F1E8]">
                    <div
                      className="h-full rounded-full bg-[#D6A65D]"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <span className="w-8 text-right text-[#777D76]">
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {showForm && (
          <section className="mb-6 rounded-xl border border-[#E5DFD3] bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#24483D]">
                {editingId ? "Edit Your Review" : "Write a Product Review"}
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
                {!editingId && (
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-medium">
                      Select Product
                    </label>

                    <select
                      name="product"
                      value={form.product}
                      onChange={handleFormChange}
                      required
                      className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                    >
                      <option value="">Choose a product</option>
                      {products.map((product) => (
                        <option key={product._id} value={product._id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {editingId && (
                  <div className="sm:col-span-2">
                    <p className="text-sm text-[#777D76]">
                      Product:{" "}
                      <span className="font-medium text-[#343A36]">
                        {getProductName(
                          reviews.find((review) => review._id === editingId) ||
                            {},
                        )}
                      </span>
                    </p>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Rating
                  </label>

                  <select
                    name="rating"
                    value={form.rating}
                    onChange={handleFormChange}
                    required
                    className="w-full rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                  >
                    <option value="5">5 - Excellent</option>
                    <option value="4">4 - Very Good</option>
                    <option value="3">3 - Good</option>
                    <option value="2">2 - Fair</option>
                    <option value="1">1 - Poor</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Comment
                  </label>

                  <input
                    name="comment"
                    value={form.comment}
                    onChange={handleFormChange}
                    maxLength={1000}
                    placeholder="Write your feedback"
                    className="w-full rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#24483D] px-5 py-3 text-sm font-medium text-white hover:bg-[#19382F] disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Submit Review"}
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
              Review Records
            </h3>

            <button
              onClick={loadData}
              className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-sm font-medium text-[#24483D] hover:bg-[#F5F1E8]"
            >
              Refresh
            </button>
          </div>

          <div className="mb-5 flex flex-wrap gap-2">
            <button
              onClick={() => setView("received")}
              className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                view === "received"
                  ? "bg-[#24483D] text-white"
                  : "border border-[#E5DFD3] text-[#777D76] hover:bg-[#F5F1E8]"
              }`}
            >
              Reviews Received ({receivedReviews.length})
            </button>

            <button
              onClick={() => setView("written")}
              className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                view === "written"
                  ? "bg-[#24483D] text-white"
                  : "border border-[#E5DFD3] text-[#777D76] hover:bg-[#F5F1E8]"
              }`}
            >
              My Reviews ({ownReviews.length})
            </button>
          </div>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product, reviewer or comment..."
              className="min-w-0 flex-1 rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
            />

            <select
              value={ratingFilter}
              onChange={(event) => setRatingFilter(event.target.value)}
              className="rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm outline-none focus:border-[#24483D]"
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-[#777D76]">
              Loading reviews...
            </p>
          ) : filteredReviews.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#777D76]">
              No reviews found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-[#777D76]">
                    <th className="px-3 py-3 font-medium">Product</th>
                    <th className="px-3 py-3 font-medium">
                      {view === "received" ? "Reviewer" : "Review"}
                    </th>
                    <th className="px-3 py-3 text-center font-medium">
                      Rating
                    </th>
                    <th className="px-3 py-3 font-medium">Comment</th>
                    <th className="px-3 py-3 font-medium">Date</th>
                    {view === "written" && (
                      <th className="px-3 py-3 text-right font-medium">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {filteredReviews.map((review) => (
                    <tr
                      key={review._id}
                      className="border-b border-[#E5DFD3] last:border-0"
                    >
                      <td className="px-3 py-4 font-medium text-[#343A36]">
                        {getProductName(review)}
                      </td>

                      <td className="px-3 py-4 text-[#777D76]">
                        {view === "received" ? (
                          <div>
                            <p className="font-medium text-[#343A36]">
                              {getReviewerName(review)}
                            </p>
                            <p className="mt-1 text-xs capitalize">
                              {review.user?.role || review.role || "User"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[#777D76]">Your review</span>
                        )}
                      </td>

                      <td className="px-3 py-4 text-center">
                        <span className="font-semibold text-[#B7832F]">
                          {"★".repeat(Number(review.rating || 0))}
                        </span>
                        <span className="text-[#E5DFD3]">
                          {"★".repeat(5 - Number(review.rating || 0))}
                        </span>
                      </td>

                      <td className="max-w-xs px-3 py-4 text-[#777D76]">
                        <span className="line-clamp-2">
                          {review.comment || "No comment"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-[#777D76]">
                        {formatDate(review.createdAt)}
                      </td>

                      {view === "written" && (
                        <td className="px-3 py-4 text-right">
                          <div className="flex justify-end gap-3">
                            <button
                              onClick={() => openEditForm(review)}
                              className="font-medium text-[#24483D] hover:underline"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => deleteReview(review)}
                              disabled={actionId === review._id}
                              className="font-medium text-red-600 hover:underline disabled:opacity-50"
                            >
                              {actionId === review._id
                                ? "Please wait..."
                                : "Delete"}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (
            <p className="mt-4 text-xs text-[#777D76]">
              Showing {filteredReviews.length} of {displayedReviews.length}{" "}
              reviews.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
