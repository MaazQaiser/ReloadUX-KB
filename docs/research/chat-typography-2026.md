# Chat typography: sizes, hierarchy and spacing (2026)

Researched 11 Nov 2026 for the Ask chat. It answers one question: how big should each piece of text be inside an AI chat answer, on desktop and on phones, so it reads in a clear order? It ends with the scale the app now uses.

Values marked **measured** were read from the computed CSS of public share pages on 11 Nov 2026, with a 1330px viewport and rechecked at 375px. Anything without a primary source says **unverified**.

## 1. What we had

Measured in our own Ask chat on one project answer ("Admitly"):

- **13 text sizes:** 10, 11, 11.5, 12, 13, 14, 15, 16, 17, 20, 22, 24 and 34px.
- **The order was upside down:**
  - The results numbers (34px serif) were the biggest text in the chat, bigger than the project's name (22px).
  - Their labels were 11.5px, a 3× jump.
  - The fact rows (13px) were smaller than the answer text around them (16px).
- **Why:** the chat copied the project page's document sizes (46px numbers, 13px table cells) and shrank them unevenly.
- **Uneven sizes:**
  - A project name was 22px in one place and 20px in another.
  - Reading text was 16, 15, 14 or 13px depending on the block.
- **Eight grey tones.** The faintest, used for labels, is 2.4:1 on white, under the 4.5:1 minimum.

## 2. How AI chat products set answer text

| Product | Body / line height | Headings inside answers | Code, tables | Answer column | Phone |
|---|---|---|---|---|---|
| ChatGPT (measured) | 16/26 | 24, 20, 18, 16 (weight 600) | 14 | 40rem, widening to 48rem | Same sizes, 16px margins |
| Gemini (measured) | 17/24 | 28, 24, 20 | 15 | 720px text | not checked |
| Grok (measured) | 15/22.5 | 25.5, 21, 16.5 | 13 | 704px | Same 15px, 24px margins |
| Le Chat (measured) | 16/24 | 24, 20, 18, 16 (weight 600) | 13.6–14 | 768px | not checked |
| Claude, Perplexity, Copilot | unverified | | | | |

**ChatGPT spacing** (measured):
- about 16px between paragraphs;
- 16px above a heading and 4px below it;
- 28px around a rule.

**What this shows:**
- Reading text is 15–17px, with 16px the most common.
- The largest heading inside an answer is 24–28px.
- On a phone the sizes stay the same; only the margins change.

