import { prisma } from "@/lib/prisma";
import {
  calcularTaxaPagamento,
  calcularLucro,
  type FormaPagamento,
} from "@/lib/calculos";
import { ok, erro, validarVenda } from "@/lib/api";

// GET /api/vendas?mes=2026-04  ou  ?dia=2026-04-24
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mes = searchParams.get("mes");
    const dia = searchParams.get("dia");

    let dataInicio: Date | undefined;
    let dataFim: Date | undefined;

    if (dia) {
      dataInicio = new Date(`${dia}T00:00:00`);
      dataFim = new Date(`${dia}T23:59:59`);
    } else if (mes) {
      const [ano, m] = mes.split("-").map(Number);
      dataInicio = new Date(ano, m - 1, 1);
      dataFim = new Date(ano, m, 0, 23, 59, 59);
    }

    const vendas = await prisma.venda.findMany({
      where:
        dataInicio && dataFim
          ? { dataVenda: { gte: dataInicio, lte: dataFim } }
          : undefined,
      include: { produto: true },
      orderBy: { dataVenda: "desc" },
    });

    return ok(vendas);
  } catch {
    return erro("Erro ao buscar vendas", 500);
  }
}

// POST /api/vendas
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // 1. Validar campos obrigatórios e tipos
    const { valido, erros, campos } = validarVenda(body);
    if (!valido) return erro(erros.join(" | "), 422, campos);

    const produtoId = body.produtoId as number;
    const formaPagamento = body.formaPagamento as FormaPagamento;

    // 2. Buscar produto e verificar existência
    const produto = await prisma.produto.findUnique({
      where: { id: produtoId },
    });

    if (!produto) {
      return erro("Produto não encontrado", 404, ["produtoId"]);
    }

    // 3. Garantir que o produto está disponível
    //    (verificação em nível de aplicação — a constraint @unique na tabela
    //     Venda age como segunda camada de proteção contra condições de corrida)
    if (produto.status === "vendido") {
      return erro("Este produto já foi vendido e não pode ser vendido novamente", 409);
    }

    // 4. Calcular valores — snapshot do momento da venda
    const { precoVenda, custoTotal } = produto;

    const taxaPagamento = calcularTaxaPagamento(precoVenda, formaPagamento);
    const lucro = calcularLucro(precoVenda, custoTotal, taxaPagamento);

    // 5. Persistir venda + atualizar status em uma transação atômica
    const [venda] = await prisma.$transaction([
      prisma.venda.create({
        data: {
          produtoId,
          precoVenda,
          custoTotal,
          formaPagamento,
          taxaPagamento,
          lucro,
        },
        include: { produto: true },
      }),
      prisma.produto.update({
        where: { id: produtoId },
        data: { status: "vendido" },
      }),
    ]);

    return ok(venda, 201);
  } catch (err) {
    // Constraint @unique do banco: dois pedidos simultâneos para o mesmo produto
    if (
      err instanceof Error &&
      err.message.includes("Unique constraint failed")
    ) {
      return erro("Este produto já foi vendido e não pode ser vendido novamente", 409);
    }
    return erro("Erro ao registrar venda", 500);
  }
}
