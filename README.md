# Foodtrac — v3

Isolated full-stack MVP of the Foodtrac guest and food-truck owner interface. React + Vite, Node.js HTTP API, persistent SQLite. The original import is on main and the earlier frontend-only prototype is on v2.

## Quick start (Node.js 22.13+)
```sh
npm ci
cp .env.example .env
```
Edit .env locally: set FOODTRAC_OWNER_PASSWORD to a unique password of at least 12 characters, and set FOODTRAC_OWNER_USERNAME. Never commit .env or the database. Without a password, the owner login is disabled.

```sh
npm run build
npm start
```
Open http://127.0.0.1:8787. Select the owner tab and enter the configured credentials. For development run npm run server and npm run dev in separate terminals; use the Vite URL. Default data lives in data/foodtrac.sqlite, which is ignored by Git. Back up the database using SQLite's backup mechanism or while the server is stopped.

## Automated checks
```sh
npm run typecheck
npm run build
npm test
```
Tests use real HTTP requests and temporary SQLite databases and synthetic orders, not real customer information.

## Current features
- Browser-scoped guest sessions; server-side owner login and authorization; separate guest data.
- Persistent cart, orders, menu settings, chat, notifications, reviews and preferences.
- Server-calculated totals, transactional checkout, duplicate-order protection and owner-controlled status transitions.
- Owner menu edits, truck open/closed setting and review replies.

## Scope and deployment limitations
- This is a local/testing MVP for one truck and one configured owner, not a public production service. GitHub stores the source only; GitHub Pages cannot run the Node.js server.
- No payment processor: card or cash at pickup; the order is unpaid at checkout. Currency and example dishes are inherited prototype data (RUB).
- Map remains a placeholder with demonstration truck locations. Invitations/loyalty, GPS and customer accounts are not a complete platform.
- Guest history belongs to the browser cookie, not a cross-device account. Notifications and chat are in-app polling, not push.
- Before collecting real customer information, configure HTTPS, secure cookies and FOODTRAC_ORIGIN, persistent storage/backups, retention/privacy rules, production-grade authentication and abuse controls, and carry out a security review. No live customer data or real credentials are included.
