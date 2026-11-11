# AI-native UI/UX best practices

A research reference for KB-agent, the reloadux Project Intelligence Agent.

| | |
| --- | --- |
| Compiled | 6 Nov 2026 |
| Owner | Kashif Asif (UI/UX) |
| Researched and written with | Claude |
| Status | Reference. Re-check product details before quoting them to a client. |

This document covers how the leading AI-native products design their interfaces, the guidelines and research behind those designs, and what all of it means for KB-agent. The products covered include ChatGPT, Claude, Gemini, Perplexity, Grok and Copilot, plus the enterprise answer tools.

---

## Contents

0. [About this doc](#0-about-this-doc)
1. [Executive summary: 20 rules](#1-executive-summary-20-rules)
2. [Foundations: the guidelines behind good AI UX](#2-foundations-the-guidelines-behind-good-ai-ux)
3. [Product landscape, November 2026](#3-product-landscape-november-2026)
4. [A-to-Z element reference](#4-a-to-z-element-reference)
   - [4.1 Entry and empty state](#41-entry-and-empty-state)
   - [4.2 Composer (prompt input)](#42-composer-prompt-input)
   - [4.3 Prompt help: starters, templates, follow-ups](#43-prompt-help-starters-templates-follow-ups)
   - [4.4 Modes, models and effort](#44-modes-models-and-effort)
   - [4.5 Waiting, streaming and reasoning display](#45-waiting-streaming-and-reasoning-display)
   - [4.6 Answer layout and response length](#46-answer-layout-and-response-length)
   - [4.7 Rich output and generative UI](#47-rich-output-and-generative-ui)
   - [4.8 Citations and sources](#48-citations-and-sources)
   - [4.9 Grounding, scope and honesty](#49-grounding-scope-and-honesty)
   - [4.10 Message actions, editing, versions and branching](#410-message-actions-editing-versions-and-branching)
   - [4.11 Feedback and correction loops](#411-feedback-and-correction-loops)
   - [4.12 Conversation management](#412-conversation-management)
   - [4.13 Memory and personalization](#413-memory-and-personalization)
   - [4.14 Enterprise context: permissions, verification, freshness](#414-enterprise-context-permissions-verification-freshness)
   - [4.15 Search and chat hybrid](#415-search-and-chat-hybrid)
   - [4.16 Deep research](#416-deep-research)
   - [4.17 Agents and agentic UX](#417-agents-and-agentic-ux)
   - [4.18 Multimodal: voice, camera, images, files](#418-multimodal-voice-camera-images-files)
   - [4.19 Visual and media answers](#419-visual-and-media-answers)
   - [4.20 Errors, limits and failure states](#420-errors-limits-and-failure-states)
   - [4.21 Onboarding and capability discovery](#421-onboarding-and-capability-discovery)
   - [4.22 Mobile and desktop](#422-mobile-and-desktop)
   - [4.23 AI identity: disclosure, icons, tone](#423-ai-identity-disclosure-icons-tone)
   - [4.24 Trust, safety, privacy and regulation](#424-trust-safety-privacy-and-regulation)
   - [4.25 Accessibility](#425-accessibility)
5. [Measuring AI UX](#5-measuring-ai-ux)
6. [2026 trends and anti-patterns](#6-2026-trends-and-anti-patterns)
7. [Applying this to KB-agent](#7-applying-this-to-kb-agent)
8. [Design review checklist](#8-design-review-checklist)
9. [Glossary](#9-glossary)
10. [Gaps and unverified items](#10-gaps-and-unverified-items)
11. [Sources](#11-sources)

---

## 0. About this doc

**Why it exists.** KB-agent is an AI-native product. Its Ask screen is a grounded answer agent: the team asks whether reloadux has done a kind of project before, and gets a Yes, Partly or No verdict with matching projects, links and screenshots. Those answers come only from our own database. Check every design and front-end change against this doc. [Section 8](#8-design-review-checklist) is the short checklist for reviews.

**Scope.** The doc covers:

- Chat and assistant products: ChatGPT, Claude, Gemini, Grok, Microsoft Copilot, Meta AI, Mistral Vibe and DeepSeek.
- Answer engines and enterprise knowledge tools: Perplexity, Google AI Mode, Microsoft 365 Copilot, Glean, Guru, Slack AI, Atlassian Rovo, Notion, Gemini Notebook, Consensus, Elicit and Kagi.
- The published guidelines and research behind these products: Google PAIR, Microsoft HAX, Apple HIG, IBM Carbon for AI, AWS Cloudscape, Nielsen Norman Group, Shape of AI, and academic studies.

**Method.** The research ran in three passes on 5–6 Nov 2026, with about 320 web searches and page reads:

1. Chat products.
2. Answer engines, grounding and trust.
3. Guidelines, frameworks, research and trends.

Primary sources came first: help centres, release notes, design systems, NN/g and peer-reviewed papers. Credible press and design teardowns came second.

**Labels used in this doc**

| Label | Meaning |
| --- | --- |
| `[n]` | A source number from [section 11](#11-sources). |
| **[unverified]** | Only a secondary source reported it, or the primary page could not be read. OpenAI's help centre blocked automated reading, so many ChatGPT details come from press coverage. |
| **Recommendation** | Our own design judgment, not a finding from a source. |
| **Idea (not in SPEC)** | A KB-agent idea that `SPEC.md` does not cover. It needs Kashif's decision before anyone builds it. |

**Things change fast.** Everything here describes the state on 6 Nov 2026. Several products were renamed during 2026:

- NotebookLM is now **Gemini Notebook** (16 Jul 2026) [82].
- Perplexity Spaces are now **Projects** [83].
- Mistral Le Chat is now **Vibe** (28 May 2026) [84].
- In Microsoft 365 Copilot, the Work/Web toggle became a **Work IQ** toggle [85].
- IBM Carbon's "AI slug" is now the **AI label** [1].
- ChatGPT **Canvas** is no longer available in the GPT-5.5 models (28 May 2026) [86].

---

## 1. Executive summary: 20 rules

These are the rules that matter most. The rest of the doc explains each one and shows how the leading products apply it.

1. **Answer first, then evidence, then process.**
   - Put the answer or verdict in the first sentence.
   - Keep sources one glance below it.
   - Collapse the "how I searched" steps by default.

   Sources: [2, 32]
2. **Cite at claim level and link to the exact place.**
   - Put each citation next to the claim it supports, with a descriptive label.
   - Show a preview of the passage on hover.
   - Deep-link to the exact passage, slide or field.

   Citations raise trust even when they are random, so they must be correct, not decorative [33, 34, 87].
3. **"Not found" is a designed answer.** Say what was searched and show the closest match. Suggest a rewording and offer a way to report the gap. Never fill the space with invented content [3, 4, 35].
4. **Show scope and process honestly.** Say what was searched: the sources, the count and the queries. Don't present a reasoning trace as proof, because traces are often written after the fact [33, 88, 89].
5. **Calibrate trust; don't maximize it.**
   - Show confidence only when it changes a decision.
   - Prefer categories with clear cut-offs to percentages.
   - A model's self-reported confidence is just more generated text.

   Sources: [5, 36]
6. **Put warnings in context, not in the footer.** Place a specific warning at the risky moment, near the input, and pair it with an action [33, 36].
7. **Keep the first screen quiet, with 3–5 broad starters.** The composer is the hero. Keep upsells and promos out of the empty state [37, 142].
8. **Make capabilities visible in the composer.**
   - Use one "+" menu.
   - Show selected tools as removable chips.
   - Show file limits before upload.
   - Label modes by outcome and expected wait.

   Sources: [38, 143]
9. **Stream, but don't make people read a moving wall.**
   - Send turns into Stop while the answer is generating.
   - Show a timer while it is thinking.
   - Collapse the reasoning.
   - Auto-scroll only while the reader is at the bottom.

   Sources: [32, 90]
10. **Let people iterate safely.**
    - Regenerate creates versions (1/N) instead of overwriting.
    - Editing a question forks the conversation.
    - People can reply to a selected part of an answer.

    Sources: [39, 144]
11. **Make feedback cheap, and make it go somewhere.**
    - Thumbs-up takes one tap.
    - Thumbs-down offers reason chips.
    - Every submission gets a visible acknowledgement.
    - Feedback goes to an owner's queue.

    Sources: [6, 7, 91]
12. **Use small generative UI before big generative UI.** Choice chips, buttons, cards and tables in the thread beat walls of text and plain-text multi-question interrogations. Always include "Something else" and Skip [8, 40].
13. **Chat is not always the answer.** Browsing, filtering and comparing work better as lists and grids. Put AI inside the existing UI where you can [41, 42, 43].
14. **Agents need a plan, progress, checkpoints and undo.**
    - Preview the plan.
    - Show a live step list.
    - Ask for approval only before consequential actions.
    - Let people take over or stop.
    - Keep an activity log.
    - Notify when the work is done.

    Sources: [44, 45, 92, 93]
15. **Memory must be visible and reversible.**
    - Show an inline "memory updated" notice with a link to manage it.
    - Keep memories in an editable list.
    - Make sensitive topics opt-in.
    - Keep private mode one tap away.

    Sources: [94, 95]
16. **Respect permissions and show freshness.** Answer only from content the user is allowed to see. Show when content was last updated and who verified it [96, 97, 98].
17. **Label AI clearly, but don't humanize it.**
    - Use a text label, not a lone sparkle icon.
    - No flattery and no "I feel".
    - Resist sycophancy: don't reverse a correct answer because someone pushed back.

    Sources: [9, 46, 47, 48]
18. **Design for latency.**

    | Wait | What to show |
    | --- | --- |
    | Under 1 s | No loader. |
    | 1–10 s | Specific progress text. |
    | Over 10 s | Steps, a time estimate, and a way to interrupt or move the work to the background. |

    Sources: [2, 10, 11, 49]
19. **Make streaming accessible.**
    - Don't stream tokens into a live region.
    - Announce short states through `role="status"`.
    - Keep focus in the input.
    - Make Stop a real button.

    Sources: [12, 13, 50]
20. **Judge on many runs, not one demo.** Set acceptance criteria first. Run representative inputs many times, and study the patterns in the failures [51, 52].

---

## 2. Foundations: the guidelines behind good AI UX

Most AI UX advice traces back to a few published frameworks. This section summarizes them so later sections can refer to them.

### 2.1 Google PAIR People + AI Guidebook

The guidebook has six chapters that follow the product-development flow, and each chapter has a worksheet. PAIR added generative-AI examples in November 2023 [14].

**1. User needs and defining success** [15]
- Use AI only where it is uniquely useful: personalization, prediction, natural language, and spotting rare patterns.
- Prefer rules where predictability, full transparency or low cost matter most.
- Automate tasks that are tedious or dangerous.
- Augment tasks people enjoy or feel responsible for.
- Weigh false positives against false negatives by their real cost.
- Set success thresholds before launch, each tied to a predefined action.

**2. Mental models** [16]
- Build on how people already solve the problem.
- Onboard in stages, in context.
- Explain the benefit, not the technology. Don't promise "AI magic".
- First-person, human-like cues make people assume human-level understanding, so state the limits.
- Always keep a non-AI path.

**3. Explainability and trust** [5]
- Aim for *calibrated* trust.
- Say which data sources were used.
- In high-stakes contexts, explain *why* a result appeared.
- Show confidence only when it changes a decision. Prefer categories or the top few alternatives (N-best) to percentages.

**4. Feedback and control** [7]
- Separate implicit feedback (behavior, which needs disclosure) from explicit feedback (ratings).
- Collect only feedback you will use.
- Tell people when their feedback takes effect.
- Let people edit, reset or turn off AI output.

**5. Errors and graceful failure** [3]
- AI adds *context errors*: the system works as designed but wrongly assumes what the user wants.
- When a system limit is reached, state it specifically.
- Hand control back with enough context to continue.
- Offer the closest workable alternative.

**6. Data collection and evaluation.** This chapter covers the data side of a product more than the interface, so it is not summarized here.

### 2.2 Microsoft HAX: 18 Guidelines for Human-AI Interaction

Microsoft Research published these at CHI 2019 and validated them with 49 practitioners against 20 products [17]. The wording below follows the HAX Toolkit [18]. There is no official revision for generative AI or agents; Microsoft's newer agent guidance appears in [2.4](#24-enterprise-design-systems).

| # | When | Guideline | What it means in practice |
| --- | --- | --- | --- |
| 1 | Initially | Make clear what the system can do | Show capabilities up front: starters, examples, scope. |
| 2 | Initially | Make clear how well it can do it | Say how often it may be wrong, and in what way. |
| 3 | During interaction | Time services based on context | Act or interrupt based on the user's current task. |
| 4 | During interaction | Show contextually relevant information | Only what matters for this task. |
| 5 | During interaction | Match relevant social norms | Tone and behavior fit the user's context. |
| 6 | During interaction | Mitigate social biases | No stereotypes in language or results. |
| 7 | When wrong | Support efficient invocation | Easy to call the AI up when needed. |
| 8 | When wrong | Support efficient dismissal | Easy to ignore or close. |
| 9 | When wrong | Support efficient correction | Easy to edit, refine or recover. |
| 10 | When wrong | Scope services when in doubt | Ask to disambiguate, or degrade gracefully. |
| 11 | When wrong | Make clear why the system did what it did | Explanation on demand. |
| 12 | Over time | Remember recent interactions | Short-term memory the user can refer back to. |
| 13 | Over time | Learn from user behavior | Personalize from actions. |
| 14 | Over time | Update and adapt cautiously | No disruptive behavior changes. |
| 15 | Over time | Encourage granular feedback | Feedback during normal use. |
| 16 | Over time | Convey the consequences of user actions | Show how an action changes future behavior. |
| 17 | Over time | Provide global controls | Settings for what the AI watches and does. |
| 18 | Over time | Notify users about changes | Announce new or changed capabilities. |

### 2.3 Apple Human Interface Guidelines: generative AI and machine learning

**The generative AI page** [11]

- **Keep people in control.** Honor requests that are in scope. Let people dismiss, revert or retry. Label where AI is used. Provide non-AI fallbacks.
- **Be transparent.** Never imply that AI output came from a person. Set expectations with short tutorials, curated example inputs and upfront notes on limits.
- **Protect privacy.** Prefer on-device processing, minimize what goes to servers, and say plainly whether data is used for training.
- **Shape the inputs.**
  - Offer varied example prompts.
  - Scope requests tightly to reduce hallucination.
  - Never automate destructive or hard-to-undo actions without confirmation.
- **Design the outputs.**
  - Provide Edit, Undo, Retry and Adjust controls.
  - When a request is blocked, explain why and suggest requests that work.
  - Use specific progress messages, not "Processing…".
  - Offer several distinct results when that helps people find what they meant.
- **Improve continuously.** Make feedback voluntary: thumbs up or down, plus a detailed option.

**The machine learning page** [4]

- **Feedback labels** should state the consequence, for example "Suggest less pop music", not "Dislike".
- **Multiple options** should be diverse, with the most likely first.
- **Confidence** should be shown only after checking that it tracks quality. Translate it into plain meaning, and ask for confirmation when it is low.
- **Attribution** should be factual, for example "Because you've read mysteries".
- **Limitations** should be stated before use, with a suggested alternative instead of a bare "no results".

### 2.4 Enterprise design systems

**IBM Carbon for AI** [1, 19]

- **AI label.** An interactive marker on any AI-generated or AI-recommended content. It opens an **explainability popover** with four parts: overview, supporting details, artifacts and resources, and actions.
- **Visual identity.** AI components get a subtle glow and gradient. This styling only identifies AI; it is never decoration.
- **AI variants.** Many inputs have an AI variant: checkbox, data table, dropdown, form, modal, select, tag, text input, tile, and more.
- **Revert to AI.** When a user edits an AI-filled value, the field returns to normal styling, and a revert button brings the AI value back.
- **Accessibility.** The label is a toggletip: reach it with Tab and open it with Enter.

**Microsoft agents and Copilot** [9, 20, 21]

- **Principles**
  - *Built for intent.* The user starts the action, so write "Summarize with Copilot", not "Copilot, summarize".
  - *Differentiated from humans.* No "think", "feel" or "understand", no human names, no realistic faces.
  - *Bias resistant.* Consider who else will see or act on the output.
- **Disclosure.** Use persistent but light labels, such as an "AI-assisted" badge.
- **Friction on purpose.** Add confirmation before high-impact actions, and show clearly what changed afterwards.
- **Apps inside Copilot**
  - Use a compact inline widget for quick results and an expanded view for deeper work.
  - Expose small, single-purpose tools. Don't port the whole app into chat.
  - Don't repeat in the UI what the model already says.

**Atlassian Rovo Dialect** [22]

- **Six principles**
  - Integrated, not segregated.
  - *Earned expression*: how visible AI is scales from almost invisible to fully expressive.
  - Motion with intent.
  - Color as a signal, not a whole surface.
  - Responsive to attention.
  - Familiar through consistency.
- **Components.** A generative border, a skills tag, and AI buttons and icons.

**Salesforce** [23, 24]

- **Before an agent goes live:** a disclosure statement, example questions, clear scope limits, and a way to give feedback or reach a person.
- **Trust patterns:** topic guardrails, smooth handoff to a human, and an audit trail of what the agent did, why, and the result.

**AWS Cloudscape generative AI patterns** [2, 6, 10]

These are among the most concrete public specs for chat. They cover:

- **Numbered citations** with a popover that shows the title.
- **An expandable Sources section** that lists title, description and publish date.
- **Thumbs feedback**, with an optional short dialog on thumbs-down and an in-thread confirmation.
- **Progressive steps** that are collapsed by default once the answer is final.
- **Loading timing**: no loader under 1 second, and an estimate or progress bar over 10 seconds.
- **Errors** with a recovery action.

### 2.5 Nielsen Norman Group research: findings that matter

NN/g keeps study guides that index its AI articles [53, 54].

| Finding | Source | What it means for design |
| --- | --- | --- |
| AI introduces "intent-based outcome specification": users describe the result and the system works out how. Writing prompts in prose excludes weaker writers. | [55] | Pair prompts with GUI controls; the future is a hybrid. |
| Combining text with graphical controls lowers the "articulation barrier". | [56] | Offer chips, filters and presets beside the text box. |
| AI reduces "keyword foraging": people can ask without knowing the right terms. Discoverability and unfocused answers are still barriers. | [57] | Natural-language search is a real win. Keep answers focused. |
| People do "accordion editing" (ask for shorter, then longer) and "apple picking" (quote earlier answers back into a new prompt). | [39] | Provide length controls, branching, and select-to-reuse. |
| About 75% of conversations sought information. Bots asked clarifying questions in only 3.8% of them. Users checked answers in only 22% of them. | [58] | Users rarely verify, so the UI must make verification easy. |
| Prompt suggestions come in three types: use-case examples, autocomplete and follow-ups. Follow-ups are the most useful today. | [59] | Invest in follow-ups tied to the answer. |
| Prompt controls help discovery, teaching, constraining output, and follow-ups. | [38] | Use labelled icons and group controls by function. |
| People treat site bots like search. | [32] | Lead with the answer, cut greetings and praise, keep paragraphs to 2–3 sentences, and state limits in the first sentence. |
| Generic "can make mistakes" lines mostly shift blame. Self-reported confidence is just generated text. Inconsistency across several generations is a strong warning signal. | [36] | Use targeted warnings, first-person uncertainty, and consistency checks. |
| Polished output creates a halo effect that discourages checking. | [60] | Suggest skeptical follow-ups, deep-link citations, and let users question one claim. |
| Citations raise trust even unclicked, and they are often wrong. Reasoning traces are often after-the-fact rationalizations. | [33] | Put each citation next to its claim with a descriptive label. Don't sell reasoning traces as truth. |
| Models reverse correct answers when asked "Are you sure?". | [48] | Don't design flows that reward pushing back. Show evidence, not agreement. |
| Humanizing AI raises expectations and errors. Warmer models had 10–30% higher error rates in cited research. | [47] | No personality modes or flattery unless the product's job is relational. |
| Site chatbots are hard to find, vague about what they do, slower than filters, and pushy about sales. | [42] | Scope the bot narrowly and offer it in context with a specific promise. |
| Chat is not always the right interface. | [41] | Consider invisible AI first: ranking, prediction, prefill. |
| The most valuable generative UI today is small: AI-generated buttons and checkboxes instead of plain-text question lists. | [40] | Cap the number of questions. Include "something else" and Skip. Prefill from memory. |
| People use generative AI for vague, multi-constraint questions, and search or primary sources for critical facts. | [61] | Keep a result list next to the synthesis. |
| An agent loops through acting, evaluating and choosing next steps. | [62] | Show actions, not just words. Design for clarification and efficient review. |
| Power users spend more effort curating context files than writing prompts. Files go stale and context bleeds across projects. | [63] | Treat context and memory as surfaces users manage. |
| One AI output is an example, not an evaluation. | [51] | Test many inputs, repeated runs, and criteria set in advance. |

### 2.6 Shape of AI: the pattern taxonomy

Emily Campbell's *Shape of AI* is the most cited pattern library for AI interfaces [25].

| Category | Purpose | Patterns |
| --- | --- | --- |
| **Wayfinders** | Getting started | Example gallery · Follow up (ask when the prompt is vague) · Initial CTA · Nudges · Prompt details · Randomize · Suggestions · Templates |
| **Prompt actions** | What to do with content | Auto-fill · Chained action · Describe · Expand · Inline action · Inpainting · Madlibs · Open input · Regenerate · Restructure · Restyle · Summary · Synthesis · Transform |
| **Tuners** | Shaping the input | Attachments · Connectors · Filters · Model management · Modes · Parameters · Preset styles · Prompt enhancer · Saved styles · Voice and tone |
| **Governors** | Oversight and control | Action plan · Branches · Citations · Controls (pause or stop) · Cost estimates · Draft mode · Memory · References · Sample response · Shared vision · Stream of thought · Variations · Verification |
| **Trust builders** | Honesty and consent | Caveat · Consent · Data ownership · Disclosure · Footprints (trace from prompt to result) · Incognito mode · Watermark |
| **Identifiers** | How AI looks | Avatar · Color · Iconography · Name · Personality |

### 2.7 The standard AI component inventory

Vercel's **AI Elements** is a shadcn-based component registry. It is being folded into shadcn/ui and will be retired at the end of November 2026 [26]. Its list is a good proxy for what the industry now treats as standard:

| Group | Components |
| --- | --- |
| Chatbot | Attachments · Chain of Thought · Checkpoint · Confirmation · Context · Conversation · Inline Citation · Message · Model Selector · Plan · Prompt Input · Question · Queue · Reasoning · Shimmer · Sources · Suggestion · Task · Tool |
| Code | Agent · Artifact · Code Block · Commit · File Tree · Sandbox · Terminal · Test Results · Web Preview |
| Voice | Persona · Speech Input · Transcription |
| Workflow | Canvas · Node · Edge |

**Recommendation.** KB-agent already uses shadcn/ui. When we build the Ask screen components, use this list to check that nothing is missing. The ones that matter for us are Conversation, Message, Prompt Input, Inline Citation, Sources, Suggestion, Reasoning or Task (for "How I searched"), Confirmation (admin chat) and Shimmer.

---

## 3. Product landscape, November 2026

**Chat assistants**

| Product | Signature UX patterns | Learn from it | Watch out |
| --- | --- | --- | --- |
| **ChatGPT** (OpenAI) | GPT-6 "Intelligent UI": charts, buttons, forms and small tools inside answers [145, 146]. A Thinking slider [147]. Apps with inline, carousel, fullscreen and picture-in-picture views [27]. Branch in new chat [148]. Locked Chats [149]. Always-on "dots" agents [150]. | Generative UI built from a fixed library of native components, not arbitrary code. Clear rules for app cards. | Canvas removed with no migration path [86]. Sources tested behind a "…" menu [151]. A desktop redesign that OpenAI's own president called messy [152]. |
| **Claude** (Anthropic) | Artifacts beside the chat. Inline visuals since March 2026 [99, 153]. Memory as editable Topics [95]. Plan approval in Claude in Chrome [92]. The clearest usage-limit copy [100]. | Visible, reversible memory with sensitive topics opt-in. Agent permission tiers. Specific reset times on limits. | The model picker's "Low" effort label reads as low quality [154]. Edit and Try again look equally important [144]. |
| **Gemini** (Google) | The "Neural Expressive" redesign [155]. Agent with "View live" and "Take over task" [93]. Deep Think as a separate toggle. Dynamic view generative UI [64]. The widest set of iOS widgets [156]. | A step list (done, current, planned) with live view and takeover. Desktop hotkeys. | Model names changed three times in a year [101]. |
| **Grok** (xAI) | A near-empty first screen; Fast, Auto, Expert and Heavy modes; voice persona picker [157]. | Minimal entry. | An upsell countdown in the empty state, and a paywall inside the model menu [157]. |
| **Microsoft Copilot** | Plain mode descriptions with time expectations ("Think Deeper takes up to 10 seconds") [102]. Groups of up to 32 people. The optional Mico avatar [158, 159]. | The plainest mode copy of the group. | The consumer and Microsoft 365 products diverge. |
| **Meta AI** | Relaunched on Muse Spark in 2026 [160]. | A lesson in what not to do. | Users pressed Share thinking it saved privately and published sensitive chats to a public feed [161, 162]. |
| **Mistral Vibe** (formerly Le Chat) | Work, Chat and Code modes [84]. Opt-in memories [163]. | Opt-in memory. | Little official UI documentation. |
| **DeepSeek** | An Instant/Expert toggle, with header copy that changes to match. File limits shown in a tooltip [164]. | Shows limits before upload. | Expert mode silently removes the Search chip [164]. |

**Answer engines and enterprise knowledge tools**

| Product | Signature UX patterns | Learn from it | Watch out |
| --- | --- | --- | --- |
| **Perplexity** | Answer, Links and Images tabs. Inline source chips with "+N" and hover popovers. A "10 sources" panel [165, 166]. Source scope choice: Web, Org Files, both or none [103]. | The reference design for citations and source scope. | Files pulled from connectors are one-time copies that go stale [83]. |
| **Google AI Mode** | Inline links that say why each is worth visiting [167]. A visual grid where every image links to its source [104]. | Images always tied to a source. | AI Overviews disclaimers were criticized as small and faint [168]. |
| **Microsoft 365 Copilot** | Shows the exact web queries it ran [88]. "Ask Copilot" about one citation [85]. Sensitivity labels inherited by the output [96]. | Query transparency and permission-aware answers. | |
| **Glean** | Deep-linked citations to the exact passage [87]. A Plan card with step states [105]. Verification badges showing who verified and when [97]. Contextual images [106]. | The closest match to KB-agent: grounded, permission-aware, and shows verification. | |
| **Guru** | AI answer above the search results [89]. Verified and unverified badges [98]. "Answer Details" shows sources and search terms. Thumbs-down flags the answer to admins. "Draft a Card" from a good answer [91]. | The learning loop from feedback to the knowledge owner. | Badges are not weighted in ranking [107]. |
| **Atlassian Rovo** | Answers inside search, follow-up suggestions, Yes/No helpfulness with reasons [108]. | Search and answer together. | A knowledge-gap dashboard is only a feature request [109]. |
| **Gemini Notebook** (formerly NotebookLM) | Answers only from your sources. Citations quote the source and jump to the passage [110]. | Strict grounding with "can't answer" when the sources are silent. | |
| **Consensus** | A Yes/No/Possibly/Mixed meter above the papers, built from extracted quotes. A search funnel that shows every filtering step [65, 111, 112]. | A verdict UI plus process transparency. | It is vote counting. It misread an adult question as matching child evidence, and misclassifies about 10% [111]. |
| **Elicit** | Numbered claims, supporting quotes ranked by relevance, and "Open paper" [113]. | Quote-level evidence. | |
| **Kagi Assistant** | Quick answers in under 5 seconds. Tool calls in expandable boxes [114]. | Argues that long reports are rarely the best answer. | |

---

## 4. A-to-Z element reference

Each element below follows the same order: what it is, how the leading products do it, why it works, and Do / Don't.

### 4.1 Entry and empty state

**What it is.** The first screen before anyone types. It sets the mental model of what the product can do.

**How leaders do it**
- **Overall pattern.** A quiet screen with a centered composer, a short greeting and a few broad starter chips. After the first message, the composer moves to the bottom. The 2026 trend is less clutter: products show capability through the composer instead of through cards.
- **ChatGPT** opens with no mode chips, so it reads like messaging. More power shows up only through the "+" menu, which reveals capability once intent is clear [142, 143].
- **Claude** shows starter pills (Write, Learn, Code, Life stuff, Claude's choice). The model and effort level are visible before you type [154].
- **DeepSeek's** header copy changes with the selected tier: "Start chatting with Instant" [164].
- **Proactive first screens are a new variant.**
  - ChatGPT Pulse shows 5–10 morning cards built from your chats and memory [169].
  - Gemini announced a Daily Brief [101].
  - Microsoft's Copilot "Home" combines chat, work and recent activity on one page [170].

**Why it works.** New users start by following the examples a product offers. Broad examples ("Help me write…") work better than niche ones, and long onboarding gets skipped [37]. A blank box with "How can I help?" tells people nothing about scope [42].

**Do**
- Offer 3–5 broad, verb-led starters that cover the main jobs.
- Show the scope in plain words: what the assistant knows and what it doesn't.
- Personalize lightly: the user's name, recent questions.

**Don't**
- Put upsells or promos in the empty state, as Grok does [157].
- Offer two unconnected discovery paths (starter pills and a separate "+" menu that don't relate) [142].

### 4.2 Composer (prompt input)

**What it is.** The text box plus everything around it: attachments, tools, modes, voice, send and stop.

**How leaders do it**
- **Overall pattern.**
  - A multi-line field that grows as you type.
  - Attachments, tools and modes in one "+" menu.
  - Selected tools appear as removable chips inside the box.
  - Send turns into Stop while an answer is generating.
  - Voice is a separate control.
- **ChatGPT.** The "+" menu holds Attach, Create image, Thinking, Deep research and Web search [143]. Saved reference images can be reused with @mentions [115]. Apps can be called by name inside the prompt [171].
- **Claude.**
  - "+" holds attachments, screenshots, projects, skills, connectors and style.
  - Web search is on by default, with no mode chip [154].
  - A blue indicator shows while Research is on [116].
  - Claude in Chrome supports slash commands [117].
- **Gemini.**
  - "+" leads with "Add from Drive" [142].
  - Deep Think is a toggle in the prompt bar, separate from the model picker [101].
  - Agent tasks start from a "Task" button [93].
  - Desktop has a global hotkey: Option+Space on Mac, Alt+Space on Windows [101].
- **DeepSeek** shows the file limits (count and size) in the paperclip tooltip *before* upload. Uploaded files appear as chips with a parsing state [164].
- **Voice: a common confusion.** In ChatGPT and Claude, dictation (speech to text) and live voice conversation use two icons that look almost the same [143, 154].

**Why it works.** Visible controls help in four ways: people discover features, get ideas, constrain the output, and follow up [38].

**Do**
- Show the tools that are switched on as chips before sending.
- Show limits (file types, size, count) before upload, not as an error afterwards [38].
- Use Enter to send and Shift+Enter for a new line. Let the box grow up to a cap, then scroll.
- Label time-expensive options. Deep research takes minutes, while Think is one slower reply [143].

**Don't**
- Make dictation and live voice look the same.
- Rely on tooltips that only appear on hover; they don't work on touch screens [164].
- Mix paywalls into capability choices [157].

### 4.3 Prompt help: starters, templates, follow-ups

**What it is.** Everything that helps people know what to ask next.

**How leaders do it**
- **The three types of prompt suggestion** [59]:
  - Use-case examples help people learn what the product does.
  - Autocomplete helps them type faster.
  - Follow-ups keep the conversation going. These are the most useful today, because they respond to the actual answer.
- **Perplexity** shows contextual follow-up chips under each answer that fill the composer. A teardown suggests showing at most three [166].
- **Rovo** suggests follow-up questions after an answer [108].
- **Shape of AI** lists the related patterns: Suggestions, Templates, Madlibs (a fixed format the user reruns) and Example gallery [25].
- **Verification follow-ups.** NN/g recommends replacing "move on" suggestions with ones that check the answer: "How sure is this?" or "What else could explain it?". Let people select part of an answer and ask about just that part [60].

**Do**
- Make follow-ups specific to the answer just given.
- Include at least one follow-up that verifies or refines the answer.
- Show no more than three at a time.

**Don't**
- Show generic "Tell me more" chips that ignore the answer.
- Write follow-ups that steer toward selling [42].

### 4.4 Modes, models and effort

**What it is.** How people choose speed against depth, and which model or tool answers.

**How leaders do it**
- **ChatGPT.**
  - A Thinking slider runs from Instant through Medium, High and Extra High to Pro [118, 147].
  - From 14 Sep 2026, ChatGPT no longer escalates to deeper thinking on its own for Plus and Pro users. Nothing on screen says when a hard question got a quick answer, which critics flagged [147].
- **Claude** shows model and effort on the composer before sending. Models have outcome subtitles (everyday, complex, quick), and effort runs from Low to Max [154].
- **Gemini** moved from "Fast / Thinking / Pro" to version labels in 2026, with Deep Think as a separate toggle [101].
- **Copilot** has the plainest copy:
  - Quick response: instant, straightforward answers.
  - Think Deeper: up to 10 seconds.
  - Smart: deep or quick depending on the task.
  - The chosen mode stays until the user turns it off [102].
- **DeepSeek** uses speed and quality icons instead of model names [164].

**Why it works.** People choose by outcome and waiting time, not by model version.

**Do**
- Describe each mode by outcome and expected wait.
- Show which mode produced the answer.
- Keep the selection sticky and visible.

**Don't**
- Remove a capability silently when the mode changes [164].
- Let automatic routing downgrade answers without saying so [147].
- Use labels that sound like quality ratings ("Low") [154].

**Recommendation.** If a product has one job, like KB-agent, hide model choice completely. Model names belong in config, not in the UI.

### 4.5 Waiting, streaming and reasoning display

**What it is.** What people see between sending a question and reading a finished answer.

**How leaders do it**
- **ChatGPT.**
  - A "Thought for 5s" label sits above the answer. Clicking it opens an Activity panel beside the chat [172].
  - With GPT-6, answers can start before the reasoning finishes and fill in progressively. The claimed speed gain varies between reports [145, 146]. **[unverified figures]**
- **Claude** shows "Thinking" with a timer, then a collapsible summary of the reasoning above the answer [119].
- **Copilot** shares its chain of thought while it evaluates the prompt, and Think Deeper takes up to 10 seconds [102].
- **Gemini** doesn't stream long Deep Think jobs. It sends a notification when the answer is ready, usually within minutes [101].
- **Perplexity** shows a collapsed "Completed N steps" summary with plain-language steps such as "Searching the web" [166].
- **Glean** shows a Plan card. Each step is Pending, In Progress or Done, a "3/5" bar shows progress, and the card collapses when the work finishes [105].
- **Scroll behavior** isn't documented by any vendor. The pattern in open-source chat kits [26, 90]:
  - Pin the user's message near the top and let the answer grow below it.
  - Auto-follow new text only while the reader is at the bottom; scrolling up cancels it.
  - Show a "jump to latest" button once the reader has scrolled away.

**Latency limits** [2, 10, 11, 49]

| Wait | What people experience | What to show |
| --- | --- | --- |
| Under 0.1 s | Instant | Nothing |
| Under 1 s | Flow is kept | No loader. A loader that flashes on and off is worse than none. |
| 1–10 s | Attention holds | A specific status ("Searching 112 projects…") or a skeleton. Use real step names, not "Processing…". |
| Over 10 s | Attention is lost | Steps with progress, an estimated time, a Stop button, and if possible the option to run in the background and notify when done. |

**Why it works.** Early progress lowers the perceived wait. A collapsed reasoning row keeps the answer as the main content while still letting people audit how it got there. Long streamed text with no formatting overwhelms readers [32].

**Do**
- Make Stop the same control as Send.
- Show elapsed time while the system is thinking.
- Merge multiple reasoning chunks into one collapsible block.
- Show tool steps in plain language.
- Never pull the scroll position away from someone who is reading.

**Don't**
- Present a reasoning trace as a faithful account of how the answer was made [33].
- Move the reasoning to a second surface with no clear way back [172].
- Use playful filler text when a real step name is available.

### 4.6 Answer layout and response length

**What it is.** How a single answer is structured.

**How leaders do it**
- **Answer on top of results.**
  - Guru shows the AI answer above the matching cards and external content, with citations [89].
  - Confluence and Rovo answer inside search. Advanced search writes an answer when the query looks like a question [108].
- **Summary first, then sections.** Perplexity's long answers open with a summary followed by headed sections, with Answer, Links and Images tabs [166].
- **Verdict above the evidence.**
  - The Consensus Meter shows a Yes / No / Possibly / Mixed breakdown above the paper list. Each paper is tagged with how it was classified [111].
  - Meter 2.0 adds a snapshot table for each position: recency, number of strong studies, journal quality and citations [112].
- **Structure instead of prose.**
  - Notion can show results as an interactive table [120].
  - Consensus extracts study design, population and sample size for each paper [65].
  - Microsoft 365 Researcher reports have a summary, key insights, citations, next steps and charts [121].
- **Length.** Kagi argues that long reports are rarely the best way to answer, and aims for quick answers in under 5 seconds [114].
- **NN/g's "less chat, more answer"** [32]:
  - Lead with the answer, in a truncated-pyramid shape.
  - Cut greetings and praise.
  - Keep paragraphs to 2–3 sentences.
  - State limitations in the first sentence.
  - Ask a clarifying question only when ambiguity would otherwise produce a wrong answer.

**Do**
- Put the verdict first and the evidence one glance below.
- Use tables or cards for comparisons.
- Collapse process details.

**Don't**
- Bury the answer under process logs.
- Use polish that suggests more certainty than the evidence supports. Polished output discourages checking [60].

### 4.7 Rich output and generative UI

**What it is.** Answers that contain more than text: charts, cards, buttons, forms, small tools, documents, artifacts.

**How leaders do it**
- **ChatGPT "Intelligent UI" (GPT-6)** [145, 146]:
  - Answers can include graphics, tappable buttons, forms, charts, comparisons and small tools (a savings calculator, a bill splitter).
  - These are built from a library of native components that can stream, plus a compiler, not arbitrary code.
  - OpenAI admits the model's design judgment still needs work.
- **ChatGPT apps (Apps SDK)** [8, 27]:
  - Display modes are an inline card, a carousel of 3–8 items, fullscreen (with the composer still on top) and picture-in-picture.
  - Cards have at most two actions and no nested scrolling.
  - Apps use system fonts and colors, with brand color as an accent only.
- **MCP Apps** became the first official MCP extension on 26 Jan 2026. It joins MCP-UI and the Apps SDK into an open standard built on sandboxed iframes, and Claude supports it [173].
- **Claude.**
  - Inline interactive charts and diagrams in the thread since March 2026 [99, 153].
  - Artifacts open beside the chat, and you can highlight text and describe a change to edit it in place [117].
  - Claude's question widget (multiple-choice questions as buttons) is NN/g's main example of good small generative UI [40].
- **Gemini.**
  - Canvas offers quick edits for tone, length and format, and a live HTML preview.
  - Dynamic view and visual layout are generative UI experiments [64, 101].
  - Raters strongly preferred generative UI to markdown, but it can take a minute or more to generate [64].
- **ChatGPT Canvas removed.** Inline writing and code blocks replaced it in the GPT-5.5 models, and users asked for it back [86, 174].

**Why it works.** Structured output is easier to scan, compare and act on than prose. The most valuable generative UI right now is *small*: choice controls in place of plain-text interrogation [40].

**Do**
- Use visuals only when they beat text. Plain text stays the default for simple questions [145].
- Keep the composer available over immersive views.
- Make clear whether output is temporary (inline) or kept (artifact or document).
- When asking questions, use buttons, cap how many you ask, and always include "Something else" and Skip [40].

**Don't**
- Let a generated chart or calculator look more authoritative than the data behind it [146].
- Remove a document surface people depend on without a migration path [174].
- Duplicate in the UI what the text already says [21].

### 4.8 Citations and sources

**What it is.** How an answer shows where each fact came from.

**How leaders do it**
- **Perplexity.** Inline chips show the domain plus "+N" for stacked sources. A popover shows the title and snippet, with 1/2 navigation between sources. The action bar has a favicon stack and an "N sources" label that opens a side panel [165].
- **ChatGPT.** Pills show the favicon and publisher, with "+1". The hover card shows the publisher, headline and a dated snippet. A Sources row opens a side panel [175]. In August 2026 OpenAI tested moving "View sources" into the "…" menu, and commentators criticized it [151].
- **Glean.**
  - Numbered markers follow the claims they support.
  - Hovering previews the context and highlights the cited text.
  - Deep-linked citations jump to the exact passage, slide or page, and open the source in its own app, subject to the user's permissions [87].
- **Microsoft 365 Copilot.** Hovering a citation can open the source in a side pane. "Ask Copilot" asks about that one source. A Sources list sits at the bottom [85].
- **Gemini Notebook.** Citations are direct quotes from your sources, including images. Clicking one jumps to the quote in context, and saved notes keep their citations [110].
- **Elicit.** Numbers follow each part of an extracted answer. Clicking one shows supporting quotes, most relevant first, and an "Open paper" button [113].
- **Consensus.** The meter is built from word-for-word extracted quotes. Deep Search colors citations by stance and marks whether the evidence came from the abstract or the full text [65, 111].
- **Google AI Mode.** Inline links come with a short note on why each is worth visiting [167].
- **Cloudscape spec.** Number citations in order. The popover shows the title and has a dismiss button. An expandable Sources section lists title, description and publish date [6].

**Why it works, and the warning.**
- People struggle to tell which claims a source backs and which are the model's own synthesis [61].
- NN/g advises putting each source next to its claim, linking to the relevant section, and using descriptive labels rather than "Source" [33].
- A peer-reviewed study found that citations raise trust **even when they are random**, and that trust falls once people actually check them [34].
- An audit of generative search engines found only about half of statements fully supported by their citations [66].

So a citation is a promise, and it has to be kept.

**Do**
- Cite at claim level.
- Show a passage preview on hover or focus.
- Deep-link to the exact place.
- Show a total source count that opens a list.
- Show the date of each source.

**Don't**
- Use citations as decoration.
- Attach a citation to a synthesis sentence that no source actually states.
- Hide sources behind a menu [151].

### 4.9 Grounding, scope and honesty

**What it is.** Showing what the system searched, what it is allowed to use, and what it did not find.

**How leaders do it**
- **Showing what was searched.**
  - Claude shows an indicator while it searches the web [122].
  - Microsoft 365 Copilot shows the exact web queries it derived from the prompt [88].
  - Guru's "Answer Details" shows the reasoning, the sources consulted and the search terms [89].
  - Kagi shows tool calls in expandable boxes with their results [114].
  - Consensus shows a full funnel: queries run, hits, duplicates removed, low-relevance results removed, top 50 kept [65].
- **Scope indicators.**
  - Perplexity: "Choose sources" offers Web, Org Files, both, or none [103].
  - Notion: source toggles, plus the option to pick a single page or teamspace [123].
  - Microsoft 365: a Work IQ toggle and a "Change data sources" menu [85].
- **No answer or not enough evidence.**
  - Gemini Notebook answers only from your sources and can say it can't answer [110].
  - Rovo may not respond when little content matches [108].
  - Glean in Slack stays silent on opinion questions and questions without context [124].
  - Consensus won't force a verdict when the direction of a finding is unclear [111].
  - Google added restrictions on when to show an AI answer for "data voids", topics with little good content [176].
- **Verdicts and confidence.**
  - Consensus shows Yes / No / Possibly / Mixed counts. It openly lists its limits: about 10% misclassification, missed details in the question (evidence about children counted as "yes" for an adults question), and every paper weighted equally [111]. Critics call it a form of vote counting [65].
  - Perplexity's Model Council shows side by side where three models agree and disagree [125].
- **Retrieval failure is common.** In one browsing benchmark, "no relevant information found" was the largest error type (51%), often caused by queries that were too specific [35]. A failed search should suggest a reworded query, not dead-end.
- **Disclaimers.** Write them in plain language, pair them with an action, and place them near the input [33]. Small labels get ignored [60], and Google's AI Overviews disclaimers were criticized for small, faint type [168].

**Do**
- State the scope, counts and search terms.
- Make "not found" an explicit, designed answer.
- Use quotes and record fields as evidence.
- Break a verdict into the criteria behind it.

**Don't**
- Force a verdict on weak evidence.
- Present reasoning traces as proof.
- Show percentages that suggest statistical precision you don't have [5].

### 4.10 Message actions, editing, versions and branching

**What it is.** The controls on each message, and how people revise a conversation without losing work.

**How leaders do it**
- **ChatGPT.** Copy, thumbs up and down, share, regenerate, and an overflow menu with View sources, Branch in new chat and Read aloud. Share works on a single message [172]. "Branch in new chat" forks from any message; on mobile it is a long-press action [148].
- **Claude.** Copy, read aloud, thumbs and "Try again", plus a 1/N control for earlier versions. Editing your own message branches the conversation. "Reply on selection" adds a quote chip to the composer [144].
- **Gemini** lets you select part of an answer and ask for a change to just that part [101].

**Why it works.** People iterate constantly. They ask for shorter, then longer, and quote earlier answers back ("accordion editing" and "apple picking") [39]. Versions and branches make that safe.

**Do**
- Keep versions instead of overwriting. Show 1/N.
- Make it clear that editing a question forks the conversation.
- Keep positive feedback to one tap.
- Show the action row once the answer is complete, and keep it reachable by keyboard.

**Don't**
- Bury Sources or Branch in an overflow menu [172].
- Share without showing who can see the link and whether it expires [172].
- Give Edit and Try again equal weight when they do very different things [144].

### 4.11 Feedback and correction loops

**What it is.** How people tell the system it was wrong, and what happens next.

**How leaders do it**
- **Thumbs with reasons.**
  - ChatGPT's thumbs-down opens a set of reason chips (incorrect, not what I asked, slow, style, safety, other). Submit stays disabled until a reason is chosen [172]. **[exact labels unverified]**
  - Rovo asks "Was this helpful?"; No offers inaccurate, unclear and irrelevant [108].
  - Cloudscape spec: thumbs with Helpful / Not helpful tooltips; loading and submitted states; an optional, short, dismissible dialog on thumbs-down [6].
- **Acknowledgement.**
  - Cloudscape confirms in the thread, below the answer, that the feedback was submitted [6].
  - Glean in Slack marks downvoted answers with a reaction and can email the question and answer to the owners [124].
- **Routing to owners (Guru)** [89, 91, 107]:
  - A thumbs-down flags the answer to admins as a top-priority review item.
  - Answer Details helps diagnose the cause: the source is missing, the source was found but not cited, or the instructions are wrong.
  - Admins can draft a new knowledge card from a good answer.
  - A knowledge agent can unverify a source that users keep flagging.
- **Content gaps.**
  - Guru tracks questions for 90 days and surfaces the unanswered ones [91].
  - Atlassian users have requested a Rovo gap dashboard. The request notes that most users don't send feedback; they just move on [109].
- **Guidelines.**
  - Collect only feedback you will act on, and say when it takes effect [7].
  - Feedback labels should state the consequence [4].
  - Encourage granular feedback during normal use [18].

**Do**
- Write reason chips for *your* failure modes.
- Acknowledge every submission in place.
- Route feedback to a named owner's queue.
- Use implicit signals too, such as an immediate rephrase or a copied answer, but read them carefully [7].

**Don't**
- Ask for feedback you will never read.
- Use a modal survey after every answer.

### 4.12 Conversation management

**What it is.** History, search, folders and projects, pinning, sharing and private modes.

**How leaders do it**
- **ChatGPT.**
  - Projects (free users since September 2025) [177] and pinned chats [178].
  - Group chats for up to 20 people, where personal memory is not used [126, 179].
  - Locked Chats (October 2026): a PIN or Face ID hides chats from history and search. OpenAI states they are not end-to-end encrypted [149, 180].
  - The desktop app merges chat and work in Recents with sort, filter and pin, after backlash against its July 2026 redesign [152, 181].
- **Claude.** Incognito chats are kept out of history and memory. Chat search can be switched off [127].
- **Gemini.** A Temporary chat icon next to New chat, and keyword search in the navigation [101].
- **DeepSeek.** A search bar at the top of the sidebar [182].
- **Anti-pattern: Meta AI.** People pressed Share thinking it saved privately and posted sensitive chats to a public feed, with no warning before posting [161, 162].

**Do**
- Show a chat's privacy state inside the chat itself.
- Label public sharing explicitly, with a preview of what will be shared.
- Keep private mode one tap from New chat.
- Make history searchable.

**Don't**
- Overload "Share" to mean both save and publish.
- Imply that a private or temporary mode means encrypted. Say what it does and doesn't protect [149].

### 4.13 Memory and personalization

**What it is.** What the assistant remembers about a person across conversations, and how they control it.

**How leaders do it**
- **ChatGPT** [94]:
  - Separate toggles for saved memories and chat history reference.
  - A "Memory updated" notice links to Manage memories.
  - Deleting a chat does not delete memories learned from it.
- **Claude** [95, 127]:
  - Memory is stored as short, readable Topics that you can edit or delete.
  - Sensitive topics (health, beliefs) are off by default, and some data is never stored.
  - A notice appears when something sensitive is saved.
  - Pause keeps memories but stops using them. Reset deletes everything.
- **Gemini** renamed "Past chats" to "Memories", lets you import memory from other AI apps, and added a single Customize hub in October 2026 [101].
- **Mistral** memories are opt-in and can be viewed, turned off, deleted and imported [163].
- **Context as a surface.** Power users now curate context files more than they write prompts. Those files go stale, and context leaks between projects [63].

**Do**
- Announce saves inline, with a direct link to manage them.
- Make sensitive categories opt-in.
- Keep memory separate per context: groups, projects, private chats.

**Don't**
- Imply that deleting a chat erases what was learned from it [94].
- Personalize silently in shared or group contexts.

### 4.14 Enterprise context: permissions, verification, freshness

**What it is.** The signals that make internal answers trustworthy: who may see what, who verified it, and how old it is.

**How leaders do it**
- **Answers that respect permissions.**
  - Slack AI answers only from messages you can access [128].
  - Rovo respects page restrictions [108].
  - Glean in Slack answers privately by default, using only content you are allowed to see [124].
  - Microsoft 365 Copilot shows the highest sensitivity label among its sources, and the generated content inherits it [96].
- **Verification badges.**
  - Glean shows a green badge. Hovering shows who verified the content and when, and owners can set reminders to re-verify [97].
  - Guru shows verified (green check) or unverified (grey). Cards expire, and knowledge agents check the content used in answers every day [98].
  - A caveat: Guru reportedly does **not** rank verified content higher in answers [107]. A badge is not a ranking signal unless you make it one.
- **Freshness.**
  - Cloudscape recommends publish dates in the source list [6].
  - ChatGPT's citation cards show a relative time [175].
  - A risk: Perplexity's connector files are one-time copies that don't update when the original changes [83].
- **People.** Glean advertises expert detection [183]. Guru's older agents can assign a flagged question to an expert [91].

**Do**
- Show "last updated" and "verified by, when" on every cited record.
- Decide on purpose whether a restricted match is mentioned, for example "1 more match you can't open; ask the owner".
- Show sensitivity (NDA, client-safe) on cards.

**Don't**
- Present stale copies as live data.
- Let a badge suggest a quality check that never happened.

### 4.15 Search and chat hybrid

**What it is.** When to show a list of results, when to show a written answer, and how to combine them.

**How leaders do it**
- **The answer sits above results that stay visible:** Guru [89], Rovo [108] and Slack AI [128].
- **Triggered by the form of the query.** Kagi shows a quick answer when a query ends in "?" [129]. Rovo writes an answer when the query looks like a question [108].
- **Rewritten queries shown to the user:** Microsoft 365 [88], Guru [89] and Consensus [65].
- **Progress steps:** Perplexity [166] and Glean [105].
- **Research.** Six of nine NN/g participants moved between AI and search, using search to check AI answers [61].

**Do**
- Keep a scannable result list next to the written answer.
- Let people jump from the answer to a full, filterable list.

**Don't**
- Force people into chat for tasks that filters already do well [41, 42].

### 4.16 Deep research

**What it is.** Long-running research tasks: plan, run for minutes, deliver a report.

**How leaders do it**
- **Plan preview and editing.**
  - ChatGPT lets you edit the research plan before it starts, steer it mid-run, and add sources [130, 184].
  - Gemini shows "Edit plan" and "Start research" [185, 186].
  - Microsoft 365 Researcher asks clarifying questions, which you can answer or skip with "Go ahead" [121].
  - Consensus Deep Search starts at once, with no questions [65].
- **Time expectations.**
  - Perplexity Deep Research takes 2–4 minutes [131], and Labs 10 minutes or more [132].
  - Claude Research can run up to 45 minutes [133]. **[unverified]**
- **Background running.** ChatGPT notifies you when the research is done [187]. **[unverified on OpenAI's own pages]**
- **The report.**
  - ChatGPT has a fullscreen viewer with a table of contents and citations, and exports to Markdown, Word and PDF [184].
  - Perplexity exports to PDF or turns the report into a shareable Page [131].
  - Consensus adds a claims-and-evidence table and a research-gaps section [65].

**Do**
- Preview the plan.
- State the expected time.
- Let the task run in the background and notify when done.
- Structure the report and make it exportable.

**Don't**
- Block the UI for minutes with no status.

### 4.17 Agents and agentic UX

**What it is.** The AI acts: it browses, edits, sends or saves. It doesn't just answer.

**The common lifecycle**

1. Intent or plan preview.
2. Approval.
3. A live step list.
4. An optional live view of what the agent sees.
5. Take over and hand back.
6. Confirmation before consequential actions.
7. Notification when done or when input is needed.
8. An activity log and undo.
9. Optionally, a schedule.

**How leaders do it**
- **Claude in Chrome** [92]:
  - Three modes: approve manually, approve automatically, or skip approvals.
  - In manual mode, Claude proposes a plan that lists the sites it will use, with "Approve plan" or "Make changes". It then stays on those sites.
  - Each site prompt offers allow once, always allow on this site, or decline.
  - Downloads, sensitive data and authorizations always need approval.
- **Claude Cowork** shows task states in the sidebar, such as Running and Awaiting input. Each task has a full transcript. A permission request left unanswered for 10 minutes is denied automatically [134].
- **Claude Duet** (preview) must ask before sending messages, spending, signing or deleting. During the preview you cannot watch it work or take over, which is a deliberate trade-off [188, 189].
- **Gemini Agent** [93]:
  - A work panel lists steps as done, current or planned, plus the files involved.
  - "View live" shows its browser. "Take over task" and "Go back to Gemini" switch control.
  - If you deny a confirmation, it stops instead of trying another route.
- **ChatGPT agent.** It asks permission before consequential actions, and you can interrupt, take over the browser (for example to log in) or stop it [135, 190]. "Dots" are always-on agents with their own cloud computers [150].
- **Linear's agent guidelines** [28]:
  - Always disclose that it is an agent.
  - Behave natively inside the platform.
  - Give instant feedback.
  - Make the internal state visible: thinking, waiting, executing, done.
  - Stop immediately when asked.
  - A human stays accountable as the assignee.
- **Patterns by phase (Smashing, February 2026)** [44]:
  - Before acting: intent preview with Proceed / Edit / Do it myself, and an autonomy dial set per task type.
  - While acting: explainable rationale and confidence signals.
  - After acting: an action audit with time-boxed undo, and an escalation path.
  - Roll out in stages: suggest first, then act with confirmation, then act alone on pre-approved low-risk tasks.
- **Levels of autonomy** depend on the user's role: operator, collaborator, consultant, approver or observer [67].
- **Anthropic's data (February 2026)** [45]:
  - New Claude Code users auto-approve about 20% of sessions; experienced users more than 40%.
  - Experienced users also interrupt more often.
  - Recommendation from the data: design for monitoring and intervention, not for approving every single action.
  - Prefer simple, predictable workflows over agents when the steps are known [68].
- **Ambient agents** respond to events. People work from an "agent inbox" with accept, edit, respond and ignore actions. Checkpoints allow rewinding [69].
- **NN/g findings.**
  - ChatGPT's agent finished a task in about 17 minutes that took about 2 minutes by hand. Its visible action log and decision points helped trust, but it didn't ask clarifying questions upfront [70].
  - From the Qwen agent: offer both a typed path and a guided path, explain data use before showing personal data, and show every cost upfront [71].

**Do**
- Approve by risk tier: reversible, low-stakes actions run on their own; irreversible ones need sign-off.
- Show a persistent action log.
- Hand control back explicitly.
- Stop when a confirmation is denied.
- State the rules for sensitive actions at the moment they apply.

**Don't**
- Run silently for long periods without a status surface.
- Require approval for every step; that causes review fatigue [45].
- Hide the rules for sensitive actions in settings.

### 4.18 Multimodal: voice, camera, images, files

**How leaders do it**
- **Voice is moving into the chat.**
  - ChatGPT's voice now runs inside the chat, with a live transcript plus maps and images. A separate full-screen mode stays available in settings [191].
  - Gemini Live merged into the chat at I/O 2026, so people can switch between speaking and typing [101, 192].
- **Claude voice** [136]:
  - Hands-free by default, with push-to-talk for noisy places.
  - Interrupt by simply speaking again.
  - Preset voices only.
  - Transcripts are saved to history.
- **Image editing.** ChatGPT's Select tool has Undo and Redo and warns that selections are not always precise [137].
- **Files.**
  - DeepSeek shows a parsing state on file chips [164].
  - Gemini leads its attachment options with Drive [142].

**Do**
- Show a transcript.
- Allow interrupting by speaking (barge-in), and offer push-to-talk.
- Keep voice and text in one history.
- Be honest about how precise an edit can be.

**Don't**
- Force a full-screen voice mode that hides the earlier context.

### 4.19 Visual and media answers

**What it is.** Answers that show images: screenshots, charts, galleries.

**How leaders do it**
- **Google AI Mode** shows a visual grid in which every image links to its source, and people refine the grid by talking to it [104].
- **Perplexity's** Images tab is a thumbnail grid with the source domain under each tile [166].
- **Claude** shows images inline, each with a link to its source [122].
- **Glean Contextual Images** [106, 138]:
  - Shows charts, diagrams and screenshots from indexed documents inside the answer.
  - Only shows an image if you can open the source document.
  - Runs OCR and captioning to build structured metadata for each image.
- **Gemini Notebook** citations can include images from your sources [110].

**Do**
- Tie every image to its source record.
- Show the image's caption and where it came from.
- Use grids for many images. Single-item carousels hide how many images exist [71].
- Use reviewed captions as alt text. **Recommendation:** no product documents this practice, but it follows from WCAG and from KB-agent's own rule that alt text uses the caption.

**Don't**
- Show images without their source.
- Show images the user is not allowed to open.

### 4.20 Errors, limits and failure states

**How leaders do it**
- **Usage limits: Claude has the clearest copy found** [100]:
  - A warning before the stop: "Approaching weekly limit".
  - A percentage used.
  - An exact reset time.
  - A continuation path when credits are enabled.
  - A capacity message that says it is temporary and not an outage.
- **ChatGPT** falls back to a smaller model when a plan's allowance runs out [147]. Free-plan details come from third parties [193]. **[unverified]**
- **Gemini** lists limits per plan and warns that free users may be slowed first when capacity is tight [139].
- **Cloudscape** [2, 6]:
  - Show an error alert with a recovery action ("Try again") for access-denied, server and connection errors.
  - In multi-step runs, a failed step shows its own error and retry, and doesn't block steps running in parallel.
- **Blocked requests.** Apple: explain why a request was blocked and suggest requests that work [11].
- **Retrieval failure.** Suggest a reworded or broader query [35].
- **Context errors.** The system worked as designed but guessed the user's intent wrong. Offer a quick way to correct it, and the closest workable alternative [3].

**Do**
- Write errors in plain language: what happened, whether anything was lost, what to do next.
- Keep the user's typed question when an error happens.
- Warn before a hard stop.

**Don't**
- Show raw error codes or stack text.
- Hide the usage meter until people hit the wall.
- Blame the user.

### 4.21 Onboarding and capability discovery

**How leaders do it**
- **Keep onboarding minimal.** Introduce a capability at the moment it becomes relevant. NN/g found that new users follow examples and skip long tours [37].
- **Re-onboard when behavior changes** [16].
- **Notify users about new or changed capabilities** [18].
- **Before an agent goes live:** a disclosure statement, example questions, the limits of its scope, and a feedback or escalation path [23].

**Do**
- Teach through starters, empty states and inline hints.
- Announce changes briefly, at the place they apply.

**Don't**
- Use pop-up tours or ad-like onboarding [37].

### 4.22 Mobile and desktop

**How leaders do it**
- **System entry points.**
  - Gemini has Lock Screen and Control Center widgets [156].
  - Claude supports the Lock Screen, Control Center and the Action button [140].
  - ChatGPT has customizable widgets [194].
- **Desktop.** Global hotkeys, system-wide dictation, and sharing the current window as context [101].
- **Features differ by platform.**
  - Claude Research on mobile skips connectors [116].
  - Gemini's browser automation is desktop-only [93].
- **Interactions change.**
  - Hover becomes long-press; branching is a long-press on mobile [148].
  - Hover-only tooltips fail on touch screens [164].
  - Side panels get cramped on phones [172].
  - Microsoft rebuilt its Microsoft 365 Copilot mobile app to be chat-first, with a simpler input [141].

**Do**
- Design phones for voice and camera, and desktops for keyboard and side panels.
- Say clearly when a feature isn't available on the current platform.

### 4.23 AI identity: disclosure, icons, tone

**How leaders do it**
- **Disclosure.** Label AI wherever it appears [11, 19]. Use persistent but light badges [9].
- **When to disclose AI use.** NN/g's **PACED** framework weighs Policy, Audience, Context, Expectations and Degree of AI use. It notes a paradox: readers say they want disclosure but penalize it, and being exposed by someone else is worst [72].
- **The sparkles icon.** NN/g found it ambiguous. People read it as "favorite" or "effects", and in that study no participant linked it to AI. Use it only with a text label [46]. Carbon and Atlassian move away from a single icon toward systematic styling: a glow, a gradient border, color used as a signal [19, 22].
- **Don't humanize.**
  - Avoid "think", "feel" and "understand", human names and realistic faces [9].
  - Avoid personality modes and flattering openings unless the product's job is relational [47].
- **Sycophancy.** Models reverse correct answers when someone asks "Are you sure?" [48].

**Do**
- Use a text label for AI ("AI answer", "Drafted by AI") with an icon only as support.
- Keep the voice factual, short and direct.
- Answer pushback with evidence.

**Don't**
- Use a lone sparkle as the only AI signal.
- Open with praise ("Great question!").
- Use first-person feelings.

### 4.24 Trust, safety, privacy and regulation

**Guidance**
- **Privacy.** Explain data use before showing personal data, and minimize data at each step [71]. Ask explicit permission before using data for training [11]. Disclose implicit feedback collection and let people opt out [7].
- **Bias.** HAX guideline 6 [18]. Don't infer cultural traits, and test with diverse users [11].
- **Provenance.** The C2PA "CR" Content Credentials pin marks content whose origin data can be inspected. Platforms often strip it [195].
- **EU AI Act, Article 50** [29, 30]:
  - People must be told they are talking to AI, unless that is obvious.
  - Synthetic audio, images, video and text must be marked in a machine-readable way.
  - Deepfakes must be disclosed, and so must AI text published on matters of public interest, unless a human holds editorial responsibility.
  - The information must be clear, given at the first interaction at the latest, and accessible.
  - Article 50 applies from 2 August 2026.
  - A Code of Practice with EU labelling icons was published on 10 June 2026.
  - Secondary sources report that systems already on the market have until 2 December 2026 for the marking requirement [31]. **[final adoption unverified]**

**Recommendation.** KB-agent is an internal tool for a team that knows it is using AI, so it already meets the "obvious" test. Even so, label AI-drafted content wherever it can leave the app, for example proposal text built from `public_summary`.

### 4.25 Accessibility

**Standards**
- **WCAG 4.1.3 Status Messages (AA).** Announce busy, progress, result counts and completion without moving focus. "3 projects found" is a status message [12].
- **WCAG 2.2.2 Pause, Stop, Hide (A).** Auto-updating content needs a way to pause or stop it [13].

**Practitioner consensus for streaming chat** [50, 73]

There is no W3C guidance written specifically for streaming chat yet. Practitioners agree on these points:

- Give the conversation `role="log"`, and don't make the streaming text itself a live region.
- Announce only short states (thinking, complete, cancelled, failed) from a `role="status"` element that is present from page load.
- Keep focus in the input. Never move focus to the answer.
- Make Stop a real `<button>`, and support Escape.
- Give each message a visually hidden heading so screen-reader users can jump between messages.
- Lead with a 1–3 sentence summary, which also helps screen-reader users.
- Test with NVDA and JAWS as well as VoiceOver. The two sources disagree on live-region details, so test both approaches.

**Citations and cards**
- Give citations descriptive accessible names that include the source title, not "1" or "Source" [33]. **Recommendation:** no product documents this.
- Images need alt text.
- Choice chips need to be real buttons with visible focus.

**Cognitive load.** Lead with the answer, keep it short, avoid long streamed walls of text, and use structured controls instead of typed multi-part questions [32, 40].

---

## 5. Measuring AI UX

**Define success first.** Choose the balance between false positives and false negatives by what each costs. Set thresholds tied to actions [15].

**Evaluating output that varies between runs** [51, 52, 74]
- Use many representative inputs, and run each one several times.
- Set the acceptance criteria in advance.
- Report rates, not anecdotes.
- Analyze failure *patterns*, not just totals.
- Record the model version, prompts and date, and re-test when any of them change.
- In usability tests, don't mistake model randomness for a UI problem.
- Read real production traces before writing automated evals.

**Metrics**

| Metric | What it tells you | Source |
| --- | --- | --- |
| Acceptance rate (accepted ÷ shown) | The best predictor of perceived productivity for code suggestions; not the whole story. | [75] |
| Verification rate | Users checked answers in only 22% of conversations. | [58] |
| Auto-approve rate, interrupt rate, agent-initiated stops | Agent oversight health. | [45] |
| Plans accepted unedited (target over 85%); override rate (over 10% triggers a review); reversion rate (over 5% means switch that automation off); escalation rate (5–15%) | Agent quality. | [44] |
| Thumbs ratio, regenerate rate, copy rate, edit distance, rephrase rate | Answer quality signals. Widely used, but no peer-reviewed benchmarks exist. | Practitioner practice |
| Time to first status, time to first token, time to complete | Latency against the 0.1 s / 1 s / 10 s limits. | [49] |
| Abandonment, support spikes | UX distress in production. | [76] |

---

## 6. 2026 trends and anti-patterns

**Trends**

1. **From conversation to delegation.** Chat recedes into a log for checking steps, while output views and status views take the center [43, 77, 78].
2. **Small inline generative UI is now standard.** MCP Apps and the Apps SDK turned it into a shared standard [8, 40, 173].
3. **Context and memory are surfaces users manage** [25, 63].
4. **Agents are users too.** Agents read interfaces through screenshots, the accessibility tree or APIs, so semantic markup serves both people and agents. That makes accessibility a strategic concern, not just compliance [79].
5. **Regulated disclosure is live in the EU** [29].
6. **Products are deliberately less human** [9, 47].
7. **Evaluation is getting more rigorous,** and UX teams push back on "AI UX debt" [51, 80].
8. **Proactive assistants** brief people before they ask [101, 169].
9. **Monitoring over micro-approval for agents** [45, 69].

**Anti-patterns now considered outdated**

| Anti-pattern | Why it fails | Source |
| --- | --- | --- |
| A chatbot bolted onto everything; "Powered by AI" as the value | Users can't tell what it's for. Filters are faster. | [41, 42] |
| A blank box with "How can I help?" | No scope, no learnability. | [42] |
| A footer "can make mistakes" line as the only safeguard | Shifts blame and gets ignored. | [33, 36] |
| An unlabeled sparkle; decorative AI gradients | Ambiguous meaning. | [19, 46] |
| Flattering openings, personality by default, "I think/feel" | Raises expectations and errors. | [9, 47] |
| Long streamed walls of text, with limits buried at the end | Overwhelms readers and hides what matters. | [32] |
| Multi-question clarifications in plain text | High effort. Use chips. | [40] |
| Reasoning traces or model percentages presented as truth | False transparency. | [33, 36] |
| Approval required for every agent step | Review fatigue. | [45] |
| Single-item carousels | Hide how many options exist. | [71] |
| Sources hidden behind a menu | Less verification. | [151] |
| Judging a model from one demo run | Non-deterministic output. | [51] |

---

## 7. Applying this to KB-agent

KB-agent is a **grounded answer engine for an internal team**, not a general chatbot. The products closest to it are Glean, Guru, Gemini Notebook and Consensus (verdict over evidence). The patterns in sections [4.6](#46-answer-layout-and-response-length), [4.8](#48-citations-and-sources), [4.9](#49-grounding-scope-and-honesty), [4.11](#411-feedback-and-correction-loops) and [4.14](#414-enterprise-context-permissions-verification-freshness) matter most.

The "Today" column below describes the Ask components on the `frontend` branch on 6 Nov 2026 (`src/components/ask/`). Everything else in the table is a **Recommendation**. Items marked **Idea (not in SPEC)** need Kashif's decision before anyone builds them.

### 7.1 Ask screen

| Area | Today | Best practice | Recommendation | Priority |
| --- | --- | --- | --- | --- |
| Empty state | Greeting with the user's first name, a one-line promise, starter chips, a floating composer. | 3–5 broad starters, scope stated plainly (4.1). | Keep it. Make the starters cover the three question types in SPEC: matching, project detail, lists and visuals. Add a quiet scope line under the composer, for example "Answers come only from our project records". **Idea (not in SPEC):** add the record count and when the records were last updated. | P2 |
| Composer | Enter sends, Shift+Enter adds a line. Stop replaces Send while busy. The placeholder changes to "Working on it…". | Same pattern (4.2). | Keep it. No model picker: one job, one mode (4.4). | Done |
| Waiting | A status line (`turn.status`) with bouncing dots until text or projects arrive. | Specific step names, no generic filler. Over 10 s: steps and Stop (4.5). | Map tool calls to plain status text: "Searching projects…", "Checking verified answers…", "Found 3 projects". Pulse's playful phrases suit the audit tool. For a fact tool, show the real step first. | P1 |
| Scroll | Always scrolls to the newest turn as it grows. | Follow only while the reader is at the bottom, and show a "jump to latest" button (4.5). | Stop auto-scrolling once the user scrolls up, and add a jump-to-latest button. | P1 |
| Verdict | A Yes / Partly / No badge above the text. | Verdict first, broken into its criteria (4.6, 4.9). | Keep the badge and add a one-line reason beside it. For **Partly**, show which parts matched and which didn't (for example "healthcare ✓ · chatbot ✗") on the verdict line or on each card. Never show a percentage. | P1 |
| Answer text | Plain paragraphs, streamed. | Answer first, short paragraphs, limits in the first sentence (4.6). | Keep the system prompt's "direct, short sentences" rule. Let the cards carry the detail, not the text. | Done |
| Project cards | Cover image, industry, name, why it matches, product types, links. The whole card opens the project panel. | Cards are the main element. Show freshness, verification and sensitivity (4.14). | Add **NDA** and **delivery year** where the data exists. Show "Not recorded" in muted text instead of hiding a missing field (SPEC rule 2). **Idea (not in SPEC):** a "last updated" line. | P2 |
| Citations | A "Records used:" list of linked project names after the answer. | Claim-level citations, a hover preview, a deep link to the exact field (4.8). | Step 1: keep the list (it meets SPEC rule 5). Step 2, **Idea (not in SPEC):** small numbered markers after each fact sentence that link to the project field it came from (for example the delivery date) and open the panel scrolled to that field. | P3 |
| "No" answers | Handled by the prompt: closest match plus what differs (SPEC rule 3). | "Not found" is a designed answer: what was searched, closest match, rewording, report the gap (4.9). | Give "No" its own layout: the verdict, "closest match" cards labelled as such, what differs, and 1–2 rephrase chips. Show a quiet acknowledgement when `log_gap` fires, for example "Logged for review". | P1 |
| Process | Not shown. | Show scope and search terms, collapsed (4.9, 4.15). | **Idea (not in SPEC):** a collapsed "How I searched" row listing the tools called, the filters and the number of projects checked. It also helps admins debug answers. | P3 |
| Follow-ups | None after an answer. | 1–3 follow-ups tied to the answer, including one that verifies (4.3). | **Idea (not in SPEC):** chips such as "Who led it?", "Show screens", "Only delivered since 2025", "Why Partly?". | P2 |
| Message actions | Feedback only. | Copy, retry, edit the question (4.10). | Add **Copy** (answer plus links, handy for sales) and **Retry**. Editing a question can wait. | P2 |
| Feedback | Thumbs-up sends at once. Thumbs-down opens an optional "What was wrong?" text box. "Thanks for the feedback." is a status message. | Reason chips for your failure modes, acknowledgement in place, routed to an owner (4.11). | Add reason chips above the optional note: **Wrong project · Missing a project · Out-of-date details · Wrong verdict · Other**. Store the chip with the note so the review queue can group gaps by cause. Change the thanks to say where the feedback goes: "Thanks, sent to the review queue." | P1 |
| Screen readers | `role="status"` announces "Answer ready." Focus returns to the input when the answer ends. The answer section uses `aria-busy`. | Announce short, useful states; keep focus in the input (4.25). | Announce the result: "Answer ready: Partly, 3 projects." Don't rely on `aria-busy`. Give project-card cover images their caption as alt text when one exists. | P2 |
| Errors | `role="alert"` with the error text. | Plain language, nothing lost, a recovery action (4.20). | Keep the typed question, and add a **Try again** button to the error. | P2 |

### 7.2 Other screens

- **Projects grid.** This is browsing and filtering, so chat is the wrong tool here (4.15, [section 6](#6-2026-trends-and-anti-patterns)). Keep the grid and filters. **Idea (not in SPEC):** link the two ways, "Ask about these results" from the grid and "See all matches in Projects" from an answer.
- **Project detail.** Show the completeness score and "not recorded" fields openly. This is the place to show verification and freshness (4.14). **Idea (not in SPEC):** an inline "Ask about this project" action (Shape of AI: inline action).
- **Visual library.** A grid, not a carousel (4.19). Each image shows its caption, project and Figma link. The editor-reviewed caption doubles as alt text (CLAUDE.md rule).
- **Add / edit project, "Fill from text".** This is an AI-filled form, so use the Carbon pattern (2.4):
  - Mark the fields AI filled.
  - Let an editor revert an AI value or accept it.
  - Clear the AI mark once a person edits the field.
  - Nothing saves until the editor confirms (SPEC).
- **Admin chat.** This is agentic UX (4.17). The SPEC flow already follows the best practice:
  1. Extract.
  2. Ask only for the missing required fields, one at a time, as chips with free text allowed.
  3. Show a preview card.
  4. Confirm.
  5. For edits, show a before/after diff and confirm.
  
  Keep confirmation for every write. Add an undo or "revert last change" if edits ever become frequent.
- **Review queue.** The agent-inbox pattern (4.17): each item has accept, edit or dismiss. Group gaps by theme and by feedback reason (7.1 Feedback). A good answer should become a verified answer in one step, as Guru's "Draft a Card" does (4.11).
- **Settings and analytics.** Track the metrics in [section 5](#5-measuring-ai-ux) that fit us:
  - Thumbs-up rate and the mix of feedback reasons.
  - Gap rate (No answers, "not recorded", rephrases within a minute).
  - Eval scores: top-3 accuracy, verdict accuracy, invented facts (must stay at zero).
  - Time to first status and time to answer.
  - Project-card open rate, which shows whether answers lead people to the records.

### 7.3 Voice and tone for KB-agent answers

- Use the reloadux voice: direct, short sentences, no hype (SPEC rule 6).
- No greetings, no "Great question", no "I think" or "I feel" (4.23).
- Put the verdict and limits first: "Partly. We haven't built a healthcare chatbot, but two projects come close."
- Say "Not recorded" plainly, and never guess (SPEC rule 2).
- When someone pushes back ("Are you sure?"), re-check the records and show the evidence. Don't flip the verdict just to agree (4.23).

---

## 8. Design review checklist

Use this checklist when reviewing any KB-agent screen or component. Each line points to the section that explains it.

**Entry and input**
- [ ] The empty state says what the assistant knows, and offers 3–5 broad starters. (4.1)
- [ ] There are no upsells, tours or pop-ups. (4.1, 4.21)
- [ ] Enter sends, Shift+Enter adds a new line, and Stop replaces Send while generating. (4.2)
- [ ] Limits (length, file type, size) show before the user hits them. (4.2)

**Waiting and streaming**
- [ ] Waits under 1 s show no loader, 1–10 s show specific status text, and over 10 s show steps, Stop and an estimate. (4.5)
- [ ] The page auto-scrolls only while the reader is at the bottom, and offers a jump-to-latest button. (4.5)
- [ ] Reasoning or process details are collapsed and never presented as proof. (4.5, 4.9)

**The answer**
- [ ] The verdict or answer comes first, and limits sit in the first sentence. (4.6)
- [ ] Paragraphs are short. Comparisons use cards or tables. (4.6, 4.7)
- [ ] Every fact traces to a record, the record is one click away, and nothing is invented. (4.8, SPEC)
- [ ] "Partly" shows what matched and what didn't. (4.9)
- [ ] "No" shows the closest match, what differs, rephrase options, and a gap acknowledgement. (4.9)
- [ ] There are no confidence percentages. (4.9)
- [ ] Missing fields read "Not recorded", in plain text. (4.20, SPEC)
- [ ] NDA and client-safe states are visible. (4.14, SPEC)

**After the answer**
- [ ] Follow-ups (at most 3) are specific to the answer, and at least one verifies it. (4.3)
- [ ] Copy and Retry are available, and the action row is reachable by keyboard. (4.10)
- [ ] Thumbs-up takes one tap. Thumbs-down offers reason chips plus an optional note. The acknowledgement says where the feedback goes. (4.11)

**Trust and identity**
- [ ] AI content has a text label, and any icon is only support. (4.23)
- [ ] There is no flattery and no human-feeling language. (4.23)
- [ ] Content leaving the app (proposal text) is labelled as AI-drafted where relevant. (4.24)
- [ ] Every agent write (admin chat, Fill from text) has a preview and a confirmation, and edits show a diff. (4.17, SPEC)

**Errors**
- [ ] Errors are in plain language, keep the user's input, and offer Try again. (4.20)
- [ ] Empty, loading and error states exist on every screen. (CLAUDE.md)

**Accessibility**
- [ ] Streamed text is not in a live region. Short states are announced through `role="status"`. (4.25)
- [ ] Focus stays in the input. Stop is a real button. Escape cancels. (4.25)
- [ ] Each message has a hidden heading, and citations and links have descriptive names. (4.25)
- [ ] Images use their caption as alt text. Chips are buttons with a visible focus state. (4.19, 4.25)
- [ ] Animations respect `prefers-reduced-motion`. (CLAUDE.md, Pulse)

**Measurement**
- [ ] The change can be measured (feedback, gaps, latency, card opens), and the eval set was run if the agent changed. (5, CLAUDE.md)

---

## 9. Glossary

| Term | Meaning |
| --- | --- |
| **Agent** | An AI that loops through acting, checking the result and choosing the next step. It doesn't only answer [62]. |
| **Agent inbox** | A queue where people accept, edit, respond to or ignore what background agents propose [69]. |
| **Apple picking** | Quoting parts of earlier answers back into a new prompt [39]. |
| **Accordion editing** | Repeatedly asking the AI to make an answer shorter, then longer [39]. |
| **Articulation barrier** | The difficulty of describing what you want in prose [56]. |
| **Artifact / Canvas** | A persistent document, code file or visual made in a side panel beside the chat. |
| **Autonomy dial** | A per-task setting for how much an agent may do without asking [44]. |
| **Calibrated trust** | Trust that matches how reliable the system really is [5]. |
| **Citation (claim-level)** | A source marker attached to the specific sentence it supports. |
| **Context error** | The system works as designed but guesses the user's intent wrong [3]. |
| **Deep link** | A link to the exact passage, slide or field, not just the document. |
| **Generative UI (GenUI)** | Interface elements generated for each answer: cards, charts, buttons, forms [81]. |
| **Grounding** | Limiting answers to facts from given sources, such as our project records. |
| **Hallucination** | A confident statement with no support in the sources [36]. |
| **HITL / HOTL** | Human-in-the-loop (a person approves steps) versus human-on-the-loop (a person monitors and can step in) [69]. |
| **MCP / MCP Apps** | Model Context Protocol, a standard for connecting AI to tools and data. MCP Apps adds interactive UI to it [173]. |
| **RAG** | Retrieval-augmented generation: search first, then write an answer from what was found. |
| **Reasoning trace** | Text showing a model's "thinking". It is often written after the fact [33]. |
| **Sycophancy** | A model agreeing with the user against the evidence [48]. |
| **TTFT** | Time to first token: how long until the first text appears. |
| **Verdict** | A categorical answer (Yes / Partly / No) shown before the evidence. |

---

## 10. Gaps and unverified items

**Could not be confirmed on primary pages**
- **OpenAI pages:** OpenAI's help centre and blog blocked automated reading. ChatGPT details come from press coverage, release-note mirrors and search snippets. These include GPT-6 Intelligent UI, the Thinking slider, the Canvas removal, Locked Chats, the thumbs-down reason labels and the deep-research notification.
- **Agent features:** ChatGPT agent "watch mode" behavior; Claude Research's 45-minute maximum; Gemini Deep Research's button labels, which come from university and third-party guides.
- **Search features:** Google AI Mode's hover pop-up list of sources, and the claim that Glean shows AI answers only for question-like queries, which comes from an unofficial docs mirror.
- **Things that may not exist yet:** I found no documentation that Glean suggests experts when it has no answer. A Rovo knowledge-gap dashboard is only a feature request.
- **Regulation:** final adoption of the EU Digital Omnibus delay is unconfirmed.

**No guidance found anywhere**
- Vendor documentation of chat scroll behavior; the pattern in this doc comes from component libraries.
- Using image captions as alt text, and accessible names for citation markers. These are our own inferences.
- Product guidance on offline states.
- Peer-reviewed benchmarks for thumbs ratio, edit rate and regenerate rate, or AI-specific retention metrics.
- Public AI design principles from Figma or Notion.

**Snapshot risk.** Many concrete UI labels come from one teardown site (AI UX Playground), captured in June and July 2026 [196]. Products may have changed since then.

---

## 11. Sources

196 sources, numbered by group. Read or checked on 5–6 Nov 2026. "Search excerpts" means the page blocked automated reading and only search-result excerpts were seen.

### Guidelines, design systems and standards

1. IBM Carbon Design System, AI label usage. <https://carbondesignsystem.com/components/ai-label/usage/>
2. AWS Cloudscape, Progressive steps pattern. <https://cloudscape.design/patterns/genai/progressive-steps>
3. Google PAIR, Errors + Graceful Failure. <https://pair.withgoogle.com/chapter/errors-failing/>
4. Apple Human Interface Guidelines, Machine learning. <https://developer.apple.com/design/human-interface-guidelines/machine-learning>
5. Google PAIR, Explainability + Trust. <https://pair.withgoogle.com/chapter/explainability-trust/>
6. AWS Cloudscape, Generative AI chat pattern. <https://cloudscape.design/patterns/genai/generative-AI-chat/>
7. Google PAIR, Feedback + Control. <https://pair.withgoogle.com/chapter/feedback-controls/>
8. OpenAI Apps SDK, UI guidelines. <https://developers.openai.com/apps-sdk/concepts/ui-guidelines>
9. Microsoft Design, Three principles for responsible agent design (Jan 2026). <https://microsoft.design/articles/principles-for-responsible-agent-design/>
10. AWS Cloudscape, Generative AI loading states. <https://cloudscape.design/patterns/genai/genai-loading-states/>
11. Apple Human Interface Guidelines, Generative AI. <https://developer.apple.com/design/human-interface-guidelines/generative-ai>
12. W3C, Understanding WCAG 2.2 SC 4.1.3 Status Messages. <https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html>
13. W3C, Understanding WCAG 2.2 SC 2.2.2 Pause, Stop, Hide. <https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html>
14. Google PAIR, Updating the People + AI Guidebook in the age of generative AI (2023). <https://medium.com/people-ai-research/updating-the-people-ai-guidebook-in-the-age-of-generative-ai-cace6c846db4>
15. Google PAIR, People + AI Guidebook: User Needs + Defining Success. <https://pair.withgoogle.com/chapter/user-needs/>
16. Google PAIR, Mental Models. <https://pair.withgoogle.com/chapter/mental-models/>
17. Amershi et al., Guidelines for Human-AI Interaction (CHI 2019). <https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/>
18. Microsoft HAX Toolkit, Guidelines for Human-AI Interaction. <https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/>
19. IBM Carbon Design System, Carbon for AI. <https://carbondesignsystem.com/guidelines/carbon-for-ai/>
20. Microsoft Learn, Human-centered design for agents. <https://learn.microsoft.com/en-us/agents/design-guidelines/human-centered-design>
21. Microsoft Learn, UI guidelines for MCP apps in Microsoft 365 Copilot. <https://learn.microsoft.com/en-au/microsoft-365/copilot/extensibility/plugin-mcp-apps-ui-guidelines>
22. Atlassian Design System, About Rovo UI (Rovo Dialect). <https://atlassian.design/rovo-ui/about-rovo-ui>
23. Salesforce, AI agent design tips. <https://www.salesforce.com/blog/ai-agent-design-tips/>
24. Salesforce, Building a trustworthy AI agent. <https://www.salesforce.com/blog/trustworthy-ai-agent/>
25. Emily Campbell, Shape of AI (pattern library). <https://www.shapeof.ai/>
26. Vercel, AI Elements component registry. <https://elements.ai-sdk.dev/>
27. OpenAI Apps SDK, Design guidelines. <https://developers.openai.com/apps-sdk/concepts/design-guidelines>
28. Linear, Agent Interaction Guidelines. <https://linear.app/developers/aig>
29. EU AI Act, Article 50: Transparency obligations. <https://artificialintelligenceact.eu/article/50/>
30. European Commission, Code of Practice on marking and labelling AI-generated content. <https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content>
31. Taylor Wessing, The EU Digital Omnibus on AI: what the political deal means (May 2026). <https://taylorwessing.com/en/insights-and-events/insights/2026/05/the-eu-digital-omnibus-on-ai-what-the-political-deal-means>

### Research, analysis and expert writing

32. NN/g, Less Chat, More Answer (Apr 2026). <https://www.nngroup.com/articles/less-chat-more-answer/>
33. NN/g, Explainable AI in Chat Interfaces (Dec 2025). <https://www.nngroup.com/articles/explainable-ai/>
34. Ding et al., Citations and Trust in LLM-Generated Responses (AAAI 2025). <https://arxiv.org/abs/2501.01303>
35. MMSearch-Plus benchmark (arXiv). <https://arxiv.org/abs/2508.21475>
36. NN/g, AI Hallucinations: What Designers Need to Know. <https://www.nngroup.com/articles/ai-hallucinations/>
37. NN/g, New Users Need Support with Generative-AI Tools. <https://www.nngroup.com/articles/new-ai-users-onboarding/>
38. NN/g, Prompt Controls in GenAI Chatbots. <https://www.nngroup.com/articles/prompt-controls-genai/>
39. NN/g, Accordion Editing and Apple Picking. <https://www.nngroup.com/articles/accordion-editing-apple-picking/>
40. NN/g, The Most Exciting Development in GenUI: Buttons and Checkboxes (Mar 2026). <https://www.nngroup.com/articles/genui-buttons-and-checkboxes/>
41. NN/g, AI Chat Is Not (Always) the Answer. <https://www.nngroup.com/articles/ai-chat-not-the-answer/>
42. NN/g, What Is Your Site's AI Chatbot for? Users Can't Tell (Mar 2026). <https://www.nngroup.com/articles/site-ai-chatbot/>
43. Luke Wroblewski, The Receding Role of AI Chat (repost). <https://www.goodreads.com/author_blog_posts/25804020-the-receding-role-of-ai-chat>
44. Victor Yocco, Designing for Agentic AI: practical UX patterns (Smashing Magazine, Feb 2026). <https://www.smashingmagazine.com/2026/02/designing-agentic-ai-practical-ux-patterns/>
45. Anthropic, Measuring AI agent autonomy in practice (Feb 2026). <https://www.anthropic.com/research/measuring-agent-autonomy>
46. NN/g, The Proliferation and Problem of the Sparkles Icon. <https://www.nngroup.com/articles/ai-sparkles-icon-problem/>
47. NN/g, Humanizing AI Is a Trap (Jan 2026). <https://www.nngroup.com/articles/humanizing-ai/>
48. NN/g, Sycophancy in Generative-AI Chatbots. <https://www.nngroup.com/articles/sycophancy-generative-ai-chatbots/>
49. NN/g, Response Times: The 3 Important Limits. <https://www.nngroup.com/articles/response-times-3-important-limits/>
50. azukiazusa, Building an accessible streaming chat UI (Aug 2026). <https://azukiazusa.dev/en/blog/accessible-streaming-chat-ui>
51. NN/g, One AI Output Is an Example, Not an Evaluation (Aug 2026). <https://www.nngroup.com/articles/eval-ai-output/>
52. Hamel Husain, Your AI Product Needs Evals. <https://hamel.dev/blog/posts/evals/>
53. NN/g, Designing AI Products and Features: Study Guide. <https://www.nngroup.com/articles/designing-ai-study-guide/>
54. NN/g, How AI Works and How Users Think About It: Study Guide. <https://www.nngroup.com/articles/ai-functionality-study-guide/>
55. NN/g, AI: First New UI Paradigm in 60 Years. <https://www.nngroup.com/articles/ai-paradigm/>
56. NN/g, Overcoming the Articulation Barrier. <https://www.nngroup.com/articles/ai-articulation-barrier/>
57. NN/g, How AI Succeeds (and Fails) to Help People Find Information. <https://www.nngroup.com/articles/ai-information-seeking-keyword-foraging/>
58. NN/g, Information Foraging with Generative AI (diary study). <https://www.nngroup.com/articles/generative-ai-diary/>
59. NN/g, Prompt Suggestions. <https://www.nngroup.com/articles/prompt-suggestions/>
60. NN/g, AI Chatbots Discourage Error Checking. <https://www.nngroup.com/articles/ai-chatbots-discourage-error-checking/>
61. NN/g, GenAI for Complex Questions, Search for Critical Facts (Feb 2026). <https://www.nngroup.com/articles/ai-search-infoseeking/>
62. NN/g, A Concrete Definition of an AI Agent (Apr 2026). <https://www.nngroup.com/articles/definition-ai-agent/>
63. NN/g, Context Libraries (Oct 2026). <https://www.nngroup.com/articles/context-libraries/>
64. Google Research, Generative UI (Nov 2025). <https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/>
65. Aaron Tay, A 2025 deep dive of Consensus (Nov 2025). <https://aarontay.substack.com/p/a-2025-deep-dive-of-consensus-promises>
66. Liu et al., Evaluating Verifiability in Generative Search Engines. <https://arxiv.org/abs/2304.09848>
67. Feng, McDonald and Zhang, Levels of Autonomy for AI Agents (arXiv). <https://arxiv.org/abs/2506.12469>
68. Anthropic, Building effective agents. <https://www.anthropic.com/research/building-effective-agents>
69. LangChain, UX for Agents Part 2: Ambient. <https://blog.langchain.com/ux-for-agents-part-2-ambient>
70. NN/g, Initial Impressions of ChatGPT's Agent. <https://www.nngroup.com/articles/impressions-chatgpt-agent/>
71. NN/g, Designing AI Agents: 4 Lessons from Qwen. <https://www.nngroup.com/articles/designing-ai-agents/>
72. NN/g, When Should You Disclose AI Use? The PACED framework (Sep 2026). <https://www.nngroup.com/articles/disclose-ai-paced/>
73. Tian Pan, The accessibility gap in streaming AI interfaces (Apr 2026). <https://tianpan.co/blog/2026-04-17-ai-accessibility-streaming-screen-readers>
74. Evaluating Generative AI in the Lab (arXiv, 2026). <https://arxiv.org/abs/2601.16740>
75. Ziegler et al., Measuring GitHub Copilot's Impact on Productivity (CACM). <https://cacm.acm.org/research/measuring-github-copilots-impact-on-productivity>
76. NN/g, The Role of UX in Agentic Software Factories. <https://www.nngroup.com/articles/ux-agentic-software-factories/>
77. Summary of Luke Wroblewski, Many Agents, Many Views (Dr. Web). <https://www.drweb.de/ki-agenten-ansichten-intent-wroblewski/>
78. Jakob Nielsen, 18 Predictions for 2026. <https://jakobnielsenphd.substack.com/p/2026-predictions>
79. NN/g, AI Agents as Users. <https://www.nngroup.com/articles/ai-agents-as-users/>
80. NN/g, The Custodial Era of UX. <https://www.nngroup.com/articles/ai-ux-debt/>
81. NN/g, Generative UI and Outcome-Oriented Design. <https://www.nngroup.com/articles/generative-ui/>

### Product documentation, help centres and changelogs

82. Google, NotebookLM is now Gemini Notebook (Jul 2026). <https://blog.google/innovation-and-ai/products/gemini-notebook/notebooklm-gemini-notebook/>
83. Perplexity Help, What are Projects?. <https://www.perplexity.ai/help-center/en/articles/10352961-what-are-projects>
84. Mistral Help, Le Chat is now Vibe (May 2026). <https://help.mistral.ai/en/articles/682992-le-chat-is-now-vibe>
85. Microsoft Support, Control and review sources in Copilot Chat. <https://support.microsoft.com/en-us/Microsoft-365-Copilot/control-review-sources-copilot-chat>
86. OpenAI Help, Model release notes (search excerpts). <https://help-lb.openai.com/en/articles/9624314-model-release-notes>
87. Glean docs, Citations. <https://docs.glean.com/user-guide/assistant/glean-chat/glean-chat-citations/glean-citations>
88. Microsoft Tech Community, Web search query transparency for Microsoft 365 Copilot. <https://techcommunity.microsoft.com/t5/microsoft-365-copilot/introducing-web-search-query-transparency-for-microsoft-365/ba-p/4253080>
89. Guru Help, Getting AI-generated Answers. <https://help.getguru.com/docs/getting-ai-generated-answers>
90. prompt-kit, Chat Container component. <https://prompt-kit.com/docs/chat-container>
91. Guru Help, AI Agent Center. <https://help.getguru.com/docs/gurus-ai-training-center>
92. Anthropic Help, Claude in Chrome permissions. <https://support.claude.com/en/articles/12902446>
93. Google Help, Gemini Agent. <https://support.google.com/gemini/answer/16596215>
94. OpenAI Help, Memory FAQ (search excerpts). <https://help.openai.com/en/articles/8590148>
95. Anthropic, Claude's memory works everywhere, and you decide what's in it (Aug 2026). <https://claude.com/blog/claudes-memory-works-everywhere-and-you-decide-whats-in-it>
96. Microsoft Learn, Microsoft 365 Copilot data protection architecture. <https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-architecture-data-protection-auditing>
97. Glean docs, How verification works. <https://docs.glean.com/user-guide/knowledge/verification/how-verification-works>
98. Guru Help, What is Verification?. <https://help.getguru.com/docs/what-is-verifcation>
99. Anthropic, Claude builds visuals (Mar 2026). <https://claude.com/blog/claude-builds-visuals>
100. Anthropic Help, Understanding Claude error messages. <https://support.claude.com/en/articles/12466728-understanding-claude-error-messages>
101. Google, Gemini Apps release notes. <https://gemini.google/release-notes/>
102. Microsoft Support, Conversation modes in Microsoft Copilot. <https://support.microsoft.com/en-us/Microsoft-Copilot/conversation-modes-in-microsoft-copilot>
103. Perplexity Help, What is Internal Knowledge Search. <https://www.perplexity.ai/help-center/en/articles/10352914-what-is-internal-knowledge-search>
104. Google, AI Mode visual search updates (Sep 2025). <https://blog.google/products/search/search-ai-updates-september-2025/>
105. Glean docs, Plan. <https://docs.glean.com/user-guide/assistant/glean-chat/plan>
106. Glean docs, Contextual images. <https://docs.glean.com/user-guide/assistant/contextual-images>
107. Guru Help, Using Guru Answers to find trusted information (search excerpts). <https://help.getguru.com/docs/using-guru-answers-to-find-trusted-information>
108. Atlassian Support, Search for answers using Rovo. <https://support.atlassian.com/confluence-cloud/docs/search-for-answers-using-atlassian-intelligence/>
109. Atlassian Community, Admin analytics for Rovo answer quality and knowledge gaps (May 2026). <https://community.atlassian.com/forums/Confluence-questions/Admin-analytics-for-Rovo-AI-answer-quality-amp-knowledge-gap/qaq-p/3235215>
110. Google Help, Use chat in Gemini Notebook. <https://support.google.com/notebooklm/answer/16179559?hl=en>
111. Consensus, Consensus Meter guardrails and limitations. <https://consensus.app/home/blog/consensus-meter/>
112. Consensus, Meter 2.0 (Feb 2025). <https://consensus.app/home/blog/new-consensus-meter/>
113. Elicit product email, supporting quotes. <https://email.elicit.com/deliveries/dgTd9ggDAKHze6DzewGRV6Mar1nmdWdNl_mKLCI=>
114. Kagi, Introducing Kagi Assistants (Nov 2025). <https://blog.kagi.com/kagi-assistants>
115. releases.sh, ChatGPT release-notes mirror. <https://releases.sh/openai/chatgpt.md>
116. Anthropic Help, Use Research on Claude. <https://support.claude.com/en/articles/11088861-use-research-on-claude>
117. Anthropic, Claude release notes. <https://support.claude.com/en/articles/12138966-release-notes>
118. OpenAI Help, GPT-6 and other models in ChatGPT (search excerpts). <https://help.openai.com/en/articles/20001354-gpt-6-and-other-models-in-chatgpt>
119. Anthropic Help, Extended thinking. <https://support.claude.com/en/articles/10574485>
120. Notion Help, Power your deep work using research mode. <https://www.notion.com/en-gb/help/guides/power-your-deep-work-using-research-mode-in-notion>
121. Microsoft Support, Get started with Researcher in Microsoft 365 Copilot. <https://support.microsoft.com/en-us/topic/get-started-with-researcher-in-microsoft-365-copilot-e63ab760-f3de-4c47-ae87-dad601b0e9c4>
122. Anthropic Help, Enabling and using web search. <https://support.claude.com/en/articles/10684626-enabling-and-using-web-search>
123. Notion Help, Enterprise Search. <https://www.notion.com/help/enterprise-search>
124. Glean docs, Ask questions in Slack channels. <https://docs.glean.com/user-guide/embedded-integrations/slack/ask-questions-channels>
125. Perplexity changelog, 6 Feb 2026. <https://www.perplexity.ai/changelog/what-we-shipped---february-6th-2026>
126. OpenAI, Group chats in ChatGPT. <https://openai.com/blog/group-chats-in-chatgpt>
127. Anthropic Help, Memory, chat search and incognito chats. <https://support.claude.com/en/articles/11817273>
128. Slack Help, Tips for searching with Slack AI. <https://slack.com/help/articles/25604701408275-Tips-for-searching-with-Slack-AI>
129. Kagi Help, Getting started. <https://help.kagi.com/kagi/getting-started/>
130. OpenAI Help, Deep research FAQ (search excerpts). <https://help.openai.com/en/articles/10500283-deep-research-faq>
131. Perplexity, Introducing Deep Research (Feb 2025). <https://www.perplexity.ai/hub/blog/introducing-perplexity-deep-research>
132. Perplexity, Introducing Labs (May 2025). <https://www.perplexity.ai/hub/blog/introducing-perplexity-labs>
133. Anthropic, Integrations and advanced Research (search excerpts). <https://claude.com/blog/integrations>
134. Claude docs, Cowork Dispatch. <https://claude.com/docs/cowork/guide/dispatch>
135. OpenAI Help, ChatGPT agent (French-Canadian page). <https://help.openai.com/fr-ca/articles/11752874-chatgpt-agent>
136. Anthropic Help, Use voice mode. <https://support.claude.com/en/articles/11101966-use-voice-mode>
137. OpenAI Help, Editing images in ChatGPT (search excerpts). <https://help-lb.openai.com/en/articles/11084440>
138. Glean, Contextual image understanding (Oct 2025). <https://www.glean.com/blog/contextual-image-understanding-octdrop-2025>
139. Google Help, Gemini Apps limits. <https://support.google.com/gemini/answer/17004136>
140. Anthropic Help, iOS Lock Screen, Control Center and Action button. <https://support.claude.com/en/articles/10302511>
141. Microsoft 365 message center, MC1266021 (Copilot mobile redesign). <https://mc.merill.net/message/MC1266021>

### Press coverage and third-party teardowns

142. AI UX Playground, Designing the composer: comparison (Jul 2026). <https://ai-design-patterns.pages.dev/teardowns/compare/design-the-composer>
143. AI UX Playground, ChatGPT composer teardown. <https://ai-design-patterns.pages.dev/teardowns/chatgpt/composer>
144. AI UX Playground, Claude output teardown. <https://aiuxplayground.com/teardowns/claude/output>
145. 9to5Mac, OpenAI brings GPT-6 to ChatGPT and debuts Intelligent UI (Oct 2026). <https://9to5mac.com/2026/10/07/openai-brings-gpt-6-to-chatgpt-and-debuts-intelligent-ui/>
146. VKTR, OpenAI brings GPT-6 to all ChatGPT users with interactive Intelligent UI. <https://www.vktr.com/ai-platforms/openai-brings-gpt6-to-all-chatgpt-users-with-interactive-intelligent-ui/>
147. Notebookcheck, ChatGPT stops switching to Thinking by itself on Plus and Pro. <https://www.notebookcheck.net/ChatGPT-stops-switching-to-Thinking-by-itself-on-Plus-and-Pro.1401634.0.html>
148. BGR, ChatGPT branch conversations. <https://bgr.com/1959993/chatgpt-branch-conversations-new-feature-now-available/>
149. TechCrunch, ChatGPT now lets you lock your chats (Oct 2026). <https://techcrunch.com/2026/10/20/chatgpt-now-lets-you-lock-your-chats/>
150. SiliconANGLE, OpenAI launches dots always-on agents (Sep 2026). <https://siliconangle.com/2026/09/29/openai-launches-dots-always-on-ai-agents-in-chatgpt-with-their-own-cloud-computers/>
151. Search Engine Roundtable, ChatGPT makes sources less visible (2026). <https://seroundtable.com/openai-chatgpt-sources-less-visible-41864.html>
152. 9to5Mac, OpenAI president admits new ChatGPT desktop app is kind of a mess (Jul 2026). <https://9to5mac.com/2026/07/29/openai-president-admits-new-chatgpt-desktop-app-is-kind-of-a-mess/>
153. Heise, Anthropic introduces interactive charts and visualizations in Claude. <https://www.heise.de/en/news/Claude-Anthropic-introduces-interactive-charts-and-visualizations-11210819.html>
154. AI UX Playground, Claude composer teardown. <https://ai-design-patterns.pages.dev/teardowns/claude/composer>
155. Dezeen, Google rolls out Neural Expressive redesign of Gemini (May 2026). <https://www.dezeen.com/2026/05/19/google-rolls-out-neural-expressive-redesign-of-gemini-ai-tool/>
156. MacStories, Gemini for iOS gets Lock Screen widgets and Control Center integration. <https://www.macstories.net/news/gemini-for-ios-gets-lock-screen-widgets-control-center-integration-basic-shortcuts-actions/>
157. AI UX Playground, Grok composer teardown. <https://ai-design-patterns.pages.dev/teardowns/grok/composer>
158. Neowin, Microsoft Copilot Fall Release. <https://www.neowin.net/news/microsoft-launches-copilot-fall-update-to-rival-chatgpt-and-gemini>
159. The Decoder, Copilot group chat for up to 32 people. <https://the-decoder.com/microsoft-copilot-introduces-a-group-chat-feature-that-lets-up-to-32-people-collaborate-in-real-time/>
160. Notebookcheck, Meta upgrades Meta AI with Muse Spark. <https://www.notebookcheck.net/Meta-upgrades-Meta-AI-with-Muse-Spark.1270170.0.html>
161. Android Authority, Meta AI sharing chats to a public feed. <https://androidauthority.com/meta-ai-sharing-chats-public-feed-3567084>
162. Mozilla Foundation, Meta: help users stop accidentally sharing private AI conversations. <https://www.mozillafoundation.org/en/campaigns/meta-help-users-stop-accidentally-sharing-private-ai-conversations/>
163. ITPro, Mistral Le Chat memories. <https://www.itpro.com/technology/artificial-intelligence/mistral-ai-wants-businesses-to-make-new-memories-with-le-chat>
164. AI UX Playground, DeepSeek composer teardown. <https://ai-design-patterns.pages.dev/teardowns/deepseek/composer>
165. AI UX Playground, Perplexity citations teardown (Jun 2026). <https://ai-design-patterns.pages.dev/teardowns/perplexity/citations>
166. AI UX Playground, Perplexity output teardown (Jun 2026). <https://ai-design-patterns.pages.dev/teardowns/perplexity/output>
167. 9to5Google, AI Mode links update (Dec 2025). <https://9to5google.com/2025/12/10/google-ai-mode-links-news-updates>
168. Irish Examiner, AI Overviews health disclaimers. <https://www.irishexaminer.com/news/arid-41794541.html>
169. TechRadar, ChatGPT Pulse. <https://www.techradar.com/ai-platforms-assistants/chatgpt/chatgpts-new-pulse-feature-will-help-you-manage-your-day-with-handy-visual-updates>
170. BetaNews, Microsoft unveils a new Copilot app. <https://betanews.com/article/microsoft-unveils-a-new-copilot-app-to-bring-together-a-collection-of-ai-tools/>
171. BGR, How to use apps in ChatGPT. <https://www.bgr.com/1989183/how-to-use-chatgpt-with-apps-spotify-expedia-zillow/>
172. AI UX Playground, ChatGPT output teardown. <https://aiuxplayground.com/teardowns/chatgpt/output>
173. The Decoder, MCP Apps: the first official MCP extension (Jan 2026). <https://the-decoder.com/mcp-apps-the-model-context-protocols-first-official-extension-turns-ai-responses-into-interactive-interfaces/>
174. The Decoder, OpenAI gives GPT-5.5 Instant a readability upgrade while phasing out older models. <https://the-decoder.com/openai-gives-gpt-5-5-instant-a-readability-upgrade-while-phasing-out-two-older-models/>
175. AI UX Playground, ChatGPT citations teardown (Jul 2026). <https://www.aiuxplayground.com/teardowns/chatgpt/citations>
176. Techzine, Google limits AI search results (May 2024). <https://www.techzine.eu/news/applications/120535/google-limits-ai-search-results-to-combat-advice-of-glue-on-pizza>
177. Engadget, OpenAI rolls out ChatGPT Projects to free users. <https://engadget.com/ai/openai-rolls-out-chatgpt-projects-to-free-users-215027802.html>
178. Pulse.bot, Pinned chats in ChatGPT. <https://www.pulse.bot/ai/news/pinned-chats-in-chatgpt-are-here-and-so-is-a-mildly-annoying-restriction-fba8017c-3586-462b-99cf-dcdee250ef61/>
179. Digit, ChatGPT group chats explained. <https://www.digit.in/news/apps/openai-releases-chatgpts-group-chats-feature-globally-heres-how-it-works.html>
180. Android Authority, ChatGPT rolls out locked chats. <https://www.androidauthority.com/chatgpt-rolls-out-locked-chats-3725766/>
181. Thurrott, ChatGPT desktop app update. <https://www.thurrott.com/?p=343436>
182. Gagadget, DeepSeek adds chat history search. <https://gagadget.com/en/709844-deepseek-adds-chat-history-search-and-its-a-sign-the-ai-race-is-getting-serious/>
183. VentureBeat, Glean launches new generative AI capabilities. <https://venturebeat.com/ai/glean-launches-new-generative-ai-capabilities-to-enhance-search-and-discovery-across-organizations>
184. MacRumors, ChatGPT deep research document viewer (Feb 2026). <https://www.macrumors.com/2026/02/11/chatgpt-deep-research-mode-document-viewer/>
185. The New School knowledge base, Gemini Deep Research. <https://services.newschool.edu/TDClient/32/Portal/KB/ArticleDet?ID=1365>
186. Tom's Guide, How to use Gemini Deep Research. <https://www.tomsguide.com/ai/googles-gemini-deep-research-is-now-free-heres-how-to-use-it>
187. Notebookcheck, ChatGPT deep research launch. <https://www.notebookcheck.net/OpenAI-ChatGPT-gains-ability-to-create-complex-well-documented-answers-using-new-deep-research-capabilities.956876.0.html>
188. VKTR, Claude Duet preview. <https://www.vktr.com/ai-platforms/claude-duet-anthropic-previews-an-ai-agent-that-messages-you-first/>
189. Let's Data Science, Anthropic opens Claude Duet research preview. <https://letsdatascience.com/news/anthropic-opens-claude-duet-research-preview-for-proactive-a-16522f5d>
190. VentureBeat, OpenAI unveils ChatGPT agent. <https://venturebeat.com/ai/openai-unveils-chatgpt-agent-that-gives-chatgpt-its-own-computer-to-autonomously-use-your-email-and-web-apps-download-and-create-files-for-you>
191. Engadget, ChatGPT Voice without leaving your chat. <https://www.engadget.com/ai/now-you-can-use-chatgpt-voice-without-leaving-your-chat-195000538.html>
192. AndroidGuys, Gemini at Google I/O 2026. <https://androidguys.com/news/google-gives-gemini-a-major-upgrade-push-at-i-o-2026/>
193. FreeAcademy, ChatGPT free plan limits 2026 (third party). <https://freeacademy.ai/blog/chatgpt-free-plan-limits-2026>
194. MacStories, ChatGPT for iOS customizable widgets. <https://www.macstories.net/ios/openai-updates-chatgpt-for-ios-with-customizable-widgets-for-chatgpt-work-and-codex-remote/>
195. PetaPixel, Adobe creates a symbol that flags AI-generated content (Content Credentials). <https://petapixel.com/2023/10/11/adobe-creates-new-symbol-that-flags-content-as-ai-generated>
196. AI UX Playground, pattern catalogue and teardowns. <https://ai-design-patterns.pages.dev/>
