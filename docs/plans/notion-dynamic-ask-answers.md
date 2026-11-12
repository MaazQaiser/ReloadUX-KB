# Plan: Notion data in Ask chat (Mock / Notion pills)

**Status:** Goals 1–4 implemented (migration `0005_project-source` ships with this feature)  
**Updated:** 2026-11-12  
**Branch context:** `staging` / product-design Ask + Notion import already in tree  

---

## 1. Locked goals

These four goals are the scope of the work. Everything below is written to deliver them.

| # | Goal | Meaning in this app |
| --- | --- | --- |
| 1 | **Notion data when anyone asks a question** | When a user sends a question in the Ask chat, answers can include projects that came from the **Notion APIs** (connected workspace), not only seed/mock records. |
| 2 | **Same UI for Notion as today** | Notion-sourced projects render with the **current** Ask UI and answer structure (cards, brief, facts, metrics, screens, links). No second chatbot layout. |
| 3 | **Mock / Notion pill on each project** | Every project card (and detail where the project is named) shows a small tag: **Mock** or **Notion**. |
| 4 | **Migration ships with the code** | Schema changes go through a new Drizzle migration in `drizzle/`, committed and pushed **with** the feature code. After pull: `pnpm db:migrate`. |

### Empty state (from earlier request)

If the user asks about a project / article that is not available from Notion-backed data:

> This article is not available.

Do not invent a fake project card.

---

## 2. How goal 1 is met (Ask + Notion APIs)

**Locked approach:** Notion APIs remain the way data **enters** the product (OAuth + import/sync already in the repo). Ask keeps reading **one library in Postgres**, so every question can return Mock and/or Notion projects with the same stream and UI.

```
Notion workspace
  → Notion APIs (existing client + import)
  → Postgres projects (source = notion)
  → POST /api/ask (preview or agent)
  → same NDJSON answer / blocks / UI
  → card pill: Notion

Seed / demo data
  → Postgres projects (source = mock)
  → same Ask path
  → card pill: Mock
```

Why this matches the goals:

- A question in chat **does** use Notion API–sourced data once it is in the library.
- UI stays identical (goal 2).
- Pills are reliable from a DB `source` field (goal 3).
- Migration + code move together (goal 4).
- Fits Spec: Postgres stays the source of truth for Ask; tools still return DB facts only.

**Out of scope for this plan:** calling Notion HTTP on every token of an Ask stream (live SoT). That would need a Spec change and is not required to meet the four goals above.

---

## 3. Current state (short)

| Piece | Today |
| --- | --- |
| Ask stream | `chat?` → `status*` → `answer` → `blocks?` → `text` → `done` \| `error` |
| Mock / preview library | Seeded Postgres via `scripts/seed/*` + `src/server/services/preview/*` |
| Notion | OAuth + CLI import into drafts (`notion_connections`, `notion_import_items`, `drizzle/0004_notion-import.sql`) |
| Source pill | `ProjectSourcePill` on `AnswerProjectCard` + `project-panel` |
| Ask UI | Pulse blocks in `src/components/ask/*` — this is the UI Notion answers must reuse |

Key paths: `src/app/api/ask/route.ts`, `src/server/services/ask.ts`, `src/schemas/answer.ts`, `src/schemas/answer-blocks.ts`, `src/server/notion/*`, `src/server/services/notion-import.ts`.

---

## 4. Same UI (goal 2) — structure mapping

Reuse existing blocks. Notion projects fill the same fields Mock projects already do.

| Answer region (current UI) | Contract |
| --- | --- |
| Project cards | `answer.projects` + `project_list` → `AnswerProjectCard` |
| Brief / summary | `brief` |
| Fact rows | `brief.facts` / `brief.meta` |
| Metrics | `brief.metrics` |
| Screens | `visuals` / `screens` |
| Tags / stack-like groups | `scope` / `deliverables` groups |
| Links | `links` + card `links` |
| Not found | agreed empty message, no card |

UI work is additive: **source pill** only (plus empty copy). Do not redesign Ask to match the purple reference screenshot.

---

## 5. Mock / Notion pills (goal 3)

| Pill | When |
| --- | --- |
| **Mock** | `projects.source = mock` (seed / demo records) |
| **Notion** | `projects.source = notion` (imported from Notion APIs) |

Rules:

- Pill is **per project card** (a single turn can mix Mock and Notion).
- Show on `AnswerProjectCard`; also on project panel / brief header when that project is open.
- Text label required (not colour alone).
- Separate from the existing **Preview** badge (that means “preview answer engine”, not record origin).

