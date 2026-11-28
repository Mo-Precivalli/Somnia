# Somnia

> **Somnia** (*"sonhos"* em latim) é uma vitrine de desejos compartilhada feita sob medida para **Thiago, Monique, Amanda, Lucas e Rafael**.

---

## Principais recursos

- **Entrada simples e protegida:** Tela inicial *"Quem está entrando?"* com os 5 perfis, PIN de 4 dígitos (com botão de olhinho para conferir antes de salvar) e bloqueio temporário após 5 tentativas incorretas.
- **Perfil Bento Grid completo e sem poluição:**
  - Cabeçalho com saudação certa por integrante (*Cantinho do Thiago/Lucas/Rafael* e *Cantinho da Monique/Amanda*), contagem festiva de aniversário, resumo da vitrine (`✨ desejos · 💜 prioridades`), selo relativo discreto (*Atualizado hoje / há X dias*) e frase estilo citação.
  - Blocos proporcionais de **Medidas** (com detalhes expansíveis de modelagem/acessórios), **Curte**, **Evitar**, **Mimos coringas · Não tem erro** e **Coleções, jogos & universos** com chips visuais automáticos por vírgula.
  - Botão **"Ver como visitante"** para testar exatamente como os amigos veem seu cantinho (mantendo spoilers protegidos).
- **Estúdio de Personalização em Tempo Real:**
  - Painel lateral ao vivo (PC) ou retrátil (celular) para testar mudanças instantaneamente no próprio cantinho: 12 paletas escuras e claras, 12 cores + **cor livre HEX com contraste WCAG automático**, 6 texturas de fundo, 8 capas prontas + foto de capa com **arraste e zoom**, 5 fontes Google, 4 estilos de card, 3 arredondamentos e 2 densidades de vitrine.
- **Imagens universais no Perfil, Capa e Desejos:**
  - Upload direto, **`Ctrl + V`** de imagens/prints no computador, prévia ao vivo com **Remover foto** e **espelhamento automático de links externos (`.webp`, `.png`, `.jpg`)** para o **Supabase Storage** (`somnia-images`), evitando links quebrados ou expirados entre amigos.
- **Vitrine de Desejos rápida e inteligente:**
  - Puxa metadados pelo link da loja (com sugestão automática pelo slug da URL se a loja bloquear HTML), seleção de prioridade em 3 botões pílula (`🌟 Sonho`, `💜 Quero muito`, `🎁 Lembrancinha`) com micro-legendas dinâmicas, formatação automática em `R$`, filtros, ordenação e ampliação de foto.
- **Modo Surpresa + Reserva + Recado Secreto + Arquivo de 60 dias:**
  - Os outros 4 amigos podem **Reservar** (ação principal), combinar **Vaquinha / Recado secreto** no item, marcar **Comprei** (com confirmação) ou acompanhar itens comprados no **Arquivo · 60 dias** com limpeza automática após 60 dias.
  - Para o **dono do cantinho**, reservas, recados secretos e compras dos amigos permanecem invisíveis (sem spoilers).

---

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

Sem configuração extra, o Somnia roda localmente salvando em `.data/somnia-db.json`.

---

## Banco de dados no Supabase (com RLS e Storage)

- **Para instalação nova:** cole e execute [`supabase/schema.sql`](./supabase/schema.sql) no *SQL Editor* do Supabase.
- **Para atualizar bancos criados anteriormente:**
  1. Execute [`supabase/migration_v2.sql`](./supabase/migration_v2.sql) (reserva, recado secreto, RLS e bucket `somnia-images`).
  2. Execute [`supabase/migration_v3.sql`](./supabase/migration_v3.sql) (detalhes de medidas, mimos coringas e universos favoritos).

---

## Deploy na Vercel

1. Importe o repositório `Mo-Precivalli/Somnia` na [vercel.com](https://vercel.com).
2. Configure as variáveis de ambiente:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SOMNIA_SESSION_SECRET`
3. Clique em **Deploy**. Qualquer atualização enviada para `main` atualiza o link oficial automaticamente.

---

## Scripts úteis

- `npm run dev` — inicia o servidor de desenvolvimento
- `npm test` — executa os testes automatizados
- `npm run lint` — verifica código e tipagem com ESLint
- `npm run build` — gera o build de produção
