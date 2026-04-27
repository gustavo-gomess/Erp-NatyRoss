import { prisma } from "@/lib/prisma";
import { ModalCadastrar } from "./components/ModalCadastrar";
import { BotaoVender } from "./components/BotaoVender";

export const dynamic = "force-dynamic";

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function margem(precoVenda: number, custoTotal: number) {
  if (precoVenda === 0) return "—";
  return (((precoVenda - custoTotal) / precoVenda) * 100).toFixed(1) + "%";
}

export default async function ProdutosPage() {
  const produtos = await prisma.produto.findMany({
    orderBy: { createdAt: "desc" },
  });

  const disponiveis = produtos.filter((p) => p.status === "disponivel").length;
  const vendidos = produtos.filter((p) => p.status === "vendido").length;

  return (
    <div>
      {/* Cabeçalho */}
      <div className="flex items-start justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Produtos</h1>
          <p className="text-sm text-gray-500">
            {disponiveis} disponível{disponiveis !== 1 ? "is" : ""}
            {vendidos > 0 && ` · ${vendidos} vendido${vendidos !== 1 ? "s" : ""}`}
          </p>
        </div>
        <ModalCadastrar />
      </div>

      {/* Lista vazia */}
      {produtos.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
          <p className="text-3xl mb-3">💎</p>
          <p className="font-semibold text-gray-700 mb-1">Nenhum produto cadastrado</p>
          <p className="text-sm text-gray-400">
            Clique em "Cadastrar produto" para adicionar o primeiro item ao estoque.
          </p>
        </div>
      )}

      {/* Tabela */}
      {produtos.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {/* Cabeçalho da tabela */}
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-4 px-5 py-3 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            <span>Produto</span>
            <span className="text-right">Custo total</span>
            <span className="text-right">Preço venda</span>
            <span className="text-right">Margem</span>
            <span className="text-center">Status</span>
            <span />
          </div>

          {/* Linhas */}
          <ul className="divide-y divide-gray-100">
            {produtos.map((p) => (
              <li
                key={p.id}
                className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-4 items-center px-5 py-4 hover:bg-gray-50/60 transition-colors"
              >
                {/* Nome + detalhes */}
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 truncate">{p.nome}</p>
                  <p className="text-xs text-gray-400 mt-0.5 capitalize">
                    {p.categoria} · {p.material}
                  </p>
                </div>

                {/* Custo total */}
                <span className="text-sm text-gray-700 text-right whitespace-nowrap">
                  {moeda(p.custoTotal)}
                </span>

                {/* Preço de venda */}
                <span className="text-sm font-medium text-gray-800 text-right whitespace-nowrap">
                  {moeda(p.precoVenda)}
                </span>

                {/* Margem */}
                <span className="text-sm text-green-600 font-medium text-right whitespace-nowrap">
                  {margem(p.precoVenda, p.custoTotal)}
                </span>

                {/* Badge de status */}
                <span
                  className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                    p.status === "disponivel"
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {p.status === "disponivel" ? "Disponível" : "Vendido"}
                </span>

                {/* Ação */}
                <div className="flex justify-end">
                  {p.status === "disponivel" ? (
                    <BotaoVender produto={{
                      id:         p.id,
                      nome:       p.nome,
                      precoVenda: p.precoVenda,
                      custoTotal: p.custoTotal,
                    }} />
                  ) : (
                    <span className="text-xs text-gray-300 px-3">—</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