---

## 6. Data model + migration (goal 4)

### 6.1 Schema changes

| Table | Change | Why |
| --- | --- | --- |
| `projects` | `source` = `mock` \| `notion` (default `mock`) | Pill + filtering |
| `projects` | `notion_page_id` nullable unique | Tie row to Notion page; idempotent sync |

- Seed path writes `source = mock`.
- Notion import → approve / save writes `source = notion` and sets `notion_page_id`.
- Backfill: existing projects → `mock`; rows already linked from `notion_import_items` → `notion` where safe.

### 6.2 Migration with push

1. Edit `src/server/db/schema.ts`.
2. `pnpm db:generate` → e.g. `drizzle/0005_project-source.sql` + `drizzle/meta/*`.
3. **Commit and push migration SQL + schema + Ask/UI code together.**
4. After pull on any machine: `pnpm db:migrate`.
5. Do **not** rewrite `0004_notion-import.sql`; add a new migration only.

---

## 7. Implementation phases

Implement in order. One phase at a time.

### Phase 1 — Migration + types (goal 4 foundation)

- Add `source` and `notion_page_id` in Drizzle schema.
- Generate and commit `0005_…` with the feature branch.
- Zod + repositories; backfill defaults.
- Seed writes `mock`.

### Phase 2 — Notion data into the Ask library (goal 1)

- Stamp `source = notion` when a Notion import becomes a saved/approved project.
- Ensure Notion-sourced **approved** projects are visible to Ask the same way other approved projects are (preview matcher + agent cards).
- Wire import so a connected workspace can populate the library (existing Connect + `pnpm notion:import`; fix gaps if approve path does not set source).
- If no matching Notion article: return **“This article is not available.”**

### Phase 3 — Pass `source` through Ask (goals 1 + 2)

- Add `source` to `AnswerProject` (and brief if needed).
- Preview (`src/server/services/preview/*`) and agent card builder include `source`.
- Keep the same NDJSON event order and block kinds so the UI does not fork.

### Phase 4 — UI pills (goal 3)

- Pill on `AnswerProjectCard` (+ panel / brief).
- Update chat-states fixtures to show both Mock and Notion.
- Empty-state message in the current answer/error UI patterns.

### Phase 5 — Tests and done checks

- Unit: source on cards; empty message; Zod.
- Integration: migrate → seed mock → insert notion project → Ask returns same structure + correct pill.
- `pnpm check` before done; `pnpm eval` only if agent prompts/tools change.

---

## 8. Files likely to change

| Layer | Files |
| --- | --- |
| Migration | `src/server/db/schema.ts`, `drizzle/0005_*.sql`, `drizzle/meta/*` |
| Types | `src/schemas/project.ts`, `src/schemas/answer.ts` |
| Notion → library | `notion-import` service/approve path, project save |
| Ask | `preview/*`, `answer-blocks.ts`, `agent/answer.ts` |
| UI | `answer-project-card.tsx`, optional `brief-block.tsx` / `project-panel.tsx`, fixtures |
| Seed | `scripts/seed/run.ts` |
| Tests | matching unit / integration under `src/` and `tests/` |

No new npm dependencies expected.

---

## 9. Risks

| Risk | Mitigation |
| --- | --- |
| Notion drafts shown too early | Ask only approved / visible projects (same gate as today), with `source = notion` |
| Pill confused with Preview badge | Different labels and placement |
| Migration missing from push | Checklist: SQL + journal in same PR as feature |
| Notion pages without images | Cards omit cover until visuals exist; structure still matches |
| Local Notion connect / port | `APP_URL` must match redirect (e.g. `http://localhost:3001` when dev uses `-p 3001`) |

---

## 10. Acceptance criteria

- [ ] User asks a question → chat can return Notion-sourced projects when those records exist in the library.
- [ ] Notion projects use the **same** Ask UI/blocks as Mock projects.
- [ ] Each project card shows **Mock** or **Notion**.
- [ ] Missing Notion article → “This article is not available.” and no invented card.
- [ ] New Drizzle migration is in the same push/PR as the code; `pnpm db:migrate` applies cleanly.
- [ ] `pnpm check` passes.

---

## 11. Next step

Goals are locked. On approval to start coding, begin **Phase 1** (schema + migration), then Phase 2–4 in order. Do not implement unrelated refactors in the same change.
