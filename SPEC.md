# reloadux Project Intelligence Agent: Build Spec

## Overview

An internal web app where the reloadux team asks, in plain language, whether we have done a kind of project before, and gets a yes with the matching projects, details, links and visuals, or a clear no with the closest match. It covers 100+ projects, is used only by the internal team (sales and designers), and is built by one person with Claude Code.

The agent must answer three kinds of questions:

| Kind | Example questions |
| --- | --- |
| Matching (yes / no) | Have we done a healthcare chatbot? Any AI-native onboarding flows? Did we design a marketing post creation flow? |
| Project detail | Share the Figma link for Vocable. Who was the designer on the HRMS project? When was it delivered, and to whom? What was the timeline? Is it a web app, mobile app or branding only? Summarize what we did. |
| Lists and visuals | Show onboarding screens from healthcare apps. List all mobile apps delivered in 2025. Which fintech projects did Sara lead? |

Three more capabilities sit around the agent: a form and an admin chat to add or edit projects, a visual library of uploaded screenshots, and a learning loop that turns unanswered questions into new, verified knowledge.

Answer rules: never invent a project, link, date or person; always link the project record; when nothing matches, say so and offer the closest match with why it is close.

## Architecture and stack

One Next.js app does everything: the UI, the agent API and the background jobs, all writing to one PostgreSQL database, with images in R2.

```
Inputs:   Notion + Sheets (one-time import) | Screenshot uploads | Form + admin chat
             \                  |                    /
              v                 v                   v
Ingest jobs:  extract with Claude, caption images, embed with Voyage
              |                                   |
              v                                   v
PostgreSQL + pgvector (projects, vectors, people, logs)  Cloudflare R2 (screenshots, thumbnails)
              |                                   |
              +---------------> Agent: Claude + 6 tools <---+
                                  |            |
                                  v            v
                     Review queue (gaps)    Ask screen (web app, Google sign-in)
                     approved fixes update database records
```

All three inputs pass through the same ingest step, and unanswered questions loop back through the review queue into the records.

| Layer | Choice | Why |
| --- | --- | --- |
| App (front and back end) | Next.js App Router, TypeScript, Tailwind, shadcn/ui | One codebase, well supported by Claude Code |
| Hosting | Vercel | Simple deploys, built-in cron |
| Long jobs | Inngest or Trigger.dev | Migration and bulk imports can outlast serverless time limits |
| Login | Firebase Authentication with Google; server-verified session cookie, roles stored in PostgreSQL | Internal-only access with roles; Auth Emulator for end-to-end tests |
| Database | PostgreSQL with pgvector and full-text search, via Drizzle ORM | Records, vectors, keyword search and logs in one place; browsable in pgAdmin |
| Files | Cloudflare R2 | Cheap image storage, no egress fees |
| LLM | Claude via Anthropic API | Tool use for the agent, vision for captions |
| Embeddings and rerank | Voyage AI | Strong retrieval quality, reranker included |
| Integrations | Notion API, Google Sheets API, Google Drive API | One-time import and bulk screenshot import |

## Project data model

Each project is one row in the projects table, and the new database is the single source of truth (Notion and Sheets are a one-time import). Fields with a fixed list of values use controlled tags so filters stay reliable.

