import { prisma } from "@/lib/prisma";
import { calcularCustoTotal } from "@/lib/calculos";
import { ok, erro, validarProdutoPatch } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// GET /api/produtos/:id
export async function GET(_req: Request, { params }: Params) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return erro("ID inválido", 400);

    const produto = await prisma.produto.findUnique({
      where: { id },
      include: { venda: true },
    });

    if (!produto) return erro("Produto não encontrado", 404);

    return ok(produto);
  } catch {
    return erro("Erro ao buscar produto", 500);
  }
}

// PATCH /api/produtos/:id
export async function PATCH(req: Request, { params }: Params) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return erro("ID inválido", 400);

    const body = await req.json();

    const { valido, erros, campos } = validarProdutoPatch(body);
    if (!valido) return erro(erros.join(" | "), 422, campos);

    // Busca o produto atual para não sobrescrever campos não enviados
    const atual = await prisma.produto.findUnique({ where: { id } });
    if (!atual) return erro("Produto não encontrado", 404);

    if (atual.status === "vendido") {
      return erro("Produto já vendido não pode ser editado", 409);
    }

    const precoCustoBase = body.precoCustoBase ?? atual.precoCustoBase;
    const custoFreteRateado = body.custoFreteRateado ?? atual.custoFreteRateado;
    const custoEmbalagem = body.custoEmbalagem ?? atual.custoEmbalagem;

    const custoTotal = calcularCustoTotal({
      precoCustoBase,
      custoFreteRateado,
      custoEmbalagem,
    });

    const produto = await prisma.produto.update({
      where: { id },
      data: {
        nome: body.nome ? String(body.nome).trim() : undefined,
        categoria: body.categoria ? String(body.categoria).trim() : undefined,
        material: body.material ? String(body.material).trim() : undefined,
        precoCustoBase,
        custoFreteRateado,
        custoEmbalagem,
        custoTotal,
        precoVenda: body.precoVenda ?? atual.precoVenda,
      },
    });

    return ok(produto);
  } catch {
    return erro("Erro ao atualizar produto", 500);
  }
}

// DELETE /api/produtos/:id
export async function DELETE(_req: Request, { params }: Params) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return erro("ID inválido", 400);

    const produto = await prisma.produto.findUnique({ where: { id } });
    if (!produto) return erro("Produto não encontrado", 404);

    if (produto.status === "vendido") {
      return erro("Produto vendido não pode ser removido", 409);
    }

    await prisma.produto.delete({ where: { id } });
    return ok({ id, removido: true });
  } catch {
    return erro("Erro ao remover produto", 500);
  }
}
