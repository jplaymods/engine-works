# Your full-stack project

Start saving ideas immediately. This shared idea board has a browser frontend, an HTTP API, and a database. It has no app accounts, passwords, or sign-in. Everyone who can access this app can view, add, and delete ideas. Your Vibe Code Central classroom login controls access to your coding workspace.

## Develop and publish

Run `npm run dev` and open the classroom preview. Wrangler runs the Worker and a local D1 database on port 5173. Local data lives in `.wrangler/state` and is included in workspace checkpoints. Production has a separate D1 database in your Cloudflare account.

Run `npm test` to check saving, listing, deleting, input validation, and request origin protection. Run `npm run build` to create the Worker bundle and frontend files. `vcc.config.json` tells VCC where to find those outputs.

In VCC, connect Cloudflare when you are ready to publish, prepare a build, review its migrations, and select **Publish this build**. A published idea board is shared by its visitors. VCC handles account credentials; never put them in this project.

## Lessons to explore

1. **Follow a request.** Find the browser's `fetch('/api/ideas')`, the Worker handler, and its parameterized SQL query. Save an idea, refresh, and explain why it remains saved.
2. **Change the app.** Change the heading or add an idea counter. Try it in the preview and run the checks.
3. **Change the schema.** Add `migrations/0002_idea_tags.sql`, update the API and frontend, and add a test. Apply it locally with `npm run dev`. Review the production SQL before publishing. Never edit an applied migration.
4. **Operate a website.** Use `vcc status`, `vcc database`, and `vcc logs` to investigate it. Capture live logs from VCC, visit the website, and ask the agent to explain an error before fixing it.
5. **Recover carefully.** Code rollback selects an earlier Worker version. Database recovery restores a separate point in time and can remove newer data. `vcc rollback RUN_ID` and `vcc restore-database RUN_ID` propose recovery; the student reviews and confirms it in VCC.

Authentication and private data can be a later feature when your project needs them. Keep `/api/health` connected to the database so deployment checks can detect missing migrations.
