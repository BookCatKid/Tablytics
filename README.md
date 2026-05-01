# Tablytics

A browser extension that shows you what sites you visit most, what tech they're built with, and how complex their pages are under the hood. Fully local, no accounts, nothing leaves your browser. Basically just a bunch of fun details about your browsing habits and the sites you love.

I've been using it for a while on one of my browsers and here is the result (if you don't feel like testing it yourself):

<img width="1236" height="698" alt="image" src="https://github.com/user-attachments/assets/1e79318a-7365-4b8d-ba52-ec0fb17a7edd" />


## Features

- **Visit tracking** see which sites you visit most and when
- **Site insights** detect frameworks (React, Vue, Angular, Svelte), CSS libraries (Tailwind, Bootstrap), and CMS platforms (WordPress, Shopify, Webflow)
- **DOM analysis** scans page structure to show which HTML tags are used most, how deeply nested the DOM is, and gives each site a complexity score based on node count, script count, and depth
- **Image format breakdown** see what image formats sites are using
- **Privacy controls** ignore specific domains and auto exclude sensitive sites like banking and auth pages
- **Export/import** back up and restore your data as JSON

## Permissions

| Permission | Reason |
|---|---|
| `tabs` | Read active tab URL and title |
| `storage` | Persist analytics data locally |
| `webNavigation` | Detect page loads |
| `scripting` | Inject content scripts |

All data stays in `chrome.storage.local`, nothing is sent anywhere.
