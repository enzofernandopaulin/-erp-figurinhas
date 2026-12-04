# CLAUDE.md — Regras Inegociáveis do Projeto ERP Micro-SaaS de Figurinhas

Este documento define as **regras obrigatórias** para todas as etapas de desenvolvimento deste projeto. Qualquer alteração deve respeitar estritamente estas diretrizes.

---

## 1. Público-Alvo & Acessibilidade (Usuários 40+)

- **Fundo exclusivamente claro**: `#F8FAFC` (off-white) — **nunca** modo escuro.
- **Contraste alto**: Texto principal `#1E293B` (slate-800) sobre fundo `#F8FAFC`.
- **Tipografia mínima**: `16px` (`text-base` no Tailwind) para todo texto corrido.
- **Botões grandes**: `py-3 px-6` (padding vertical 12px, horizontal 24px) — alvos de toque amplos.
- **Ícones sempre com rótulo**: Todo ícone (`lucide-react`) **deve** ter texto adjacente visível (ex: `<Button><Icon /> Salvar</Button>`). Nada de tooltips apenas.
- **Espaçamento generoso**: `gap-4` entre elementos, `p-6` em cards, `space-y-4` em listas.

---

## 2. Recorte Temporal & Catálogo

**Copas permitidas (apenas estas 5 edições):**
| Ano | Sigla | País-Sede |
|-----|-------|-----------|
| 2010 | ZAF | África do Sul |
| 2014 | BRA | Brasil |
| 2018 | RUS | Rússia |
| 2022 | QAT | Catar |
| 2026 | FWC | EUA/Canadá/México (Future World Cup) |

**Numeração de figurinhas:** Sigla da seleção + número sequencial (ex: `BRA 10`, `ARG 07`, `FWC 00`).

**Categorias modernas (hierarquia de raridade):**
1. **Comum** (Base)
2. **Brilhante / Foil** (Shiny)
3. **Atualização** (Update / Mid-tournament)
4. **Extras / Legends** — subdivididas em:
   - Base
   - Bronze
   - Prata
   - Ouro

---

## 3. Permissões — RBAC (Dois Papéis por Sala)

| Papel | Acesso |
|-------|--------|
| `admin` | **Total** — Estoque, Movimentações, Financeiro, Wishlist, Configurações, Usuários |
| `operator` | **Restrito** — Apenas **Estoque** e **Movimentações** (entrada/saída/transferência) |

**Regra de bloqueio amigável:**
- Se `operator` tentar acessar rota restrita (`/financeiro`, `/configuracoes`, `/usuarios`), **não** redirecionar para login nem quebrar a aplicação.
- Exibir **inline** um card de aviso (amarelo/âmbar) com:
  - Ícone `AlertTriangle` + texto: `"Acesso restrito: esta área é exclusiva para administradores."`
  - Botão `"Voltar ao Dashboard"` que leva à rota permitida mais próxima.
- Manter o layout (sidebar/header) intacto para não desorientar o usuário.

---

## 4. Stack Tecnológica Obrigatória

| Camada | Tecnologia |
|--------|------------|
| Frontend | React 19 + TypeScript + Vite |
| Estilização | Tailwind CSS v4 (config via `@theme` / CSS variables) |
| Ícones | `lucide-react` |
| Roteamento | `react-router-dom` v7 |
| Backend / Auth / DB | Supabase (`@supabase/supabase-js` v2) |
| Deploy | GitHub Actions → Vercel (SPA rewrites) |
| Lint | `oxlint` (já configurado no template) |

---

## 5. Estrutura de Pastas (Clean Architecture)

```
src/
├── components/
│   ├── ui/          # Botões, Inputs, Cards, Modals, Tabels, Badges, Toasts
│   └── layout/      # Sidebar, Header, ProtectedRoute, RoleGuard
├── pages/           # Dashboard, MeusAlbuns, Estoque, Movimentacao, Financeiro, Wishlist, Onboarding
├── services/        # supabaseClient, authService, albumService, stockService, financeService
├── data/            # catalogos JSON (2010–2026), seeds, constants
├── types/           # Tipagens TypeScript globais (User, Album, Sticker, Movement, Transaction, Role)
└── hooks/           # useAuth, usePermissions, useCatalog (opcional)
supabase/
└── migrations/      # Scripts SQL versionados (001_init.sql, 002_rls.sql, ...)
```

