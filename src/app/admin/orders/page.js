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

const statuses = ["Pending", "Shipped", "Delivered", "Cancelled"];

const allowedNextStatuses = {
  Pending: ["Shipped"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const statusStyle = {
  Pending: "bg-amber-50 text-amber-700",
  Shipped: "bg-blue-50 text-blue-700",
  Delivered: "bg-green-50 text-green-700",
  Cancelled: "bg-red-50 text-red-700",
};

export default function AdminOrdersPage() {
  const router = useRouter();

  const [admin, setAdmin] = useState(null);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      setError("");
      const data = await apiRequest("/api/orders");
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Unable to load orders");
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
      loadOrders();
    } catch {
      router.replace("/login");
    }
  }, [router, loadOrders]);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    const isNumericSearch = /^\d+$/.test(term);

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      const orderId = String(order._id ?? "").toLowerCase();

      const matchesSearch = !term
        ? true
        : isNumericSearch
          ? orderId === term
          : (order.buyer?.companyName || "").toLowerCase().includes(term) ||
            (order.buyer?.contactName || "").toLowerCase().includes(term) ||
            (order.buyer?.email || "").toLowerCase().includes(term);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: orders.length,
      pending: orders.filter((order) => order.status === "Pending").length,
      shipped: orders.filter((order) => order.status === "Shipped").length,
      delivered: orders.filter((order) => order.status === "Delivered").length,
      cancelled: orders.filter((order) => order.status === "Cancelled").length,
      revenue: orders
        .filter((order) => order.status !== "Cancelled")
        .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0),
    }),
    [orders],
  );

  const updateStatus = async (orderId, status) => {
    if (!window.confirm(`Change order #${orderId} status to ${status}?`)) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const data = await apiRequest(`/api/orders/${orderId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });

      setSuccess(data.message || "Order status updated successfully");
      await loadOrders();

      if (selectedOrder?._id === orderId) {
        setSelectedOrder(data.order);
      }
    } catch (err) {
      setError(err.message || "Unable to update order status");
    } finally {
      setActionLoading(false);
    }
  };

  const cancelOrder = async (orderId) => {
    if (
      !window.confirm(
        `Are you sure you want to cancel order #${orderId}? Stock will be restored.`,
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const data = await apiRequest(`/api/orders/${orderId}/cancel`, {
        method: "PUT",
      });

      setSuccess(data.message || "Order cancelled successfully");
      await loadOrders();

      if (selectedOrder?._id === orderId) {
        setSelectedOrder(data.order);
      }
    } catch (err) {
      setError(err.message || "Unable to cancel order");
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
              const active = item.href === "/admin/orders";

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
          <p className="truncate text-sm font-semibold">{admin.name}</p>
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
          <p className="text-sm text-[#777D76]">Admin / Orders</p>
          <h2 className="mt-2 text-2xl font-bold text-[#343A36]">
            Orders Management
          </h2>
          <p className="mt-1 text-sm text-[#777D76]">
            Monitor orders and manage their fulfilment status.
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
              { label: "Total Orders", value: stats.total },
              { label: "Pending Orders", value: stats.pending },
              { label: "Shipped Orders", value: stats.shipped },
              { label: "Delivered Orders", value: stats.delivered },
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
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-semibold text-[#343A36]">Order Summary</h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Cancelled orders are excluded from this order value.
                </p>
              </div>
              <p className="text-2xl font-bold text-[#24483D]">
                {formatCurrency(stats.revenue)}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: "Cancelled", value: stats.cancelled },
                { label: "Shipped", value: stats.shipped },
                { label: "Delivered", value: stats.delivered },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg bg-[#F5F1E8] p-3">
                  <p className="text-xs text-[#777D76]">{stat.label}</p>
                  <p className="mt-1 text-lg font-semibold text-[#343A36]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E5DFD3] bg-white">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E5DFD3] p-5 lg:flex-row lg:items-center">
              <div>
                <h3 className="font-semibold text-[#343A36]">All Orders</h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  {filteredOrders.length} order(s) found
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  placeholder="Search order or buyer..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-sm outline-none focus:border-[#24483D]"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-[#E5DFD3] bg-white px-4 py-2 text-sm outline-none focus:border-[#24483D]"
                >
                  <option value="All">All Statuses</option>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <button
                  onClick={loadOrders}
                  className="rounded-lg bg-[#24483D] px-4 py-2 text-sm font-medium text-white hover:bg-[#19372E]"
                >
                  Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-[#777D76]">
                Loading orders...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#777D76]">
                No orders found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-212.5 text-left text-sm">
                  <thead className="bg-[#F5F1E8] text-xs uppercase text-[#777D76]">
                    <tr>
                      <th className="px-5 py-4">Order ID</th>
                      <th className="px-5 py-4">Buyer</th>
                      <th className="px-5 py-4">Items</th>
                      <th className="px-5 py-4">Total</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E5DFD3]">
                    {filteredOrders.map((order) => (
                      <tr key={order._id} className="hover:bg-[#FAF8F3]">
                        <td className="px-5 py-4 font-semibold text-[#24483D]">
                          #{order._id}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#343A36]">
                            {order.buyer?.companyName || "—"}
                          </p>
                          <p className="mt-1 text-xs text-[#777D76]">
                            {order.buyer?.contactName || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          {order.items?.length || 0}
                        </td>
                        <td className="px-5 py-4 font-medium">
                          {formatCurrency(order.totalAmount)}
                        </td>
                        <td className="px-5 py-4 text-[#777D76]">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              statusStyle[order.status] ||
                              "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => setSelectedOrder(order)}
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

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#E5DFD3] bg-white p-5">
              <div>
                <h3 className="text-lg font-bold text-[#343A36]">
                  Order #{selectedOrder._id}
                </h3>
                <p className="mt-1 text-sm text-[#777D76]">
                  Created {formatDate(selectedOrder.createdAt)}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg px-3 py-2 text-xl text-[#777D76] hover:bg-[#F5F1E8]"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 p-5">
              <section>
                <h4 className="mb-3 font-semibold text-[#343A36]">
                  Buyer Information
                </h4>
                <div className="grid gap-3 rounded-lg bg-[#F5F1E8] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-[#777D76]">Company</p>
                    <p className="mt-1 text-sm font-medium">
                      {selectedOrder.buyer?.companyName || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#777D76]">Contact Person</p>
                    <p className="mt-1 text-sm font-medium">
                      {selectedOrder.buyer?.contactName || "—"}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#777D76]">Email</p>
                    <p className="mt-1 text-sm font-medium">
                      {selectedOrder.buyer?.email || "—"}
                    </p>
                  </div>
                </div>
              </section>

              <section>
                <h4 className="mb-3 font-semibold text-[#343A36]">
                  Ordered Products
                </h4>
                <div className="overflow-x-auto rounded-lg border border-[#E5DFD3]">
                  <table className="w-full min-w-137.5 text-left text-sm">
                    <thead className="bg-[#F5F1E8] text-xs text-[#777D76]">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Quantity</th>
                        <th className="px-4 py-3">Unit Price</th>
                        <th className="px-4 py-3">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DFD3]">
                      {(selectedOrder.items || []).map((item) => (
                        <tr key={item._id}>
                          <td className="px-4 py-3 font-medium">
                            {item.product?.name || "—"}
                          </td>
                          <td className="px-4 py-3">
                            {item.product?.category || "—"}
                          </td>
                          <td className="px-4 py-3">{item.quantity}</td>
                          <td className="px-4 py-3">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {formatCurrency(
                              Number(item.unitPrice) * Number(item.quantity),
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="flex flex-col justify-between gap-3 rounded-lg bg-[#F5F1E8] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs text-[#777D76]">Order Total</p>
                  <p className="mt-1 text-xl font-bold text-[#24483D]">
                    {formatCurrency(selectedOrder.totalAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#777D76]">Current Status</p>
                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                      statusStyle[selectedOrder.status] ||
                      "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
              </div>

              {allowedNextStatuses[selectedOrder.status]?.length > 0 && (
                <section>
                  <h4 className="mb-3 font-semibold text-[#343A36]">
                    Update Order Status
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {allowedNextStatuses[selectedOrder.status].map((status) => (
                      <button
                        key={status}
                        disabled={actionLoading}
                        onClick={() => updateStatus(selectedOrder._id, status)}
                        className="rounded-lg bg-[#24483D] px-4 py-2 text-sm font-medium text-white hover:bg-[#19372E] disabled:opacity-50"
                      >
                        Mark as {status}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {["Pending"].includes(selectedOrder.status) && (
                <button
                  disabled={actionLoading}
                  onClick={() => cancelOrder(selectedOrder._id)}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Cancel Order
                </button>
              )}

              <p className="text-xs text-[#777D76]">
                Order cancellation is available only while the order is Pending.
                Shipped and Delivered orders cannot be cancelled.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
