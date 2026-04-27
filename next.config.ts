import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Necessário para que o Prisma Client funcione corretamente no ambiente
  // serverless da Vercel (evita bundling incorreto do runtime nativo)
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
