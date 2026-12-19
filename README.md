# Imperia Parking

A shared map of the ground-floor parking. Owners mark their lot free when they're away, and residents book a free lot for a guest.
Runs entirely on Cloudflare's free tier: Pages for the site and API, D1 for the database.

- **Red** occupied (the default) · **Green** free · **Orange** booked · pale red = owner not registered yet
- An owner registers once with their flat, mobile and a 4-digit PIN. The phone remembers it, so marking the lot free later is one tap.
- A free lot goes back to red on its own when its time runs out.

## Run locally
```
npm install
npm run db:local      # creates tables + 104 lots (O-1..O-53, C-1..C-51)
npm run dev           # http://localhost:8788
```

## Deploy (one time)
```
npx wrangler login
npx wrangler d1 create parking            # copy the database_id into wrangler.toml
npm run db:remote                          # create tables in the cloud DB
npx wrangler pages project create society-parking --production-branch main
npm run deploy                             # prints https://society-parking.pages.dev
```
Optional secrets: the committee uses ADMIN_KEY to reset a lot. PIN_SALT is set once, before anyone registers.
```
npx wrangler pages secret put ADMIN_KEY --project-name society-parking
npx wrangler pages secret put PIN_SALT  --project-name society-parking
```
Reset a lot (forgotten PIN or wrong claim):
```
curl -X POST https://society-parking.pages.dev/api/admin/reset -H 'content-type: application/json' \
  -d '{"id":"O-11","key":"<ADMIN_KEY>"}'
```

## Files
- `public/layout.js` – lot positions (edit here if the map needs tweaking)
- `public/app.js`, `app.css`, `index.html` – the page
- `functions/api/[[path]].js` – API
- `schema.sql` – table plus seed rows (flat numbers taken from the hand-marked plan)
