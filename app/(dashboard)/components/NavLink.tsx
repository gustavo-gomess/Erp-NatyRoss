"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  href:  string;
  label: string;
};

export function NavLink({ href, label }: Props) {
  const pathname = usePathname();

  // Rota raiz: ativo só em "/"
  // Outras rotas: ativo se pathname começa com href
  const ativo =
    href === "/"
      ? pathname === "/"
      : pathname.startsWith(href);

  return (
    <Link
      href={href}
      className={`text-sm font-medium transition-colors pb-0.5 ${
        ativo
          ? "text-amber-600 border-b-2 border-amber-500"
          : "text-gray-500 hover:text-gray-800 border-b-2 border-transparent"
      }`}
    >
      {label}
    </Link>
  );
}
