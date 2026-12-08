"use client";

import { useCallback, useEffect, useState } from "react";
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

const emptyAdminForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
};

export default function AdminUsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("all");
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showAdminForm, setShowAdminForm] = useState(false);
  const [adminForm, setAdminForm] = useState(emptyAdminForm);
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  useEffect(() => {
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

      setAdmin(parsedUser);
    } catch {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      router.replace("/login");
    }
  }, [router]);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const endpoint =
        filter === "all"
          ? "/api/admin/users"
          : `/api/admin/users?role=${filter}`;

      const response = await apiRequest(endpoint);

      setUsers(response.users || []);
    } catch (err) {
      setError(err.message || "Unable to load users");

      if (
        err.message?.toLowerCase().includes("token") ||
        err.message?.toLowerCase().includes("unauthorized")
      ) {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        router.replace("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [filter, router]);

  useEffect(() => {
    if (admin) {
      fetchUsers();
    }
  }, [admin, fetchUsers]);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();

    try {
      setCreatingAdmin(true);
      setError("");
      setMessage("");

      const response = await apiRequest("/api/admin/admins", {
        method: "POST",
        body: JSON.stringify(adminForm),
      });

      setMessage(response.message || "New admin account created successfully.");

      setAdminForm(emptyAdminForm);
      setShowAdminForm(false);

      if (filter === "all" || filter === "admin") {
        await fetchUsers();
      }
    } catch (err) {
      setError(err.message || "Unable to create admin account");
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleStatusChange = async (user) => {
    const newStatus = !user.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${user.name}'s account?`,
    );

    if (!confirmed) return;

    try {
      setUpdatingId(user.id);
      setError("");
      setMessage("");

      await apiRequest(`/api/admin/users/${user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: newStatus }),
      });

      setMessage(
        `${user.name}'s account has been ${
          newStatus ? "activated" : "deactivated"
        }.`,
      );

      await fetchUsers();
    } catch (err) {
      setError(err.message || "Unable to update account status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  if (!admin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted">Loading users management...</p>
      </main>
    );
  }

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
            {navigation.map((item) => {
              const isActive = item.href === "/admin/users";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                    isActive
                      ? "bg-white/15 text-white"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="w-5 text-center">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-white/10 p-5">
          <p className="text-sm font-medium">{admin.name}</p>
          <p className="mt-1 break-all text-xs text-white/55">{admin.email}</p>
          <button
            onClick={handleLogout}
            className="mt-5 w-full rounded-lg border border-white/20 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10"
          >
            Logout
          </button>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-5 md:ml-64 md:p-9">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-muted">Administration / Management</p>

              <h2 className="mt-2 text-3xl font-semibold text-foreground">
                Users Management
              </h2>

              <p className="mt-2 text-sm text-muted">
                View and manage all registered marketplace accounts.
              </p>
            </div>

            <button
              onClick={() => {
                setShowAdminForm(!showAdminForm);
                setError("");
                setMessage("");
              }}
              className="rounded-lg bg-forest px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {showAdminForm ? "Close Form" : "+ Create Admin"}
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              {message}
            </div>
          )}

          {showAdminForm && (
            <form
              onSubmit={handleCreateAdmin}
              className="mb-6 rounded-xl border border-border bg-white p-6"
            >
              <div className="mb-5">
                <h3 className="text-lg font-semibold text-foreground">
                  Create New Admin
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Create a new administrator account for the marketplace.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminForm.name}
                    onChange={(e) =>
                      setAdminForm({
                        ...adminForm,
                        name: e.target.value,
                      })
                    }
                    placeholder="Enter admin name"
                    className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={adminForm.email}
                    onChange={(e) =>
                      setAdminForm({
                        ...adminForm,
                        email: e.target.value,
                      })
                    }
                    placeholder="admin@example.com"
                    className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={adminForm.phone}
                    onChange={(e) =>
                      setAdminForm({
                        ...adminForm,
                        phone: e.target.value,
                      })
                    }
                    placeholder="Enter phone number"
                    className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminForm.password}
                    onChange={(e) =>
                      setAdminForm({
                        ...adminForm,
                        password: e.target.value,
                      })
                    }
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="rounded-lg bg-forest px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {creatingAdmin ? "Creating..." : "Create Admin Account"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAdminForm(false);
                    setAdminForm(emptyAdminForm);
                  }}
                  className="rounded-lg border border-border px-5 py-3 text-sm font-semibold text-foreground transition hover:bg-background"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-border bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-muted">Registered Users</p>
              <p className="mt-1 text-3xl font-semibold text-forest">
                {loading ? "..." : users.length}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="roleFilter"
                className="text-sm font-medium text-foreground"
              >
                Filter by role
              </label>

              <select
                id="roleFilter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm outline-none focus:border-forest"
              >
                <option value="all">All Users</option>
                <option value="buyer">Buyers</option>
                <option value="vendor">Vendors</option>
                <option value="admin">Admins</option>
              </select>

              <button
                onClick={fetchUsers}
                disabled={loading}
                className="rounded-lg bg-forest px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-white">
            <div className="border-b border-border px-6 py-5">
              <h3 className="text-lg font-semibold text-foreground">
                Registered Accounts
              </h3>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-muted">
                Loading users...
              </div>
            ) : error && users.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted">
                Unable to display users.
              </div>
            ) : users.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted">
                No users found for this filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-212.5 text-left">
                  <thead className="bg-background">
                    <tr className="text-xs uppercase tracking-wide text-muted">
                      <th className="px-6 py-4 font-semibold">User</th>
                      <th className="px-6 py-4 font-semibold">Phone</th>
                      <th className="px-6 py-4 font-semibold">Role</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold">Joined</th>
                      <th className="px-6 py-4 font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {users.map((item) => (
                      <tr key={item.id} className="hover:bg-background/60">
                        <td className="px-6 py-4">
                          <p className="text-sm font-semibold text-foreground">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {item.email}
                          </p>
                        </td>

                        <td className="px-6 py-4 text-sm text-foreground">
                          {item.phone || "—"}
                        </td>

                        <td className="px-6 py-4">
                          <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold capitalize text-forest">
                            {item.role}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              item.isActive
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {item.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-sm text-muted">
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleDateString()
                            : "—"}
                        </td>

                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleStatusChange(item)}
                            disabled={
                              updatingId === item.id || item.role === "admin"
                            }
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
                              item.isActive
                                ? "border-red-200 text-red-700 hover:bg-red-50"
                                : "border-green-200 text-green-700 hover:bg-green-50"
                            }`}
                          >
                            {updatingId === item.id
                              ? "Updating..."
                              : item.isActive
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