---

## 6. Convenções de Código

- **Arquivos**: `PascalCase` para componentes (`Button.tsx`), `camelCase` para hooks/utils (`useAuth.ts`).
- **Componentes UI**: Exportar como `named export` + `default export` do componente principal.
- **Tipos**: Definidos em `src/types/index.ts`; importar via `import type { Sticker } from '@/types'`.
- **Caminhos absolutos**: Configurar `@/` no `tsconfig.json` apontando para `src/`.
- **Supabase Client**: Instância única em `src/services/supabaseClient.ts` (singleton).
- **Variáveis de ambiente**: Apenas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no client-side.

---

## 7. Banco de Dados — Tabelas Principais (Supabase/PostgreSQL)

```sql
-- Perfis de usuário (extends auth.users)
profiles (id uuid pk, role text check (role in ('admin','operator')), room_id uuid, full_name text, created_at)

-- Salas / Grupos de colecionadores
rooms (id uuid pk, name text, created_by uuid, created_at)

-- Catálogo mestre de figurinhas (seedado via JSON)
stickers (id uuid pk, cup_year int, team_code text, number int, category text, rarity text, image_url text, UNIQUE(cup_year, team_code, number, category))

-- Álbuns do usuário
user_albums (id uuid pk, user_id uuid, cup_year int, team_code text, progress jsonb, completed_at timestamp)

-- Estoque por sala
room_stock (id uuid pk, room_id uuid, sticker_id uuid, quantity int, condition text, location text, updated_at)

-- Movimentações (entrada, saida, troca, venda, presente)
movements (id uuid pk, room_id uuid, sticker_id uuid, type text, quantity int, user_id uuid, related_user_id uuid, price_cents int, notes text, created_at)

-- Financeiro (apenas admin)
transactions (id uuid pk, room_id uuid, movement_id uuid, type text, amount_cents int, description text, created_at)

-- Wishlist
wishlist (id uuid pk, user_id uuid, sticker_id uuid, priority int, created_at)
```

**RLS (Row Level Security):** Obrigatório em **todas** as tabelas. Policies baseadas em `room_id` do perfil do usuário autenticado.

---

## 8. Fluxo de Autenticação & Onboarding

1. **Supabase Auth** (Email/Password + Magic Link).
2. Primeiro login → **Onboarding** obrigatório:
   - Criar ou entrar em uma **Sala** (`room`).
   - Definir papel (`admin` se criador, `operator` se convidado).
3. Sessão persistida no `localStorage` via Supabase client.
4. `ProtectedRoute` verifica `session` + `profile.role` + `room_id`.

---

## 9. Deploy Contínuo (GitHub → Vercel)

- `vercel.json` com **SPA rewrites** para `index.html`.
- Variáveis de ambiente no Vercel: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- Branch `main` → Production; `develop` → Preview.
- Build command: `npm run build`; Output: `dist/`.

---

## 10. Checklist de Qualidade (Antes de cada PR)

- [ ] Build passa (`npm run build` sem erros).
- [ ] Lint passa (`npm run lint`).
- [ ] Tipagem TypeScript estrita (`tsc --noEmit`).
- [ ] Contraste AA (WCAG) em todos os textos.
- [ ] Botões ≥ 44×44px (touch target).
- [ ] Ícones **sempre** com rótulo de texto.
- [ ] RBAC testado: `operator` bloqueado amigavelmente em rotas admin.
- [ ] Migrações SQL idempotentes e versionadas em `supabase/migrations/`.

---

**Última atualização:** 2026-12-03  
**Versão:** 1.0.0  
**Responsável:** Engenharia — Micro-SaaS Figurinhas