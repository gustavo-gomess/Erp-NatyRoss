"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { calcularCustoTotal, calcularPrecoSugerido, calcularMargem } from "@/lib/calculos";

// ─── Constantes ───────────────────────────────────────────────────────────────

const CATEGORIAS = ["anel", "colar", "brinco", "pulseira", "pingente", "outro"];
const MATERIAIS  = ["prata", "semi-joia", "ouro", "aço inox", "outro"];

type Campo = "nome" | "categoria" | "material" | "precoCustoBase" | "precoVenda";
const OBRIGATORIOS: Campo[] = ["nome", "categoria", "material", "precoCustoBase", "precoVenda"];

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Form = {
  nome:              string;
  categoria:         string;
  material:          string;
  precoCustoBase:    string;
  custoFreteRateado: string;
  custoEmbalagem:    string;
  margemDesejada:    string;
  precoVenda:        string;
};

const FORM_VAZIO: Form = {
  nome:              "",
  categoria:         "",
  material:          "",
  precoCustoBase:    "",
  custoFreteRateado: "",
  custoEmbalagem:    "",
  margemDesejada:    "",
  precoVenda:        "",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function num(s: string) {
  return parseFloat(s.replace(",", ".")) || 0;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function ModalCadastrar() {
  const router = useRouter();

  const [aberto,     setAberto]     = useState(false);
  const [form,       setForm]       = useState<Form>(FORM_VAZIO);
  const [carregando, setCarregando] = useState(false);
  const [erros,      setErros]      = useState<string[]>([]);

  // ── Derivados calculados em tempo real ──────────────────────────────────────

  const custoTotal = calcularCustoTotal({
    precoCustoBase:    num(form.precoCustoBase),
    custoFreteRateado: num(form.custoFreteRateado),
    custoEmbalagem:    num(form.custoEmbalagem),
  });

  const margemFrac    = num(form.margemDesejada) / 100;   // 40% → 0.4
  const precoSugerido = margemFrac > 0 && margemFrac < 1 && custoTotal > 0
    ? calcularPrecoSugerido(custoTotal, margemFrac)
    : 0;

  const precoVendaNum = num(form.precoVenda);
  const margemReal    = precoVendaNum > 0 && custoTotal > 0
    ? calcularMargem(precoVendaNum - custoTotal, precoVendaNum)
    : 0;

  // Quando o preço sugerido muda, preenche o campo automaticamente
  useEffect(() => {
    if (precoSugerido > 0) {
      setForm((f) => ({ ...f, precoVenda: precoSugerido.toFixed(2) }));
    }
  }, [precoSugerido]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  function campo(key: keyof Form) {
    return {
      value: form[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const valor = e.target.value;
        setForm((f) => {
          const novo = { ...f, [key]: valor };
          // Se o usuário editar o preço manualmente, limpa a margem desejada
          if (key === "precoVenda") novo.margemDesejada = "";
          // Se o usuário editar a margem, o preço será recalculado pelo useEffect
          return novo;
        });
      },
    };
  }

  function fechar() {
    setAberto(false);
    setForm(FORM_VAZIO);
    setErros([]);
  }

  function aplicarSugestao() {
    if (precoSugerido > 0) {
      setForm((f) => ({ ...f, precoVenda: precoSugerido.toFixed(2) }));
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();

    // Validação local
    const camposVazios = OBRIGATORIOS.filter((c) => !form[c]);
    if (camposVazios.length > 0) {
      setErros(camposVazios);
      return;
    }

    setCarregando(true);
    setErros([]);

    try {
      const res = await fetch("/api/produtos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome:              form.nome.trim(),
          categoria:         form.categoria,
          material:          form.material,
          precoCustoBase:    num(form.precoCustoBase),
          custoFreteRateado: num(form.custoFreteRateado),
          custoEmbalagem:    num(form.custoEmbalagem),
          precoVenda:        num(form.precoVenda),
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        setErros(json.campos ?? ["erro"]);
        return;
      }

      fechar();
      router.refresh();
    } finally {
      setCarregando(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <button
        onClick={() => setAberto(true)}
        className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all"
      >
        + Cadastrar produto
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={fechar} />

          {/* Modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col">

            {/* Header fixo */}
            <div className="shrink-0 border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <h2 className="text-lg font-bold text-gray-800">Cadastrar produto</h2>
              <button onClick={fechar} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
            </div>

            <form onSubmit={salvar} className="overflow-y-auto px-6 py-5 space-y-5">

              {/* Nome */}
              <div>
                <label className="label">Nome *</label>
                <input
                  {...campo("nome")}
                  placeholder="Ex: Anel Prata 925"
                  className={`input ${erros.includes("nome") ? "border-red-400 focus:border-red-400" : ""}`}
                />
              </div>

              {/* Categoria + Material */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Categoria *</label>
                  <select
                    {...campo("categoria")}
                    className={`input ${erros.includes("categoria") ? "border-red-400" : ""}`}
                  >
                    <option value="">Selecione</option>
                    {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Material *</label>
                  <select
                    {...campo("material")}
                    className={`input ${erros.includes("material") ? "border-red-400" : ""}`}
                  >
                    <option value="">Selecione</option>
                    {MATERIAIS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              {/* Custos */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Custos</p>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="label">Custo base *</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">R$</span>
                      <input
                        {...campo("precoCustoBase")}
                        type="number" min="0" step="0.01" placeholder="0,00"
                        className={`input pl-8 ${erros.includes("precoCustoBase") ? "border-red-400" : ""}`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Frete rateado</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">R$</span>
                      <input {...campo("custoFreteRateado")} type="number" min="0" step="0.01" placeholder="0,00" className="input pl-8" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Embalagem</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">R$</span>
                      <input {...campo("custoEmbalagem")} type="number" min="0" step="0.01" placeholder="0,00" className="input pl-8" />
                    </div>
                  </div>
                </div>

                {/* Custo total calculado */}
                {custoTotal > 0 && (
                  <div className="flex items-center justify-between pt-1 border-t border-gray-200">
                    <span className="text-xs text-gray-400">Custo total calculado</span>
                    <span className="text-sm font-bold text-gray-700">{moeda(custoTotal)}</span>
                  </div>
                )}
              </div>

              {/* Precificação */}
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 space-y-3">
                <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Precificação</p>

                {/* Margem desejada */}
                <div>
                  <label className="label">Margem desejada (opcional)</label>
                  <div className="relative">
                    <input
                      {...campo("margemDesejada")}
                      type="number" min="1" max="99" step="0.5" placeholder="Ex: 40"
                      className="input pr-8"
                      disabled={custoTotal === 0}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">%</span>
                  </div>
                  {custoTotal === 0 && (
                    <p className="text-xs text-gray-400 mt-1">Preencha os custos primeiro para usar esta opção.</p>
                  )}
                </div>

                {/* Sugestão de preço */}
                {precoSugerido > 0 && (
                  <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2.5 border border-amber-200">
                    <div>
                      <p className="text-xs text-gray-500">Preço sugerido</p>
                      <p className="text-base font-bold text-amber-600">{moeda(precoSugerido)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={aplicarSugestao}
                      className="text-xs font-semibold text-amber-600 hover:text-amber-700 border border-amber-300 hover:border-amber-400 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Usar este preço
                    </button>
                  </div>
                )}

                {/* Preço de venda */}
                <div>
                  <label className="label">Preço de venda *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">R$</span>
                    <input
                      {...campo("precoVenda")}
                      type="number" min="0" step="0.01" placeholder="0,00"
                      className={`input pl-8 ${erros.includes("precoVenda") ? "border-red-400" : ""}`}
                    />
                  </div>

                  {/* Prévia da margem real */}
                  {precoVendaNum > 0 && custoTotal > 0 && (
                    <div className={`mt-1.5 text-xs flex gap-1 ${margemReal < 0 ? "text-red-500" : "text-green-600"}`}>
                      <span>Margem real:</span>
                      <span className="font-bold">{margemReal.toFixed(1)}%</span>
                      {margemReal < 0 && <span>(preço abaixo do custo!)</span>}
                    </div>
                  )}
                </div>
              </div>

              {/* Erro geral */}
              {erros.length > 0 && (
                <p className="text-xs text-red-500">
                  Preencha os campos obrigatórios antes de salvar.
                </p>
              )}

              {/* Ações — ficam fixas no rodapé */}
              <div className="flex gap-3 pt-1 pb-1">
                <button
                  type="button"
                  onClick={fechar}
                  className="flex-1 border border-gray-200 text-gray-600 text-sm font-medium py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={carregando}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors"
                >
                  {carregando ? "Salvando…" : "Salvar produto"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </>
  );
}
