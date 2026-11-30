# Installing Pizarra

Pizarra runs on your own computer and stores everything in **your own Supabase project**.
It has **no login yet**: run it locally and do not expose it to the internet.

## What you need

- **Node.js 22.6 or newer** (`node --version`).
- A free **Supabase** account: https://supabase.com
- A Chromium-based browser (Chrome, Edge, Brave…) or Firefox.

## 1. Get the code and install it

```bash
git clone https://github.com/alejoo93/pizarra.git
cd pizarra
npm install
```

`npm install` also puts the project's modified copy of Excalidraw (`vendor/excalidraw/`)
in place. You do not need to build Excalidraw yourself.

## 2. Create the database

1. In Supabase, create a new project (any region, any database password).
2. Generate the setup SQL. It contains every migration in `db/migrations/`, in order:

   ```bash
   npm run db:sql > pizarra.sql
   ```

3. In your Supabase project open **SQL Editor**, paste the contents of `pizarra.sql`
   and click **Run**. This creates the `wb_*` tables and the `wb-archivos` storage bucket.

## 3. Configure `.env.local`

```bash
cp .env.example .env.local
```

Fill in at least:

| Variable | Where to find it |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → the `service_role` secret key |
| `PIZARRA_MCP_LLAVE` | Any random string of 32+ characters (only needed for the MCP server). `.env.example` has a one-line command to generate it |

All keys stay on the server: the browser never talks to Supabase, only to Pizarra.
`.env.example` explains the optional variables (Gemini handwriting recognition, listening
on your network, an https address).

## 4. Start it

```bash
npm run dev
```

Open **http://localhost:3000**. Pizarra moves you to its own address,
**http://pizarra.localhost:3000** (so its cookies are kept apart from anything else you
run on localhost). Create a board, draw something, reload: it is saved in your Supabase.

By default the server only listens on your computer (`127.0.0.1`). To use another port:
`npm run dev -- -p 3300`.

## 5. Connect Claude Code (MCP server)

The MCP server lets Claude Code (or any MCP client) build boards piece by piece while you
watch them appear in your open tab.

```bash
cd mcp && npm install && cd ..
```

- **Claude Code:** the repository already includes `.mcp.json`. Start Claude Code in the
  repository folder and approve the `pizarra` server when asked.
- **Other MCP clients:** run this stdio command from the repository root:

  ```bash
  node --experimental-strip-types --no-warnings mcp/servidor.mjs
  ```

The MCP server reads `PIZARRA_MCP_LLAVE` from your `.env.local`, so you do not copy the
secret anywhere else. It talks to http://pizarra.localhost:3000 unless `PIZARRA_URL` (or
`PIZARRA_ENLACE`) says otherwise. Pizarra must be running (`npm run dev`).

Then ask, for example: *"Create a board called «Onboarding» with the 4 steps of our
signup flow as boxes joined by arrows, and a sticky note with open questions."*

## Troubleshooting

| What you see | Why, and what to do |
|---|---|
| `Falta la variable de entorno SUPABASE_URL…` | `.env.local` is missing or incomplete (step 3). Restart `npm run dev` after editing it |
| `Esta dirección no es la de la Pizarra` (403) | You opened Pizarra by an address it does not trust (for example your LAN IP). Use http://localhost:3000, or set `PIZARRA_RED` to that address in `.env.local` |
| http://pizarra.localhost:3000 does not load | Your browser does not send `*.localhost` names to your computer. Use Chrome, Edge or Firefox |
| The MCP says the app does not answer, or returns 401/503 | Pizarra is not running, or `PIZARRA_MCP_LLAVE` is missing or different. Set it in `.env.local` and restart `npm run dev` |
| Nothing is saved | Check the terminal running `npm run dev`: a wrong `SUPABASE_SERVICE_ROLE_KEY`, or the SQL from step 2 was not run |
