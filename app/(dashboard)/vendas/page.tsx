import { prisma } from "@/lib/prisma";
import { calcularMargem } from "@/lib/calculos";
import { FiltrosVendas } from "./components/FiltrosVendas";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function pct(v: number) {
  return v.toFixed(1) + "%";
}

const ICONE: Record<string, string> = {
  pix:      "⚡",
  dinheiro: "💵",
  cartao:   "💳",
};

const LABEL: Record<string, string> = {
  pix:      "PIX",
  dinheiro: "Dinheiro",
  cartao:   "Cartão",
};

// ─── Página ───────────────────────────────────────────────────────────────────

type SearchParams = Promise<{ mes?: string; dia?: string }>;

export default async function VendasPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { mes, dia } = await searchParams;

  // Montar filtro de datas
  let dataInicio: Date | undefined;
  let dataFim: Date | undefined;

  if (dia) {
    dataInicio = new Date(`${dia}T00:00:00`);
    dataFim    = new Date(`${dia}T23:59:59`);
  } else if (mes) {
    const [ano, m] = mes.split("-").map(Number);
    dataInicio = new Date(ano, m - 1, 1);
    dataFim    = new Date(ano, m, 0, 23, 59, 59);
  }

  const where = dataInicio && dataFim
    ? { dataVenda: { gte: dataInicio, lte: dataFim } }
    : undefined;

  // Buscar vendas + totais do período em paralelo
  const [vendas, agregacao] = await Promise.all([
    prisma.venda.findMany({
      where,
      include: { produto: { select: { nome: true, categoria: true, material: true } } },
      orderBy: { dataVenda: "desc" },
    }),
    prisma.venda.aggregate({
      where,
      _sum:   { precoVenda: true, custoTotal: true, taxaPagamento: true, lucro: true },
      _count: { id: true },
    }),
  ]);

  const totalPeriodo  = agregacao._sum.precoVenda    ?? 0;
  const lucroPeriodo  = agregacao._sum.lucro         ?? 0;
  const taxasPeriodo  = agregacao._sum.taxaPagamento ?? 0;
  const qtdPeriodo    = agregacao._count.id;
  const margemPeriodo = totalPeriodo > 0
    ? calcularMargem(lucroPeriodo, totalPeriodo)
    : 0;

  const temFiltro = !!(mes || dia);
  const labelPeriodo = dia
    ? new Date(`${dia}T12:00:00`).toLocaleDateString("pt-BR", { dateStyle: "long" })
    : mes
    ? new Date(`${mes}-15`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    : null;

  return (
    <div className="space-y-6">

      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Vendas</h1>
        <p className="text-sm text-gray-500">
          Histórico completo · {qtdPeriodo} venda{qtdPeriodo !== 1 ? "s" : ""}
          {labelPeriodo && ` em ${labelPeriodo}`}
        </p>
      </div>

      {/* Filtros — Suspense necessário pois FiltrosVendas usa useSearchParams */}
      <Suspense fallback={null}>
        <FiltrosVendas />
      </Suspense>

      {/* Cards de resumo do período */}
      {qtdPeriodo > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Faturamento",   valor: moeda(totalPeriodo),         cor: "text-gray-900" },
            { label: "Lucro",         valor: moeda(lucroPeriodo),         cor: "text-green-600" },
            { label: "Taxas pagas",   valor: moeda(taxasPeriodo),         cor: "text-red-500"   },
            { label: "Margem",        valor: pct(margemPeriodo),          cor: "text-amber-600" },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">{c.label}</p>
              <p className={`text-xl font-bold ${c.cor}`}>{c.valor}</p>
              {temFiltro && <p className="text-xs text-gray-400 mt-1">no período</p>}
            </div>
          ))}
        </div>
      )}

      {/* Lista vazia */}
      {vendas.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
          <p className="text-3xl mb-3">📋</p>
          <p className="font-semibold text-gray-700 mb-1">
            {temFiltro ? "Nenhuma venda neste período" : "Nenhuma venda registrada ainda"}
          </p>
          <p className="text-sm text-gray-400">
            {temFiltro
              ? "Tente um período diferente ou limpe o filtro."
              : "As vendas aparecerão aqui depois que você marcar produtos como vendidos."}
          </p>
        </div>
      )}

      {/* Tabela de vendas */}
      {vendas.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

          {/* Cabeçalho */}
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            <span>Produto</span>
            <span className="text-center">Pagamento</span>
            <span className="text-right">Recebido</span>
            <span className="text-right">Taxa</span>
            <span className="text-right">Lucro</span>
            <span className="text-right">Data</span>
          </div>

          <ul className="divide-y divide-gray-100">
            {vendas.map((v) => {
              const margem = calcularMargem(v.lucro, v.precoVenda);
              return (
                <li
                  key={v.id}
                  className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-4 items-center px-6 py-4 hover:bg-gray-50/60 transition-colors"
                >
                  {/* Produto */}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{v.produto.nome}</p>
                    <p className="text-xs text-gray-400 capitalize mt-0.5">
                      {v.produto.categoria} · {v.produto.material}
                    </p>
                  </div>

                  {/* Forma de pagamento */}
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                    {ICONE[v.formaPagamento]} {LABEL[v.formaPagamento] ?? v.formaPagamento}
                  </span>

                  {/* Recebido */}
                  <span className="text-sm font-medium text-gray-800 text-right whitespace-nowrap">
                    {moeda(v.precoVenda)}
                  </span>

                  {/* Taxa */}
                  <span className="text-sm text-right whitespace-nowrap text-gray-400">
                    {v.taxaPagamento > 0 ? `- ${moeda(v.taxaPagamento)}` : "—"}
                  </span>

                  {/* Lucro + margem */}
                  <div className="text-right">
                    <p className={`text-sm font-bold whitespace-nowrap ${v.lucro >= 0 ? "text-green-600" : "text-red-500"}`}>
                      {moeda(v.lucro)}
                    </p>
                    <p className="text-xs text-gray-400">{pct(margem)}</p>
                  </div>

                  {/* Data */}
                  <div className="text-right">
                    <p className="text-xs text-gray-500 whitespace-nowrap">
                      {v.dataVenda.toLocaleDateString("pt-BR")}
                    </p>
                    <p className="text-xs text-gray-400">
                      {v.dataVenda.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Rodapé com total */}
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-4 items-center px-6 py-4 bg-gray-50 border-t border-gray-200">
            <span className="text-xs font-semibold text-gray-500">
              {qtdPeriodo} venda{qtdPeriodo !== 1 ? "s" : ""}
            </span>
            <span />
            <span className="text-sm font-bold text-gray-800 text-right whitespace-nowrap">{moeda(totalPeriodo)}</span>
            <span className="text-sm font-medium text-red-500 text-right whitespace-nowrap">
              {taxasPeriodo > 0 ? `- ${moeda(taxasPeriodo)}` : "—"}
            </span>
            <span className="text-sm font-bold text-green-600 text-right whitespace-nowrap">{moeda(lucroPeriodo)}</span>
            <span />
          </div>

        </div>
      )}
    </div>
  );
}
