# Somnia

> **Somnia** (*"sonhos"* em latim) é uma vitrine de desejos compartilhada feita sob medida para **Thiago, Monique, Amanda, Lucas e Rafael**.

---

## Como funciona

- **Entrada simples e segura:** Tela inicial *"Quem está entrando?"* com os 5 perfis, PIN de 4 números e bloqueio temporário após 5 tentativas incorretas.
- **5 cantinhos com personalidade e simetria:** Cada integrante personaliza paleta, cor de destaque, capa, estilo dos cards e avatar apenas do seu espaço — mantendo a leitura limpa no PC e com barra inferior rápida no celular.
- **Cadastro rápido de desejos:** Puxa metadados pelo link (com sugestão automática pelo nome da URL se a loja bloquear), aceita **`Ctrl + V` de print/imagem** direto no formulário, formata preços como `R$` automaticamente e envia fotos comprimidas para o **Supabase Storage** (`somnia-images`).
- **Filtros, ordenação e zoom:** Filtre por prioridade (`🌟 Sonho`, `💜 Quero muito`, `🎁 Lembrancinha`), ordene por preço/prioridade e toque nas fotos para ampliar.
- **Mini-ficha pessoal leve:** Campos opcionais (nome/apelido, aniversário com contagem regressiva, frase, roupa, calçado, gostos e o que evitar).
- **Modo Surpresa + Reserva + Recado Secreto + Arquivo de 60 dias:**
  - Os outros 4 amigos podem **Reservar** (antes de comprar), **Dar Check (Comprei)** (move para o arquivo de 60 dias) e deixar um **Recado Secreto** no item (ideal para combinar vaquinhas ou detalhes).
  - Para o **dono do cantinho**, reservas, recados secretos e compras permanecem ocultos (sem spoilers!).
  - Itens comprados ficam esfriando no arquivo por **60 dias** antes da limpeza automática.

---

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

Sem nenhuma configuração extra, o Somnia funciona localmente salvando em `.data/somnia-db.json`.

---

## Banco de dados no Supabase (com RLS e Storage)

- **Para instalação nova:** cole e execute [`supabase/schema.sql`](./supabase/schema.sql) no *SQL Editor* do Supabase.
- **Para atualizar um banco já criado anteriormente:** cole e execute [`supabase/migration_v2.sql`](./supabase/migration_v2.sql) no *SQL Editor* do Supabase. Ele adiciona as colunas de reserva e recado secreto, ativa o **RLS** nas tabelas e cria o bucket público `somnia-images`.

---

## Deploy na Vercel

1. Importe o repositório `Mo-Precivalli/Somnia` na [vercel.com](https://vercel.com).
2. Configure as variáveis de ambiente:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SOMNIA_SESSION_SECRET`
3. Clique em **Deploy**. Toda atualização enviada para a branch `main` no GitHub atualiza o link oficial automaticamente.

---

## Scripts úteis

- `npm run dev` — inicia o servidor de desenvolvimento
- `npm test` — executa os testes automatizados
- `npm run lint` — verifica código e tipagem com ESLint
- `npm run build` — gera o build de produção
