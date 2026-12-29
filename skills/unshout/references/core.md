# Core rules

These win over every other rule in this skill. Add new rules at the end with the next number, and never renumber old ones.

## A1. Style the whole dropdown
AI styles the closed field and forgets the part that opens. A dropdown is done only when all of this is designed:
- the trigger, and the open panel with its surface, border, radius and spacing
- option states: hover, keyboard focus, selected, disabled
- long lists that scroll, long labels, empty and loading states
- the panel stays inside the screen and is never cut off by its container
- **the panel is exactly as wide as the field that was pressed,** and starts and ends on the same lines. In a form card the field is the whole row, with its name. On a phone, a list that opens as a sheet from the bottom takes the width of the sheet

To check: open each one with `--click`. The script reports a panel that is wider, narrower or beside its field.

Never leave the browser's default menu next to designed components.

## A2. Everything is responsive to the phone
Every screen and component works at phone width. No sideways scroll, no cut content, no tiny tap targets.

## A3. On a phone, popups open from the bottom
Dialogs, pickers and confirmations open as a bottom sheet, like a native app. On desktop they can be dialogs. The sidebar is different, it comes in from the side of its button (A14).

## A4. One component, used everywhere
Before building a component, search the project for one that does the job, then use or extend it.
Never make a second version for another page. A fix in one place must reach every page. How to build it that way is in A45.

## A5. Cards carry the same amount of text
Cards in one group have the same number of lines in the title and in the text, at every width.
Fix it by rewriting the copy, not by cutting it off or forcing a height. Prefer few words. AI tends to over-explain.

**Cards beside each other end on the same line,** also when one holds a form and the other holds one number. Let the row stretch them (`align-items: stretch`), and keep the button of each at its bottom. When one card is left almost empty, it is not a card: put its number in the header, or give it the full width. The script reports different heights.

## A6. The menu icon is two lines, not three
Two horizontal lines, the lower one shorter.

## A7. Controls are Apple-style glass
Everything that floats above content is translucent glass: round buttons, capsules, the floating chat input, the bottom bar, the main menu at the side, menus and sheets.
- The content behind shows through blurred, so the layer feels like it sits above the page.
- A thin light edge, brighter at the top, defines the shape. No colored glow and no heavy shadow.
- A glass panel floats a little away from the screen edges with large round corners, so content is seen around it and through it. A panel that fills the whole screen has nothing behind it, and looks like a plain white page.
- Keep the dark layer behind an open panel light. If it is strong, the glass turns grey.
- A popup that asks a question sits on calmer glass than a menu: less see-through and with less color. A strong button behind it must not glow through.
- Rows, selected states and buttons on glass use see-through fills, not solid grey.
- Content itself (text, lists, cards, form fields in the page) sits on solid surfaces, so it stays readable. Never stack glass on glass.
- Text and icons on glass keep enough contrast over any content that scrolls behind them.
- Native apps follow A8. On the web use `backdrop-filter` blur with a tinted translucent fill.
- Fall back to a solid surface when blur is unsupported or the user asked for reduced transparency.

## A8. On Apple platforms, use Apple's own components
In an iOS, iPadOS or macOS app, original system components are required, not lookalikes. They bring the glass, motion, sizes and accessibility settings with them.

| Need | Use (SwiftUI) |
| --- | --- |
| Popup from the bottom | `sheet` with `presentationDetents` |
| Dropdown | `Menu` or `Picker` |
| Bottom bar | `TabView` |
| Top actions | `NavigationStack` with `toolbar` |
| Settings and grouped rows | `Form` or `List` with the inset grouped style |
| Glass button | `.buttonStyle(.glass)`, `.glassProminent` for the one main action |
| Icons | SF Symbols |

- Build custom only when no system component does the job. Then use `glassEffect`, and wrap neighbours in `GlassEffectContainer`.
- Do not paint custom backgrounds on system bars and sheets. They cover the glass.
- Speed is part of it, see A47.
- React Native: native components first, and `expo-glass-effect` for glass. It needs iOS 26 and falls back to a plain view, so design that fallback.
- Web and Android: Apple's components do not exist there. Use one accessible library and follow A7 for the look. Do not ship SF Symbols or the SF fonts there, since Apple licenses them for its own platforms.

