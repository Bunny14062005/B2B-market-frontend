import Link from "next/link";

const categories = [
  {
    number: "01",
    name: "Textiles & Clothing",
    description: "Apparel, fabrics and everyday essentials",
  },
  {
    number: "02",
    name: "Electronics",
    description: "Devices, accessories and equipment",
  },
  {
    number: "03",
    name: "Home & Living",
    description: "Furniture, furnishings and household goods",
  },
  {
    number: "04",
    name: "Industrial Supplies",
    description: "Tools, materials and business equipment",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-2xl font-bold tracking-tight text-forest"
          >
            b2b<span className="text-ochre">.</span>market
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            <Link href="/" className="text-forest">
              Home
            </Link>
            <a href="#categories" className="transition hover:text-forest">
              Categories
            </a>
            <a href="#about" className="transition hover:text-forest">
              About Us
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden px-4 py-2 text-sm font-semibold text-forest sm:block"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-forest px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#19382F]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <footer className="bg-forest px-6 py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-xl font-bold">
            b2b<span className="text-ochre">.</span>market
          </p>

          <p className="text-sm text-white/70">
            © 2026 B2B Market. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
