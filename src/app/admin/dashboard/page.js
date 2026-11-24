"use client";

import { useEffect, useState } from "react";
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

export default function AdminDashboard() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      const token = sessionStorage.getItem("token");
      const storedUser = sessionStorage.getItem("user");

      if (!token || !storedUser) {
        router.replace("/login");
        return;
      }

      try {
        const parsedUser = JSON.parse(storedUser);

        if (parsedUser.role !== "admin") {
          router.replace("/login");
          return;
        }

        setUser(parsedUser);

        const response = await apiRequest("/api/admin/dashboard");

        if (!response.success) {
          throw new Error(response.message || "Unable to load dashboard");
        }

        setAdmin(response.admin);
      } catch (err) {
        if (
          err.message?.toLowerCase().includes("token") ||
          err.message?.toLowerCase().includes("unauthorized")
        ) {
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");
          router.replace("/login");
          return;
        }

        setError(err.message || "Unable to load admin dashboard");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [router]);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted">Loading admin dashboard...</p>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-background md:flex">
      <aside className="flex w-full flex-col bg-forest text-white md:fixed md:inset-y-0 md:left-0 md:min-h-screen md:w-64">
        <div className="border-b border-white/10 px-7 py-7">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            b2b.market
          </h1>
          <p className="mt-1 text-sm text-white/60">Admin Panel</p>
        </div>

        <nav className="flex-1 p-4">
          <p className="mb-3 px-3 text-xs uppercase tracking-widest text-white/45">
            Workspace
          </p>

          <div className="space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                  item.href === "/admin/dashboard"
                    ? "bg-white/15 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="w-5 text-center">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="border-t border-white/10 p-5">
          <p className="text-sm font-medium">{user.name}</p>
          <p className="mt-1 break-all text-xs text-white/55">{user.email}</p>

          <button
            onClick={handleLogout}
            className="mt-5 w-full rounded-lg border border-white/20 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10"
          >
            Logout
          </button>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-6 md:ml-64 md:p-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="text-sm font-medium text-muted">Administration</p>

            <h2 className="mt-2 text-3xl font-bold text-foreground">
              Welcome, {admin?.name || user.name}
            </h2>

            <p className="mt-2 text-sm text-muted">
              Manage and monitor your B2B wholesale marketplace.
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-2 text-sm font-semibold text-red-700 underline"
              >
                Try again
              </button>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">Account Name</p>
              <p className="mt-3 text-xl font-bold text-forest">
                {admin?.name || user.name}
              </p>
              <p className="mt-2 text-xs text-muted">Administrator account</p>
            </div>

            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">Account Email</p>
              <p className="mt-3 break-all text-lg font-bold text-forest">
                {admin?.email || user.email}
              </p>
              <p className="mt-2 text-xs text-muted">
                Registered email address
              </p>
            </div>

            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm text-muted">Account Role</p>
              <p className="mt-3 text-2xl font-bold capitalize text-forest">
                {admin?.role || user.role}
              </p>
              <p className="mt-2 text-xs text-muted">System access level</p>
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-border bg-white p-6">
            <h3 className="text-lg font-bold text-foreground">
              Admin Dashboard
            </h3>

            <p className="mt-2 text-sm leading-6 text-muted">
              Your administrator account is connected successfully. You can use
              this portal to manage users, buyers, vendors, products,
              categories, orders and reviews as we build each management
              section.
            </p>

            <div className="mt-6 border-t border-border pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Dashboard connection
              </p>

              <p className="mt-2 text-sm font-semibold text-forest">
                {admin ? "Connected to backend" : "Waiting for backend data"}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
