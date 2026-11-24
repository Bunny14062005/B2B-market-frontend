"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

const navigation = [
  { label: "Overview", icon: "⌂", href: "/buyer/dashboard" },
  { label: "Browse Products", icon: "▦", href: "/buyer/products" },
  { label: "My Cart", icon: "🛒", href: "/buyer/cart", active: true },
  { label: "My Orders", icon: "▤", href: "/buyer/orders" },
  { label: "Reviews", icon: "☆", href: "/buyer/reviews" },
  { label: "Company Profile", icon: "▣", href: "/buyer/company" },
];

export default function BuyerCartPage() {
  const router = useRouter();

  const [cart, setCart] = useState(null);
  const [buyer, setBuyer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

    fetchCart();
  }, [router]);

  async function fetchCart() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/api/cart");
      setCart(data.cart);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateQuantity(productId, quantity) {
    try {
      setUpdatingId(productId);
      setError("");
      setSuccess("");

      const data = await apiRequest(`/api/cart/items/${productId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      });

      setCart(data.cart);
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  async function removeItem(productId) {
    try {
      setRemovingId(productId);
      setError("");
      setSuccess("");

      const data = await apiRequest(`/api/cart/items/${productId}`, {
        method: "DELETE",
      });

      setCart(data.cart);
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingId(null);
    }
  }

  async function clearCart() {
    if (!window.confirm("Are you sure you want to clear your cart?")) {
      return;
    }

    try {
      setClearing(true);
      setError("");
      setSuccess("");

      const data = await apiRequest("/api/cart", {
        method: "DELETE",
      });

      setCart(data.cart);
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setClearing(false);
    }
  }

  async function placeOrder() {
    if (items.length === 0 || placingOrder) {
      return;
    }

    const buyerId = buyer?.buyer ?? buyer?.buyer_id;

    if (!buyerId) {
      setError("Buyer account information is missing. Please log in again.");
      return;
    }

    try {
      setPlacingOrder(true);
      setError("");
      setSuccess("");

      const orderData = await apiRequest("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          buyer: buyerId,
          items: items.map((item) => ({
            product: item.product._id,
            quantity: item.quantity,
          })),
        }),
      });

      const orderId = orderData.order?._id;

      setSuccess(`Order${orderId ? ` #${orderId}` : ""} placed successfully!`);

      try {
        const cartData = await apiRequest("/api/cart", {
          method: "DELETE",
        });

        setCart(cartData.cart);
      } catch {
        setError(
          "Your order was placed successfully, but your cart could not be cleared. Please do not place the same order again. Check My Orders.",
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacingOrder(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.push("/login");
  }

  const items = cart?.items || [];

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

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
              Buyer Portal / My Cart
            </p>

            <h1 className="text-3xl font-bold text-graphite">My Cart</h1>

            <p className="mt-2 text-sm text-muted">
              Review your selected wholesale products.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {success}
              {success.includes("placed successfully") && (
                <Link
                  href="/buyer/orders"
                  className="ml-2 font-semibold underline"
                >
                  View My Orders
                </Link>
              )}
            </div>
          )}

          {loading ? (
            <div className="rounded-xl border border-border bg-white p-10 text-center text-muted">
              Loading your cart...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-border bg-white px-6 py-16 text-center">
              <div className="mb-4 text-5xl">🛒</div>

              <h2 className="text-xl font-semibold text-graphite">
                Your cart is empty
              </h2>

              <p className="mt-2 text-sm text-muted">
                Browse products and add items to your cart.
              </p>

              <Link
                href="/buyer/products"
                className="mt-6 inline-block rounded-lg bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest/90"
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
              <section className="overflow-hidden rounded-xl border border-border bg-white">
                <div className="flex items-center justify-between border-b border-border p-5">
                  <div>
                    <h2 className="font-semibold text-graphite">Cart Items</h2>
                    <p className="mt-1 text-sm text-muted">
                      {totalItems} item(s) in your cart
                    </p>
                  </div>

                  <button
                    onClick={clearCart}
                    disabled={clearing || placingOrder}
                    className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                  >
                    {clearing ? "Clearing..." : "Clear Cart"}
                  </button>
                </div>

                <div className="divide-y divide-border">
                  {items.map((item) => {
                    const product = item.product;
                    const productId = product._id;

                    const itemBusy =
                      updatingId === productId || removingId === productId;

                    return (
                      <div
                        key={item._id}
                        className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <h3 className="font-semibold text-graphite">
                            {product.name}
                          </h3>

                          <p className="mt-1 text-sm text-muted">
                            {product.category}
                          </p>

                          <p className="mt-2 text-sm font-semibold text-forest">
                            ₹{Number(product.price).toLocaleString("en-IN")}{" "}
                            each
                          </p>

                          <p className="mt-1 text-xs text-muted">
                            Available stock: {product.quantity}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-5">
                          <div className="flex items-center rounded-lg border border-border">
                            <button
                              onClick={() =>
                                updateQuantity(productId, item.quantity - 1)
                              }
                              disabled={
                                itemBusy || placingOrder || item.quantity <= 1
                              }
                              className="px-3 py-2 text-graphite hover:bg-sand disabled:opacity-40"
                              aria-label={`Decrease ${product.name} quantity`}
                            >
                              −
                            </button>

                            <span className="min-w-10 text-center text-sm font-semibold">
                              {item.quantity}
                            </span>

                            <button
                              onClick={() =>
                                updateQuantity(productId, item.quantity + 1)
                              }
                              disabled={
                                itemBusy ||
                                placingOrder ||
                                item.quantity >= product.quantity
                              }
                              className="px-3 py-2 text-graphite hover:bg-sand disabled:opacity-40"
                              aria-label={`Increase ${product.name} quantity`}
                            >
                              +
                            </button>
                          </div>

                          <div className="min-w-24 text-right">
                            <p className="font-semibold text-graphite">
                              ₹
                              {(
                                Number(product.price) * item.quantity
                              ).toLocaleString("en-IN")}
                            </p>

                            <button
                              onClick={() => removeItem(productId)}
                              disabled={itemBusy || placingOrder}
                              className="mt-1 text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                            >
                              {removingId === productId
                                ? "Removing..."
                                : "Remove"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <aside className="h-fit rounded-xl border border-border bg-white p-6">
                <h2 className="text-lg font-semibold text-graphite">
                  Order Summary
                </h2>

                <div className="mt-6 space-y-4 text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Total products</span>
                    <span>{items.length}</span>
                  </div>

                  <div className="flex justify-between text-muted">
                    <span>Total quantity</span>
                    <span>{totalItems}</span>
                  </div>

                  <div className="border-t border-border pt-4">
                    <div className="flex justify-between">
                      <span className="font-semibold text-graphite">
                        Subtotal
                      </span>

                      <span className="text-xl font-bold text-forest">
                        ₹{total.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-5 text-muted">
                    The final order amount will be calculated by the server
                    using current product prices.
                  </p>
                </div>

                <button
                  onClick={placeOrder}
                  disabled={placingOrder || clearing || items.length === 0}
                  className="mt-6 w-full rounded-lg bg-ochre px-5 py-3 text-sm font-semibold text-graphite transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {placingOrder ? "Placing Order..." : "Place Order"}
                </button>

                <Link
                  href="/buyer/products"
                  className="mt-3 block text-center text-sm font-medium text-forest hover:underline"
                >
                  Continue Shopping
                </Link>
              </aside>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
