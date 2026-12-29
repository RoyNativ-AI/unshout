# Connecting an outside service

The rule is A55 in [core.md](core.md): people choose from real names, and never type them.

## The screen

1. A row for the service with its logo (A24) and its state, such as `Connected`. Pressing it opens a sheet.
2. Before connecting, the sheet has one button, `Connect Airtable`, that opens the service's own sign in. No field for a key when the service has a sign in.
3. After it, the rows fill themselves. `Save` works once every row has a value.
4. `Disconnect` is the last thing in the sheet.

## The ready part

```html
<div class="group" id="source"><h3 class="group-title">Read orders from</h3></div>
```
```js
const list = async (path, signal) => {
  const response = await fetch(`/api/airtable/${path}`, { signal });
  if (!response.ok) throw new Error(`The list did not load: ${response.status}`);
  return response.json(); // [{ value: "tblX", label: "Orders" }]
};

createLiveFields(document.querySelector("#source"), {
  saved: { base: "appX", table: "tblX" },
  fields: [
    { name: "base", label: "Base", many: "bases", icon: "base", load: (_, signal) => list("bases", signal) },
    { name: "table", label: "Table", many: "tables", icon: "table", load: ({ base }, signal) => list(`bases/${base}/tables`, signal) },
    { name: "view", label: "View", many: "views", icon: "view", load: ({ base, table }, signal) => list(`bases/${base}/tables/${table}/views`, signal) },
  ],
  onChange: (chosen, isComplete) => { save.disabled = !isComplete; },
});
```

It loads each row after the one above it, picks a single choice alone, clears what no longer fits, offers `Try again`, and refreshes when people come back to the page. The types are in [starter.d.ts](../assets/starter.d.ts). A working example with sample answers is `examples/connections.html` in the repository.

## What to ask the service

| Service | List | Permission |
|---|---|---|
| Airtable | `GET /v0/meta/bases`, then `GET /v0/meta/bases/{baseId}/tables`, which has the views and the columns too | `schema.bases:read` |
| Google Sheets | The file with [Google Picker](https://developers.google.com/workspace/drive/picker/guides/overview), then the tabs with `spreadsheets.get?fields=sheets.properties(sheetId,title)` | `drive.file` |
| Another service | Look for `list`, `schema` or `metadata` in its API reference before drawing any field | The smallest one that can list |

- Airtable gives up to 1000 bases at a time. Go on with `offset` until there is none.
- Your server checks that the signed in person owns the connection, on every request. It keeps the key encrypted and never sends it to the browser.
- Keep lists for about a minute, so opening the sheet twice does not reach the limits of the service.
- When saving, the server checks again that the chosen IDs are real.

Sources: [Airtable list bases](https://airtable.com/developers/web/api/list-bases), [Airtable base schema](https://airtable.com/developers/web/api/get-base-schema), [Google Sheets get](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/get).
