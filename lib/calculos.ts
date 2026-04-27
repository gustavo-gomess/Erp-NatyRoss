// Funções de cálculo do ERP Joias
// Todas as funções são puras: mesmo input sempre produz o mesmo output.

// ─── Produto ─────────────────────────────────────────────────────────────────

type InputCustoTotal = {
  precoCustoBase: number;
  custoFreteRateado: number;
  custoEmbalagem: number;
};

export function calcularCustoTotal({
  precoCustoBase,
  custoFreteRateado,
  custoEmbalagem,
}: InputCustoTotal): number {
  return precoCustoBase + custoFreteRateado + custoEmbalagem;
}

// ─── Venda ───────────────────────────────────────────────────────────────────

export type FormaPagamento = "pix" | "dinheiro" | "cartao";

export function calcularTaxaPagamento(
  precoVenda: number,
  formaPagamento: FormaPagamento
): number {
  if (formaPagamento === "cartao") {
    return precoVenda * 0.05;
  }
  return 0;
}

export function calcularLucro(
  precoVenda: number,
  custoTotal: number,
  taxaPagamento: number
): number {
  return precoVenda - custoTotal - taxaPagamento;
}

export function calcularMargem(lucro: number, precoVenda: number): number {
  if (precoVenda === 0) return 0;
  return (lucro / precoVenda) * 100;
}

// ─── Preço sugerido por margem desejada ──────────────────────────────────────

/**
 * Calcula o preço de venda mínimo para atingir uma margem desejada.
 * Fórmula: precoVenda = custoTotal / (1 - margemDesejada)
 *
 * @param custoTotal - custo total do produto
 * @param margemDesejada - margem em fração (ex: 0.4 para 40%)
 */
export function calcularPrecoSugerido(
  custoTotal: number,
  margemDesejada: number
): number {
  if (margemDesejada >= 1) return 0;
  return custoTotal / (1 - margemDesejada);
}
