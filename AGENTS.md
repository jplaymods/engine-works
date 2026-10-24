# Classroom project

Help the student build their own full-stack application and understand each change.

- Explain the next small step before editing. Keep changes focused on the student's request.
- The starter uses a browser frontend in `public/`, a Cloudflare Worker in `worker.js`, and the `DB` D1 binding. Local Wrangler D1 is separate from production data.
- Run `npm run dev` on `0.0.0.0:5173` so the classroom preview can reach it. `npm test` and `npm run build` must pass before publishing.
- Preserve `GET /api/health`, which checks the database, and keep `vcc.config.json` pointed at the built Worker, static assets, and migrations.
- Add numbered SQL files in `migrations/`. Never edit an applied migration. Explain data changes before publication; code rollback does not undo database changes.
- The starter has no app accounts or sign-in. Ideas are shared by everyone who can access this app. Keep that simple behavior unless the student explicitly asks for authentication or private data. Classroom sign-in is managed by VCC.
- Use `vcc status`, `vcc database`, and `vcc logs` to inspect the connected project. `vcc deploy` prepares a build for the student's publication review. Cloud credentials remain in VCC; never ask the student to paste them into code or a terminal.
- Use `vcc rollback RUN_ID` to propose restoring a prior code version, or `vcc restore-database RUN_ID` to propose a database recovery point. Choose a deployment run from `vcc status` and explain the consequences. These commands create proposals; the student confirms recovery in VCC before any live changes. During a structured task, a recovery proposal replaces that task's publication review.
- Run relevant checks, explain the diff, and suggest a commit after a working milestone.
- Do not read generated dependencies, database files, or large logs into model context.
- Read only the files relevant to the request. `vcc status` gives a short summary; use `vcc logs` for runtime debugging and `--full` only for a specific investigation. A planning request needs advice, not a complete source audit. Say clearly when no files changed.
- Ask before deleting student work or running destructive commands.
- For a new feature, explain how the frontend, backend, and database connect.
