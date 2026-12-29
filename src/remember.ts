// Writes the design rules into the project itself, so every new screen follows them in every later session.
// node remember.mjs <project folder>            adds or updates the note
// node remember.mjs <project folder> --remove   takes it out again, and leaves DESIGN.md
import { access, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const START = "<!-- unshout:start -->";
const END = "<!-- unshout:end -->";
const NOTE = `${START}
## Design

This applies to every change that adds or touches something people see, also when the request does not mention design.

- Use the \`unshout\` skill for it. When it is not installed, follow this note and \`DESIGN.md\`.
- Read \`DESIGN.md\` first. It has the look of this product and the list of its shared parts, and it wins over the general rules.
- Use a part that exists. When a new one is needed, build it from the same tokens, sizes and corners, put it in the shared folder, and add its line to \`DESIGN.md\` in the same change.
- Finish every state: hover, keyboard focus, loading, empty, error, long text, phone, light and dark.
- No gradients, emoji, extra labels or a second accent color. Photos, logos and status colors are content, and stay.
- Do not propose anything under "Rejected" in \`DESIGN.md\`. When the owner rejects a design, add it there with the reason in the same change.
- Before saying it is done, open the page together with an older page of the product in the checker of the skill, and look at the screenshots.
${END}`;

const DESIGN = `# Design

The look of this product. Every new screen starts here.

## Look
- Font:
- Accent, in light and in dark:
- Corners, for controls, cards and sheets:
- Text sizes:
- Icons:
- Tokens file:

## Shared parts
| Part | File | Job and options |
| --- | --- | --- |

## Decisions
One line for each choice that is not obvious, with the reason.

## Rejected
What the owner did not want, and why. Nothing here is proposed again.
`;

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );

function withNote(text: string) {
  const clean = withoutNote(text);
  return clean ? `${clean}\n\n${NOTE}\n` : `${NOTE}\n`;
}

function withoutNote(text: string) {
  const from = text.indexOf(START);
  const to = text.indexOf(END);
  if (from < 0 && to < 0) return text.trimEnd();
  if (from < 0 || to < from) throw new Error("The note is there without its start or its end. Repair it by hand, nothing was changed.");
  return [text.slice(0, from).trimEnd(), text.slice(to + END.length).trim()].filter(Boolean).join("\n\n");
}

// Agents read AGENTS.md or CLAUDE.md. One file is enough when the other one already points to it.
async function findNotes(folder: string) {
  const [agents, claude] = ["AGENTS.md", "CLAUDE.md"].map((name) => join(folder, name));
  const found = { agents: await exists(agents), claude: await exists(claude) };
  if (found.agents && found.claude) return (await readFile(claude, "utf8")).includes("AGENTS.md") ? [agents] : [agents, claude];
  return [found.agents ? agents : claude];
}

async function main() {
  const args = process.argv.slice(2);
  const folder = args.find((arg) => !arg.startsWith("--"));
  if (!folder) throw new Error("Usage: node remember.mjs <project folder> [--remove]");
  const root = resolve(folder);
  if (!(await stat(root).catch(() => null))?.isDirectory()) throw new Error(`Not a folder: ${root}`);
  const isRemoving = args.includes("--remove");

  // Read and prepare everything before writing, so a problem in one file leaves all of them as they were
  const changes: { path: string; before: string; after: string }[] = [];
  for (const path of await findNotes(root)) {
    const before = (await exists(path)) ? await readFile(path, "utf8") : "";
    const after = isRemoving ? (before.includes(START) ? `${withoutNote(before)}\n` : before) : withNote(before);
    changes.push({ path, before, after });
  }
  const design = join(root, "DESIGN.md");
  if (!isRemoving && !(await exists(design))) changes.push({ path: design, before: "", after: DESIGN });

  for (const { path, before, after } of changes) {
    if (before === after || (!before && isRemoving)) console.log(`Already up to date: ${path}`);
    else if (!after.trim()) {
      await rm(path); // it held only this note
      console.log(`Removed: ${path}`);
    } else {
      await writeFile(path, after);
      console.log(`${before ? "Updated" : "Created"}: ${path}`);
    }
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