| Group | Field | Type / allowed values |
| --- | --- | --- |
| Basics | name, slug, client_name | text |
| Basics | industry | tag: healthcare, fintech, SaaS, HR, marketing, e-commerce, education, legal, gaming, other |
| Basics | country, status | text; tag: ongoing, delivered, paused, cancelled |
| Basics | nda | boolean |
| Type | product_types | multi-tag: website, web app, mobile app iOS, mobile app Android, cross-platform app, dashboard, design system, branding only |
| Scope | services | multi-tag: research, UX audit, UX/UI design, redesign, branding, prototyping, usability testing, dev handoff, front-end code |
| Scope | ai_features | multi-tag: chatbot, conversational AI, agentic workflow, AI onboarding, content generation, recommendations, AI search, none |
| Scope | flows | multi-tag: onboarding, signup, posting / content creation, checkout, dashboard, settings, booking, messaging, reporting (extendable) |
| Audience | business_model | multi-tag: B2B, B2C, B2B2C, internal tool (extendable) |
| Audience | personas | list of short text, up to 10 ("Finance lead at a mid-size firm") |
| People | lead_designer, designers, account_manager | references to a people collection |
| People | delivered_to | client contact name and role |
| Timeline | start_date, delivery_date, duration_weeks | dates; number |
| Timeline | milestones | list of {name, date} |
| Links | figma_files, prototype_url, live_url, case_study_url, drive_folder | list of {label, url} |
| Visuals | visuals | references to the visuals collection |
| Story | summary, challenge, what_we_did, outcomes, testimonial | long text |
| Story | metrics | list of {label, value} |
| Client-safe | public_summary | anonymized text for proposals |
| System | search_text, embedding, updated_by, updated_at, review_status | generated by the app |

**Collections:**

- **projects**: the records above, with a vector index on embedding and a text index on search_text.
- **project_chunks**: long story fields split into 300 to 800 token chunks, each with project_id and its own embedding, so long write-ups stay searchable.
- **visuals**: one per screenshot: project_id, image and thumbnail URLs in R2, source (upload or drive import), optional figma_link, auto caption, tags (screen type, flow, platform), embedding.
- **people**: designers and account managers, so "who designed" and "what did Sara lead" are exact lookups.
- **conversations**: every chat with tools called, projects returned and feedback.
- **knowledge_gaps**: unanswered or thumbs-down questions waiting for review.
- **verified_answers**: approved question and answer pairs the agent prefers next time.
- **users**: Google account (Firebase uid and email), role (viewer, editor, admin).

## Agent tools and answer rules

The agent is Claude with tool use, not a single retrieve-then-answer step: it picks the right tool per question, can call several in a row, and only states facts that came back from a tool.

| Tool | Use for | How it works |
| --- | --- | --- |
| search_projects(query, filters?) | "Have we done X?" | Hybrid search: vector search on projects and chunks plus keyword search, filtered by tags (industry, product_types, ai_features, flows), then reranked. Returns top 5 with a match score and why each matched. |
| get_project(name or id) | Exact details | Fuzzy name lookup, returns the full record: people, dates, links, summary. |
| list_projects(filters, sort?, limit?) | Lists and counts | Plain database query: "mobile apps delivered in 2025", "projects Sara led". |
| find_visuals(query, project_id?, filters?) | "Show me screens" | Vector search over visual captions, returns thumbnails with their project and Figma link. |
| get_verified_answer(query) | Repeat questions | Checks approved answers first; used when similarity is high. |
| log_gap(question, reason) | Unknowns | Records questions it could not answer for the learning loop. |

**Answer rules (system prompt):**

1. Matching questions start with a verdict: **Yes**, **Partly** (similar but not exact) or **No**, then the projects as cards with name, type, industry, one-line why it matches, and links.
2. Never invent a project, link, date, client or person. A missing field is stated as "not recorded" and logged as a gap.
3. On No, give the closest match and what differs ("No healthcare chatbot, but Elia Wellness is a healthcare platform and Vocable has conversational AI").
4. NDA projects show full details internally; when the user asks for client-safe or proposal text, use public_summary only.
5. Every answer lists the project records it used, so the team can click through and verify.
6. Match the reloadux voice: direct, short sentences, no hype.

## Visuals pipeline

Visuals come from manual uploads plus a one-time bulk import; Figma is stored only as plain links on each project, with no Figma API.

**Uploads (per project):**

