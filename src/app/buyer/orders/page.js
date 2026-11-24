"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", icon: "⌂", href: "/buyer/dashboard" },
  { label: "Browse Products", icon: "▦", href: "/buyer/products" },
  { label: "My Cart", icon: "🛒", href: "/buyer/cart" },
  { label: "My Orders", icon: "▤", href: "/buyer/orders", active: true },
  { label: "Reviews", icon: "☆", href: "/buyer/reviews" },
  { label: "Company Profile", icon: "▣", href: "/buyer/company" },
];

export default function BuyerOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState([]);
  const [buyer, setBuyer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [orderDetails, setOrderDetails] = useState({});
  const [loadingDetails, setLoadingDetails] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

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

      setBuyer(parsedUser);
    } catch {
      router.replace("/login");
      return;
    }

    fetchOrders();
  }, [router]);

  async function fetchOrders() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/api/orders");
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }

  async function handleViewDetails(orderId) {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
      return;
    }

    setExpandedOrder(orderId);

    if (orderDetails[orderId]) {
      return;
    }

    try {
      setLoadingDetails(orderId);

      const data = await apiRequest(`/api/orders/${orderId}`);

      setOrderDetails((previous) => ({
        ...previous,
        [orderId]: data.order || data,
      }));
    } catch (err) {
      setError(err.message || "Failed to load order details");
      setExpandedOrder(null);
    } finally {
      setLoadingDetails(null);
    }
  }

  async function handleCancelOrder(orderId) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel order #${orderId}?`,
    );

    if (!confirmed) return;

    try {
      setCancellingId(orderId);
      setError("");
      setSuccess("");

      const data = await apiRequest(`/api/orders/${orderId}/cancel`, {
        method: "PUT",
      });

      setSuccess(data.message || `Order #${orderId} cancelled successfully.`);

      await fetchOrders();

      setOrderDetails((previous) => {
        const updated = { ...previous };

        delete updated[orderId];

        return updated;
      });
    } catch (err) {
      setError(err.message || "Failed to cancel order");
    } finally {
      setCancellingId(null);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.push("/login");
  }

  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function formatPrice(price) {
    return Number(price || 0).toLocaleString("en-IN");
  }

  function canCancel(status) {
    const normalizedStatus = String(status || "").toLowerCase();

    return !["shipped", "delivered", "cancelled"].includes(normalizedStatus);
  }

  function getStatusStyle(status) {
    const normalizedStatus = String(status || "").toLowerCase();

    if (normalizedStatus === "delivered") {
      return "bg-green-50 text-green-700";
    }

    if (normalizedStatus === "cancelled") {
      return "bg-red-50 text-red-700";
    }

    if (normalizedStatus === "shipped") {
      return "bg-blue-50 text-blue-700";
    }

    return "bg-sand text-graphite";
  }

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
          <button
            onClick={handleLogout}
            className="w-full rounded-md border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-muted">
              Buyer Portal / My Orders
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-graphite">My Orders</h1>

                <p className="mt-2 text-sm text-muted">
                  View and track your wholesale orders.
                </p>
              </div>

              <button
                onClick={fetchOrders}
                disabled={loading}
                className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-medium text-graphite hover:bg-sand disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "Refresh Orders"}
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {loading ? (
            <div className="rounded-xl border border-border bg-white p-10 text-center text-muted">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-border bg-white px-6 py-16 text-center">
              <div className="mb-4 text-5xl">📦</div>

              <h2 className="text-xl font-semibold text-graphite">
                No orders yet
              </h2>

              <p className="mt-2 text-sm text-muted">
                Your wholesale orders will appear here after checkout.
              </p>

              <Link
                href="/buyer/products"
                className="mt-6 inline-block rounded-lg bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest/90"
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const orderId = order._id || order.id;
                const isExpanded = expandedOrder === orderId;
                const details = orderDetails[orderId];

                return (
                  <div
                    key={orderId}
                    className="overflow-hidden rounded-xl border border-border bg-white"
                  >
                    <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <p className="text-xs text-muted">Order ID</p>
                        <p className="mt-2 font-semibold text-graphite">
                          #{orderId}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted">Order Date</p>
                        <p className="mt-2 font-medium text-graphite">
                          {formatDate(order.createdAt || order.created_at)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted">Total Amount</p>
                        <p className="mt-2 font-semibold text-forest">
                          ₹
                          {formatPrice(order.totalAmount || order.total_amount)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted">Order Status</p>
                        <span
                          className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(order.status)}`}
                        >
                          {order.status || "Pending"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-sand/40 px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handleViewDetails(orderId)}
                        className="text-sm font-semibold text-forest hover:underline"
                      >
                        {isExpanded ? "Hide Details" : "View Details"}
                      </button>

                      {canCancel(order.status) && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(orderId)}
                          disabled={cancellingId === orderId}
                          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          {cancellingId === orderId
                            ? "Cancelling..."
                            : "Cancel Order"}
                        </button>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border p-5">
                        {loadingDetails === orderId ? (
                          <p className="py-5 text-center text-sm text-muted">
                            Loading order details...
                          </p>
                        ) : details ? (
                          <>
                            <h3 className="mb-4 font-semibold text-graphite">
                              Order Items
                            </h3>

                            {details.items?.length > 0 ? (
                              <div className="space-y-3">
                                {details.items.map((item, index) => {
                                  const product =
                                    item.product &&
                                    typeof item.product === "object"
                                      ? item.product
                                      : null;

                                  const productName =
                                    product?.name ||
                                    item.productName ||
                                    item.product_name ||
                                    `Product ${index + 1}`;

                                  const quantity = Number(item.quantity || 0);
                                  const unitPrice = Number(
                                    item.unitPrice ??
                                      item.unit_price ??
                                      product?.price ??
                                      0,
                                  );

                                  return (
                                    <div
                                      key={item._id || item.id || index}
                                      className="flex flex-wrap justify-between gap-3 border-b border-border pb-3 text-sm last:border-0"
                                    >
                                      <div>
                                        <p className="font-medium text-graphite">
                                          {productName}
                                        </p>

                                        <p className="mt-1 text-xs text-muted">
                                          {quantity} units × ₹
                                          {formatPrice(unitPrice)}
                                        </p>
                                      </div>

                                      <p className="font-semibold text-graphite">
                                        ₹
                                        {formatPrice(
                                          item.subtotal ??
                                            item.total ??
                                            quantity * unitPrice,
                                        )}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-sm text-muted">
                                No item details are available for this order.
                              </p>
                            )}

                            <div className="mt-5 flex justify-between border-t border-border pt-4">
                              <span className="font-semibold text-graphite">
                                Order Total
                              </span>

                              <span className="font-bold text-forest">
                                ₹
                                {formatPrice(
                                  details.totalAmount ??
                                    details.total_amount ??
                                    order.totalAmount ??
                                    order.total_amount,
                                )}
                              </span>
                            </div>
                          </>
                        ) : (
                          <p className="text-sm text-muted">
                            Order details are not available.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
