"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", icon: "⌂", href: "/buyer/dashboard", active: true },
  { label: "Browse Products", icon: "▦", href: "/buyer/products" },
  { label: "My Cart", icon: "🛒", href: "/buyer/cart" },
  { label: "My Orders", icon: "▤", href: "/buyer/orders" },
  { label: "Reviews", icon: "☆", href: "/buyer/reviews" },
];

export default function BuyerDashboard() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [ordersCount, setOrdersCount] = useState(null);
  const [cartItemsCount, setCartItemsCount] = useState(null);
  const [ordersError, setOrdersError] = useState("");
  const [cartError, setCartError] = useState("");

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

      const loadOrders = async () => {
        try {
          const data = await apiRequest("/api/orders");

          setOrdersCount(Number(data.count ?? data.orders?.length ?? 0));
        } catch (err) {
          setOrdersError(err.message || "Unable to load order count.");
        }
      };

      const loadCart = async () => {
        try {
          const data = await apiRequest("/api/cart");
          const items = data.cart?.items || [];

          const totalItems = items.reduce(
            (total, item) => total + Number(item.quantity || 0),
            0,
          );

          setCartItemsCount(totalItems);
        } catch (err) {
          setCartError(err.message || "Unable to load cart count.");
        }
      };

      loadOrders();
      loadCart();
    } catch {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      router.replace("/login");
    }
  }, [router]);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted">Loading dashboard...</p>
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
          <div className="mb-4 px-3">
            <p className="text-sm font-semibold text-foreground">{user.name}</p>
            <p className="mt-1 text-xs text-muted">{user.email}</p>
          </div>

          <button
            onClick={handleLogout}
            className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            Logout
          </button>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="text-sm font-medium text-muted">Buyer Dashboard</p>

            <h2 className="mt-2 text-3xl font-bold text-foreground">
              Welcome, {user.name}
            </h2>

            <p className="mt-2 text-sm text-muted">
              Manage your purchasing activities from one place.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">My Orders</p>

              <p className="mt-3 text-3xl font-bold text-forest">
                {ordersCount === null ? "—" : ordersCount}
              </p>

              <p className="mt-2 text-xs text-muted">
                {ordersError || "Your total placed orders"}
              </p>

              <Link
                href="/buyer/orders"
                className="mt-3 inline-block text-sm font-semibold text-forest hover:underline"
              >
                View Orders →
              </Link>
            </div>

            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">Cart Items</p>

              <p className="mt-3 text-3xl font-bold text-forest">
                {cartItemsCount === null ? "—" : cartItemsCount}
              </p>

              <p className="mt-2 text-xs text-muted">
                {cartError || "Total products in your cart"}
              </p>

              <Link
                href="/buyer/cart"
                className="mt-3 inline-block text-sm font-semibold text-forest hover:underline"
              >
                View Cart →
              </Link>
            </div>

            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">Account Type</p>
              <p className="mt-3 text-3xl font-bold capitalize text-forest">
                {user.role}
              </p>
              <p className="mt-2 text-xs text-muted">Your account role</p>
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-border bg-white p-6">
            <h3 className="text-lg font-bold text-foreground">
              Getting Started
            </h3>

            <p className="mt-2 text-sm text-muted">
              Your buyer account is ready. Browse wholesale products, manage
              your cart, and track your orders from your dashboard.
            </p>

            <Link
              href="/buyer/products"
              className="mt-5 inline-block rounded-md bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-[#19382F]"
            >
              Browse Products
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
