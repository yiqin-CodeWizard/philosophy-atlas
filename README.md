# What are we here for?

[Explore the reader](https://philosophy.utopia-ft.com/) · [Timeline](https://philosophy.utopia-ft.com/#timeline) · [Influence map](https://philosophy.utopia-ft.com/#map)

An interactive history of philosophy and a thought experiment about purpose and human value in the age of AI. The 196 replies are imagined interpretations. Historical connections have their own sources.

![Philosophical traditions and their connections](map-preview.png)

Download [public/index.html](public/index.html) for a standalone copy. Everything except the linked references works offline.

## A first path through the collection

1. Start with [Socrates](https://philosophy.utopia-ft.com/#read/14a). Choose **Connections** by his name.
2. Choose **Plato** to read his imagined answers. **Compare** beside the Socrates and Plato connection opens both voices side by side.
3. Open Plato’s **Connections** and choose **View on map** beside the link to Aristotle. The map highlights the connection and shows the historical explanation and source.
4. Choose **Timeline** beside Aristotle to find the entry in its period. Select his name to read the reply. **Back to timeline** restores your place.

## Timeline and map

- [Timeline](https://philosophy.utopia-ft.com/#timeline) presents 125 original entries across 13 periods. The 17 companion readings bring in names from the influence map that lacked a separate timeline entry. The companions appear in reading order without assigning them dates from adjacent entries. Some rows have several names and Kant appears in three historical contexts.
- Search by name, school or place. Select a question to follow it through time. **Short route** shows 37 turning points. **Compact** collapses the arguments and citations. On a phone, use the list icon for the compact index.
- [Main branches](https://philosophy.utopia-ft.com/#map) opens with the original 56 nodes. [All 196 voices](https://philosophy.utopia-ft.com/#map/all) expands the map to 114 schools, texts and thinkers with 184 sourced connections. Select a circle to open its readers and the links within its group. Some long paths become prominent only on selection.
- Solid strands show influence, dashes mark a critique and dots indicate indirect transmission. Thin gray lines without arrows mark debates, joint work or editorial comparisons. The 15 comparisons make no claim of historical influence. A link to a whole school does not establish a personal relationship between every member and the other endpoint.
- **Trace a path** offers six guided routes. Try [Machine experience](https://philosophy.utopia-ft.com/#map/trail/5) to explore how questions about consciousness enter debates about AI welfare.
- From any search result, choose the name to read the imagined answers, **Map** to locate the voice, or **Timeline** to find the historical entry. Links to a school outside the overview expand the map automatically.
- On smaller screens, the menu opens the timeline, map and reading modes. Use the overview strip below the map to move across time. **Full map** closes the detail pane and brings back the zoom controls.

## Reading

- Click a name in the timeline or the map to read the imagined answers about purpose, human value and four ages of a life. The voices are fictional interpretations. The historical notes and source links are separate.
- **Voices**, the counter beneath a portrait and **Browse voices** open the directory in the reading view. The magnifier and the slash key open search. The left and right arrow keys turn pages. The scale along the bottom jumps through the current selection.
- A bookmark saves the voice. Open the bookshelf to find saved voices. Bookmarks and preferences use browser storage where available.
- **Compare** places two voices together. Choose either name to replace it. **Eight guided pairings** opens curated conversations.
- **Four ages** collects the messages for the age you choose. The essay explains the thought experiment. **Aa** adjusts the text size and page motion. The reader respects the system preference for reduced motion.

## Source and build

With Node.js 22 or newer, run `node build.cjs` followed by `node verify.cjs`. No package installation is needed. Open `public/index.html` in a browser. Vercel serves the `public` folder.

The three JSON files in `data/` contain the anthology, historical timeline and influence graph. The templates and scripts live in `src/`, with bundled typography in `fonts/` and illustrations and GSAP in `vendor/`.

The expanded map uses targeted OpenAlex searches through Survey MCP to identify scholarship on the additional 79 voices. The searches supplied leads for editorial review. Each connection links to its own evidence, including primary texts, reference works and specialist studies. The map is selective, and some publishers restrict access to the full text.

The empty chair in the masthead has an open book for its back. The build uses `src/mark.svg` to produce the inline mark and the light and dark browser icon.

The name index in `src/links.json` matches alternate names to a single voice. The node lists include related figures. Each edge records named participants at the two ends, plus figures mentioned along the way. Empty endpoints distinguish a school or text from a named individual. The sourced wording of each relationship governs its interpretation.

Run `node verify.cjs` to check the packaged data, name aliases and relationship endpoints against the original sources.

## Credits

- The illustrations were created with OpenAI ImageGen for this edition. Nineteen portrait illustrations and nine symbolic vignettes appear across the collection. They are artistic interpretations.
- [GSAP 3.13.0](https://gsap.com/) powers the reading transitions. Copyright GreenSock. Its [license](https://gsap.com/standard-license/) and attribution are identified in the bundled library.
- Figtree and Cormorant Garamond are provided under the SIL Open Font License. The license text is included in the HTML and in the fonts directory.
- Reader design references included [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/socrates/), [Academy of American Poets](https://poets.org/poem/xlv-ice-pools) and [Project Gutenberg](https://www.gutenberg.org/files/2680/2680-h/2680-h.htm).