**Sources:**
- [ChatGPT share page](https://chatgpt.com/share/699cdf6f-b010-8001-962d-f89a594b24b0) and [an independent measurement](https://github.com/SamSaffron/term-llm/pull/1309)
- [Gemini share page](https://gemini.google.com/share/0a2dbc591ba1)
- [Grok share page](https://grok.com/share/c2hhcmQtMi1jb3B5_c1603e26-2df1-4c0d-b9f6-28966dd810bf)
- [Le Chat share page](https://chat.mistral.ai/chat/508c5947-1f52-4650-ad03-457422222142)

## 3. Rules for cards inside a chat

- **Claude MCP Apps** ([design guidelines](https://claude.com/docs/connectors/building/mcp-apps/design-guidelines)):
  - "Stick to the three-level size scale of heading, body, and caption, and the two weights of regular and emphasized."
  - At most 4–5 data points and 2 actions in an inline card.
  - Design for widths from 320px, with 44pt tap targets.
  - Text tokens 12, 14, 16 and 20; headings 24, 28 and 36.
- **OpenAI Apps SDK:**
  - Use the system fonts, keep size variation low, and prefer body and body-small ([UI guidelines](https://developers.openai.com/apps-sdk/concepts/ui-guidelines)).
  - Kit tokens: text 12, 14, 16 and 18; headings 16–24 semibold ([apps-sdk-ui](https://app.unpkg.com/@openai/apps-sdk-ui@0.2.2/files/dist/es/styles/variables-semantic.css)).
- **Microsoft Teams Adaptive Cards:**
  - Text from 12 to 24px, weights 400 and 600, spacing 8 to 24px ([Teams host config](https://raw.githubusercontent.com/microsoft/AdaptiveCards/main/samples/HostConfig/microsoft-teams-light.json)).
  - Field lists show the label in bold and the value in regular, at the same size.
- **Slack Block Kit:** a header is "larger, bold" text; there are no published pixel sizes ([header block](https://docs.slack.dev/reference/block-kit/blocks/header-block)).

**What this shows:** a card in a chat uses few sizes, around 3 or 4. Its title is 18–24px, its metadata 12–14px, and it never has document-sized display type.

## 4. Native platform scales

**Apple iOS:** Dynamic Type at the default Large size ([HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography)).

| Style | Size / leading (pt) |
|---|---|
| Large Title | 34/41 |
| Title 1 | 28/34 |
| Title 2 | 22/28 |
| Title 3 | 20/25 |
| Headline | 17/22, semibold |
| Body | 17/22 |
| Callout | 16/21 |
| Subheadline | 15/20 |
| Footnote | 13/18 |
| Caption 1 | 12/16 |
| Caption 2 | 11/13 |

- 17pt is the default text size and 11pt the minimum.
- iOS 26 kept the scale ([WWDC25 session 356](https://developer.apple.com/videos/play/wwdc2025/356)).

**Material 3** (sp; [androidx tokens](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypeScaleTokens.kt)):

| Role | Large | Medium | Small |
|---|---|---|---|
| Display | 57/64 | 45/52 | 36/44 |
| Headline | 32/40 | 28/36 | 24/32 |
| Title | 22/28 | 16/24 | 14/20 |
| Body | 16/24 | 14/20 | 12/16 |
| Label | 14/20 | 12/16 | 11/16 |

**Fluent 2** ([type ramp](https://fluent2.microsoft.design/typography)):
- Web: caption 12, body 14, subtitle 16 and 20, title 24 to 32.
- iOS body 17; Android body 16.

**What this shows:**
- Reading text is 16–17, labels 12–15, and the floor is 11.
- Titles in content are 20–28. Display sizes (34 and up) are for screen titles, not for content inside a list or a message.

## 5. Hierarchy rules that apply

- **Few sizes.** 3 to 5 in a card (Claude, OpenAI). One focal point: the thing the answer is about.
- **Steps of about 1.2–1.25 between levels.** The measured chat scales step 16, 18, 20, 24.
- **Line height:**
  - Body 1.5–1.65 ([WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) asks for at least 1.5).
  - Headings 1.1–1.25; big numbers about 1.0.
- **Numbers:**
  - KPI numbers no more than 1.5× the body size inside a chat card.
  - Tabular figures so digits line up ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric)).
- **Line length:** 50–75 characters is best for reading ([Baymard](https://baymard.com/blog/line-length-readability)).
- **Contrast:** text at least 4.5:1. Small labels need full contrast, not the faintest grey.
- **Spacing on a 4/8 grid:**
  - 4–8px from a label to its value;
  - 12px between rows;
  - 16px between paragraphs;
  - 24px between answer sections.
- **Our fonts:** Libre Baskerville has a tall x-height and reads larger than its pixel size ([README](https://github.com/impallari/Libre-Baskerville)). A serif title at 24 already carries the weight of a sans at about 26.

## 6. Phones

- **Keep the sizes.** ChatGPT and Grok don't shrink text on phones; only the margins change.
- **Inputs at 16px or more,** or iOS Safari zooms in on focus ([write-up](https://weblog.west-wind.com/posts/2023/Apr/17/Preventing-iOS-Textbox-Auto-Zooming-and-ViewPort-Sizing); no Apple document found).
- **Give the answer the width.** Native chat apps don't indent answers behind an avatar on phones.
- **Tap targets:**
  - 44pt on Apple;
  - 48dp on Android ([Android](https://support.google.com/accessibility/android/answer/7101858));
  - at least 24px under WCAG ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).

## 7. The scale the Ask chat uses

The look stays the same: violet small caps, serif titles, ruled rows, square record frames. Only the sizes changed. Every answer now reads in one order: **the project's name, the answer, its facts and results, then captions.**

| Role | Spec | Used for |
|---|---|---|
| Title | Serif bold 24/29 (1.2), −0.02em | The one project an answer is about |
| Subtitle | Serif bold 20/25 (1.25), −0.02em | Project names on cards |
| Stat | Serif bold 20/1, tabular, the first in violet | Results numbers, kept below the title |
| Body | Sans 16/26 (1.625) | Answer text, summaries, stories, callouts, quotes (serif italic), the user's question, the ask box |
| Small | Sans 14/22 | Client, fact rows, stat labels, card text, chips, follow-ups, status lines |
| Caption | Sans 12/16 | Meta under screens, badges, hints |
| Section heading | Serif italic 16/26, regular, violet, sentence case | Names a section: Results, Screens, What we built, Team. The client quote's type in violet |
| Label | Sans bold 12/16, violet, sentence case | The line above a name ("Education · Delivered · 2025"), callout labels |

**Weights:** 400 for reading text; 700 for bold, titles and eyebrows; 500 for names in the chat's controls.

**Tones:**
- ink for titles, values and bold;
- ink at 90% for reading text;
- ink at 70% for labels and captions;
- ink at 60% for hints.
- All of them pass 4.5:1.

**Headings and labels (12 Nov 2026):**
- Until 12 Nov, section headings and the line above a name were both violet small caps, so sections didn't stand out.
- Now a heading is the quote's serif italic in violet and a label is small sans.
- Sentence case for both: it reads faster than capitals.
- The same two styles are used in the drawer and on the project page (`src/components/record-type.ts`).

**Spacing:**
- 48px between sections everywhere a project is shown: chat answers, the drawer, the project page.
  - Chat doubled from 24.
  - A heading sits 16px above its content, and the parts inside a section 24px apart (Gestalt proximity).
- 16px from a question to its answer.
- 24px between the parts of an answer and inside the project brief.
- 16px between paragraph sections of the answer text.
- Eyebrow, then 8px, then the title, then 4px, then the client.
- Fact rows: 10px padding.
- Stat cells: 16/12 padding, 4px from number to label.
- Callouts: 20/16 padding.

**Phones:**
- The same sizes.
- The avatar column drops, so the answer uses the full width (343px on a 375px phone instead of 299px).
- Cards get 16px padding, and stats wrap two to a row.

**Where it lives:** `TYPE` in `src/components/ask/pulse-classes.ts`. Settings, then Chat states, then "Type scale" shows every role.

**What it doesn't cover:** the project page and the project drawer keep Pulse's document scale (`pulse-design-system/docs/02-foundations.md` §2.4). It is meant for full-page reading.
