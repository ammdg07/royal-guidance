# Architecture rules
- Pricing plan display data lives in a shared catalog consumed by the pricing dialog; purchase actions stay unavailable without merchant links, and display metadata never grants entitlements.
- Letter generation returns structured sender fields alongside the letter sections; the preview and clipboard share a signature formatter so supplied details remain consistent.
- Required letter forms are validated server-side and sender values are assigned deterministically after generation to avoid model omissions.
- Letter dates are assigned by the shared server date formatter with explicit calendars and Riyadh timezone, keeping the saved preview and exports consistent.
- Optional recipient details and official stamp preference are validated server-side and saved in structured letter output; preview and exports share the same bottom-of-paper official space.
- Letter revision, language and witness options are validated server-side; preview and text exports share localized labels and witness formatting to preserve saved-document consistency.
- Legal grounding fetches only a fixed official source and falls back without article citations when verified text is unavailable; user letter text cannot override system instructions.
- Authenticated owners receive unpaid drafts with a client blurred preview; exports and printing remain payment-gated and unlock endpoints fail closed without verified merchant payments. Client blur and selection blocking are deterrents, not content secrecy.
- The application enforces one appearance independent of stored profile theme preferences so all accounts see the same design.
- Account settings and histories are owned by authenticated users under RLS; clients cannot grant themselves paid access.
- The application uses visualViewport height for its fixed shell so the composer remains visible when mobile keyboards open.- Protocol honorifics, tone checks and attachment validation live in a shared rules module used by both the form and the server so suggestions match generated letters.

- Letter field validation (language match, name, ID) lives in a prompt-free shared module used by the form and the server; AI instruction text stays in server-only modules that browser code never imports.

- Interface text lives in one Arabic/English translations catalog read through the language hook, and layout uses logical start/end utilities, so text and direction follow the selected language everywhere.
