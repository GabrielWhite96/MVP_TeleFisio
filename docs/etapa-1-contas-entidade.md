# Etapa 1 — Contas e entidade (lojas)

**Objetivo:** destravar Apple + Google + contato de suporte + pessoa jurídica.  
**Não publica o app.**

Bundle ID: `br.com.fisionotes.app` · Nome: **Fisionotes**

---

## Status atual (atualizado)

| Item | Status | Valor / nota |
|------|--------|--------------|
| CNPJ / razão social | **MEI no nome do fundador** | CNAE **não** é da área da saúde — ver decisão abaixo |
| Apple Developer pago | **Pedido feito** | E-mail de order US$ 99 — processar em até ~2 dias úteis; aguardar Membership Active |
| App Store Connect — app criado | Não | Depois do Membership Active |
| Team ID Apple | — | Após Membership Active |
| Google Play Console pago | Não | Próximo passo |
| Organização Play verificada | Não | Pode demorar |
| E-mail de suporte | **OK** | `fisionotes.white@gmail.com` (no app via `getSupportEmail`) |
| Telefone / WhatsApp suporte | Sem por enquanto | OK para v1; listagens usam e-mail |
| Privacy / termos URL | Em código | https://fisionotes.com.br/privacidade · /termos |

---

## Decisão: MEI + app de saúde

Apple (Guideline **5.1.1(ix)**) espera que apps em campos regulados (incl. healthcare) sejam submetidos por **pessoa jurídica**, não conta Individual.

| Opção | Recomendação |
|-------|----------------|
| **Organization com o MEI (CNPJ)** | **Caminho a seguir agora** — melhor que Individual |
| Individual (pessoa física) | Evitar — risco alto de rejeição em app clínico / teleconsulta |
| Trocar CNAE / abrir Ltda “saúde” | Não é obrigatório só por ser SaaS para fisioterapeutas; útil se um advogado/contador orientar |

**Como responder se a Apple perguntar:** o Fisionotes é **software de gestão** para fisioterapeutas habilitados (agenda, prontuário, teleconsulta). Não é dispositivo médico, não substitui o profissional e não presta atendimento clínico pela empresa.

**D-U-N-S:** enroll Organization na Apple costuma exigir número D-U-N-S (grátis via Dun & Bradstreet). MEI com CNPJ normalmente consegue. Reserve alguns dias.

Telefone de suporte: opcional na v1; e-mail já cobre listagens.

E-mail Gmail: aceitável para MVP; depois migrar para `@fisionotes.com.br` quando o domínio estiver estável.

---

## Próximos passos (você faz; eu acompanho)

### A — Apple (começar hoje)

1. Garantir Apple ID (e-mail que você controla; idealmente o mesmo de suporte ou um `dev@…`).
2. Pedir **D-U-N-S** para o CNPJ do MEI: [developer.apple.com/enroll](https://developer.apple.com/programs/enroll/) → Organization.
3. Enrolar **Apple Developer Program** como **Organization** (US$ 99/ano) com o CNPJ do MEI.
4. Quando Membership estiver Active, me manda:
   - Team ID (10 caracteres)
   - Confirmação de que o Bundle ID `br.com.fisionotes.app` foi criado em Identifiers
5. Em App Store Connect: **New App** iOS · nome Fisionotes · Bundle ID acima · SKU `fisionotes-ios`.

### B — Google Play (pode em paralelo)

1. Conta Google (pode ser o Gmail de suporte).
2. [play.google.com/console](https://play.google.com/console) → taxa ~US$ 25.
3. Create app → Fisionotes · PT-BR · App · Grátis.
4. Completar verificação de identidade/organização quando o Console pedir.
5. Me avisa quando o app existir (SHA-256 do Play App Signing vem depois do 1º AAB).

### C — Repo (já feito nesta rodada)

- [x] E-mail de suporte no código (`DEFAULT_SUPPORT_EMAIL` + privacy/termos)
- [x] Checklist atualizado

---

## Checkpoint para fechar Etapa 1

- [ ] Apple Membership Active (Organization / MEI)
- [ ] Team ID anotado
- [ ] App stub no App Store Connect
- [ ] Play Console pago + app Fisionotes criado
- [ ] Verificação Play em andamento ou concluída

Quando esses 5 estiverem ok → fechamos Etapa 1 e abrimos a próxima (exclusão de conta in-app).