1. Editors drag and drop images on the project page or form (PNG, JPG, WebP, PDF pages). The server checks file type and a 10 MB limit.
2. Each image is resized into a web version and a thumbnail, and both are stored in Cloudflare R2 under `projects/<slug>/`.
3. Claude's vision model writes a caption and tags for each image ("Mobile onboarding, step 2: choose health goals"; screen type, flow, platform). The caption is embedded into the visuals collection.
4. Editors can correct captions and tags, pick a cover image and reorder the gallery.
5. Each image can carry an optional Figma link, copied with Figma's "Copy link to selection", so people can jump to the source frame.

Needs: only the R2 bucket. No Figma account or token.

**Designer habit:** at delivery, the lead designer uploads 3 to 8 key final screens. Make this part of the project close-out checklist so the library stays current.

**Collecting scattered screenshots (one-time):** create a shared Drive folder with one subfolder per project name, ask designers to drop finals there over two weeks, then run a bulk import script that matches folder names to projects and uploads them. Unmatched folders land in a review list.

## Data entry: form and admin chat

Both entry paths write to the same projects collection through the same validation, and nothing goes live until an editor approves it.

**Project form (editors and admins):**

- Sections mirror the data model: Basics, Type and scope, People, Timeline, Links, Visuals, Story, Client-safe.
- Tag fields are multi-select chips from the controlled lists; admins can add new tag values in Settings.
- People fields pick from the people collection; new people are added inline.
- A "Fill from text" button: paste a brief, proposal or case study and Claude pre-fills the fields for review.
- Saving re-generates search_text, chunks and embeddings, and captions any new images.

**Admin chat intake:**

1. The editor types something like "We just delivered a fintech onboarding web app for Fintua, Sara led it".
2. The agent extracts what it can into a draft record and asks only for missing required fields (delivery date, product type, Figma link).
3. It shows a preview card of the draft with every field, and the editor confirms or corrects.
4. On approval the record saves, exactly like the form. The agent can also edit: "change the Vocable delivery date to 12 March 2026" shows a before and after diff to confirm.

Required fields: name, industry, product_types, status, lead_designer, summary. Everything else is optional but shown as a completeness score per project, so gaps are visible.

## Learning loop

The agent improves through its data and feedback, not by retraining the model, and every new piece of knowledge passes a human approval step so it never teaches itself something wrong.

1. **Capture:** every answer has thumbs up / down and an optional "what was wrong" note. Tool calls and returned projects are logged in conversations.
2. **Detect gaps:** a question goes to knowledge_gaps when the agent says No with low confidence, a field is "not recorded", the user gives a thumbs down, or the user rephrases the same question within a minute.
3. **Review queue:** admins see gaps grouped by theme weekly (for example, 6 questions about Webflow projects). Each gap is resolved by fixing a project record, adding a missing project, adding a tag value, or writing a verified answer.
4. **Verified answers:** approved question and answer pairs are embedded; when a new question is very similar, the agent uses the verified answer as its starting point and still checks the linked records are current.
5. **Tag suggestions:** a weekly job asks Claude to read new projects and propose missing tags ("this project has an onboarding flow but no onboarding tag"); editors accept or reject.
6. **Evaluation set:** 50 test questions with expected projects, run after every change to prompts, tags or search settings. Track: correct project in top 3, correct yes / no verdict, no invented facts. Ship a change only if scores hold or improve.
7. **Analytics page:** questions per week, thumbs-up rate, top unanswered topics, least complete projects.

## Migration from Notion and Sheets

Migration is a one-time, AI-assisted import with human review, after which the team stops editing project data in Notion.

