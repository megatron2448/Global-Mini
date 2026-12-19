# Foodtrac — v2

React + Vite frontend prototype for guest and food truck owner workflows.

## Local development
```sh
npm ci
npm run dev
```

## Validation
```sh
npm run typecheck
npm run build
npm run preview
```

## Demo and production limitations

- The frontend expects a server endpoint at `POST /actions` implementing records.list/create/replace/delete. No backend or database is included in this export.
- Without that endpoint, menu browsing works but saving the cart, orders and settings does not.
- `src/maps-stub.ts` is a visual placeholder and does not load an interactive map.
- Guest/owner switching and order-status simulation are demo controls. Implement server-side authentication, authorization, data isolation and order validation before any real orders or customer data.
- Payment methods and currency are prototype settings; no payment processor is connected.
