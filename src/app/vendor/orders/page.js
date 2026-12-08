"use client";

import { useEffect, useState } from "react";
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

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatus = (order) => order.vendorFulfillments?.[0]?.status || "Pending";

const statusStyle = (status) => {
  switch (status) {
    case "Delivered":
      return "bg-green-50 text-green-700";
    case "Shipped":
      return "bg-blue-50 text-blue-700";
    case "Cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
};

export default function VendorOrdersPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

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
      loadOrders();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/api/orders/vendor/my-orders");
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Unable to load orders");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.clear();
    router.replace("/login");
  };

  const updateStatus = async (order) => {
    const currentStatus = getStatus(order);

    const nextStatus =
      currentStatus === "Pending"
        ? "Shipped"
        : currentStatus === "Shipped"
          ? "Delivered"
          : null;

    if (!nextStatus) return;

    const confirmed = window.confirm(
      `Change order #${order._id} from ${currentStatus} to ${nextStatus}?`,
    );

    if (!confirmed) return;

    try {
      setUpdatingId(order._id);
      setError("");
      setSuccess("");

      await apiRequest(`/api/orders/vendor/${order._id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });

      setSuccess(`Order #${order._id} updated to ${nextStatus}.`);

      await loadOrders();

      if (selectedOrder?._id === order._id) {
        setSelectedOrder(null);
      }
    } catch (err) {
      setError(err.message || "Unable to update order status");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const status = getStatus(order);

    const buyerName =
      order.buyer?.companyName || order.buyer?.contactName || "";

    const matchesSearch =
      String(order._id).includes(search.trim()) ||
      buyerName.toLowerCase().includes(search.toLowerCase().trim());

    const matchesStatus = statusFilter === "all" || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingCount = orders.filter(
    (order) => getStatus(order) === "Pending",
  ).length;

  const shippedCount = orders.filter(
    (order) => getStatus(order) === "Shipped",
  ).length;

  const deliveredCount = orders.filter(
    (order) => getStatus(order) === "Delivered",
  ).length;

  const getItemName = (item) =>
    item.product?.name || item.product_name || item.name || "Product";

  const getItemQuantity = (item) => item.quantity || 0;

  const getItemPrice = (item) => Number(item.price ?? item.product?.price ?? 0);

  const getVendorSubtotal = (order) =>
    (order.items || []).reduce(
      (total, item) => total + getItemPrice(item) * getItemQuantity(item),
      0,
    );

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
              const active = item.href === "/vendor/orders";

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
            <p className="text-sm text-[#777D76]">Vendor Portal / Orders</p>
            <h2 className="mt-2 text-3xl font-semibold text-[#24483D]">
              Order Management
            </h2>
            <p className="mt-2 text-sm text-[#777D76]">
              Manage orders containing your products.
            </p>
          </div>

          <button
            onClick={loadOrders}
            className="rounded-lg border border-[#E5DFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#24483D] hover:bg-[#F5F1E8]"
          >
            Refresh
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

        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Orders", value: orders.length },
            { label: "Pending", value: pendingCount },
            { label: "Shipped", value: shippedCount },
            { label: "Delivered", value: deliveredCount },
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

        <section className="rounded-xl border border-[#E5DFD3] bg-white p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-[#24483D]">My Orders</h3>
            <p className="mt-1 text-sm text-[#777D76]">
              Only orders containing your products are displayed.
            </p>
          </div>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by order ID or buyer..."
              className="min-w-0 flex-1 rounded-lg border border-[#E5DFD3] px-4 py-3 text-sm outline-none focus:border-[#24483D]"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-[#E5DFD3] bg-white px-4 py-3 text-sm outline-none focus:border-[#24483D]"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-[#777D76]">
              Loading orders...
            </p>
          ) : filteredOrders.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#777D76]">
              No orders found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-212.5 text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-[#777D76]">
                    <th className="px-3 py-3 font-medium">Order</th>
                    <th className="px-3 py-3 font-medium">Buyer</th>
                    <th className="px-3 py-3 font-medium">Date</th>
                    <th className="px-3 py-3 text-right font-medium">
                      My Items
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      My Subtotal
                    </th>
                    <th className="px-3 py-3 text-center font-medium">
                      Status
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => {
                    const status = getStatus(order);

                    return (
                      <tr
                        key={order._id}
                        className="border-b border-[#E5DFD3] last:border-0"
                      >
                        <td className="px-3 py-4 font-semibold text-[#24483D]">
                          #{order._id}
                        </td>

                        <td className="px-3 py-4">
                          {order.buyer?.companyName ||
                            order.buyer?.contactName ||
                            "Buyer"}
                        </td>

                        <td className="px-3 py-4 text-[#777D76]">
                          {formatDate(order.createdAt)}
                        </td>

                        <td className="px-3 py-4 text-right">
                          {(order.items || []).reduce(
                            (total, item) => total + getItemQuantity(item),
                            0,
                          )}
                        </td>

                        <td className="px-3 py-4 text-right font-medium">
                          {formatCurrency(getVendorSubtotal(order))}
                        </td>

                        <td className="px-3 py-4 text-center">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle(
                              status,
                            )}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-3 py-4 text-right">
                          <div className="flex justify-end gap-3">
                            <button
                              onClick={() => setSelectedOrder(order)}
                              className="text-sm font-medium text-[#24483D] hover:underline"
                            >
                              Details
                            </button>

                            {status === "Pending" || status === "Shipped" ? (
                              <button
                                onClick={() => updateStatus(order)}
                                disabled={updatingId === order._id}
                                className="text-sm font-medium text-[#24483D] hover:underline disabled:opacity-50"
                              >
                                {updatingId === order._id
                                  ? "Updating..."
                                  : status === "Pending"
                                    ? "Ship"
                                    : "Deliver"}
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (
            <p className="mt-4 text-xs text-[#777D76]">
              Showing {filteredOrders.length} of {orders.length} orders.
            </p>
          )}
        </section>

        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#777D76]">Order Details</p>
                  <h3 className="mt-1 text-xl font-semibold text-[#24483D]">
                    Order #{selectedOrder._id}
                  </h3>
                </div>

                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-sm text-[#777D76] hover:text-[#24483D]"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-4 rounded-lg bg-[#F5F1E8] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#777D76]">Buyer</p>
                  <p className="mt-1 text-sm font-medium">
                    {selectedOrder.buyer?.companyName ||
                      selectedOrder.buyer?.contactName ||
                      "Buyer"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#777D76]">Order Date</p>
                  <p className="mt-1 text-sm font-medium">
                    {formatDate(selectedOrder.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#777D76]">Fulfillment Status</p>
                  <p className="mt-1 text-sm font-medium">
                    {getStatus(selectedOrder)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#777D76]">Vendor Subtotal</p>
                  <p className="mt-1 text-sm font-medium">
                    {formatCurrency(getVendorSubtotal(selectedOrder))}
                  </p>
                </div>
              </div>

              <h4 className="mb-3 mt-6 font-semibold text-[#24483D]">
                Ordered Products
              </h4>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] text-[#777D76]">
                      <th className="py-3 font-medium">Product</th>
                      <th className="py-3 text-right font-medium">Price</th>
                      <th className="py-3 text-right font-medium">Quantity</th>
                      <th className="py-3 text-right font-medium">Subtotal</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(selectedOrder.items || []).map((item, index) => (
                      <tr
                        key={item._id || item.product?._id || index}
                        className="border-b border-[#E5DFD3] last:border-0"
                      >
                        <td className="py-3 font-medium">
                          {getItemName(item)}
                        </td>

                        <td className="py-3 text-right">
                          {formatCurrency(getItemPrice(item))}
                        </td>

                        <td className="py-3 text-right">
                          {getItemQuantity(item)}
                        </td>

                        <td className="py-3 text-right">
                          {formatCurrency(
                            getItemPrice(item) * getItemQuantity(item),
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 flex flex-wrap justify-between gap-3">
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg border border-[#E5DFD3] px-5 py-2.5 text-sm font-medium text-[#777D76] hover:bg-[#F5F1E8]"
                >
                  Close
                </button>

                {getStatus(selectedOrder) === "Pending" ||
                getStatus(selectedOrder) === "Shipped" ? (
                  <button
                    onClick={() => updateStatus(selectedOrder)}
                    disabled={updatingId === selectedOrder._id}
                    className="rounded-lg bg-[#24483D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#19382F] disabled:opacity-50"
                  >
                    {getStatus(selectedOrder) === "Pending"
                      ? "Mark as Shipped"
                      : "Mark as Delivered"}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
