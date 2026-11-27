# Somnia

> **Somnia** (*"sonhos"* em latim) é uma vitrine de desejos compartilhada feita sob medida para **Thiago, Monique, Amanda, Lucas e Rafael**.

---

## Como funciona

- **Entrada simples sem burocracia:** Tela inicial *"Quem está entrando?"* com os 5 perfis. No primeiro acesso, cada pessoa escolhe um **PIN de 4 números** e fica conectada no celular ou computador.
- **5 cantinhos com personalidade e simetria:** Cada integrante personaliza a paleta, cor de destaque, capa, estilo dos cards e avatar apenas do seu espaço — mantendo a leitura limpa e organizada em todo o grupo.
- **Mini-ficha pessoal leve:** Campos opcionais e curtos (nome/apelido, data de aniversário com contagem regressiva, frase, roupa, calçado, gostos e o que evitar).
- **Modo Surpresa (Anti-Spoiler):**
  - Quando alguém visita o cantinho de um amigo e clica em **"Dar Check (Comprei)"**, o item vai para a aba **Arquivo · 60 dias** para os outros 4 amigos verem que já foi garantido.
  - Para o **dono do cantinho**, o item continua aparecendo normalmente na vitrine (sem spoiler!).
  - O item permanece esfriando no arquivo por **60 dias** (com opção de desfazer caso a compra atrase ou seja cancelada) antes de ser limpo automaticamente.
- **Celular (iPhone e Android) e PC:** Funciona direto via navegador e está configurado como **PWA** (pode ser adicionado à tela inicial pelo Safari no iPhone da Amanda ou pelo Chrome nos celulares Android).

---

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

Sem nenhuma configuração extra, o Somnia funciona imediatamente salvando os dados no arquivo local `.data/somnia-db.json`.

---

## Colocando online de graça (Supabase + Vercel)

Para que os 5 amigos acessem o mesmo link em tempo real pelo celular:

### 1. Banco de dados gratuito no Supabase
1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. Abra **SQL Editor**, cole o conteúdo de [`supabase/schema.sql`](./supabase/schema.sql) e clique em **Run**.
3. Em **Project Settings → API**, copie:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

### 2. Link oficial na Vercel
1. Acesse [vercel.com](https://vercel.com) com sua conta do GitHub e importe o repositório `Mo-Precivalli/Somnia`.
2. Nas variáveis de ambiente (**Environment Variables**), adicione:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SOMNIA_SESSION_SECRET` (qualquer frase secreta longa, ex: `somnia-amigos-2026-segredo`)
3. Clique em **Deploy**. A Vercel gera um link permanente (ex: `somnia-grupo.vercel.app`) para mandar no grupo do WhatsApp!

---

## Dica: Como resetar o PIN se alguém esquecer

- **No Supabase:** Abra **Table Editor → `somnia_members`**, apague o valor da coluna `pin_hash` da pessoa e salve. No próximo acesso dela, o Somnia pedirá para criar um novo PIN de 4 números.
- **No modo local:** Apague `"pinHash"` (deixe `null`) do integrante correspondente em `.data/somnia-db.json`.

---

## Scripts úteis

- `npm run dev` — inicia o servidor de desenvolvimento
- `npm test` — executa os testes automatizados das regras de negócio
- `npm run lint` — verifica qualidade e tipagem com ESLint
- `npm run build` — gera o build de produção
