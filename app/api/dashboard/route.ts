import { prisma } from "@/lib/prisma";
import { calcularMargem } from "@/lib/calculos";
import { ok, erro } from "@/lib/api";

// GET /api/dashboard
export async function GET() {
  try {
    const [agregacaoVendas, agregacaoEstoque] = await Promise.all([
      // Soma e contagem direto no banco — sem trazer linhas para memória
      prisma.venda.aggregate({
        _sum: {
          precoVenda: true,
          custoTotal: true,
          taxaPagamento: true,
          lucro: true,
        },
        _count: { id: true },
      }),

      // Soma dos custos e contagem dos produtos ainda disponíveis
      prisma.produto.aggregate({
        where: { status: "disponivel" },
        _sum: { custoTotal: true },
        _count: { id: true },
      }),
    ]);

    const totalVendas = agregacaoVendas._sum.precoVenda ?? 0;
    const totalCustos = agregacaoVendas._sum.custoTotal ?? 0;
    const totalTaxas = agregacaoVendas._sum.taxaPagamento ?? 0;
    const lucroTotal = agregacaoVendas._sum.lucro ?? 0;
    const quantidadeVendas = agregacaoVendas._count.id;

    // margem média calculada via função centralizada (lucro acumulado / faturamento)
    const margemMedia =
      totalVendas > 0
        ? Math.round(calcularMargem(lucroTotal, totalVendas) * 100) / 100
        : 0;

    const quantidadeProdutosDisponiveis = agregacaoEstoque._count.id;
    const valorEmEstoque = agregacaoEstoque._sum.custoTotal ?? 0;

    return ok({
      totalVendas,
      totalCustos,
      totalTaxas,
      lucroTotal,
      margemMedia,
      quantidadeVendas,
      quantidadeProdutosDisponiveis,
      valorEmEstoque,
    });
  } catch {
    return erro("Erro ao buscar dados do dashboard", 500);
  }
}
