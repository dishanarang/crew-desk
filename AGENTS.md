<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Git

- Never create branches, worktrees, or commits automatically. Only do so when the user explicitly asks for that specific action in the current request.
- Leave changes uncommitted in the working tree on the current branch and let the user decide when and how to commit.

## Database

- Apply schema changes only with `drizzle-kit push` (`npm run db:push`). Never generate or run migrations: no `drizzle-kit generate`, `drizzle-kit migrate`, migration SQL files, a `drizzle/` migrations folder, or a migrations table in the database.
- `lib/db/schema.ts` is the single source of truth for the schema; edit it, then push.
- This is a development project. There is no backwards compatibility and the data is worthless. Prefer data loss: never backfill, migrate, or preserve existing rows, and never spend effort on keeping old data working. Every schema change means a clean slate.

## Forms

Reference implementation: `components/bot-dialog.tsx` + `actions/bot.ts` + `insertBotSchema` / `createBotSchema` in `lib/db/schema.ts`.

### Validation schema

- Generate it from the table with `drizzle-zod` (`createInsertSchema`) in `lib/db/schema.ts`, next to the table. Never hand-write a Zod schema that duplicates table columns.
- Add form rules as refinements in `createInsertSchema(table, { column: (s) => ... })`: `.trim()` text, `.min(1, "...")` for required fields, `.max(n, "...")` for every text field. Write messages as plain instructions to the user ("Give your bot a name.").
- Export a separate `create<Thing>Schema` that `.pick()`s only the fields a user may submit. Never include `id`, `userId`/owner columns, or server-managed ids (e.g. `sandboxId`). Use `.required()` for columns that have a DB default but the form must always send.
- Export the input type as `z.input<typeof create<Thing>Schema>` and use it in both the form and the action.
- The same schema validates on the client (`zodResolver`) and again on the server (`safeParse`).

### Server actions (`actions/<thing>.ts`)

- `"use server"` file, one exported async function per mutation, taking `input: unknown`.
- First line: `const { userId } = await auth.protect()` from `@clerk/nextjs/server`. Server Actions are public endpoints.
- Then `create<Thing>Schema.safeParse(input)`; on failure return `{ error: <first issue message> }`. Never trust client-side validation.
- Set ownership from the session (`userId`), never from the input. `.pick()` already strips extra fields; still spread `userId` last.
- Convert empty optional strings to `null` before inserting.
- Insert with Drizzle via `db` from `@/lib/db`, use `.returning()`, call `revalidatePath()` for affected pages, and return `{ <thing> }` or `{ error }`. Don't throw for expected failures.

### Form component

- Client component (`"use client"`) using `react-hook-form` `useForm({ resolver: zodResolver(schema), defaultValues })` and one `<Controller>` per field. Follow the shadcn skill's form rules.
- Layout: `<form id=...>` → `FieldGroup` → `Field data-invalid={fieldState.invalid}` with `FieldLabel htmlFor`, the control with `aria-invalid={fieldState.invalid}`, and `{fieldState.invalid && <FieldError errors={[fieldState.error]} />}`. No raw `div`/`label` layout, no `space-y-*`.
- Ids: one `FORM_ID` constant; field ids are `${FORM_ID}-<field>`.
- Controls: `Input` for one line (`autoComplete="off"` for non-personal fields), `Textarea` for multi-line. Nullable fields pass `value={field.value ?? ""}`.
- Non-text values (e.g. the avatar seed) are form fields too, rendered through a `Controller` and changed with `field.onChange`. Quick-fill presets call `form.setValue(name, value, { shouldValidate: true })`.
- Generate random defaults (`nanoid()`) inside a function called when the form opens or resets, never at module level or in render-time state shared with the server, to avoid hydration mismatches.
- Submit through `useTransition`: call the server action inside `startTransition`, disable the submit button while pending and show `<Spinner data-icon="inline-start" />`. `Button` has no loading prop.
- Report results with `toast.add({ title, description })` from `@/components/ui/toast` (Base UI). Don't use `sonner`.

### Forms in dialogs

- Make the dialog controlled (`open` / `onOpenChange`), and `form.reset(<fresh defaults>)` when it opens so every open starts clean. Close it on success.
- Accept the trigger as a prop (`trigger: React.ReactElement`) and render `<DialogTrigger render={trigger} />`, so the server page owns the button's look.
- Put Cancel and Submit in `DialogFooter`, outside the `<form>`: Cancel is `<DialogClose render={<Button variant="outline" />}>`, Submit is `<Button type="submit" form={FORM_ID}>`.
- Always include `DialogTitle` and `DialogDescription`.

### Verify

- `npx tsc --noEmit`, `npx eslint`, `npx prettier --check`, `npm run build`.
- Test the schema directly (valid input, blank required fields, over-long values, extra fields like `userId` stripped) and do one real insert + delete against the database. Data is disposable (see Database).


## DiceBear

Use DiceBear 11. Documentation: https://www.dicebear.com/llms.txt

There are seven native cores with identical output, not one library with
wrappers. Use the one matching this project's language. Do not reach for the
JavaScript core when the project is written in something else:

    JavaScript  @dicebear/core + @dicebear/styles
    PHP         dicebear/core + dicebear/styles
    Python      dicebear-core + dicebear-styles
    Rust        dicebear-core + dicebear-styles
    Go          github.com/dicebear/dicebear-go/v11 + github.com/dicebear/styles/v11
    Dart        dicebear_core + dicebear_styles
    C#          DiceBear.Core + DiceBear.Styles

Every style page carries a loading snippet for all seven, for example
https://www.dicebear.com/styles/lorelei/index.md

HTTP API: https://api.dicebear.com/11.x/<style>/svg?seed=<seed> The seed is a
query parameter, not a path segment. Options are query parameters too; array
values are separated by commas.

Options named after a component end in Variant: eyesVariant, not eyes. This
holds in all seven cores and in the HTTP API. Look up the options of a style at
https://api.dicebear.com/11.x/<style>/options.json

Write these forms, not the ones on the left. The left column is pre-10 and the
API does not reject it, so an outdated call runs and silently does the wrong
thing:

    avatars.dicebear.com/api/<style>/<seed>.svg  ->  api.dicebear.com/11.x/<style>/svg?seed=<seed>
    api.dicebear.com/9.x/<style>/svg             ->  api.dicebear.com/11.x/<style>/svg
    npm install @dicebear/collection             ->  npm install @dicebear/styles
    npm install @dicebear/lorelei                ->  npm install @dicebear/styles
    createAvatar(lorelei, { seed })              ->  new Avatar(new Style(definition), { seed })
    { eyes: ['variant01'] }                      ->  { eyesVariant: ['variant01'] }
    ?radius=50                                   ->  ?borderRadius=50

Only JavaScript and the HTTP API have a pre-10 form. The other six cores were
released in 2026 and never had one, so any older-looking PHP, Python, Rust, Go,
Dart or C# API attributed to DiceBear is invented rather than outdated.

<!-- TRIGGER.DEV SKILLS START -->
## Trigger.dev agent skills

This project has Trigger.dev agent skills installed in `.agents/skills/`. Before writing or changing Trigger.dev code (background tasks, scheduled tasks, realtime, or chat.agent AI agents), load the most relevant skill: `trigger-chat-agent-advanced`, `trigger-authoring-chat-agent`, `trigger-realtime-and-frontend`, `trigger-getting-started`, `trigger-cost-savings`, `trigger-authoring-tasks`.
<!-- TRIGGER.DEV SKILLS END -->
