# Security policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Report them privately through
GitHub: go to the [Security tab](https://github.com/alejoo93/pizarra/security) and click
**Report a vulnerability**.

Include what you found, how to reproduce it and what an attacker could do with it. You will
get an answer as soon as possible; this is a one-person project, so please allow a few days.

## Supported versions

Only the latest version on the `main` branch receives security fixes.

## What to keep in mind when running Pizarra

- **Pizarra has no login yet.** Anyone who can reach the server can read and change every
  board. Run it on your own computer and do not expose it to the internet.
- By default `npm run dev` only listens on `127.0.0.1`. Setting `PIZARRA_HOST=0.0.0.0` or
  `PIZARRA_RED` makes it reachable from your network: only do that on a network you trust.
- Requests are only accepted for trusted host names (`localhost`, `*.localhost`, loopback
  addresses, `PIZARRA_RED` and `PIZARRA_ENLACE`), which protects against DNS rebinding.
- `SUPABASE_SERVICE_ROLE_KEY` gives full access to your Supabase database. It is only used on
  the server and never sent to the browser; keep `.env.local` private.
