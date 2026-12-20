# Open Study Spaces

An open-source, community-driven web application and interactive map that helps students find **free, accessible study spaces**—such as public libraries, municipal study halls, and cultural centers—without needing to pay for commercial cafes or coworking spaces.

## Why This Exists

Finding a quiet place to study with reliable Wi-Fi, power outlets, and accurate opening hours can be surprisingly difficult for university and high school students. Commercial cafes are expensive, and information about free municipal libraries is often scattered or outdated.

**Open Study Spaces** solves this with a lightweight, zero-build, open-data directory that any student community can fork, contribute to, or adapt for their own city.

## Features

- **Interactive Map & Directory:** Powered by Leaflet and OpenStreetMap/CARTO tiles.
- **Smart Filters:** Filter by district, Free Wi-Fi, Power Outlets, Quiet Zone, 24/7 access, and saved favorites.
- **Near Me Sorting:** Optional browser geolocation sorts study spaces by distance using the Haversine formula.
- **Dark & Light Mode:** Automatically respects system preferences with manual toggle support.
- **Zero-Build Architecture:** Pure HTML, CSS, and ES Modules—deploys directly to GitHub Pages.
- **Automated Data Validation:** Built-in Node.js tests (`npm test`) and GitHub Actions CI validate every community PR against the `data/spaces.json` schema.

## Quick Start

Because the app loads `data/spaces.json` via `fetch()`, run a local static server from the project root:

```bash
# Using Python
python3 -m http.server 8000

# Or using Node.js
npx serve .
```

Then open `http://localhost:8000` in your browser.

### Run Tests

Requires Node.js 18+ (no `npm install` needed):

```bash
npm test
```

## Deploy to GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings -> Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and save.
4. Your live map will be published in under a minute.

## Project Structure

```text
open-study-spaces/
├── .github/
│   ├── ISSUE_TEMPLATE/add-study-space.yml
│   └── workflows/ci.yml
├── css/
│   └── styles.css
├── data/
│   └── spaces.json
├── js/
│   ├── app.js
│   └── utils.js
├── tests/
│   └── utils.test.mjs
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── index.html
└── package.json
```

## Roadmap

- [ ] Multi-city selector and community datasets beyond Istanbul
- [ ] Crowding level indicators & transit proximity badges
- [ ] Turkish / English localization toggle (i18n)
- [ ] Offline PWA caching for mobile students

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) to add a new free study space or improve the codebase.

## License

Released under the [MIT License](./LICENSE).
