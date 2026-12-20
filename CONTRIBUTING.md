# Contributing to Open Study Spaces

Thank you for helping make free study spaces easier for students to discover!

## Option 1: Suggest a Space via GitHub Issue (No Coding Required)

Open a new issue using the **Suggest a Free Study Space** template and fill in the venue details. Maintainers will verify and add it to `data/spaces.json`.

## Option 2: Add a Space via Pull Request

1. Fork this repository and clone your fork.
2. Open `data/spaces.json` and append a new JSON object following this schema:

```json
{
  "id": "unique-kebab-case-id",
  "name": "Venue Name",
  "city": "Istanbul",
  "district": "District Name",
  "type": "Public Library",
  "address": "Full street address",
  "lat": 41.0369,
  "lng": 28.9850,
  "hours": "09:00 - 21:00 (Daily)",
  "open24h": false,
  "wifi": true,
  "outlets": true,
  "quietZone": true,
  "freeEntry": true,
  "capacity": "Medium (100+ seats)",
  "notes": "Helpful tips for students (transit access, reservation/ID rules, etc.)."
}
```

3. Run the automated validation and unit tests locally:

```bash
npm test
```

4. Commit your changes and open a Pull Request.

## Guidelines

- Only submit locations that are **genuinely free to enter and study** (no mandatory purchases).
- Double-check latitude/longitude coordinates so the map marker lands in the right place.
