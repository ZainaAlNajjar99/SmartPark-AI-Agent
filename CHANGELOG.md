# SmartPark AI 2.0

- Replaced the single landing page with a multi-page Arabic RTL application.
- Added 8 sample destinations across malls, airport, university and hospital categories.
- Added a wide interactive parking map with floor tabs, zones and 72 selectable sample spaces per floor.
- Added a local demo booking flow backed by browser localStorage.
- Added a dedicated AI assistant page and a backend API contract in `src/api.js`.
- Added an analytics view, profile and settings pages.
- Added real photographic Pexels image references and an asset/license register in `ASSETS.md`.

All occupancy, pricing, booking and analytics values are demo data until connected to a real backend and parking sensors.


## v4 – Gemini Free Tier
- Switched backend model provider from OpenAI to Gemini Developer API.
- Kept the existing six SmartPark function tools and two-step booking/cancellation approvals.
- Updated health endpoint and environment variables for Gemini.
