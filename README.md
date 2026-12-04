# ERP Micro-SaaS — Gestão de Figurinhas das Copas do Mundo

Sistema completo para gestão de estoque, vendas e finanças de figurinhas das Copas do Mundo (2010–2026), preparado para deploy contínuo via GitHub → Vercel com Supabase.

## 🚀 Stack Tecnológica

- **Frontend**: React 19 + TypeScript + Vite
- **Estilização**: Tailwind CSS v4
- **Ícones**: Lucide React
- **Roteamento**: React Router DOM v7
- **Backend/Auth/DB**: Supabase (PostgreSQL + Auth + RLS)
- **Deploy**: GitHub Actions → Vercel (SPA)

## 📋 Funcionalidades

- **Autenticação**: Email/Password + Magic Link via Supabase Auth
- **RBAC**: Dois papéis — `admin` (acesso total) e `operator` (estoque/movimentações)
- **Catálogo**: 5 Copas (2010, 2014, 2018, 2022, 2026) com categorias modernas
- **Estoque**: Gestão por sala com quantidades e condições
- **Movimentações**: Entrada, saída, troca, venda, presente, transferência
- **Financeiro**: Receitas/despesas vinculadas a movimentações (apenas admin)
- **Wishlist**: Lista de desejos por usuário com prioridades
- **Álbuns**: Acompanhamento de progresso por seleção

## 🎯 Público-Alvo & Acessibilidade

- Interface **exclusivamente clara** (`#F8FAFC`)
- Tipografia mínima **16px** (`text-base`)
- Botões grandes (`py-3 px-6`) — alvos de toque ≥ 44×44px
- **Ícones sempre com rótulos de texto** visíveis
- Contraste AA (WCAG) em todos os elementos

## 📁 Estrutura do Projeto

```
erp-figurinhas/
├── src/
│   ├── components/
│   │   ├── ui/          # Button, Input, Card, Modal, Table, Badge, Toast
│   │   └── layout/      # Sidebar, Header, ProtectedRoute, RoleGuard
│   ├── pages/           # Dashboard, MeusAlbuns, Estoque, Movimentacao, Financeiro, Wishlist, Onboarding
│   ├── services/        # supabaseClient, authService, stockService, financeService
│   ├── data/            # catalogs.ts (catálogos JSON 2010–2026)
│   ├── types/           # index.ts (tipagens TypeScript globais)
│   └── hooks/           # useAuth, usePermissions, useCatalog
├── supabase/
│   └── migrations/      # 001_init_schema.sql, 002_seed_catalog.sql
├── .env.example         # Variáveis de ambiente
├── vercel.json          # Configuração SPA para Vercel
└── CLAUDE.md            # Regras inegociáveis do projeto
```

## ⚙️ Configuração Inicial

### 1. Clone e instale dependências

```bash
cd erp-figurinhas
npm install
```

### 2. Configure variáveis de ambiente

```bash
cp .env.example .env
```

Edite `.env` com suas credenciais do Supabase:
```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
```

### 3. Configure o Supabase

1. Crie um projeto no [Supabase](https://supabase.com)
2. No **SQL Editor**, execute as migrações em ordem:
   - `supabase/migrations/001_init_schema.sql`
   - `supabase/migrations/002_seed_catalog.sql`
3. Em **Authentication > Settings**, habilite:
   - Email/Password
   - Email Confirmations (opcional para desenvolvimento)
4. Copie a **URL** e **anon key** para o `.env`

### 4. Rode em desenvolvimento

```bash
npm run dev
```

Acesse `http://localhost:5173`

## 🏗️ Build e Deploy

### Build local

```bash
npm run build
npm run preview
```

### Deploy no Vercel

1. Conecte o repositório no [Vercel](https://vercel.com)
2. Configure as variáveis de ambiente:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy automático a cada push na `main`

## 🔐 Regras de Negócio (Resumo)

| Regra | Descrição |
|-------|-----------|
| **Recorte Temporal** | Apenas Copas 2010, 2014, 2018, 2022, 2026 |
| **Numeração** | Sigla + número (ex: `BRA 10`, `FWC 00`) |
| **Categorias** | Comum, Brilhante, Atualização, Extras (Base/Bronze/Prata/Ouro) |
| **RBAC** | `admin` = total; `operator` = apenas estoque/movimentações |
| **Bloqueio Amigável** | Operador vê aviso inline (não quebra app) ao acessar área restrita |

## 📝 Licença

Projeto privado — Micro-SaaS para gestão de coleções de figurinhas.