Sources: [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass), [Applying Liquid Glass to custom views](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views), [Expo GlassEffect](https://docs.expo.dev/versions/latest/sdk/glass-effect/).

## A9. The font is a decision, not a default
Choose the font before designing the screen, and write one sentence on why it fits this product. "It was already there" is not a reason.

- An existing brand font wins. **In a redesign, a font that is loaded on purpose and reads well is the font of the brand, so it stays.** Only a default, such as Inter or Arial, is a choice nobody made.
- Apple apps use the system font (San Francisco) with the system text styles, so text follows the user's size setting.
- On the web, English is one of two families, picked by the product's character:
  - **Instrument Sans**: the default. Apps, dashboards, forms, anything with a lot of text.
  - **Bricolage Grotesque**: products and landing pages that need a bold personality, mainly in large headlines.
- Hebrew is **Rubik**, with either one.
- One family per language. A second one only with a clear job, such as Bricolage Grotesque headlines over Instrument Sans text. Never a third, except a mono for code. Two families that look almost the same are a mistake, not a pair.
- Test the font with real content: the longest headline, numbers, small text, and every language in the product.
- Neither English family contains Hebrew, so always name Rubik right after it in the font stack. Never let the browser pick the fallback, and check that Hebrew and Latin look the same size side by side.
- Two or three weights. Size and color make the hierarchy before weight does.
- Load only the weights in use, and prevent the text from jumping when the font arrives.
- Check that the license allows this use.

## A10. Hebrew changes the text direction, not the whole interface
A right-to-left language is not a reason to mirror the product. AI flips everything, and the logo ends up on the right.

**First decide which one it is:**

| What it is | The interface |
|---|---|
| An app, or a site that also exists in another language | Stays where it is in English. The list below is for it |
| A public site that exists only in Hebrew | Starts on the right: logo, menu, columns and steps, with `dir="rtl"` on the page. A logo on the left looks foreign there |

- The logo, menu button, navigation, sidebar and action buttons stay where they are in the English version.
- One thing does change sides: in a chat, a question in Hebrew stands on the left, because the answer starts on the right (A58).
- Only the text runs right to left. Paragraphs, headings and typed text take their direction from their own language (`dir="auto"` on the text block, not `dir="rtl"` on the whole page).
- Short titles in a list keep the list's edge, as in the reference menu.
- A field meant only for Hebrew gets `dir="rtl"`, because with `dir="auto"` an empty field starts on the left.
- Numbers, Latin words and signs inside Hebrew are isolated with `<bdi>`, so nothing jumps to the wrong side.
- Set `lang` on Hebrew content, so fonts and screen readers handle it correctly.
- Apple's components mirror by themselves in Hebrew, so set the layout direction to left to right there on purpose and keep the text direction natural.

Type, punctuation, numbers and copy for Hebrew are in [hebrew.md](hebrew.md).

## A11. Minimal, with no gradients
The reference screens set the level: black, white, greys and at most one accent color.
- No gradients anywhere: backgrounds, buttons, text, borders, icons, charts or logos.
- No glows, color blobs, patterns or decorative shapes.
- Every element must have a job. If the screen works without it, remove it.
- Empty space is part of the design. Do not fill it.
- Status colors are not accents and do not count (A74). In a redesign, what helps people scan is never what gets removed (A70).
- Glass (A7) is blur and translucency only, never a color gradient.
- **What is removed leaves something in its place.** When a gradient or a glow gave a landing page its feeling, replace it with a flat color of the brand, a photo or a real drawing of its subject. Plain grey is not the answer.
- Two areas that meet at a clean edge are not a gradient.
- Two things are not decoration and stay allowed: the thin light edge on glass, and content fading out under floating controls. Make that fade with `mask-image`, or use `.top-fade` from the starter.

## A12. Explain the product with abstract UI animations
Show how the system works with a small, minimal illustration of its interface that moves. Use it instead of screenshots, stock art or long text.
**Think before drawing.** A generic "card appears, check mark pops" animation is AI slop too. Write these four lines first:
1. The idea: what this product does that is worth seeing, in one sentence.
2. The transformation: what turns into what. The same shapes should become the result, instead of one picture fading into another.
3. The moment: the one second people will remember.
4. The swap test: if the animation would fit another product, find a better idea.

Offer two or three ideas in words, pick one with the user, and only then build it. Check it frame by frame, including the pause and the return to the start.

- Draw a simplified interface: grey lines for text, plain rounded shapes for cards and buttons, thin borders. No photos, no full app screens.
- One animation tells one action, in 2 to 4 steps, starting from the user's first action and ending with the result.
- Only the thing that matters gets the accent color or real words. Everything else stays grey.
- Words and picture are one story. The text sits in one block beside the picture, each line appears at the moment its part is marked, and changes when that part changes. No loose sentence floating next to it.
- Movement is calm and short, with a pause at the end so the result can be read. It may loop only while it is on screen.
- Build it in code (SVG or CSS), so it stays sharp, light and matches the product's colors and font.
- With reduced motion on, show the final frame as a still.
- Use it on landing pages, onboarding, empty states and feature cards. Not inside a working screen, where it distracts from the task.

## A13. A tall popup has an X on the left, a small popup has none
**Small popups have no X.** The sidebar, a dropdown and a short question close without one:
- Pressing outside, pressing Escape or dragging the sheet down closes them. Choosing a row closes them too.
- A question has its own way out, a button such as `Keep project` or `Cancel`. An X beside it says the same thing twice (A22).
- For people who use a screen reader, the sidebar keeps a close button that appears only on keyboard focus.

**Tall popups have an X.** When the popup covers most of the screen, such as settings or a form, there is hardly any outside to press:
- A round X sits in the top left corner, and a short title is centered in the same row, small and medium weight, about 17px.
- The right corner is free for at most one more action, such as an info button. Otherwise it stays empty, so the title is really in the middle.
- A large title never shares the row with the X. A long one moves to the next row.
- **A panel at the side of a computer screen (A71)** is the exception. Its X is at the top right, near the pointer and the edge it came from.
- The X never covers text and never scrolls away. Hebrew does not move it (A10).
- To check: the script reports an X in a small popup, an X on the right, and a title beside the X that is large or not centered.

## A14. On a phone, main places are tabs or a full sidebar
**Choose by what the product has.** One of them, never both on the same screen:

| The product has | On a phone |
|---|---|
| Two to five main places, such as a shop | **Tabs at the bottom**, always in view and near the thumb |
| More places, or a long history, such as chats or projects | **A menu button that opens a full sidebar** |

- **Tabs:** only icons, at equal distances, with no bar, no line and no words. The page fades out under them. The chosen one is a filled icon in a soft pill about 68 by 44, and the others are grey outlines. Each has its name for screen readers. If an icon is not clear without a word, find a clearer icon. The same tabs stay in the same order on every screen. A tab is a place and never an action, so `Add` is not a tab. The last row of the page scrolls free of them.
- **The sidebar opens over the screen** and never pushes it aside. It follows the finger, and a press outside closes it and the keyboard.
- **Sidebar:** a floating pane of glass (A7), 8px from the top, the side and the bottom, with corners of about 32px. It takes the height of the screen and about 84% of the width, and comes in from the side of its button. From top to bottom: the logo, the places with icons, what was opened lately as plain words, and the account at the bottom. A swipe back or a press beside it closes it.
- **Never a small floating list with three rows.** It hides the main places behind a press and still looks empty.
- With an input at the bottom, such as a chat, the tabs sit under it. They leave while the keyboard is open.
- **Moving between tabs:** one pill travels to the new tab. On the way it is lifted: a little larger and clear like glass, with a bright edge. It lands and turns back into the quiet pill, in about half a second. A finger can also drag it from tab to tab. The screen itself changes at once, without a slide or a fade, and each tab keeps its place in the page.
- **In Apple apps this is the system's own:** `TabView` in SwiftUI or `UITabBarController` in UIKit, and `NavigationSplitView` for a sidebar (A8). The liquid glass, the lens and the drag come with them. Never rebuild them.
- **On the web it is a copy,** since Apple gives no web version of UIKit. The ready part `.tabs` in [starter.js](../assets/starter.js) does it with plain CSS. WebKit has a private property for the real glass, `-apple-visual-effect`, but it works only inside an app's own web view and may change, so do not build on it.
- **An app that is a web page in a shell** puts the system tab bar around the web view, and hides the web tabs.

**Around them**
- A screen has a menu button or an X, never both.
- With a sidebar, its button is at the top left of every main screen. A focused screen, such as one chat, has an X in the same place and no back arrow. Settings and account screens are sheets and follow A37.
- On a phone the logo appears only inside the open sidebar: on the left, in line with the icons below it. The sidebar has no X, see A13.
- **All of this is for apps.** A landing page keeps its logo and its menu button in view on a phone (A76).
- No header bar and no line under it. Round buttons float, and the page fades out under them.
- On desktop the logo is at the top left. Show the main destinations in a sidebar or a top row when there is room, and use the menu button only when there is not.
- To check: open the menu with `--click`. The script warns about a small floating menu, and about a sidebar that holds only a few places.
- In a native Apple app, the system back button stays for screens opened deeper in a stack, see A8.

## A15. Buttons in one panel are a set
- Same height and same size in the same panel.
- **On a phone a button fills the width**, from the start line to the end line, on the page and in a panel. Several stack with a small gap. Two equal choices sit side by side at equal width.
- **The words never touch the ends.** At least 16px on each side, since round ends look tighter than they measure. When three buttons do not fit in one row on a phone, the main one gets a row of its own and the other two share the next one. Never squeeze the padding to make them fit, and try it with the longest real words, such as `Pay $1,248.50`.
- **One or two words say the action:** `Refund`, not `Return $48.50 to the customer`. An amount or a name that already stands above the button is not repeated in it. The button that takes money from the person is the exception, and says how much: `Pay $48.50`.
- **On a computer it is as wide as its words, up to 320px.** It never stretches across the page.
- Small controls keep the width of their words on a phone too: a button inside a row, such as `Edit photo`, the period button (A36), and chips.
- At most one filled button per panel. The others are outlined.
- **A delete button never looks like a regular one.** Red words on a soft red background, with a trash icon when it stands on the page. It is the same part everywhere, and it asks first or can be undone (D8).
- When the panel confirms a deletion, nothing has a strong fill: the safe choice is outlined, and the destructive one is the soft red.
- It is the last thing on its screen, away from the buttons people press often.
- To check: the script warns about a delete button that is not red, about a button that stands alone on a phone and does not fill the width, and about words that are too close to the ends of their button.

## A16. Errors and waiting talk like a person
- An error says what happened and what to do next, with a button that does it. Never only "Something went wrong" or a code.
- Show it as a small calm card: a short title, one line and its buttons. No long red block.
- Red is for destructive actions and real errors, not for a passing problem.
- Waiting shows real progress in words, such as "Reading your file". Never invent progress.
- Empty screens and disabled buttons explain themselves.

## A17. Chat is text on a page
- One large, roomy message box, with no box inside a box.
- The assistant's answers are plain text with no avatar. The user's messages are in a bubble.
- Suggestions are quiet and stay inside the chat, not stacked above the message box.
- On a phone the chat is a full screen with one background and no frame.
- A chat has more rules than other screens: its width (A58), the steps before an answer (A59), the answer itself (A60), replies (A61) and the message box (A62).

## A18. Icons, never emoji
No emoji anywhere in the interface: headings, buttons, menus, badges, empty states, errors or messages the product writes.
- Use a line icon from the product's one icon set, see A28.
- Do not swap every emoji for an icon. If it added nothing, remove it.
- Text that people type themselves may contain emoji and stays as they wrote it.

## A19. The last line is never a word or two
A heading or description must not end with one word alone on its last line, at any width. Two short words under a full line look just as wrong.
- **Either fewer words or more.** Shorten the text until it is one line, or let the last line reach about half of the longest one. `Its 12 files are deleted for good.` is better than two sentences that end with `be undone.`
- Shorten or reword the text first. A description that needs three lines on a phone is usually too long anyway.
- Then add `text-wrap: balance` to headings and short centered text, and `text-wrap: pretty` to longer text.
- **Words of other people, log lines and code are not reworded.** Use only the two styles there.
- After `balance`, look again: it must not split a name such as `eu-west-1`, leave a wide card half empty or leave one letter at the end of a line.
- Do not force it with `<br>`, which breaks at other widths.

## A20. No long dashes
Never use the long dash (U+2014) or the medium dash (U+2013) in any text the product shows, in any language. They are a clear sign of AI writing.
- Use a period, a comma or parentheses. Often two short sentences are better.
- For ranges write `9 to 5`, or use a regular hyphen: `9-5`.
- The same goes for page titles, placeholders, emails and messages the product writes.

## A21. No neon
No acid or glowing colors: lime, cyan, hot pink, electric green or anything that seems to emit light.
- Start in black, white and greys. The main button is white on dark screens and black on light ones.
- Then choose one accent for the product, see A23.
- An old neon brand color does not come back through icons, headlines, focus rings or tinted backgrounds. Ask before keeping it in the logo.

## A22. One action, one button
Two buttons that lead to the same place become one. The common case is `Sign in` beside `Sign up`: show one `Sign in` button, and let the next screen handle new accounts.
- The same goes for a link and a button with the same target, or two names for one action.
- On a landing page the main action may stand in the header and again in the page, since the page is long. They have the same words (A76).
- Before removing one, check that a new user can still finish the task through the other.

## A23. One accent color, chosen with thought
Every product gets one accent that belongs to it. It is a decision with reasons, not a default blue or purple.
1. **Product first.** What the product does, who it is for, and what the color should make people feel or do.
2. **Then trends.** Look up this year's color forecasts, such as Pantone and WGSN with Coloro, and note the date and source. Trends break a tie between good options. They never pick the color alone.
3. **Then the field.** Avoid the color that direct competitors already own.
4. **Offer three or four options** on the real screen, with a recommendation and one reason each. The user picks.
5. **Tune it for the screen.** Soften it on dark backgrounds, reach 4.5:1 for text on it, and keep it clearly different from the error red.

If the user already said to go ahead, or there is no network, choose one yourself, and say which color, why, and that trends were not checked. Leave it as one token, so it is easy to replace.

Use it in two places: one part of the logo, and the one action that matters most on the screen. The same shade in both places, so the product is recognizable. Light and dark mode may each have their own shade of it, so it stays readable. Everything else stays black, white and grey, except real states, which have their own fixed scale (A74).

## A24. Outside services show their real logo
Whenever the interface names an outside service as something to connect, choose or sign in with, its logo sits beside the name. WhatsApp gets the WhatsApp logo, and the same goes for Google, Slack, Stripe or any other provider.
- Get the logo with `node <skill folder>/scripts/logo.mjs openai aws whatsapp --out <folder>`. It looks in [SVGL](https://svgl.app), which has light and dark versions, and then in [gilbarbara/logos](https://github.com/gilbarbara/logos). If neither has it, use the company's own brand page. Never draw a logo from memory, and never use a generic icon or an emoji in its place.
- Keep the logo's own shape and colors. Prefer the full color file, since sets such as Simple Icons reduce every logo to one color.
- Use the light file in light mode and the dark file in dark mode. If a logo has one file and disappears on dark, put it on a small white rounded tile, and do the same for all the logos in that list. This is the one exception to A21 and A23. If the brand offers a one-color version, that is fine too, as long as every logo in the list uses the same style.
- All logos in a list have the same box size and the same gap to the name.
- Logos go where the user picks or recognizes a service: integration lists, connect buttons, sign in buttons, connection status. A service mentioned inside a sentence needs no logo.
- To check: the script reports a logo that disappears into its background, in light and in dark mode.
- Show only services that really work with the product, and follow the brand's usage rules.

## A25. Motion feels like default iOS
Motion is almost invisible: it shows that a tap was received or where something came from. If removing it loses nothing, remove it.

**Buttons**
- Pressed: the button dims at once to about 70% opacity, then fades back in 0.25s. No bounce, lift, glow, ripple or sliding arrow.
- Hover, with a mouse only: a small background change in 0.15s.
- Waiting: a spinner appears beside a word that says what is happening, such as `Saving`. Never an empty button with only a spinner. An icon button swaps its icon for the spinner. The button keeps its size, and so do its neighbours.
- Done: the icon changes in place, such as copy to a check mark, and then changes back.

**Headings**
- In an app screen headings do not animate in. The small title in the top row stays still while the content scrolls under it.
- On a landing page the main heading may enter once: it rises 8px and fades in, with at most 0.08s between its lines. Only the first screen does this, never every section on scroll.
- No typing effect, no letter by letter, no words that swap, no blur.

**Menus, sheets and screens**
- A small menu grows from its button. A sidebar comes in from its side. A sheet rises from the bottom and follows the finger. A deeper screen comes from the side. Closing goes back the same way.

**Values**
- In Apple apps keep the system motion: `withAnimation` with no custom curve, and system buttons, sheets and navigation.
- On the web use one spring everywhere, with no bounce. This matches a SwiftUI spring of 0.5s and bounce 0:
```css
--spring: linear(0, 0.131, 0.358, 0.562, 0.715, 0.821, 0.890, 0.934, 0.960, 0.977, 0.986, 0.992, 1);
transition: transform 0.6s var(--spring), opacity 0.25s ease-out;
```
- Animate only `transform` and `opacity`. The whole entrance is over in under a second, and nobody has to wait for it before tapping.
- With `prefers-reduced-motion: reduce`, remove movement and keep at most a short fade.
- To check: record the first second and look at the frames, then repeat with reduced motion on.

## A26. A shared link looks finished
Every public page has its own title, description and cover image, so a link sent on WhatsApp, iMessage, Slack or LinkedIn shows a proper preview.
- **Title:** the product or page name and what it does, short enough not to be cut. **Description:** one plain sentence. Both follow the copy rules, with no emoji and no long dash.
- **Cover:** 1200 by 630, under 600KB, PNG or JPG. Minimal: the product's background, the logo or one short line, and at most one real picture from the product. Text must be readable when the cover is the width of a chat bubble. Keep important parts away from the edges, since some apps crop.
- **One share button,** with the share icon of the platform. It opens the system's own sheet, which already has saving, copying and sending. No separate buttons for download and share beside each other.
- **Pages people share get their own cover,** such as a game, an article or a profile: its real name and picture, not the general one.
- **Tags:** `description`, `og:title`, `og:description`, `og:type`, `og:url`, `og:image` with its width, height and alt, and `twitter:card` set to `summary_large_image`. The image address is a full `https://` one. The tags are in the HTML the server sends, near the top.
- Private pages behind a sign in get a general preview that reveals nothing. The script skips pages marked `noindex`, so check those by hand.
- To check: the script finds missing tags. After publishing, send the link to yourself on WhatsApp and look. Apps keep old previews, so use a new image address when the cover changes.

Sources: [WhatsApp link previews](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews), [Open Graph](https://ogp.me/), [Facebook image sizes](https://developers.facebook.com/docs/sharing/webmasters/images/).

## A27. Light and dark mode, always both
Every product ships with both modes from the first version, and both are designed, not one designed and one inverted.
- Follow the device setting by default. If there is a switch, it has three choices, System, Light and Dark, and it lives in settings.
- Name colors by their job, such as background, surface, text, quiet text, line and accent, and give each a value per mode. No fixed color inside a component.
- Light: white or nearly white background, dark grey text, thin grey lines. Dark: nearly black background, off-white text, and surfaces that get lighter as they come forward, since shadows do not show.
- The main button flips: black on light screens, white on dark ones, unless it has the accent color.
- Logos, icons, images, charts, the browser bar and third party screens such as sign in work in both. Video and photo overlays may stay dark in both.
- No flash of the wrong mode while the page loads.
- In Apple apps use the system's semantic colors, which change by themselves.
- To check: the script opens every width in both modes and reports a page that looks the same in both. Look at both sets of screenshots.

## A28. One thin icon set
Icons are quiet, thin and drawn as one family. Never draw icons by hand and never mix libraries.
- **On the web and Android: [Phosphor](https://phosphoricons.com), weight Light.** It is free under the MIT license. In React use `@phosphor-icons/react` and set the weight once with its `IconContext`.
- **In Apple apps: SF Symbols,** weight light or regular, matched to the text beside it.
- **A project that already has a set keeps it,** at its thinnest readable line, such as 1.5 in Lucide or Tabler.
- The line looks equally thick everywhere. Phosphor Light at 24px and Regular at 18px both give a line of about 1.1px, so use Regular for small arrows.
- Two sizes at most: 24px for actions and rows, 18px for arrows and icons inside text.
- Outline only. The filled version marks just the selected tab, see B7.
- One color, the color of the text beside it. No colored icons and no circle or tinted square behind them.
- Pick the simplest drawing that is still clear, and use the same icon for the same action everywhere. In running text, buttons and headings, leave the icon out if the word is enough. Lists follow A29.
- The menu button stays the two lines of A6, and brand logos follow A24.

## A29. Lists have fitting icons
A dropdown, menu or settings list is not a bare column of words. Every row starts with a small icon that helps the eye find it.
- All rows in a list have one, or none do. They sit in one column, and the text starts at one line.
- The icon says something about that row. The same icon repeated on every row, or a dot, does not count.
- **What to use:** an icon from the set (A28) for actions and places, a real logo for companies (A24), a photo or initial for people, a color dot for colors, and a small preview for themes and layouts.
- **Languages** get a letter from their own script, such as `A`, `א` or `あ`. Not a flag, since a language is not a country.
- **Periods and sorting count too:** a clock for the last hour, a sun for today, a calendar for a week or a month, and arrows for up and down.
- The words are always beside the icon. An icon alone is not an option in a list.
- Lists of plain numbers, and a history of past chats, stay as text.
- To check: open each list with `--click`. The script warns about a list of choices with no icons, also when its rows are plain buttons, and about a list where only some rows have one.

## A30. A headline fits on one line
On a phone, the main heading is one line. If it wraps, make the words fewer before making the text smaller.
- The title of an app screen is one or two words, such as `Settings`, and small (A37).
- A landing page may use two lines. Three only when a good headline is already there and shorter words would say less (A76). Then three large lines are better than two small ones, so the size stays in the range of A43.
- To check: the script warns when the main heading wraps at 320 or 375.

## A31. No button is left alone on a second line
Buttons that belong together form a clean shape at every width.
- On a phone: two side by side at equal width, four as two by two, three stacked. On desktop: one row.
- The set never wraps by accident, with one button dropping under the others.
- The same goes for chips and filters. If they do not fit, let the row scroll sideways or show fewer.

## A32. Text in a button or label is always one line
Never two lines, at any width and in any language. This covers buttons, field labels, chips, tabs and badges.
- **If it does not fit:** first use fewer words, such as `Save` and not `Save all of my changes`. Then give it more room, by stacking the buttons at full width or putting the label above the field.
- Do not cut the text with three dots, and do not make it smaller to squeeze it in.
- **A row that can be pressed is content and not a button:** a title with a second line under it, an alert, or a question that opens its answer. It may wrap, and it is never cut.
- An explanation goes in the small grey text under the field (B26), never in the label.
- For an agreement checkbox, the label is short, such as `I accept the terms`, and the details are behind the link.
- Check the longest language too. A label that fits in English may not fit in German.
- To check: the script reports a button or label that wraps or is cut off, at every width.

## A33. Never a popup on top of a popup
Only one popup, sheet or side menu is open at a time.
- **A next step or a confirmation:** the content changes inside the same popup, with a back button. Or the first one closes, and only then the second opens.
- **A choice inside a popup:** a small list attached to its field, not another sheet from the bottom.
- **After an action:** the popup closes. A short message appears only when the page itself does not show the result. After a copy, the icon turns into a check and nothing pops up.
- A welcome message, a cookie notice and an offer never appear together. Show the one that matters, and keep the others for later.
- To check: the script reports two popups open at once. Open every button inside a popup to be sure.

## A34. The logo moves
The logo has a short animation of its own. It is part of the design, not a decoration added at the end.
- **The idea comes from the product.** The shapes of the logo do what the product does. In the logo of this skill, three lines become two. If the same move would fit any logo, such as a spin, a bounce or a shine, find a better one.
- **When:** once when it first appears, for less than one second, and again when the pointer is over it. It never loops inside a product. In a README or a video it may repeat after a rest of several seconds.
- It ends as the exact official logo, still and in place. The accent color of A23 arrives with the movement.
- While something long is loading, the logo may do the waiting instead of a spinner.
- Move only the simple shapes. The name stays still, so it can be read.
- **An opening screen shows one logo.** When the system's launch screen is followed by the app's own, the same logo stays in the same place, so people never see two. Nothing of the next screen shows through.
- Build it as SVG with CSS. With reduced motion on, show the finished logo.
- A logo that belongs to another company is never animated or changed (A24).

## A35. Files are added by pressing, and on a computer also by dragging
On a computer both ways always work, and both look designed. A phone has only pressing.
- The whole area can be pressed, and opens the file picker. It works with a keyboard too.
- **Before:** a calm area with an icon, a few words, and the allowed types and size.
- **A file is over the page:** the area takes the accent color, so people see where to go.
- **A file is over the area:** a solid border, a light tint, the icon rises a little, and the words change to `Drop to add`.
- **After:** each file is a row with a small picture or icon, its name, its size and a button to remove it. A thin line shows real progress.
- **A problem:** say which file and why, such as `trip.mov is over 10 MB`. The good files are still added.
- A file that lands beside the area does nothing. It never opens in the browser and replaces the page.
- On a phone nobody drags a file, so the area is replaced by a plus button (A39). Pictures, videos and illustrations of a phone do not show dragging either.
- Never show the browser's own file button.
- To check: the script reports a visible browser file button. Drag a real file in, since no script can feel that.

## A36. A time filter is short, and fits the data
Most generated date filters either stop at "Last 30 days", or list every period there is. Show **four or five rows**: three or four ready periods that people really ask about on this screen, and `Between dates` as the last one.

| Screen | Periods |
|---|---|
| Orders, sales, bookings | Last hour, Today, Last 7 days, This month |
| Logs, errors, monitoring | Last 5 minutes, Last hour, Last 24 hours, Last 7 days |
| Reports, money | This month, Last month, This year |

- Two periods that give almost the same answer are one too many, such as `Today` beside `Last 24 hours`.
- Everything that is not in the list is reached through `Between dates`, which has hours too.
- **Between dates:** a calendar for the first and last day, with a start time and an end time.
- Every row has its icon beside the words (A29).
- Start on the period people check most, such as `Today` for orders. A live screen does not start with 30 days.
- **It looks like the rest of the product:** the same panel, rows, buttons, font and accent color. Never the browser's own date field or an unstyled calendar from a library.
- The calendar opens inside the same panel, with a way back (A33). On a phone all of it is a sheet from the bottom.
- **Closed, it is a small button and not a form field.** A calendar icon and the chosen period, as wide as its words, with a soft background. No border around the whole row, and no `Period` label above it, since the icon and the words already say it. Screen readers still get the label.
- It sits at the top of what it changes, on the start line, above the first card. On a wide screen it may sit at the end of the title row.
- The button says exactly what is chosen, such as `Last hour` or `12 Dec to 19 Dec`.
- A date that is part of a form, such as a birthday or a delivery day, is a normal field with a label (D12). A calendar icon at its end tells it apart from a dropdown.
- Month names, the first day of the week and the 24 hour clock follow the user's language. Days in the future are off when the data is in the past.
- "Last 7 days" includes today. Say which time zone is used when people in different places read the same screen.
- To check: the script warns about the browser's own date field, a list of more than five periods, and a period control that is much wider than its words. Choose one short period, one long one, and two exact dates.

## A37. Settings and account open over the app, not as a page
Account, settings, profile and similar side trips are a tall sheet that rises over the screen the user came from. They are not a page of their own.
- A little of the app stays visible above the sheet, and the top corners are large and round. This says "you are still here, and closing brings you back".
- **The title is small.** One or two words, about 17px and medium weight, centered in the top row, with a round X on the left. Never a huge headline: the user just pressed `Account` and knows where they are.
- The content starts right away: the photo or initial, then the grouped cards from [screens.md](screens.md).
- The sheet is solid, one step lighter than the page behind it, and its cards are one step lighter again. Glass is for small floating parts.
- A deeper screen replaces the content of the same sheet, from the side, with its own small title and a back button (A33). Going back shows the new value in the row that was pressed.
- Settings save on their own, so there is no `Save` button at the bottom. If a field needs checking first, the row says so.
- On a wide screen it is a centered window with the same inside.
- **Main screens have a small title too.** `Orders` or `Files` sits centered in the top row, about 17px, between the menu button on the left and at most one action on the right. The content, such as the total or the list, is the biggest thing on the screen.
- A main screen is not a popup, since there is nothing under it to go back to. A popup is for what opens from it: account, settings, one order, a filter.
- Large headlines are for landing pages.
- To check: the script warns about a large title on a phone screen that has a menu or back button, and about a large `Account` or `Settings`.

## A38. Everything starts on the same line
In a screen or a popup, there is one start line. The parts that stretch, such as cards, fields, buttons and lists, set it, and everything else starts exactly there.
- Titles, small group names, notes, labels, the name of a month and single buttons start at the edge of the card, not a few pixels inside it.
- A round button is placed by its circle. An icon without a circle is placed by the drawing itself, so its invisible press area goes a little outside the line.
- Inside a card there is one more line, for its own content: every row starts there.
- In lists, all icons share one line and all texts share the next one, also between two lists on the same screen.
- A grid that stretches, such as a calendar, starts and ends on the same lines as the card above it. So does the band that marks chosen days.
- The end side has one line too: arrows, values and prices finish together. A row with no value keeps its arrow at the end, not beside its name.
- What is centered on purpose, such as a photo or a short title in the top row, is centered to the whole panel.
- In Hebrew the start line is on the right.
- To check: the script reports text that starts a little beside the card above or below it. Then put a ruler on the start line and look at the icons.

## A39. On a phone, a plus button adds files
A round plus button opens a small glass menu with the places a file can come from: `Camera`, `Photos` and `Files`.
- Each row is a thin icon in a soft circle and one word. No descriptions, no title and no X (A13).
- The menu grows out of the button and stays next to it. It is not a sheet from the bottom.
- Only sources that work here. No `Camera` when pictures are not accepted, and nothing that belongs to another product, such as plugins.
- One source left means no menu: the button opens it right away. That is also the case on a computer, where dragging works too (A35).
- The plus is on the start side inside a message field, or at the top of a list of files. It is called `Add files` for screen readers.
- After choosing, the menu closes and the file shows as a row with its name, size and a remove button.
- **Native app:** use the system's camera, photo picker and file picker behind the three rows. **Website on an iPhone:** the browser may show its own small choice after `Photos`, and that cannot be styled.
- To check: the script warns when a phone screen talks about dragging. Press all three rows on a real phone.

## A40. A dashboard shows summary cards, and each one over time
A number alone does not say whether things are good. Every main number is seen over time and next to the period before it.
- **Top to bottom:** the period (A36), which changes everything under it (A46), up to four summary cards, one chart, then one or two groups of parts.
- **A summary card** has a name, a number and its change in words, such as `12% more`. All cards have the same lines (A5). No icon, small chart or colored badge on them.
- **Pressing a card shows it over time** in the chart below. One chart serves all the cards, so the screen stays calm. The chosen card has a thin border in the color of the line.
- **The chart:** this period in the product's color, the period before it in grey. No filled area, no gradient, no glow, no dots on every point.
- **The chart is read by touching it.** A finger or the mouse shows a thin vertical line, and all the cards change to that day. No box floating over the data. It works with the arrow keys too.
- Two or three thin grid lines, with the round numbers beside the lines and not on top of the data. Three names on the time line are enough.
- **Parts of a whole** are rows with a name, a value and a thin bar, largest first. Not a pie and not a ring.
- **Motion explains the change.** Lines rise from zero once. When the period changes, the same line bends into the new one and the numbers count to their new values, in under a second. Nothing moves on its own afterwards.
- Two sizes that differ, such as dollars and orders, are two charts. Never two scales on one chart.
- Empty, loading and failed look designed as well: the last numbers stay, a little lighter, until the new ones arrive.
- To check: the chart color passes 3:1 on the page in both modes. Change the period, drag a finger over the chart, and read it with the keyboard. Ready part: `createChart` in [data.js](../assets/data.js).

## A41. A table feels like a spreadsheet, on a phone too
- **Editing happens in the cell.** One press chooses it, typing or Enter edits, Escape brings the old value back, and the arrow keys move around. No edit button on each row and no form in a popup.
- A cell with fixed choices opens a small list beside it (A1). In a cell, status is a small dot with a word and not a pill, and never only a color. A list that people scan by level has badges (A74).
- **Stays in place while scrolling:** the names of the columns, the first column, and a last row with the count and the total.
- **Every column can be sorted and filtered.** Pressing its name opens a small panel with two orders and `Show only`. The filter fits the content: words for text, a list to choose from for a status, from and to for an amount, a period for a date.
- A filtered column has a small dot beside its name, and the last row says `5 of 14 orders`. The result changes while choosing, with no `Apply` button. One filter button opens the same thing with the list of columns first, which is the way in on a phone.
- Rows slide to their new place when the order changes, so people see what moved.
- Row numbers turn into checkboxes under the mouse. Choosing rows brings up one small glass bar with what can be done to them.
- Grouping shows the count and the sum beside each group's name.
- Money lines up at the end of its column with equal-width digits (C66). Thin lines, one background, no striped rows.
- Above the table there is only search and what people really use. `Add` sits at the end of the list, where the new row appears.
- **On a phone it is still a table.** It keeps its margins and its round frame, on the same lines as the search above it and the button below it (A38). It never touches the edges of the screen. It scrolls inside itself, up and sideways, while the page stays still. The first column, the column names and the last row do not move. The last column that fits is cut in the middle, so people see that there is more.
- On a phone the row numbers disappear to leave room, and pressing a name opens the whole record in a sheet without bringing up the keyboard, so nobody must scroll sideways to read one row. The other cells are edited in place.
- To check: the script warns about a table that is wider than the phone and pushes the page or loses its first column, and about a long table whose column names scroll away. Then edit a cell, sort and group with the keyboard alone. Ready part: `createTable` in [data.js](../assets/data.js).

## A42. Controls in one row look like one family
A search field with a button beside it, or two buttons, have the same height, the same corners and the same kind of border.
- If the button is a pill, the field is a pill. If the field has soft corners, so does the button.
- Different jobs are told apart by the words and by one filled button at most, not by the shape.
- The same goes for groups inside a popup: one background, one kind of line between rows, one distance between groups.
- Search, filter and grouping have their icon. Actions beside a search are all icons or all words, never a mix, and each has a full name for screen readers and under the mouse, such as `Group by status`.
- **The search is never squeezed.** On a phone it takes the whole row, and the icons move together into one glass pill at the top right.
- A name that is already in a field is not repeated as a large title above it.
- To check: the script compares the height and corners of fields and buttons that stand side by side.

## A43. Text has a small, fixed set of sizes
Pick the sizes once, before the first screen, and use only them. AI picks a new size for every block, so nothing looks more important than anything else.

| Text | Phone | Desktop | Line height |
|---|---|---|---|
| Headline of a landing page | 36 to 46 | 56 to 88 | 1.0 to 1.15 |
| Title of a section on a landing page | 28 to 34 | 40 to 56 | 1.1 to 1.2 |
| Page title on a website | 28 | 32 | 1.2 |
| Section title | 22 | 24 | 1.25 |
| Title of a card, a popup or an app screen | 17 or 18 | 17 or 18 | 1.3 |
| Text | 16 | 16 | 1.5 |
| Second line, field label, table | 14 | 14 | 1.45 |
| Smallest: chart axis, badge | 12 or 13 | 12 or 13 | 1.4 |

- **At most six sizes on one page**, and one large one. A landing page may use eight. Neighbors differ clearly: 16 beside 17 looks like a mistake.
- **The larger the text, the tighter the lines.** Large headlines may also have slightly tighter letters, up to -0.02em, but not in Hebrew. Normal and small text keeps its letter spacing.
- **Rank follows size.** One `h1`, then `h2`, then `h3`, with no level skipped. A lower heading is never larger than the one above it. Only the small title in the top row of an app screen may be smaller than what is under it (A37). Choose the level by meaning and the size with CSS.
- **Before making text larger,** try a stronger color, a heavier weight or more space around it. Change one or two of them, not all three.
- Sizes are in `rem`, so text grows with the user's own setting. A headline that grows with the window uses `clamp()` with a `rem` part in it, never `vw` alone.
- **A working tool on a computer** may use 13 to 14 for rows and text, and 16 for the title of a panel (A72). On a phone, fields stay 16.
- On Apple platforms use the system text styles in place of this table.
- To check: the script reports text under 12px, more than six sizes, a skipped or larger lower heading, and lines that are too tight or too loose.

## A44. Space shows what belongs together
Distance is read before words. When every gap is the same, the eye cannot tell where one group ends.
- **Cards of different things have clear space between them,** 20px or more, beside each other and under each other. With 4 to 8px, dark cards of one color join into one block and nobody sees where a project ends. Use space and not a line: a card already has an edge. Look again at the width where the cards move under each other, since that is where the space is usually forgotten.
- **A heading sits closer to its own text than to what is above it.** The space above is about twice the space below.
- Three distances do most of the work: 8 inside a group, 16 to 24 between groups, 48 to 96 between sections of a page. All of them are steps of 4 (C24).
- Try space first, then a thin line, then a card. A border around everything means the spacing did not do its job.
- The space inside a card is the same on all sides, and never smaller than the gaps between the things in it.
- To check: the script compares the space above and below each heading. For the rest, blur your eyes: the groups should still be clear.

Sources for A43 and A44: [line length, line height and fluid sizes](https://web.dev/learn/design/typography), [heading levels](https://www.w3.org/WAI/tutorials/page-structure/headings/). The sizes in the table are our choice.

## A45. A part designed once is used on every page
The most common way a product falls apart: a date control on the dashboard gets hours of work, and then the reports page gets a new one, made from nothing. Every page alone looks fine, and together they look like different products.

**Before building anything, look for it**
1. Read the list of parts, if the project has one (below).
2. Search the whole project by the job and not only by the name. For a date control: `date`, `calendar`, `range`, `period`, `picker`. For choosing a repo: `repo`, `repository`, and the words that people see, such as `All repos`.
3. Open the other screens and look. The same subject may already be there under another file name, and a search does not find that.
4. **It is in the shared folder:** use it.
5. **It lives inside another page:** move it to the shared folder first, make that page import it from there, and then use it on the new page.
6. **It almost fits:** add an option to it. Build a new part only when the job is really different, and say why.

**One subject, one part.** `All repos` on the dashboard and `All repos` on the access screen is the same control: the same button, the same open list, the same search, the same icons and order. A different screen is not a reason for a new one. This is true for people, projects, customers and every other thing that is chosen in more than one place, and also when the other one was built long ago or by someone else.

**How the code is arranged**

| Layer | Holds | Example |
|---|---|---|
| Tokens | Colors, sizes, corners, distances | `--accent`, `--radius` |
| Parts | One control and all its states | `Button`, `Field`, `DateRange` |
| Patterns | Parts that repeat together | `PageHeader`, `FilterBar`, `DataTable` |
| Pages | Data, texts, and which parts to show | `Dashboard`, `Reports` |

- A page never sets its own colors, corners or control sizes. When it needs to, the part is missing an option.
- **The look and the behavior belong to the part. What changes between pages is passed in.** The same `DateRange` gets hours and days on Orders, and months on Reports. It is one file, not two.
- The top of the page, with the title and the filters, is one pattern too. It stays in the same place on every page.
- Wait for the second use before making a pattern, and do not build one part with twenty options. Two clear parts are better than one that does everything.

**After changing the design of a part**
- Search for every page that has an older version of it, and replace each one with the shared part. The work is done when one version is left, not when the first page looks good.
- When there are many pages, list them first and agree on the order. Do not leave the old ones without saying so.
- Delete the old version once nothing uses it.

**So the next session knows too**
Keep a short list in `DESIGN.md` of the project: each shared part, its file, its job and its options, one line each, with the font, the accent and the sizes. Link to it from `CLAUDE.md` or `AGENTS.md`. Update it in the same change as the part.

- To check: run the script on several pages together. It reports a button, a field, a dropdown, a date control or a title that looks different from one page to another. It also finds the same subject by its name or its choices, opens both lists, and reports when it was built twice. Give it every page: with one page it cannot know.

## A46. A filter changes everything it covers
When a period or any other filter changes, every number, chart, table and total on the screen changes with it. AI connects the filter to one chart and leaves the cards beside it with the old numbers. The screen looks right and says something false, which is worse than an error.
- **One source.** The filters live in one place for the whole screen, and every part reads from it. No card keeps its own period or its own copy of the data.
- **Go over the screen part by part:** cards, the change against the period before, charts and their axis, lists, tables, the count and the total, the exported file, and the titles that name the period. Nothing is left with a fixed number.
- **Filters work together.** Period and city and status narrow the same data, and all of them are sent to the server. Filtering only the rows that are already loaded gives wrong totals.
- **The comparison moves too.** With `This month`, the change is against last month up to the same day and hour.
- **All parts change together.** Until the new data is here, the old numbers stay a little lighter (A40). If an earlier answer arrives after a later one, it is thrown away.
- **A place where a filter does not reach** is rare, such as `Balance now`. It sits apart from the filter, and its name says so.
- What is chosen stays when the user refreshes, goes back or sends the link, so it is part of the address. Moving to another page that has the same filter keeps it.
- With no results, say which filter caused it and offer to clear it. A zero is shown as a zero, and missing data is not shown as zero.
- To check: `--filter "<css selector>"` presses the filter, and reports every number and chart that stayed the same. Repeat it when a menu opens first. A number can stay the same by chance, so try two periods. Then compare one total with the real data.

## A47. Everything answers at once and stays smooth
A beautiful panel that opens half a second late feels broken. Speed is part of the design, and it is checked like the design.

**In Apple apps, the original is also the fast one**
- If iOS has the component, use it (A8). Never rebuild a menu, a sheet, a tab bar or the glass itself from blur, gradients and shadows. The system version is already smooth, follows the finger, and respects reduced motion and transparency.
- Custom glass is for the few controls that iOS does not have. Neighbors go into one `GlassEffectContainer`, and only a few are on the screen together. Not on every row of a list, and not on content.
- Before adding a custom effect, check that the plain system component does not already do it.

**A press never waits**
- The button reacts and the menu, sheet or screen opens at once. **It opens first and loads after:** the content that is ready shows immediately, and the rest arrives inside.
- No server call, file, database, image or long calculation between the press and the opening. In an Apple app that work leaves the main thread, and only the result comes back to it.
- No delay on purpose, and no waiting for an animation to end before the next press works. An animation can be interrupted and turned back in the middle.
- The keyboard, the scrolling and the typing stay smooth while an answer streams in. Update the text in small groups, not on every letter, and draw only the message that changes.

**Lists and screens**
- The first screen is drawn once. A logo, a title or an icon that appears, disappears and appears again looks like a bug.
- Icons arrive together with their words, never after them. They are part of the code, not files that load later.
- Going back to a chat, a tab or a list shows what was there at once, from memory, and refreshes it quietly.
- Nothing takes longer because a chat or a list became longer.
- Long lists draw only what is on the screen: `List` or `LazyVStack` in SwiftUI, a virtual list on the web.
- In SwiftUI nothing heavy happens in `body`: no sorting, date formatting or image decoding. Views read only the values they show, so one change does not redraw the whole screen.
- Images are loaded in the size they are shown.

**On the web**
- Animate only `transform` and `opacity` (A25). Never `width`, `height`, `top` or `transition: all`.
- Blur is drawn again while the page moves behind it. Six glass surfaces on one screen at most, and none on repeated rows.

**To check**
- On a real phone, and an older one too. The simulator and a debug build do not show the real speed. Open and close each menu quickly ten times, scroll fast while something loads, then repeat with Low Power Mode.
- In an Apple app, record it with the SwiftUI and Hangs instruments. A press answered after more than 0.1s, or a jump while scrolling, is a bug and not polish.
- On the web, the script reports slow animations and too much glass, and with `--click` a press that was answered after more than 0.2s.

Sources: [glass performance](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views), [responsiveness](https://developer.apple.com/documentation/xcode/understanding-user-interface-responsiveness), [SwiftUI performance](https://developer.apple.com/documentation/xcode/understanding-and-improving-swiftui-performance), [INP](https://web.dev/articles/inp).

## A48. A hint appears on hover, not as a question mark on every row

First try to make the words clear, so that no hint is needed. When a name or a number still needs explaining:

- **On a computer** the hint opens after the mouse rests on the part for half a second, and at once with keyboard focus. The part itself gets no extra icon. In a sidebar it opens beside the row, so it never covers the next one.
- **On a phone** there is no hover. Write one grey line under the group, or make the unclear word itself pressable, with a dotted line under it.
- **A question mark** is allowed once on a screen, beside one hard field. Never in a list, a menu or a sidebar.
- One short sentence that adds something. A hint that repeats the label is removed. An icon with no text is the exception: its hint is its name.
- Nothing needed to finish the task is only in a hint, such as a price, a limit or an error.
- Do not use the `title` attribute. It is slow, looks foreign, and does not open with a keyboard.

Ready part: `data-tip="..."` in the starter files. **Check:** the script reports repeated question marks and `title` hints. Then rest the mouse on each unclear part, and look for the same explanation on a phone.

## A49. Paying looks like the product, not like the payment company

Only for a product that takes payments. Every screen of it uses the product's font, colors, corners and words: plans, adding a card, the default card, removing a card, invoices, receipts, changing and canceling. Never send people to a hosted portal or a page with another look.

- **The pricing page** shows at most three plans, each a full card on a light line: name, a large price with a small `/month`, one grey line such as `No card needed`, a line, what is included with a check for each, and a full width button at the bottom. Prices, lines and buttons stand on the same height in all cards. **Each feature is one line,** at every width: two to four words, with no brackets and no explanation. A longer one is split into two features, or explained in a hint (A48). One plan has a line in the accent color and the main button, with no gradient, glow or colored ribbon. When it is true, `Most popular` may stand there as small plain words. It must still be found at a glance: when the line is too quiet, fill the whole card with the dark or the brand color. The things that make people choose it can stand in one tinted box. Month and year switch in one control that says what is saved.
- **Plans inside the account** are a short list, so all prices fit on one screen. The chosen one opens, and the current plan is marked and has no button.
- **Before paying,** one screen shows the plan, the price, the card and the exact amount for today. The button says the amount, such as `Pay $28.80`.
- **Billing** is one row in settings. It opens the plan and its next payment, the cards, then the last three invoices with a row for all of them.
- **Cards:** the logo of the brand, the last four digits, and `Default` on one. Pressing a card opens it, with `Make default` and `Remove card`. The card that pays for a running plan has no remove button, and a line says why.
- **Invoice and receipt** are in the product's design, on screen and on paper, with their number as the file name.
- **Canceling** takes two presses, says until which day everything works, and can be undone until then. No begging and no hidden button.
- **A failed payment** is one line on top of billing, with a button that solves it.
- **One payment form.** Adding a card and checkout show the same fields, with the logos of the cards, on the same background and with the same button. Checkout only adds an email and a delivery address above them.
- **Saved cards come first** (A54). Checkout and changing a plan show a dropdown with the saved cards, the default one chosen, and `Add card` at its end. The card fields open only then, in the same place.
- **Card numbers never touch the product's own fields.** The card fields come from the payment company and only wear the product's look. Never build or draw plain fields for card numbers, in a demo too: a demo uses the test mode.
- Two things cannot be hidden, so say so: the approval window of the bank, and the name on the bank statement.

Ready parts and setup: [billing.md](billing.md). **Check:** go from plans to an invoice, at phone width and in both modes, and look for a font, a color or a word that is not of the product.

## A50. Buying takes few steps, and the cart is always near

- The picture is the largest thing on a product page. Choosing a size changes the picture and the price at once.
- **On a phone** the price and `Add to cart` float at the bottom. On a computer they are beside the picture.
- After adding, the same button says `View cart` and the cart icon counts. The cart does not jump open and nothing covers the page.
- **The cart opens over the page** (A37), with a picture, a name, the choice, a price and an amount for each line. At one, minus becomes a trash icon. The total and the delivery are known before checkout.
- Checkout continues in the same sheet, and the button says the amount. An account is never required to buy.
- The cart stays after a reload. It empties only after the payment went through.
- An empty cart has one line and a way back to the products.
- **After the payment there is a real ending, not only a check mark.** What was bought moves into its place: the picture leaves the cart, or the credits are added to the balance. It takes about one second, says what happens next, and needs no confetti. With reduced motion it is simply there.

**Check:** add two things, reload, change the amount, pay, and count the presses. From product to payment there should be at most three before the form.

## A51. The account is the first row in settings

- **On top of settings** there is one taller row with the photo, the name and the email. It opens the account. The other groups come under it, and `Sign out` is last, alone.
- **The account screen, in this order:** photo and name, ways to sign in (email, password, two steps, connected services with their logos), devices, and `Delete account` at the end.
- The app's version is one small grey line at the very end of settings.
- Each row shows its present state on the right, such as `Off`, `3` or the address. Show only what the product really supports.
- **Devices** marks the one in use, and every other one can be signed out from its row.
- **Deleting** opens its own screen, says exactly what is lost, and `Keep account` is first.
- With a sign in service such as Clerk, keep its logic and draw these screens in the product's design. How, and what to call: [account.md](account.md).

**Check:** from settings, every account action is at most three presses away, and no screen has the look of the sign in service.

## A52. New parts keep the look, long after the first design

After a new design or a redesign, every later feature should come out in the same look, without asking again.

- `DESIGN.md` in the project holds the font, colors, corners, sizes, and a table of the shared parts with their files.
- A short note in `AGENTS.md` or `CLAUDE.md` tells every later session to follow it. `scripts/remember.mjs` writes both, and can remove the note.
- A new part is built from the same tokens and shared parts (A45), and its line is added to `DESIGN.md` in the same change.
- When the user changes a decision, change `DESIGN.md` too, so it is never older than the product.

**Check:** open the new screen together with an older one in the script. It reports parts that look different.

## A53. On a phone, a few gestures are felt

A short vibration confirms what the hand did. It is part of the design of every phone screen, and it works only when it is rare.

| Feel | When |
|---|---|
| **Tick**, the lightest | A value moved one step: a switch, a picker, a stepper, a slider at its marks, a tab under a dragging finger |
| **Press** | Something was caught: a long press opened a menu, a row was picked up to move, a pulled sheet or list passed the point where letting go acts |
| **Success** | Something important finished: paid, sent, saved, unlocked |
| **Error** | It did not happen: the card was declined, the code is wrong |

- **Never** on scrolling, typing, opening a screen, a regular button, loading, or anything that starts by itself.
- One feel for one event, at the same moment as the change on the screen, never before the result is known. The same feel always has the same meaning.
- It is never the only sign. The screen shows the same thing, and everything works with vibration off. Follow the setting of the phone, and never keep vibrating.
- **iPhone app:** `.sensoryFeedback(.selection, trigger:)`, with `.success`, `.error` and `.impact`, or the feedback generators of UIKit. Switches, sliders and pickers of the system already do it, so do not add a second one.
- **Android app:** `performHapticFeedback` with `CONFIRM`, `REJECT`, `LONG_PRESS`, `SEGMENT_TICK` or `TOGGLE_ON`. They follow the phone's own setting, a raw vibration does not. Some need a newer Android, so check the version.
- **React Native:** `expo-haptics`, with `selectionAsync`, `impactAsync` and `notificationAsync`.
- **Web on Android:** `navigator.vibrate`, a few milliseconds only. Ready part: `haptic("tick")` in the starter files. Its switch, tabs, cart and payments already use it.
- **Web on iPhone:** Safari has no vibration function. Only a real switch, `<input type="checkbox" switch>`, is felt when a finger presses it. Do not hide a switch over other buttons to fake it. When this feeling matters to the product, that is a reason for an app.

Sources: [Apple](https://developer.apple.com/design/human-interface-guidelines/playing-haptics), [Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles). **Check:** only on a real phone. Go through the main task with closed eyes: the important moments are felt, and nothing else is.

## A54. What the product already knows is never asked again

- A saved card, address, email, name, language or file is offered first, already chosen. `Add card` or `New address` is the last option of the same dropdown.
- An empty form appears only when there is nothing saved, or when adding was chosen. Then it opens in place, not in another popup (A32).
- What was just typed in one step is filled in the next one.
- When there is a ready part for adding something, every screen that needs it uses that part (A45). A second form for the same thing is a mistake.
- To check: sign in as a person who already did this once, and count what has to be typed. For buying again it should be nothing.

## A55. When the choices are known, show them. Never ask to type them

A connected service already knows its own names. In a form for Airtable, `Table name` as an empty field makes people leave, look it up, copy it and make a mistake. The product asks the service, and shows a dropdown.

- **Every field of an integration starts with this question: can the API list it?** If it can, it is a dropdown filled from the API: bases, tables, views, columns, spreadsheets, tabs, channels, calendars, projects, labels, people, models.
- **The same for every known list** in the product: countries, states, currencies, time zones, languages, members of the team.
- **One choice leads to the next.** The base decides the tables, and the table decides the views. All rows are there from the start, and a row that waits says so: `Choose a base first`. Changing a row clears the ones under it.
- **Show names, save IDs.** People never see or paste an ID, so a table that was renamed keeps working.
- **One choice is chosen alone.** What was saved before comes back chosen, and if it no longer exists the row asks again.
- **More than 8 choices get a search** at the top of the list (A69).
- **Loading, empty and failed are part of the row,** which keeps its height: `Loading`, `No tables yet`, or `Did not load` with `Try again`. When access was removed, the button is `Connect again`.
- **Coming back to the page refreshes the lists,** since people go and add a table there.
- Matching columns works the same way: the fields of the product on one side, a dropdown with the real columns on the other, already matched where the names are alike.
- Typing stays only for what nobody can list: a new name, a message, a search. When an API has no list, take a link and read the ID from it, and check it at once.
- The key of the service stays on the server. The browser asks the product, and the product asks the service.

Ready part: `createLiveFields` in [starter.js](../assets/starter.js). Setup for Airtable and Google Sheets: [integrations.md](integrations.md). **Check:** the script warns about an empty field that asks for an ID or for the name of a table, a sheet or a channel.

## A56. The fields of one form are connected

Fields that are filled together are rows of one card, with a thin line between them. Not a tower of separate boxes with a gap after each one.

- The name of the field is on the start side in grey, and the value beside it. All values start on one line (A38).
- The card has one background and one round corner. The rows have no border of their own.
- A dropdown, a date and a switch are rows of the same card, with the same height.
- Another subject is another card with its own small title, such as the address and then the card number.
- Fields that belong to another company, such as card numbers, get the same rows.
- A single field that stands alone, such as a search or an email on a landing page, keeps its own box.
- **Check:** the script warns about three or more separate boxes under each other in one form.

## A57. Everything is said once

- A title appears once above its group. When a ready part brings its own title, the screen around it does not add another.
- The same goes for a label that repeats the title, a placeholder that repeats the label, and a note that repeats the button.
- It happens when two parts are put together, so look again at the whole screen after adding a part.
- **Check:** the script reports the same title twice, one under the other.

## A58. A chat uses the width of the screen

A common mistake is a narrow column in the middle with empty sides. Everything in it looks crowded, while half of the screen does nothing.

- **Two lines on each side, and nothing between them.** What has a background stands on the outer line: the round buttons at the top, the question and the message box. Bare text stands on the inner line, exactly above the words inside the message box. Text that reaches the edge of the box looks wider than the box, because the corners of the box are round.
- When the talk becomes wider, the buttons and the box move with it, at every width.
- **On a phone** the outer line is 8px from the edge and the inner one about 21px. The padding of the page and the padding of the chat are not added together.
- **On a computer** the talk fills its area up to about 1080px, with 20px at the sides. The question stands at the right end, the answer starts at the left end, and the message box has the same width.
- Only lines of text stop earlier, at about 100 characters. Tables, code, pictures and sources use the whole width.
- A question takes up to 88% of the width before it breaks into another line.
- **The two sides follow the language of the message.** An answer starts where a line starts, and the question stands on the other side. In English the question is on the right. In Hebrew and Arabic the answer starts on the right, so **the question is on the left**. The menu button, the plus and the send button stay where they are (A10).
- **Check:** the script reports a talk (`role="log"`) that leaves the sides of its area empty, buttons that are not on the edge of the message box, and a talk that does not start above its words.

## A59. Until the answer comes, say what happens now

- **At once:** the question appears, the message box empties, and the send button becomes a stop button in the same place.
- **One line says the present step** in plain words, with a small spinner: `Searching the web`, `Reading 3 pages`. Each step stays at least half a second, so it can be read. Never a made up percent, three jumping dots alone, or a sentence that is not true.
- **When the first word of the answer arrives,** the line folds into a short summary, such as `Read 3 sources in 4 seconds`. Pressing it opens all the steps with what came out of each. An answer that came at once has no such line.
- **Pictures and videos** take longer, so they show a real percent, and they keep being made when people leave. A notification says when they are ready.
- **A wait has an end.** When the server gives no sign for a while, it is a failure with `Try again`, not an endless spinner.

## A60. An answer arrives calmly

- **The page does not run after the text.** The question goes to the top of the screen, and the answer grows under it. When the end is out of view, a round arrow button goes there.
- Words arrive in small groups, once for each frame. Parts that are finished are not drawn again, so people can mark and copy while the rest is written. A half of a table, code or bold mark is never shown as symbols.
- **Stopping** keeps what was written, says `You stopped the answer`, and offers `Try again`. What still arrives from the server is thrown away.
- **A failure** says what happened in one line beside `Try again`. The question is never lost.
- **A long answer continues by itself.** There is no notice that it was cut off.
- **Under a finished answer:** small quiet icons, for copy, reply, good, bad and try again, and up to three questions people may ask next. Under a picture there is no such row: its actions open with a long press or a right click.
- **Every message has its time,** in small grey: under a question, and at the end of the row of icons under an answer. It has the format of the person's own language, and resting on it shows the full date. When the day changes, one small line says `Yesterday` or the date.
- **Every message can be copied** in one step: an icon on a computer, a long press on a phone.
- **Sources** are numbers inside the text and one row under it, such as `3 sources`, that opens the list. Only sources that were really read.
- **For screen readers:** one quiet line announces the step and then the finished answer, not each word.

## A61. People can answer one message, not only the last one

- **Reply** is on every message. On a computer it is an icon beside it. On a phone the message is pulled to the side, with a vibration when it is far enough (A53).
- Marking a few words of an answer offers `Reply` beside them, and only these words are quoted.
- What people reply to stands as one grey line on top of the message box, with a button that removes it. Escape removes it too.
- The sent question keeps that line. Pressing it goes to the original message, which lights up for a moment.
- **A long press** on a question opens a small glass menu with a vibration: reply, copy, edit. The message itself gets no marker color.
- **Editing** puts the words back in the message box and says `Editing your message`. Giving up returns what was typed before.

## A62. The message box never jumps

- It has the same size and the same places in every mode. Adding a file, choosing a mode or replying never moves the plus or the send button.
- **On a phone it has only a plus on the left and one round button on the right.** Everything else, such as `Think`, `Search`, the camera and files, is in the menu of the plus. A mode that is on stands beside the plus, and a press turns it off. On a computer, where there is room, up to three modes stand beside the plus.
- Nothing is ever pushed out of the box or squeezed, also on the narrowest phone, 320px.
- **The buttons are small beside the text:** 36px circles with an 18px icon, and the invisible press area stays 44px. Large circles make the box look heavy.
- **The corners are calm,** 24px. More than that turns a box of two rows into a capsule.
- **Inside it** there is nothing else. The example text starts at the side, not in the center.
- **A mode**, such as `Think` or `Search`, is a small button with an icon and one word. When it is on, it has a soft tint of the accent color. It belongs to one message, and turns off after sending. 
- One place chooses the model, and its name is never cut.
- A picture that was added shows itself, not its file name. Pressing it opens it large.
- On a computer Enter sends and Shift with Enter makes a new line. On a phone Enter makes a new line, and after sending the keyboard closes.
- The first press puts the cursor in the box. While an answer is written, people can already type the next question.

Ready parts and how to connect them: [chat.md](chat.md). **Check:** ask, stop, reply, edit and fail once, at phone and computer width.

## A63. What does not work is not shown

- **Something that is not ready** is left out. No `Soon` label, no empty screen that promises it.
- **An option the product does not support** is hidden, such as a shape that this model cannot draw.
- **Something that works, but not here or not now** stays in its place in grey, with the reason in a few words: `Needs a newer phone`, `No connection`. It returns by itself when it can be used.
- **Something in a higher plan** says so and leads to it. A lock or a missing permission says what to unlock, not that the plan is wrong.
- The connection is watched all the time, so people learn about it before they press send and not after.

## A64. Credits always show what they are worth

- A number of credits, tokens or points means nothing alone. Beside it stands its value in money or in real use: `4,200 credits, about $4.20`.
- Show how much is **left**, not only a percent. What came with the plan and what was bought are two separate rows.
- The balance has one place that is always easy to reach, and it is the same number on every screen. One part shows it everywhere (A45).
- An action that costs a lot, such as a video, says its price before the press.

## A65. A swipe never deletes

- Pulling a row to the side does not delete a chat, a file or a message, and there is no full width of red behind it. It is too easy to do by mistake.
- On a phone a long press opens `Pin`, `Rename` and `Delete`. On a computer the same menu is behind three dots, or a right click.
- Deleting can be undone for a few seconds. When it cannot, it asks first (D8).

## A66. A part always lines up with the parts around it

No part is designed alone. Before placing or changing one, look at what stands above it, under it and beside it, and take the line, the width and the space from there. Nobody should have to ask for it.

- **When one part moves, its neighbors move with it.** Content that becomes wider takes the header, the round buttons and the bottom bar along. A smaller field makes the button beside it smaller too (A42).
- **The line is one shared value,** such as `--side`, that every part reads. A part with its own `left: 20px` beside a page of 16px is a mistake, also when nobody sees it at once.
- **Two parts are on the same line, or clearly apart.** A difference of 3 to 16px always looks like an accident.
- **Compare what the eye sees, not only the numbers.** A box with round corners looks narrower than bare text of the same width. So bare text lines up with the words inside the box, and a box lines up with other boxes.
- **After each change, look at the whole screen,** not only at the part that changed, on a phone and on a wide screen, and compare the left and the right edges from top to bottom.
- This is done in the same change, without waiting to be asked. When the neighbor belongs to a design that should stay, take its line and leave it as it is.
- **Check:** the script reports wide parts, and round buttons at the top, that stand a little off the line of the page.

## A67. No control is left unfinished

One field without a design makes the whole page look unfinished. Look at every field, not only at the first one.

- **Every field, number field, dropdown and button has the design of the product.** The browser's own box, with its square corners, small text and tiny arrows, never shows. A number field is the one that is forgotten most. Use `inputmode="numeric"`, or hide the arrows of the browser and add designed plus and minus buttons when people really change it step by step.
- **Fields beside each other are one set:** the same height, corners and text size, and their names on one line.
- **The arrow of a dropdown stands at the end of its field,** in the same place in all of them, and never right after the word.
- **A sign such as `$` or `%` lives inside the field.** Outside, it pushes the field off the line of its name.
- **An icon beside a title has 6 to 8px of air,** and stands in the middle of the line.
- **Check:** the script reports a control without a design, an arrow after the word, a sign outside its field, an icon that touches a title, and a closed menu that is still seen.

## A68. A refresh stays on the same screen

People refresh to see new data, not to start again. A refresh, the back button and a shared link all open the screen that the person was on.

- **The screen is in the address,** as a path or after `#`. Never keep it only in the memory of the page. That includes the chosen tab, an open chat, an open customer and a page of settings.
- **After a refresh the screen starts at its top.** Do not jump to the old place in the middle.
- **Going to another screen adds a step to the history,** so the back button returns to the last screen and does not leave the product.
- Filters, search and the period belong in the address too, when a person would want to share or return to them. What was typed in a form, and private details, do not.
- With real paths, the server answers every one of them. An address that works by pressing and gives 404 after a refresh is broken.
- The ready tabs and sidebar in `starter.js` do this. In React, use the router and not `useState` for the current screen.
- **Check:** the script goes to another screen from the navigation, refreshes, and reports when the person lands somewhere else.

## A69. A long list starts with a search

Nobody should scroll through 40 repos to find one. Every dropdown with more than 8 choices has a search at the top of the open list, in the style of Command K.

- **How it looks:** a magnifier and the word `Search` in the first row, with no box around it, and one thin line under it. It stays in place, and only the list under it moves. The words of the search and of the choices start on one line.
- **On a computer the cursor is already in it** when the list opens, so people open and type. On a phone the keyboard opens only after a press, since it would cover the list.
- **The first match is marked.** The arrows move the mark while the cursor stays in the search, Enter chooses, and Escape closes.
- **Good matches come first:** names that start with what was typed, then a word inside that starts with it, then the rest. Capital letters and accents do not matter, and `new store` finds `New York store`.
- The panel keeps its size and place while the list gets shorter. When nothing is found it says so with the words that were typed: `Nothing found for "zzz"`.
- A list where several can be chosen keeps the search and the place in the list after each choice.
- With thousands of choices the search asks the server, and what was used lately comes first.
- It is one part for the whole product (A45): the dropdown, the filter and the cell of a table. In `starter.js` and `data.js` it comes by itself above 8 choices. In React use the Combobox of shadcn/ui, or `cmdk`, in the style of the product. A short list has no search.
- The browser's own `<select>` has no search, so it is only for short lists.
- **Check:** the script opens the lists of the page, and reports a long one without a search.

## A70. A redesign must beat the screen it replaces

A new look is worth nothing when people find things slower than before.

- **Before changing anything, list five things that already work,** and keep them. Ask the owner when it is not clear.
- **What helps people scan is content, not decoration:** photos of people, company logos, status and severity colors, badges with a real state, and cards that hold one thing each. A rule about fewer labels, borders or colors never removes these.
- **Working tools are not landing pages.** A person who reads 300 rows a day needs differences they can see without reading. When every row looks the same, too much was removed.
- **Compare before and after** side by side, with the same data, the same width and the same scroll position. Ask: what is found faster now, and what is found slower?
- **Show one screen and wait for a yes** before touching the next one.
- **Never weaken the first screen.** On a landing page the headline, the main button and the picture of the product stay at least as strong as they were (A76).
- **When the new one is not clearly better, keep the old one and say so.** That is a good result.
- **Check:** `--before <url or file>` reports photos, logos, status colors, cards, actions and visible rows that disappeared.

## A71. Details open in a panel at the side, and the list stays

For working tools with a lot of data: dashboards, admin screens, review tools and tickets. Pressing a row never sends the person to another page. A panel comes in from the right, over the list.

- **It floats:** 8px from the top, right and bottom edges, 12px corners, a thin line and one soft shadow. The page behind it gets a very light layer, about 12% black in light mode, and stays readable. The panel is solid and not glass, since people read in it.
- **The row that was pressed stays marked,** also after closing, so the person is back in the same place.
- **Width by content:** about 440px for a person or settings, and about 640px for text, comments and code.
- **Three parts:** a 44px top row with the kind of thing in small grey words (`Ticket`, `Customer`) and an X at its end, a middle that scrolls, and a bottom row with the actions that never scrolls away.
- It opens at once and loads inside. Pressing outside and Escape close it.
- **On a phone** it covers the screen and rises from the bottom, with the X on the left and always in view (A13).
- Settings and account are not a row in a list, and stay a centered window (A37).
- **Check:** open it with `--click`. The actions are visible without scrolling, and the marked row is still marked. Ready part: `.panel` in [starter.css](../assets/starter.css).

## A72. A detail panel answers questions in the order people ask them

1. **What is it?** A status badge, then the title (16px, 600), then one grey line: where it is and its state.
2. **What is wrong,** in two or three sentences.
3. **What can happen,** in plain words.
4. **Who says so,** and in their own words.
5. **How to fix it,** where it is, and the proof.
6. **The decision,** always at the bottom: one filled button and two outlined ones.

- Each part has a small grey name (12px, 600) 4px above its text, and 20px or more before the next part. No boxes around the parts and no lines between them.
- A part without content is not shown. Never `N/A`.
- Long proof is closed, behind one word that opens it.
- **Check:** read only the first line of each part. It should be enough to decide.

## A73. What a person said looks like a comment

An opinion, a review or a report by a person or an agent looks like a comment on a pull request, not like a table.

- A round photo, 28px, stands outside the card at its top. The initials stand in when there is no photo.
- The card has a thin line and 12px corners. Its top strip is light grey: the name in bold, the role in grey, and at the end the exact place, such as `chat.js:452`, in a mono font.
- Code inside the text has a light grey background.
- The source is a quote with a 3px grey line at its start: the rule in bold, the reason, and where it came from with a link.
- Several people under each other have 8 to 12px between them, and their photos stand on one line.
- **Check:** cover the words. It is still clear who speaks and where each one ends. Ready part: `.comment` in [starter.css](../assets/starter.css).

## A74. Status has a color, and always the same one

In a list that people scan, the level of each row is seen before it is read.

- A soft badge: light fill, darker text and a thin line of the same color. Only the worst level has a strong fill, so it stands out alone.
- All badges have the same width and stand in one column at the start of the row, so the titles start on one line.
- One scale in the whole product, such as red, orange, amber, blue and grey. These colors are used for nothing else, and the accent is not one of them. When the brand itself is red, amber or blue, the main button keeps it, and a state always has its word and its badge shape.
- The word is always inside. Color is never the only sign.
- **A row has up to three lines:** the title in bold, where it is in grey, and one more fact in small text. The date stands at the end.
- In a table where the status is edited in its cell, a dot with a word is enough (A41).
- **Check:** look at the list from two meters away. The worst rows are found at once. Ready parts: `.status` and `.items` in [starter.css](../assets/starter.css).

## A75. The main menu is a floating pane of glass

On a computer, a working tool keeps its menu open at the side. On a phone the same places follow A14.

- **It floats:** 8px from the top, the side and the bottom, with corners of about 20px, a thin light edge and one soft shadow. Never a grey column that is glued to the edge, with a line beside it.
- **It is glass (A7):** see-through with a strong blur, so the page, a photo or a color passes behind it. White glass on a pure white page looks like a plain card, so the page gets a very light tone. About 232px wide, and the content starts 8px after it.
- Five places or so, each with a thin grey icon and one or two words, 13 to 14px, about 30px high.
- The chosen place is a see-through pill with darker text, and no line or shadow of its own, since glass never sits on glass. Only its icon gets the accent color.
- A count stands at the end of the row in small grey numbers, only when someone has to act on it.
- The logo and the name are at the top, and small facts such as the last update are at the bottom, in grey.
- The places inside a section are tabs at the top of the page, not a second level in the menu.
- **Check:** the page is seen before the menu, and the chosen place is clear without reading. The script warns about a flat column at the edge. In Fix mode an existing menu stays, and this is a suggestion, unless the user asked for glass. Ready part: `.side-menu` in [starter.css](../assets/starter.css).

## A76. A landing page is not an app

An app is used every day, so it is quiet. A landing page has a few seconds with someone who does not know the product, so its first screen is large, clear and has a character of its own. The sizes and the empty corners of an app make it flat.

- **The headline says what the product does,** in the sizes of A43. In a redesign the old headline stays when it is clear. `See what happened right before it broke` is better than `It broke. See why`, which is shorter and says less.
- **The product is seen working on the first screen,** on a phone too: the real screen with real content, and the one moment that proves the headline is marked in it. The demo opens where that moment is in view, with no line cut in half at its top. A picture beside the headline that shows nothing of the product comes second.
- **The header** has the logo, a few links, and on a computer the main button at its end. On a phone the logo and the menu button stay in view.
- **It has the feeling of the brand:** its color, a photo or a drawing of its subject. Minimal means few things, and not pale ones (A11).
- **A large area gets a calm color:** a deep one such as dark green or navy, or a soft tint. A loud one, such as red or bright orange, stays small: the button, a mark, one band lower on the page. When the color also means something in the product, such as red for an error, it never fills the first screen.
- **The buttons stand under the text** they belong to, on its start line, or at the end line of the picture. Never somewhere between them.
- **On a phone, many equal things are a short list,** not a tower of large cards. Six products are six rows with a small picture, each about 100px high. Short names with a logo stay two or three in a row.
- **Which rules count here:** A1 to A3, A5, A6, A9 to A12, A15, A18 to A27, A30 to A32, A38, A43 to A45, A47, A56, A66, A67, A70 and this one. A49 when it has prices. The rules for menus, tabs, settings, tables and chats are for apps, so there is no need to read them for a landing page.
- **Check:** show someone only the first screen for five seconds. They can say what the product is and what to press. The script warns about a headline or section titles that are too small, and about a header without a main button.
