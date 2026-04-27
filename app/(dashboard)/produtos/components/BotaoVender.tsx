"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { calcularTaxaPagamento, calcularLucro, calcularMargem, type FormaPagamento } from "@/lib/calculos";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Produto = {
  id:         number;
  nome:       string;
  precoVenda: number;
  custoTotal: number;
};

type Estado = "idle" | "carregando" | "sucesso" | "erro";

type ResultadoVenda = {
  precoVenda:    number;
  taxaPagamento: number;
  lucro:         number;
};

// ─── Constantes ───────────────────────────────────────────────────────────────

const FORMAS: { valor: FormaPagamento; label: string; icone: string }[] = [
  { valor: "pix",      label: "PIX",       icone: "⚡" },
  { valor: "dinheiro", label: "Dinheiro",  icone: "💵" },
  { valor: "cartao",   label: "Cartão",    icone: "💳" },
];

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function BotaoVender({ produto }: { produto: Produto }) {
  const router = useRouter();

  const [aberto,    setAberto]    = useState(false);
  const [forma,     setForma]     = useState<FormaPagamento>("pix");
  const [estado,    setEstado]    = useState<Estado>("idle");
  const [erroMsg,   setErroMsg]   = useState("");
  const [resultado, setResultado] = useState<ResultadoVenda | null>(null);

  // Prévia calculada localmente conforme forma selecionada
  const taxaPrevia  = calcularTaxaPagamento(produto.precoVenda, forma);
  const lucroPrevia = calcularLucro(produto.precoVenda, produto.custoTotal, taxaPrevia);
  const margemPrevia = calcularMargem(lucroPrevia, produto.precoVenda);

  function abrir() {
    setAberto(true);
    setForma("pix");
    setEstado("idle");
    setErroMsg("");
    setResultado(null);
  }

  function fechar() {
    setAberto(false);
    // Se vendeu com sucesso, atualiza a página (produtos + dashboard via router.refresh)
    if (estado === "sucesso") {
      router.refresh();
    }
  }

  async function confirmar() {
    setEstado("carregando");
    setErroMsg("");

    try {
      const res = await fetch("/api/vendas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ produtoId: produto.id, formaPagamento: forma }),
      });

      const json = await res.json();

      if (!res.ok) {
        setErroMsg(json.error ?? "Erro ao registrar venda");
        setEstado("erro");
        return;
      }

      setResultado({
        precoVenda:    json.data.precoVenda,
        taxaPagamento: json.data.taxaPagamento,
        lucro:         json.data.lucro,
      });
      setEstado("sucesso");
    } catch {
      setErroMsg("Erro de conexão. Tente novamente.");
      setEstado("erro");
    }
  }

  return (
    <>
      {/* Botão na tabela */}
      <button
        onClick={abrir}
        className="text-xs font-semibold text-amber-600 hover:text-amber-700 border border-amber-300 hover:border-amber-400 px-3 py-1.5 rounded-lg transition-colors active:scale-95"
      >
        Vender
      </button>

      {/* Modal */}
      {aberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop — só fecha se ainda não confirmou */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={estado !== "carregando" ? fechar : undefined}
          />

          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">

            {/* ── Estado: confirmação ─────────────────────────────────────── */}
            {estado !== "sucesso" && (
              <>
                <div className="px-6 pt-6 pb-4 border-b border-gray-100">
                  <h3 className="text-base font-bold text-gray-800">Registrar venda</h3>
                  <p className="text-sm text-gray-500 mt-0.5 truncate">{produto.nome}</p>
                </div>

                <div className="px-6 py-5 space-y-5">
                  {/* Seleção de forma de pagamento */}
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                      Forma de pagamento
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {FORMAS.map(({ valor, label, icone }) => (
                        <button
                          key={valor}
                          type="button"
                          onClick={() => setForma(valor)}
                          disabled={estado === "carregando"}
                          className={`flex flex-col items-center gap-1 py-3 rounded-xl text-sm font-medium border transition-all ${
                            forma === valor
                              ? "bg-amber-500 border-amber-500 text-white shadow-md scale-105"
                              : "bg-white border-gray-200 text-gray-600 hover:border-amber-300"
                          }`}
                        >
                          <span className="text-lg">{icone}</span>
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Prévia financeira */}
                  <div className="bg-gray-50 rounded-xl divide-y divide-gray-100 text-sm overflow-hidden">
                    <div className="flex justify-between items-center px-4 py-2.5">
                      <span className="text-gray-500">Preço de venda</span>
                      <span className="font-semibold text-gray-800">{moeda(produto.precoVenda)}</span>
                    </div>
                    <div className="flex justify-between items-center px-4 py-2.5">
                      <span className="text-gray-500">Custo total</span>
                      <span className="text-gray-600">{moeda(produto.custoTotal)}</span>
                    </div>
                    <div className="flex justify-between items-center px-4 py-2.5">
                      <span className="text-gray-500">
                        Taxa {forma === "cartao" ? "(5% cartão)" : "(sem taxa)"}
                      </span>
                      <span className={taxaPrevia > 0 ? "text-red-500" : "text-gray-400"}>
                        {taxaPrevia > 0 ? `- ${moeda(taxaPrevia)}` : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-4 py-3 bg-white">
                      <span className="font-semibold text-gray-700">Lucro estimado</span>
                      <div className="text-right">
                        <span className={`font-bold text-base ${lucroPrevia >= 0 ? "text-green-600" : "text-red-500"}`}>
                          {moeda(lucroPrevia)}
                        </span>
                        <span className="text-xs text-gray-400 ml-1">
                          ({margemPrevia.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mensagem de erro */}
                  {estado === "erro" && (
                    <p className="text-xs text-red-500 text-center">{erroMsg}</p>
                  )}

                  {/* Ações */}
                  <div className="flex gap-3">
                    <button
                      onClick={fechar}
                      disabled={estado === "carregando"}
                      className="flex-1 border border-gray-200 text-gray-600 text-sm font-medium py-2.5 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={confirmar}
                      disabled={estado === "carregando"}
                      className="flex-1 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      {estado === "carregando" ? (
                        <>
                          <span className="inline-block w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                          Salvando…
                        </>
                      ) : (
                        "Confirmar venda"
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* ── Estado: sucesso ─────────────────────────────────────────── */}
            {estado === "sucesso" && resultado && (
              <div className="px-6 py-8 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-14 h-14 bg-green-100 rounded-full text-2xl mb-1">
                  ✅
                </div>
                <div>
                  <p className="font-bold text-gray-800 text-base">Venda registrada!</p>
                  <p className="text-sm text-gray-500 mt-0.5">{produto.nome}</p>
                </div>

                <div className="bg-gray-50 rounded-xl divide-y divide-gray-100 text-sm text-left overflow-hidden">
                  <div className="flex justify-between px-4 py-2.5">
                    <span className="text-gray-500">Recebido</span>
                    <span className="font-semibold">{moeda(resultado.precoVenda)}</span>
                  </div>
                  {resultado.taxaPagamento > 0 && (
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-gray-500">Taxa</span>
                      <span className="text-red-500">- {moeda(resultado.taxaPagamento)}</span>
                    </div>
                  )}
                  <div className="flex justify-between px-4 py-3 bg-white">
                    <span className="font-semibold text-gray-700">Lucro</span>
                    <span className="font-bold text-green-600 text-base">{moeda(resultado.lucro)}</span>
                  </div>
                </div>

                <button
                  onClick={fechar}
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors mt-2"
                >
                  Fechar
                </button>
              </div>
            )}

          </div>
        </div>
      )}
    </>
  );
}
