"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", href: "/vendor/dashboard", icon: "◫" },
  { label: "Company Profile", href: "/vendor/company", icon: "▤" },
  { label: "Products", href: "/vendor/products", icon: "□" },
  { label: "Orders", href: "/vendor/orders", icon: "▣" },
  { label: "Reviews", href: "/vendor/reviews", icon: "☆" },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

export default function VendorDashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      loadDashboard();
    } catch {
      sessionStorage.clear();
      router.replace("/login");
    }
  }, [router]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [orderData, productData] = await Promise.all([
        apiRequest("/api/orders/vendor/my-orders"),
        apiRequest("/api/products"),
      ]);

      setOrders(orderData.orders || []);

      const vendorId = JSON.parse(sessionStorage.getItem("user")).vendor?.id;

      const vendorProducts = (productData.products || []).filter(
        (product) => Number(product.vendor?._id) === Number(vendorId),
      );

      setProducts(vendorProducts);
    } catch (err) {
      setError(err.message || "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.clear();
    router.replace("/login");
  };

  const pendingOrders = orders.filter((order) =>
    order.vendorFulfillments?.some(
      (fulfillment) => fulfillment.status === "Pending",
    ),
  );

  const shippedOrders = orders.filter((order) =>
    order.vendorFulfillments?.some(
      (fulfillment) => fulfillment.status === "Shipped",
    ),
  );

  const deliveredOrders = orders.filter((order) =>
    order.vendorFulfillments?.some(
      (fulfillment) => fulfillment.status === "Delivered",
    ),
  );

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F1E8] text-[#24483D]">
        Loading vendor dashboard...
      </div>
    );
  }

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
              const active = item.href === "/vendor/dashboard";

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
            <p className="text-sm text-[#777D76]">Vendor Portal / Overview</p>
            <h2 className="mt-2 text-3xl font-semibold text-[#24483D]">
              Dashboard
            </h2>
            <p className="mt-2 text-sm text-[#777D76]">
              Welcome back, {user?.name || "Vendor"}.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="rounded-lg border border-[#E5DFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#24483D] hover:bg-[#F5F1E8]"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "My Products", value: products.length },
            { label: "Total Orders", value: orders.length },
            { label: "Pending Orders", value: pendingOrders.length },
            { label: "Delivered Orders", value: deliveredOrders.length },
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

        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <section className="rounded-xl border border-[#E5DFD3] bg-white p-6 xl:col-span-2">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#24483D]">
                Recent Orders
              </h3>
              <a
                href="/vendor/orders"
                className="text-sm font-medium text-[#24483D] hover:underline"
              >
                View all
              </a>
            </div>

            {recentOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#777D76]">
                No orders found yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] text-[#777D76]">
                      <th className="px-3 py-3 font-medium">Order</th>
                      <th className="px-3 py-3 font-medium">Buyer</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 text-right font-medium">
                        Items
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr
                        key={order._id}
                        className="border-b border-[#E5DFD3] last:border-0"
                      >
                        <td className="px-3 py-4 font-medium text-[#24483D]">
                          #{order._id}
                        </td>
                        <td className="px-3 py-4">
                          {order.buyer?.companyName || "Buyer"}
                        </td>
                        <td className="px-3 py-4">
                          {order.vendorFulfillments?.[0]?.status || "Pending"}
                        </td>
                        <td className="px-3 py-4 text-right">
                          {order.items?.length || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#E5DFD3] bg-white p-6">
            <h3 className="text-lg font-semibold text-[#24483D]">
              Order Overview
            </h3>

            <div className="mt-5 space-y-5">
              {[
                { label: "Pending", count: pendingOrders.length },
                { label: "Shipped", count: shippedOrders.length },
                { label: "Delivered", count: deliveredOrders.length },
              ].map((item) => (
                <div key={item.label}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-[#777D76]">{item.label}</span>
                    <span className="font-semibold text-[#343A36]">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F5F1E8]">
                    <div
                      className="h-full rounded-full bg-[#24483D]"
                      style={{
                        width: `${
                          orders.length ? (item.count / orders.length) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-[#E5DFD3] bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[#24483D]">
              My Products
            </h3>
            <a
              href="/vendor/products"
              className="text-sm font-medium text-[#24483D] hover:underline"
            >
              Manage products
            </a>
          </div>

          {products.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#777D76]">
              You haven't added any products yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-[#777D76]">
                    <th className="px-3 py-3 font-medium">Product</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th>
                    <th className="px-3 py-3 text-right font-medium">Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {products.slice(0, 5).map((product) => (
                    <tr
                      key={product._id}
                      className="border-b border-[#E5DFD3] last:border-0"
                    >
                      <td className="px-3 py-4 font-medium">{product.name}</td>
                      <td className="px-3 py-4">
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
