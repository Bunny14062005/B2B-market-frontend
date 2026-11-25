"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const emptyForm = {
  companyName: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
  businessType: "",
};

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

const isVendorActive = (vendor) =>
  vendor.is_active === true ||
  vendor.is_active === 1 ||
  vendor.is_active === "1";

export default function AdminVendorsPage() {
  const router = useRouter();

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [editingVendor, setEditingVendor] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [updatingVendorId, setUpdatingVendorId] = useState(null);
  const [admin, setAdmin] = useState(null);

  const loadVendors = useCallback(async () => {
    try {
      setError("");
      const data = await apiRequest("/api/vendors");
      const vendorList = data.vendors || [];

      setVendors(vendorList);

      setSelectedVendor((current) => {
        if (!current) return null;

        return (
          vendorList.find((vendor) => vendor.vendor_id === current.vendor_id) ||
          null
        );
      });
    } catch (err) {
      setError(err.message || "Unable to load vendors");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const storedUser = sessionStorage.getItem("user");

    if (!token || !storedUser) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(storedUser);

      if (user.role !== "admin") {
        router.replace("/login");
        return;
      }

      setAdmin(user);
      loadVendors();
    } catch {
      router.replace("/login");
    }
  }, [router, loadVendors]);

  const filteredVendors = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return vendors;

    return vendors.filter((vendor) =>
      [
        vendor.company_name,
        vendor.contact_name,
        vendor.email,
        vendor.phone,
        vendor.business_type,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [vendors, search]);

  const activeVendors = vendors.filter(isVendorActive).length;
  const inactiveVendors = vendors.length - activeVendors;

  const openCreateForm = () => {
    setEditingVendor(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (vendor) => {
    setEditingVendor(vendor);
    setForm({
      companyName: vendor.company_name || "",
      contactName: vendor.contact_name || "",
      email: vendor.email || "",
      phone: vendor.phone || "",
      address: vendor.address || "",
      businessType: vendor.business_type || "",
    });
    setShowForm(true);
    setSelectedVendor(null);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (editingVendor) {
        await apiRequest(`/api/vendors/${editingVendor.vendor_id}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await apiRequest("/api/vendors", {
          method: "POST",
          body: JSON.stringify(form),
        });
      }

      setShowForm(false);
      setEditingVendor(null);
      setForm(emptyForm);
      await loadVendors();
    } catch (err) {
      setError(err.message || "Unable to save vendor");
    } finally {
      setSaving(false);
    }
  };

  const toggleVendorStatus = async (vendor) => {
    const currentlyActive = isVendorActive(vendor);
    const nextStatus = !currentlyActive;

    const confirmed = window.confirm(
      nextStatus
        ? `Are you sure you want to activate ${vendor.company_name}?`
        : `Are you sure you want to deactivate ${vendor.company_name}? The vendor will lose account access, but existing products and stock will remain available.`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setUpdatingVendorId(vendor.vendor_id);

      await apiRequest(`/api/vendors/${vendor.vendor_id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: nextStatus,
        }),
      });

      await loadVendors();
    } catch (err) {
      setError(err.message || "Unable to update vendor status");
    } finally {
      setUpdatingVendorId(null);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.push("/login");
  };

  if (!admin) {
    return (
      <main className="min-h-screen flex items-center justify-center text-muted">
        Loading...
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-sand text-foreground md:flex">
      <aside className="w-full md:w-64 bg-forest text-white md:min-h-screen md:fixed md:inset-y-0 md:left-0 flex flex-col">
        <div className="px-7 py-7 border-b border-white/10">
          <h1 className="text-2xl font-bold tracking-tight">b2b.market</h1>
          <p className="text-sm text-white/60 mt-1">Admin Panel</p>
        </div>

        <nav className="p-4 flex-1">
          <p className="px-3 mb-3 text-xs uppercase tracking-widest text-white/45">
            Workspace
          </p>

          <div className="space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition ${
                  item.label === "Vendors"
                    ? "bg-white/15 text-white"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="w-5 text-center">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="p-5 border-t border-white/10">
          <p className="text-sm font-medium">{admin.name}</p>
          <p className="text-xs text-white/55 mt-1">{admin.email}</p>
          <button
            onClick={handleLogout}
            className="mt-5 w-full rounded-lg border border-white/20 px-4 py-2.5 text-sm hover:bg-white/10 transition"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 md:ml-64 p-5 md:p-9">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <p className="text-sm text-muted mb-2">Admin / Management</p>
              <h2 className="text-3xl font-semibold">Vendors Management</h2>
              <p className="text-sm text-muted mt-2">
                Manage vendor businesses, account access and information.
              </p>
            </div>

            <button
              onClick={openCreateForm}
              className="bg-forest text-white rounded-lg px-5 py-3 text-sm font-medium hover:opacity-90 transition"
            >
              + Add Vendor
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-white border border-border rounded-xl p-5">
              <p className="text-sm text-muted">Total Vendors</p>
              <p className="text-3xl font-semibold mt-2">{vendors.length}</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-5">
              <p className="text-sm text-muted">Active Vendors</p>
              <p className="text-3xl font-semibold mt-2">{activeVendors}</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-5">
              <p className="text-sm text-muted">Inactive Vendors</p>
              <p className="text-3xl font-semibold mt-2">{inactiveVendors}</p>
            </div>
          </div>

          <div className="bg-white border border-border rounded-xl overflow-hidden">
            <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-semibold text-lg">All Vendors</h3>
                <p className="text-sm text-muted mt-1">
                  {filteredVendors.length} vendor(s) found
                </p>
              </div>

              <div className="w-full sm:max-w-sm">
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search vendors..."
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none focus:border-forest"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center text-muted">
                Loading vendors...
              </div>
            ) : filteredVendors.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-medium">No vendors found</p>
                <p className="text-sm text-muted mt-2">
                  Try another search or add a vendor.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-sand/70 text-muted">
                    <tr>
                      <th className="px-5 py-4 font-medium">Company</th>
                      <th className="px-5 py-4 font-medium">Contact</th>
                      <th className="px-5 py-4 font-medium">Email</th>
                      <th className="px-5 py-4 font-medium">Business Type</th>
                      <th className="px-5 py-4 font-medium">Status</th>
                      <th className="px-5 py-4 font-medium">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {filteredVendors.map((vendor) => {
                      const active = isVendorActive(vendor);

                      return (
                        <tr key={vendor.vendor_id} className="hover:bg-sand/40">
                          <td className="px-5 py-4 font-medium">
                            {vendor.company_name}
                          </td>
                          <td className="px-5 py-4">{vendor.contact_name}</td>
                          <td className="px-5 py-4">{vendor.email}</td>
                          <td className="px-5 py-4">
                            {vendor.business_type || "—"}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                active
                                  ? "bg-green-50 text-green-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <button
                              onClick={() => setSelectedVendor(vendor)}
                              className="text-forest font-medium hover:underline"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {selectedVendor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="text-xl font-semibold">Vendor Details</h3>
                <p className="text-sm text-muted mt-1">
                  Vendor ID: {selectedVendor.vendor_id}
                </p>
              </div>

              <button
                onClick={() => setSelectedVendor(null)}
                className="text-muted text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 text-sm">
              {[
                ["Company Name", selectedVendor.company_name],
                ["Contact Name", selectedVendor.contact_name],
                ["Email", selectedVendor.email],
                ["Phone", selectedVendor.phone],
                ["Address", selectedVendor.address],
                ["Business Type", selectedVendor.business_type],
                [
                  "Account Status",
                  isVendorActive(selectedVendor) ? "Active" : "Inactive",
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-border pb-3"
                >
                  <span className="text-muted">{label}</span>
                  <span className="font-medium sm:text-right">
                    {value || "—"}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 mt-7">
              <button
                onClick={() => openEditForm(selectedVendor)}
                className="flex-1 bg-forest text-white rounded-lg px-4 py-3 text-sm"
              >
                Edit Vendor
              </button>

              <button
                onClick={() => toggleVendorStatus(selectedVendor)}
                disabled={updatingVendorId === selectedVendor.vendor_id}
                className={`flex-1 rounded-lg px-4 py-3 text-sm disabled:opacity-60 ${
                  isVendorActive(selectedVendor)
                    ? "border border-red-200 text-red-700"
                    : "border border-green-200 text-green-700"
                }`}
              >
                {updatingVendorId === selectedVendor.vendor_id
                  ? "Updating..."
                  : isVendorActive(selectedVendor)
                    ? "Deactivate"
                    : "Activate"}
              </button>
            </div>

            <p className="text-xs text-muted mt-4">
              Changing account status does not remove products or modify
              existing stock.
            </p>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl w-full max-w-xl p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-xl font-semibold">
                  {editingVendor ? "Edit Vendor" : "Add Vendor"}
                </h3>
                <p className="text-sm text-muted mt-1">
                  Enter the vendor business information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-muted text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                ["companyName", "Company Name", "text"],
                ["contactName", "Contact Name", "text"],
                ["email", "Email Address", "email"],
                ["phone", "Phone Number", "tel"],
                ["businessType", "Business Type", "text"],
                ["address", "Address", "text"],
              ].map(([name, label, type]) => (
                <label key={name} className="block">
                  <span className="block text-sm font-medium mb-2">
                    {label}
                  </span>
                  <input
                    type={type}
                    name={name}
                    value={form[name]}
                    onChange={handleFormChange}
                    required
                    className="w-full rounded-lg border border-border px-3 py-3 text-sm outline-none focus:border-forest"
                  />
                </label>
              ))}
            </div>

            <div className="flex gap-3 mt-7">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 border border-border rounded-lg px-4 py-3 text-sm"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-forest text-white rounded-lg px-4 py-3 text-sm disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingVendor
                    ? "Save Changes"
                    : "Create Vendor"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
