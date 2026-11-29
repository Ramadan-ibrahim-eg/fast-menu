# fast-menu

QR-code menus for cafes and restaurants in Egypt. The customer scans a QR code and sees an always-updated menu in the browser; the merchant edits items and prices in seconds from a Telegram bot or a Telegram Mini App. Open source, built on Cloudflare Workers + D1, free tier only.

- `src`: the `www` worker source — landing page, public menu pages (`/m/<slug>`), Telegram bot webhook, Telegram Mini App (`/app` + `/api/miniapp`), and an image proxy for Telegram-hosted photos.

Only the source files are published here. Deploy configuration, database schema and secrets are not included.

Features: Arabic RTL interface, per-menu theme color, item photos stored as Telegram file_ids, floating WhatsApp button and social links per menu, printable QR codes, SEO (sitemap, JSON-LD), and merchant plan levels.

## License

MIT. See [LICENSE](LICENSE).
