# Tablytics

A browser extension that shows you what sites you visit most, what tech they're built with, and how complex their pages are under the hood. Fully local, no accounts, nothing leaves your browser. Basically just a bunch of fun details about your browsing habits and the sites you love.

## Features

- **Visit tracking** — see which sites you visit most and when
- **Site insights** — detect frameworks (React, Vue, Angular, Svelte), CSS libraries (Tailwind, Bootstrap), and CMS platforms (WordPress, Shopify, Webflow)
- **DOM analysis** — scans page structure to show which HTML tags are used most, how deeply nested the DOM is, and gives each site a complexity score based on node count, script count, and depth
- **Image format breakdown** — see what image formats sites are using
- **Privacy controls** — ignore specific domains, auto-exclude sensitive sites (banking, auth pages), and set data retention periods
- **Export/import** — back up and restore your data as JSON

## Permissions

| Permission | Reason |
|---|---|
| `tabs` | Read active tab URL and title |
| `storage` | Persist analytics data locally |
| `webNavigation` | Detect page loads |
| `scripting` | Inject content scripts |

All data stays in `chrome.storage.local`, nothing is sent anywhere.
