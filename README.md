# Tool Atlas

Static HTML, CSS, and JavaScript only.

## Structure

- `index.html` is the landing page and tool browser shell.
- `css/style.css` contains the full visual system.
- `js/app.js` loads categories, lazy-loads tools, and renders reusable tool summaries.
- `data/categories.json` lists categories and the file for each category.
- `data/*.json` stores tools for each category.

## Scaling

- Add more tools by extending a category JSON file.
- Add a new category by creating a new JSON file and registering it in `data/categories.json`.
- The browser only fetches the active category file, so the landing page stays light even when the catalog grows large.

## Run

Serve the folder with any static web server so the JSON files can be fetched by the browser.