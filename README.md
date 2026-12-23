# WorkSim

AI-powered virtual work experience and technical assessment platform — AASTMT Computer Science graduation project.

| Folder | What |
|---|---|
| `frontend/` | Next.js 16 app (UI lane). Start with `frontend/README.md`. |
| `docs/spec/` | SRS v1.1, SDD files, schema, UI plan — the specification the code follows. |
| `infra/` | Environment checks and (from Platform Phase 0) compose, proxy and sandbox images. |
| `.github/` | CI (`repo.yml`, `ci.yml`), guard scripts, CODEOWNERS, PR template. |

```bash
git config core.hooksPath .githooks   # once per clone (make hooks)
make fe-install && make fe-dev        # http://localhost:3000
make fe-verify                        # what CI runs (Docker needed for visual tests)
```

Rules for people and coding agents: `CLAUDE.md` (= `AGENTS.md`). Every change goes through a pull request to `dev`, reviewed by the other lead.
