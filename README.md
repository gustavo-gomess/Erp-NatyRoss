# ERP Joias

Sistema web de gestão para revenda de joias, com:
- cadastro de produtos
- controle de estoque
- registro de vendas
- dashboard financeiro

## Rodar 100% local (Windows)

### Pré-requisitos
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js](https://nodejs.org/) 20+

### Subir tudo com 1 clique
Na raiz do projeto, execute:

```bat
iniciar-local.bat
```

Esse script:
1. sobe um PostgreSQL local via Docker (`localhost:5433`)
2. espera o banco ficar pronto
3. aplica as migrations do Prisma
4. inicia o Next.js em `http://localhost:3000`

### Parar o ambiente local

```bat
parar-local.bat
```

Isso para os containers, mas mantém os dados no volume Docker.

## Observações importantes
- O `.bat` usa banco local com estas credenciais:
  - usuário: `erp`
  - senha: `erp123`
  - banco: `erp_joias`
  - porta: `5433`
- Os dados ficam persistidos no volume Docker `erp_joias_pgdata`.
- Para resetar totalmente o banco, remova o volume no Docker Desktop.