1. **Connect:** an admin clicks Connect Notion in Settings and approves the app in Notion (OAuth), choosing the project pages and databases it may read; then clicks Connect Google Sheets and approves read-only Sheets access with a Google account that can open the portfolio sheet (OAuth).
2. **Export raw:** a script pulls every Notion page (blocks to markdown, properties as JSON) and every sheet row into a staging collection, untouched.
3. **Group:** Claude clusters staging items by project, since one project may have a Notion page, a sheet row and a case study page on the site.
4. **Extract:** for each project, Claude fills the data model from all its sources, marks each field with the source it came from, and flags conflicts (two different delivery dates).
5. **Review:** drafts appear in a migration queue in the app; an editor checks, fixes and approves. At 100+ projects, plan about 10 minutes each, split across the team.
6. **Website enrichment:** case study pages from reloadux.com are fetched and attached as story text and case_study_url.
7. **Cutover:** after approval, mark Notion project pages read-only and add a note pointing to the new app.

Allow re-running steps 2 to 4 during the first weeks, matched by project slug, so late Notion edits are not lost.

## Screens

The app has nine screens, styled in the reloadux look (lowercase wordmark, clean and minimal).

| Screen | Who | What it does |
| --- | --- | --- |
| Login | All | Google sign-in |
| Ask (home) | All | Chat with starter questions; answers show a Yes / Partly / No verdict, project cards, thumbnails, links, thumbs up / down |
| Projects | All | Searchable, filterable grid by industry, type, AI feature, flow, designer, year |
| Project detail | All | Full record, visuals gallery with Figma links, timeline, people, links, completeness score |
| Visual library | All | Search screens across all projects ("healthcare onboarding") |
| Add / edit project | Editor | The form, with "Fill from text" and image uploads |
| Admin chat | Editor | Conversational add and edit with preview and diff |
| Review queue | Admin | Migration drafts, knowledge gaps, tag suggestions, verified answers |
| Settings and analytics | Admin | Users and roles, tag lists, eval scores, usage stats |

## Build plan

Build in six phases of roughly one week each, shipping something usable from phase 3 on. Follow CLAUDE.md for all engineering rules.

1. **Foundation (week 1):** Next.js app, Google sign-in with domain restriction and roles, MongoDB connection, the projects and people models with validation, the Projects grid and Project detail pages, seed data.
2. **Data entry (week 2):** the project form with tag chips, Fill from text, embeddings on save, Atlas vector and text indexes.
3. **Agent (week 3):** the Ask screen, Claude with the six tools, streaming answers, project cards, feedback buttons, and the 50-question eval set with a runner.
4. **Migration (week 4):** Notion and Sheets export, grouping, extraction and the review queue; import the 100+ projects.
5. **Visuals (week 5):** R2 storage, image uploads with resizing, captioning, Visual library, find_visuals tool, bulk Drive import.
6. **Learning and admin (week 6):** admin chat intake, knowledge gaps, verified answers, tag suggestions, analytics.

**Accounts and keys checklist:**

- [ ] Hosted PostgreSQL with the pgvector extension (e.g. Neon, Supabase or Vercel Postgres)
- [ ] Anthropic API key
- [ ] Voyage AI API key (embeddings and reranker)
- [ ] Cloudflare R2 bucket and access keys
- [ ] Google Drive folder with one subfolder per project for the screenshot collection
- [ ] Notion OAuth connection (client id and secret, redirect URI registered), then Connect Notion in Settings
- [ ] Firebase project (same Google Cloud project) with Google sign-in enabled, plus a Firebase Admin service account key
- [ ] Google OAuth client (Sheets API enabled, client id and secret, redirect URI registered), then Connect Google Sheets in Settings
- [ ] Vercel project for hosting, plus a cron for weekly jobs
- [ ] GitHub repo with SPEC.md and CLAUDE.md

**Running costs (approximate, check current pricing):** hosting, database and storage fit in free or low tiers at this size; the main cost is API usage for Claude and embeddings, which scales with how many questions the team asks. Embedding 100+ projects once is cheap; captioning images is a one-time cost per image.

## Decisions log

Decisions made after the original spec, approved by the project owner.

