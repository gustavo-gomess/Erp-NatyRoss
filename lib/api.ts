// Utilitários para respostas e validação nas API routes

import { NextResponse } from "next/server";

// ─── Tipos de resposta ────────────────────────────────────────────────────────

export type ApiSuccess<T> = { data: T };
export type ApiError = { error: string; campos?: string[] };

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data } satisfies ApiSuccess<T>, { status });
}

export function erro(mensagem: string, status = 400, campos?: string[]) {
  return NextResponse.json(
    { error: mensagem, ...(campos ? { campos } : {}) } satisfies ApiError,
    { status }
  );
}

// ─── Validação de produto ─────────────────────────────────────────────────────

export type ProdutoInput = {
  nome: string;
  categoria: string;
  material: string;
  precoCustoBase: number;
  custoFreteRateado?: number;
  custoEmbalagem?: number;
  precoVenda: number;
};

export type ProdutoPatchInput = Partial<ProdutoInput>;

type CampoNumerico = "precoCustoBase" | "custoFreteRateado" | "custoEmbalagem" | "precoVenda";

const CAMPOS_OBRIGATORIOS: (keyof ProdutoInput)[] = [
  "nome",
  "categoria",
  "material",
  "precoCustoBase",
  "precoVenda",
];

const CAMPOS_NUMERICOS: CampoNumerico[] = [
  "precoCustoBase",
  "custoFreteRateado",
  "custoEmbalagem",
  "precoVenda",
];

export function validarProduto(body: Record<string, unknown>): {
  valido: boolean;
  erros: string[];
  campos: string[];
} {
  const erros: string[] = [];
  const campos: string[] = [];

  // Campos obrigatórios ausentes
  for (const campo of CAMPOS_OBRIGATORIOS) {
    if (body[campo] === undefined || body[campo] === null || body[campo] === "") {
      erros.push(`Campo obrigatório ausente: "${campo}"`);
      campos.push(campo);
    }
  }

  // Campos numéricos com valor inválido (quando presentes)
  for (const campo of CAMPOS_NUMERICOS) {
    const valor = body[campo];
    if (valor !== undefined && (typeof valor !== "number" || isNaN(valor) || valor < 0)) {
      erros.push(`"${campo}" deve ser um número positivo`);
      if (!campos.includes(campo)) campos.push(campo);
    }
  }

  return { valido: erros.length === 0, erros, campos };
}

// ─── Validação de venda ───────────────────────────────────────────────────────

const FORMAS_PAGAMENTO_VALIDAS = ["pix", "dinheiro", "cartao"] as const;

export function validarVenda(body: Record<string, unknown>): {
  valido: boolean;
  erros: string[];
  campos: string[];
} {
  const erros: string[] = [];
  const campos: string[] = [];

  if (!body.produtoId || typeof body.produtoId !== "number" || !Number.isInteger(body.produtoId) || body.produtoId <= 0) {
    erros.push('"produtoId" deve ser um número inteiro positivo');
    campos.push("produtoId");
  }

  if (!body.formaPagamento || !FORMAS_PAGAMENTO_VALIDAS.includes(body.formaPagamento as never)) {
    erros.push(`"formaPagamento" deve ser um de: ${FORMAS_PAGAMENTO_VALIDAS.join(", ")}`);
    campos.push("formaPagamento");
  }

  return { valido: erros.length === 0, erros, campos };
}

// ─────────────────────────────────────────────────────────────────────────────

export function validarProdutoPatch(body: Record<string, unknown>): {
  valido: boolean;
  erros: string[];
  campos: string[];
} {
  const erros: string[] = [];
  const campos: string[] = [];

  // No PATCH, valida apenas os campos que forem enviados
  for (const campo of CAMPOS_NUMERICOS) {
    const valor = body[campo];
    if (valor !== undefined && (typeof valor !== "number" || isNaN(valor) || valor < 0)) {
      erros.push(`"${campo}" deve ser um número positivo`);
      campos.push(campo);
    }
  }

  const camposTexto: (keyof ProdutoInput)[] = ["nome", "categoria", "material"];
  for (const campo of camposTexto) {
    const valor = body[campo];
    if (valor !== undefined && (typeof valor !== "string" || valor.trim() === "")) {
      erros.push(`"${campo}" deve ser um texto não vazio`);
      campos.push(campo);
    }
  }

  return { valido: erros.length === 0, erros, campos };
}
