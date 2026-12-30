# Contributing to Compass (Career Compass)

Thanks for contributing! Keep changes type-safe, validated with Zod, and covered by offline tests.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Checks Before Opening a PR

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Guidelines

- Never commit `.env.local`, API keys, or Supabase service-role keys.
- Validate every API route request body with Zod in `src/lib/validation.ts`.
- Keep all fallback outputs honest (`isFallback: true`).
- Use conventional commit prefixes (`feat:`, `fix:`, `security:`, `test:`, `docs:`, `chore:`).