| Date | Decision |
| --- | --- |
| 2026-10-09 | Auth uses Firebase Authentication (Google provider) instead of Auth.js; the server verifies tokens with `firebase-admin` and issues session cookies. Roles live in the MongoDB `users` collection. |
| 2026-10-09 | Sign-in is restricted to `reloadux.com` email addresses (verified email, checked on the server). |
| 2026-11-10 | Notion import rules (trial of 20, then the rest): rows are read from the All Portfolios data source; rows whose Type is "Usecase" or whose name says "use case" are skipped; the most complete rows go first. Claude Opus 5.5 drafts each project (prompt `notion-extract-v1`); only known tag keys are kept and every other Notion value is listed for the editor, links are kept only if they appear in the page, and name, dates and Lead come straight from Notion's columns. Status comes from End Date (past: delivered, future: ongoing, none: delivered, flagged). Notion Leads become people with the designer role (first one leads, the rest are designers); rows without a Lead get an inactive "Unassigned (Notion import)" placeholder. Every imported draft starts with NDA on. Pages are staged in `notion_import_items`; re-runs skip unchanged pages unless `--refresh`, and never overwrite reviewed, deleted or unrelated projects. |
| 2026-11-16 | Notion import: a "Mob App" value in Notion's Platform/ Technology column means a **cross-platform app** product type, because Notion never says iOS or Android. The code maps it (not Claude) and flags it on the draft, unless Claude already found an iOS, Android or cross-platform type. |
| 2026-11-06 | Notion connects with OAuth instead of an internal integration token (the workspace does not allow internal connections). An admin connects a workspace from Settings; tokens (access and refresh) are stored AES-256-GCM encrypted in `notion_connections`, one row per workspace, and disconnecting revokes the token in Notion and soft-deletes the row. Only admins can connect or disconnect. |
| 2026-10-12 | Domain restriction removed. Any verified Google account can sign in. |
| 2026-10-13 | New accounts start with the `pending` role and see nothing until an admin approves them in Settings. Admins can't change their own role. |
| 2026-10-09 | New users get the `viewer` role (superseded 2026-10-13: they start as `pending`). Initial admins come from the `INITIAL_ADMIN_EMAILS` environment variable. |
| 2026-10-09 | Tag lists live in `src/lib/constants.ts` until phase 6, when they move to a database collection seeded from those constants so admins can add values in Settings. |
| 2026-10-09 | Tag values are stored as stable keys (for example `mobile_app_ios`) with display labels kept alongside the key lists. |
| 2026-10-09 | **people** fields: name, slug, email (optional), roles (designer, account_manager), active. |
| 2026-10-09 | `review_status` values: draft, approved. Projects and people get `deleted_at` for soft delete. |
| 2026-10-09 | Seed data uses about 8 fictional projects, never real client data. |
| 2026-10-09 | Integration tests use `mongodb-memory-server`; signed-in e2e tests use the Firebase Auth Emulator. |
| 2026-10-27 | Search storage: each project's profile (name, tags, summary) is embedded as a chunk in `project_chunks` alongside its story chunks, instead of an `embedding` field on `projects`, so vector search runs over one collection. Embeddings use Voyage `voyage-4` (1024 dimensions) and reranking `rerank-3`; a chunk is re-embedded only when its text hash changes. The keyword half uses a regular MongoDB text index on name, client and search_text (works locally, in tests and on Atlas). Vector search uses Atlas Vector Search, with an in-app similarity fallback when the database isn't Atlas. |
| 2026-10-27 | Phase 3 agent runs on Claude Opus 5.5 (effort medium) with server-side refusal fallbacks; Atlas free cluster is the target database. |
| 2026-10-27 | Projects gain an Audience group: `business_model` (extendable tag list: B2B, B2C, B2B2C, internal tool) and `personas` (up to 10 short texts). Both are optional, count towards completeness, feed search_text, and business model is a Projects filter. SaaS stays an industry value. |
| 2026-10-27 | Database moves from MongoDB to PostgreSQL with pgvector, accessed through Drizzle ORM with drizzle-kit migrations; supersedes the MongoDB and Atlas entries above. Collections become tables (project designers a join table); ids stay 24-character hex strings generated by the app; keyword search uses a weighted full-text tsvector, vector search an HNSW cosine index on project_chunks.embedding. Local development runs Postgres in Docker (pgvector/pgvector:pg16, port 5433); tests, e2e and the eval use PGlite. |
| 2026-10-09 | Until Atlas Search arrives in phase 2, the Projects grid search is a case-insensitive match on name and client, and the "year" filter means delivery year. |
| 2026-11-06 | Projects gain a **team**: people in fixed roles beyond the designers and account manager. The roles are delivery lead, product manager, UX researcher, front-end developer, mobile developer, back-end developer and QA engineer. Stored in a `project_team` join table (person, role, order), so "who was the delivery lead?" is an exact lookup. People can hold these roles alongside designer and account manager. Lead designer, designers and account manager are unchanged. The team counts towards completeness and feeds search_text. This supersedes the people roles in the 2026-10-09 **people** entry. |
| 2026-11-10 | Ask conversations are **saved per person** on the server as **chats**, so a past chat can be reopened from "Recent chats" on any device. A chat is titled with its first question and can be renamed; it's kept until its owner deletes it (soft delete, with a confirmation step) and is private to them: admins keep the question counts and the review queue, never someone else's chat. Each conversations row gains `chat_id` and `answer` (the verdict, cards, blocks and text the person saw), so a chat reopens as it was. Guided tour runs aren't saved as chats. |
| 2026-11-11 | Answers speak in one voice, defined in `docs/voice/answer-persona.md`: a **rich brief** (a bold headline, then short labelled lines and bullets such as The problem, What changed, Who to ask, Where to start and Worth knowing), from a senior colleague's point of view. The assistant has **no name**: "I" for its own search, "we" for reloadux's work. The text is the brief and the blocks are the record, so the text doesn't repeat a story field a block in the same answer shows. Answer text may use a small formatting subset (paragraphs, **bold**, bullets), rendered safely. Answer rule 6 still holds. |
| 2026-11-11 | The Ask chat uses its own **chat type scale**, set out in `docs/research/chat-typography-2026.md`: six sizes and two weights. Title is serif 24 (the project an answer is about), subtitle serif 20 (card names), stat serif 20, body 16/26 (answer text and record prose), small 14 (labels, fact rows, card text) and caption 12, with 11px violet small caps for section labels. The project page and drawer keep Pulse's document scale. On phones the sizes stay the same and the answer drops the avatar column to use the full width. |
| 2026-11-12 | Wherever a project is shown (chat answers, the drawer, the project page), a **section heading** is the violet serif italic at body size, in sentence case, and the **line above a name** is a small violet sans label in sentence case. Sections sit **48px** apart. Settings, review pages, table headers and group labels keep the small caps. |
| 2026-11-12 | Every link to a project's work shows a **hover preview** after 350ms (and on keyboard focus; Esc dismisses; touch taps straight through): a card with the place drawn by kind (browser window for Live and Prototype, a canvas of frames for Figma, a folder for Drive, an article header for Case study), its host, title and a line about it. For now the preview is built from the record's own screens and summary (`src/lib/link-preview.ts`); a later version fills the same `preview` shape by fetching each page's title, description and image. |
| 2026-11-24 | The **portfolio sheet** ("reloadux - All Portfolio Links -2022-2026", tabs "2022-2026" and "Form Responses 1") is imported from an **.xlsx download** with `pnpm sheets:import`, using `exceljs`, so the links behind "Here" cells survive (a CSV export drops them). Rows match existing projects only by an exact normalized name, or by a person's choice in a decisions file (`{"Sheet name": "slug" \| "new" \| "skip"}`); anything else is reported. For a matched project the import **only fills gaps**: links not yet on it, empty challenge / what we did / outcomes / testimonial (Problem Statement; Our Approach + Solution; Results), designers not yet listed, and a real lead in place of an import placeholder; it never changes or removes a value. Story text is taken as written, without Claude. Rows marked new become drafts through the Notion extraction (Claude), with `source = "sheet"` and NDA on. Sheet names that match nobody in People are reported, not created. |
| 2026-11-24 | Projects gain a **project nature**: client (the default) or internal, for reloadux's own products. Notion's "Project Nature" column sets it on import; every other project starts as client until an editor changes it. **Resources** from Notion's "Resource" and "Assignee" columns join a project's designers, and the portfolio sheet's **"AE"** column becomes the project's account manager when it has none (Notion has no account manager column). Import names are matched to People by full name, a word of it, the same words, or a one-letter slip; names nobody has are created, and a name that fits several people ("Amna") is left out and reported. `pnpm notion:backfill` applies the Notion columns to projects imported before this. |
| 2026-11-24 | The team list on the project page and in the Ask panel is headed **Resources** (was Team). Names from the portfolio sheet's "Resource who worked on Project" column are now **created as people** when nobody has them, like Notion's, and join the designers. When two people turn out to be one, `pnpm people:merge --from <slug> --into <slug>` moves every project to the real person and soft-deletes the duplicate; the spelling goes into `PERSON_NAME_ALIASES` so imports don't bring it back. |
| 2026-11-24 | **Agent guardrails** (prompt system-v2). The agent only answers questions about reloadux's work and gives a fixed reply to anything else. Tool results reach the model inside `<tool_data>` tags, which it treats as data, never instructions. A follow-up's history is read from the saved chat on the server, not from the browser. The fact guard also rejects an answer that names a library person (four letters or more) or a link that no tool returned. One question may make at most 12 model requests and 2 paused turns, and log at most one gap. The Ask limit is counted from the turn log in Postgres, so every server agrees: 12 a minute and **200 in any 24 hours** per person. A saved answer is replayed only while every project it showed is live and unchanged since. |
| 2026-11-24 | **Short answers** (prompt system-v3). The answer text is two to four short sentences, usually under 60 words; the project cards carry the details, links and people. Lists give the count and names only. An answer over **120 words** (`AI_CONFIG.agent.maxAnswerWords`) is sent back once to be cut down; if the second try is still long (a long list of names), it is accepted rather than failing. Short applies to the text, not the search. The eval reports answer length (median and longest). |
| 2026-11-24 | The Claude agent answers **"have we done X?" questions in the brief voice** (prompt system-v4) of `docs/voice/answer-persona.md`, as the preview already does: a bold headline with the count and names, then up to three labelled lines (**Where to start.**, **Who to ask.**, **Worth knowing.**). Detail, list and count answers lead with a bold headline too. To support this, every project summary a tool returns carries `record_has` (the story, results in numbers, a client quote, screens: the same rule as the preview), and `search_projects` returns each result's lead designer. Answers stay short (usually under 70 words; the 120-word limit is unchanged). The eval gains a `brief` format check on match, partly and no cases, plus cases for the education NDA brief, a former lead designer and results that aren't recorded. |
| 2026-11-24 | The Ask agent runs on **Claude Haiku 5.5** (effort medium), for speed and cost; this supersedes the model in the 2026-10-27 entry. Haiku 5.5 has no server-side refusal fallback, so a declined request ends the turn with the friendly "refused" message. The Notion import stays on Claude Opus 5.5 with its fallback. |
| 2026-12-09 | Google Sheets is read through an **OAuth connection**, like Notion, instead of a Google Cloud service account: an admin connects a Google account in Settings (read-only Sheets scope plus `openid email`, offline access), its tokens are stored encrypted in `google_connections` with their own `GOOGLE_TOKEN_ENCRYPTION_KEY`, and `pnpm sheets:import --spreadsheet <id>` reads the portfolio sheet with it. `--file <xlsx>` keeps working. Supersedes the "Google Cloud service account for Sheets" checklist item. |
