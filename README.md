# HireVia

**A connected campus hiring platform for students, recruiters, and college placement teams.**

🌐 **Live website:** https://hirevia-new.vercel.app

HireVia brings three campus-hiring roles into separate, connected workspaces:

- **Students** — build a profile, explore opportunities, and use career-preparation tools.
- **Recruiters** — register a company, manage job listings, and review applicants.
- **College placement teams** — coordinate placement activity and access relevant reports.

## Project status

HireVia is an actively developed project. The website should only present information and workflows that are genuinely implemented. Sample records and fictional metrics are not evidence of real platform activity.

## Technology

- React + TypeScript
- Vite
- Supabase (authentication and database)
- Vercel (deployment)

## Development

The active integration branch is `main`. Changes intended for the current website should be merged into `main` before deployment. The production build is deployed from this branch.

For local development:

```bash
npm install
npm run dev

# Run the security regression suite
npm test

# Type-check and build
npm run lint
npm run build
```

Configure the required Supabase environment variables using the names documented in `.env.example`. Never commit private keys or service-role credentials.

## Important

The GitHub repository is private. People need repository access to view its source code. The live website above is the public-facing product link.
