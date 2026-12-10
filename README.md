# HireVia

**An interview preparation platform that helps freshers practise, assess their skills, and build confidence before job interviews.**

🌐 **Live website:** https://hirevia-new.vercel.app

HireVia is built around interview readiness. Students are the primary users; recruiter and administrator workspaces support the journey without turning the product into a placement-management system.

- **Students** — practise technical, HR, aptitude and programming questions; take assessments; bookmark questions; track preparation progress; and manage a profile and resume.
- **Recruiters** — manage a company profile, publish job opportunities, and review applications.
- **Administrators** — manage users, recruiter verification, the recognised college directory, student institution verification, job approvals, assessments, and platform operations.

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

The repository contains the source code for the HireVia web application. The live website above is the public-facing product link.
