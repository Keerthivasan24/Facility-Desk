# Facility Service Desk

An Angular 22 prototype using the traditional NgModule architecture. `AppModule`
bootstraps the application, while the authentication, user, and admin features
are loaded through separate lazy-loaded feature modules.

## Run and build

```bash
npm start
npm run build
npm test -- --watch=false
```

## Demo sign-in

- Admin: `admin@facility.com` / `admin123`
- User: `user@facility.com` / `user123`

Authentication is frontend-only and stored in LocalStorage for this prototype.
The route guard sends unauthenticated visitors to `/login`, and limits each
authenticated role to its own portal (`/admin` or `/user`).

## Core data

Tickets, technicians, assignments, and mock notifications are stored as JSON
collections through the CoreModule's `StorageService`. Technician demo records
are seeded once when the technician collection is absent; tickets are not seeded.
Notification records begin as `PENDING` and do not send SMS or WhatsApp messages.
