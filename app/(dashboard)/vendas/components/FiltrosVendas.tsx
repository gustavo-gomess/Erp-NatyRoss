"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export function FiltrosVendas() {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  const mes = searchParams.get("mes") ?? "";
  const dia = searchParams.get("dia") ?? "";

  const atualizar = useCallback(
    (chave: string, valor: string) => {
      const params = new URLSearchParams(searchParams.toString());

      if (valor) {
        params.set(chave, valor);
        // Filtros mes e dia são mutuamente exclusivos
        if (chave === "mes") params.delete("dia");
        if (chave === "dia") params.delete("mes");
      } else {
        params.delete(chave);
      }

      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  function limpar() {
    router.push(pathname);
  }

  const temFiltro = mes || dia;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-gray-500 whitespace-nowrap">Por mês</label>
        <input
          type="month"
          value={mes}
          onChange={(e) => atualizar("mes", e.target.value)}
          className="input w-auto text-sm"
        />
      </div>

      <span className="text-gray-300 text-sm hidden sm:block">ou</span>

      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-gray-500 whitespace-nowrap">Por dia</label>
        <input
          type="date"
          value={dia}
          onChange={(e) => atualizar("dia", e.target.value)}
          className="input w-auto text-sm"
        />
      </div>

      {temFiltro && (
        <button
          onClick={limpar}
          className="text-xs font-semibold text-gray-400 hover:text-gray-600 border border-gray-200 px-3 py-2 rounded-lg transition-colors"
        >
          Limpar filtro ✕
        </button>
      )}
    </div>
  );
}
