import { NavLink } from "./components/NavLink";

const navLinks = [
  { href: "/",        label: "Dashboard" },
  { href: "/produtos", label: "Produtos"  },
  { href: "/vendas",   label: "Vendas"    },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight text-amber-600 select-none">
            💎 ERP Joias
          </span>
          <nav className="flex gap-7">
            {navLinks.map((link) => (
              <NavLink key={link.href} href={link.href} label={link.label} />
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
        {children}
      </main>

      <footer className="border-t border-gray-200 text-center text-xs text-gray-400 py-4">
        ERP Joias
      </footer>
    </div>
  );
}
