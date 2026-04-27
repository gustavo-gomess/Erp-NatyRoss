import { prisma } from "@/lib/prisma";
import { calcularCustoTotal } from "@/lib/calculos";
import { ok, erro, validarProduto } from "@/lib/api";

// GET /api/produtos
export async function GET() {
  try {
    const produtos = await prisma.produto.findMany({
      orderBy: { createdAt: "desc" },
    });
    return ok(produtos);
  } catch {
    return erro("Erro ao buscar produtos", 500);
  }
}

// POST /api/produtos
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { valido, erros, campos } = validarProduto(body);
    if (!valido) {
      return erro(erros.join(" | "), 422, campos);
    }

    const {
      nome,
      categoria,
      material,
      precoCustoBase,
      custoFreteRateado = 0,
      custoEmbalagem = 0,
      precoVenda,
    } = body;

    const custoTotal = calcularCustoTotal({
      precoCustoBase,
      custoFreteRateado,
      custoEmbalagem,
    });

    const produto = await prisma.produto.create({
      data: {
        nome: String(nome).trim(),
        categoria: String(categoria).trim(),
        material: String(material).trim(),
        precoCustoBase,
        custoFreteRateado,
        custoEmbalagem,
        custoTotal,
        precoVenda,
        status: "disponivel",
      },
    });

    return ok(produto, 201);
  } catch {
    return erro("Erro ao cadastrar produto", 500);
  }
}
