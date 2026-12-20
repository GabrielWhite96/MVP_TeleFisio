# Fisionotes

Sistema de gestão para fisioterapeutas no Brasil: agenda, prontuário eletrônico, planos de tratamento, exercícios em casa, check-in, relatórios em PDF, financeiro, ferramentas clínicas e teleconsulta. Cada assinatura é de um fisioterapeuta. As modalidades de atendimento são teleconsulta e visita domiciliar. Pacientes e cuidadores entram por convite, sem pagar.

Site: [fisionotes.com.br](https://fisionotes.com.br). Plano: R$ 29,90 por mês, com 7 dias grátis.

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, componentes no estilo shadcn/ui
- **App móvel:** Capacitor (iOS e Android), assinatura pela loja com RevenueCat
- **Backend:** Supabase (PostgreSQL, Auth, RLS, Edge Functions)
- **Pagamentos:** Stripe no site, App Store e Google Play no app
- **Arquitetura:** Feature-Sliced Design

## Papéis e fluxos

### Fisioterapeuta
1. Assina em `/assinar` com nome completo e e-mail. `/auth/signup` redireciona para essa página.
2. Conclui o checkout da Stripe, com 7 dias grátis. O webhook `stripe-webhook` cria a conta e envia o e-mail de acesso.
3. Entra em `/auth/login`, define disponibilidade, cadastra pacientes, agenda consultas, registra avaliação e evolução, prescreve exercícios e acompanha check-ins.
4. Gerencia a assinatura em `/physio/assinatura`. No app, a compra e a restauração passam pela loja.

Sem assinatura ativa, o painel continua visível e o restante da prática fica bloqueado.

### Paciente
O fisioterapeuta cadastra o paciente. Com e-mail preenchido, o paciente recebe um convite e ativa a conta em `/auth/invite/:token`. No portal ele vê consultas, faz exercícios, envia check-in e autoriza cuidadores.

### Cuidador
O paciente autoriza o e-mail do cuidador com permissões por área. O cuidador cria a conta em `/auth/caregiver-signup` e acompanha em modo somente leitura.

### Admin
Métricas, usuários, consultas e registros de auditoria. O primeiro admin é promovido por SQL (veja abaixo).

## Pré-requisitos

- Node.js 20+
- Projeto Supabase
- Supabase CLI (opcional, para migrations e Edge Functions)
- Android Studio ou Xcode, só para o app móvel

## Setup local

### 1. Instalar

```bash
git clone <repo-url>
cd mvp_telefisio
npm install
```

### 2. Variáveis de ambiente

```bash
cp .env.example .env
```

Obrigatórias no `.env`:

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key
```

Opcionais no Vite: `VITE_SITE_URL`, `VITE_WHATSAPP_PHONE` (liga o CTA de demonstração pelo WhatsApp; sem ele, o CTA leva ao teste de 7 dias), `VITE_SUPPORT_EMAIL` e as chaves públicas do RevenueCat. A lista completa e comentada está em `.env.example`.

### 3. Migrations

```bash
supabase link --project-ref SEU_PROJECT_REF
supabase db push
```

Ou execute os arquivos de `supabase/migrations/` no SQL Editor, na ordem dos nomes.

### 4. Edge Functions e secrets

Funções em `supabase/functions/`:

| Função | Uso |
|--------|-----|
| `create-saas-checkout`, `stripe-webhook`, `create-saas-portal` | Checkout com teste grátis, criação da conta e portal de cobrança da Stripe |
| `revenuecat-webhook` | Assinatura comprada no app |
| `send-invite-email` | Convite do paciente por e-mail |
| `create-daily-room` | Sala de vídeo da teleconsulta |
| `google-calendar-*` | Conexão e sincronização com o Google Agenda |
| `send-reminders` | Lembretes de consulta e de reavaliação |

Secrets (Dashboard, Edge Functions, Secrets): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SAAS_PRICE_ID`, `STRIPE_SAAS_TRIAL_DAYS`, `APP_URL`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `DAILY_API_KEY`, `DAILY_DOMAIN`, `REVENUECAT_WEBHOOK_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_TOKEN_ENCRYPTION_KEY`.

### 5. Primeiro admin

Assine ou crie a conta normalmente e promova por SQL:

```sql
UPDATE profiles SET role = 'admin' WHERE id = '<uuid-do-usuario>';
```

Depois disso, o painel Admin promove outros usuários.

### 6. Executar

```bash
npm run dev
```

Acesse `http://localhost:5173`. Para ver a interface do app no navegador, rode com `VITE_PREVIEW_NATIVE_UI=1`.

## App móvel

```bash
npm run build:mobile
npm run cap:android   # ou npm run cap:ios
```

Pré-requisitos e configuração de loja em `docs/mobile-prerequisites.md`.

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção, com HTML de SEO, sitemap e robots gerados |
| `npm run preview` | Preview do build |
| `npm run test` | Testes (Vitest) |
| `npm run test:e2e` | E2E (Playwright) |
| `npm run typecheck` | Verificação TypeScript |
| `npm run lint` | ESLint |
| `npm run build:mobile` | Build e `cap sync` |

## SEO

O plugin `fisionotes-seo` em `vite.config.ts` usa `src/shared/seo/pages.ts` para gerar no build as tags de cabeçalho, o HTML pré-renderizado da home e das páginas de intenção, `sitemap.xml`, `robots.txt` e `_redirects`. O `public/sitemap.xml` versionado deve bater com `buildSitemapXml`; o teste de SEO confere isso.

## Estrutura do projeto

```
src/
├── app/           # Router, providers
├── pages/         # Páginas (rotas finas)
├── widgets/       # Layout, landing, dashboard
├── features/      # auth, agenda, prontuário, cobrança, ferramentas, relatórios
├── entities/      # APIs de paciente, consulta, fisioterapeuta, exercício
└── shared/        # UI, config, i18n, SEO, native, lib

supabase/
├── functions/     # Edge Functions
└── migrations/    # SQL versionado (tabelas, RLS, triggers, cron)
```

## Segurança

- **RLS** habilitado em todas as tabelas
- Papéis em `profiles.role`, não em `user_metadata`
- Dados clínicos separados em `clinical_records`
- Auditoria via `audit_logs` e `log_audit_event()`
- Vínculo paciente e fisioterapeuta via `care_relationships`

## Fora do produto hoje

- Contas de equipe, agenda compartilhada e atendimento no consultório como modalidade
- Chat
- Notificações push e SMS (as notificações ficam dentro do sistema)

## Licença

MIT
