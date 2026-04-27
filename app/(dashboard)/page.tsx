import { prisma } from "@/lib/prisma";
import { calcularMargem } from "@/lib/calculos";
import Link from "next/link";

export const dynamic = "force-dynamic";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function pct(v: number) {
  return v.toFixed(1) + "%";
}

function dataRelativa(data: Date) {
  const agora = new Date();
  const diff  = Math.floor((agora.getTime() - data.getTime()) / 1000); // segundos

  if (diff < 60)   return "agora mesmo";
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} h`;

  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

const ICONE_PAGAMENTO: Record<string, string> = {
  pix:      "⚡",
  dinheiro: "💵",
  cartao:   "💳",
};

// ─── Página ───────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const [agregacaoVendas, agregacaoEstoque, vendasRecentes] = await Promise.all([
    prisma.venda.aggregate({
      _sum:   { precoVenda: true, custoTotal: true, taxaPagamento: true, lucro: true },
      _count: { id: true },
    }),
    prisma.produto.aggregate({
      where:  { status: "disponivel" },
      _sum:   { custoTotal: true },
      _count: { id: true },
    }),
    prisma.venda.findMany({
      take:    10,
      orderBy: { dataVenda: "desc" },
      include: { produto: { select: { nome: true, categoria: true } } },
    }),
  ]);

  const totalVendas   = agregacaoVendas._sum.precoVenda    ?? 0;
  const totalCustos   = agregacaoVendas._sum.custoTotal    ?? 0;
  const totalTaxas    = agregacaoVendas._sum.taxaPagamento ?? 0;
  const lucroTotal    = agregacaoVendas._sum.lucro         ?? 0;
  const qtdVendas     = agregacaoVendas._count.id;
  const margemMedia   = totalVendas > 0
    ? Math.round(calcularMargem(lucroTotal, totalVendas) * 10) / 10
    : 0;

  const qtdEstoque    = agregacaoEstoque._count.id;
  const valorEstoque  = agregacaoEstoque._sum.custoTotal ?? 0;

  const temVendas = qtdVendas > 0;

  // ── Cards ─────────────────────────────────────────────────────────────────

  const cards = [
    {
      label:    "Total vendido",
      valor:    moeda(totalVendas),
      sub:      `${qtdVendas} venda${qtdVendas !== 1 ? "s" : ""}`,
      cor:      "text-gray-900",
      destaque: false,
    },
    {
      label:    "Lucro total",
      valor:    moeda(lucroTotal),
      sub:      totalTaxas > 0 ? `Taxas: ${moeda(totalTaxas)}` : "Sem taxas",
      cor:      lucroTotal >= 0 ? "text-green-600" : "text-red-500",
      destaque: true,
    },
    {
      label:    "Custos totais",
      valor:    moeda(totalCustos),
      sub:      temVendas ? `Média por venda: ${moeda(totalCustos / qtdVendas)}` : "—",
      cor:      "text-gray-900",
      destaque: false,
    },
    {
      label:    "Margem média",
      valor:    temVendas ? pct(margemMedia) : "—",
      sub:      temVendas ? "sobre o faturamento" : "Nenhuma venda ainda",
      cor:      margemMedia >= 30 ? "text-green-600" : margemMedia > 0 ? "text-amber-600" : "text-gray-400",
      destaque: false,
    },
    {
      label:    "Em estoque",
      valor:    String(qtdEstoque),
      sub:      moeda(valorEstoque) + " em custo",
      cor:      "text-gray-900",
      destaque: false,
    },
  ] as const;

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-8">

      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h1>
        <p className="text-sm text-gray-500">Visão geral do negócio — faturamento, lucro e estoque.</p>
      </div>

      {/* Cards de métricas */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`bg-white rounded-2xl border shadow-sm p-5 flex flex-col gap-1 ${
              card.destaque ? "border-green-200 ring-1 ring-green-100" : "border-gray-200"
            }`}
          >
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {card.label}
            </p>
            <p className={`text-2xl font-bold tracking-tight leading-none mt-1 ${card.cor}`}>
              {card.valor}
            </p>
            <p className="text-xs text-gray-400 mt-auto pt-2">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Vendas recentes */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

        {/* Header da seção */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">Vendas recentes</h2>
          {vendasRecentes.length > 0 && (
            <Link
              href="/vendas"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700 transition-colors"
            >
              Ver todas →
            </Link>
          )}
        </div>

        {/* Lista vazia */}
        {vendasRecentes.length === 0 && (
          <div className="px-6 py-12 text-center">
            <p className="text-2xl mb-2">📊</p>
            <p className="text-sm font-medium text-gray-600 mb-1">Nenhuma venda registrada ainda</p>
            <p className="text-xs text-gray-400">
              Acesse{" "}
              <Link href="/produtos" className="text-amber-600 hover:underline">
                Produtos
              </Link>{" "}
              e clique em "Vender" para registrar a primeira venda.
            </p>
          </div>
        )}

        {/* Cabeçalho das colunas */}
        {vendasRecentes.length > 0 && (
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-6 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            <span>Produto</span>
            <span className="text-right">Recebido</span>
            <span className="text-right">Taxa</span>
            <span className="text-right">Lucro</span>
            <span className="text-right">Quando</span>
          </div>
        )}

        {/* Linhas */}
        <ul className="divide-y divide-gray-100">
          {vendasRecentes.map((v) => {
            const margem = calcularMargem(v.lucro, v.precoVenda);
            return (
              <li
                key={v.id}
                className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 items-center px-6 py-4 hover:bg-gray-50/60 transition-colors"
              >
                {/* Produto */}
                <div className="min-w-0 flex items-center gap-3">
                  <span className="text-lg shrink-0">
                    {ICONE_PAGAMENTO[v.formaPagamento] ?? "💰"}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">
                      {v.produto.nome}
                    </p>
                    <p className="text-xs text-gray-400 capitalize">{v.produto.categoria}</p>
                  </div>
                </div>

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

                {/* Data relativa */}
                <span className="text-xs text-gray-400 text-right whitespace-nowrap">
                  {dataRelativa(v.dataVenda)}
                </span>
              </li>
            );
          })}
        </ul>

      </div>
    </div>
  );
}
