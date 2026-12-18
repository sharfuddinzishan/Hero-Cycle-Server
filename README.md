# Hero Cycle Server

Server side of Hero Cycle bicycle selling site.
Made with Node, Express and MongoDB. Firebase Admin is used for login token check.
Stripe is used for card payment.

Client side is in the Hero-Cycle-Client repo.

## Run in local

```
npm install
npm start
```

Before run, copy `.env.example` to `.env` and put your own values.
Then open `http://localhost:4000/api/` - it will show `Welcome Hero Cycle App`.

For sample cycle and review in new database:

```
npm run seed
```

## Env

- `MONGODB_URI` - MongoDB Atlas connection link. Database name is `herocycle`.
- `FIREBASE_SERVICE_ACCOUNT` - Firebase service account full JSON in one line.
  Without this, login protected work will not work.
- `STRIPE_SECRET_KEY` - Stripe test secret key. Without this, card payment will not work.
- `PORT` - only for local run. Default 4000.

## Deploy in Netlify

1. Add this repo in Netlify. Function and redirect setting are in `netlify.toml`.
2. Add the env variables above in Netlify site settings.
3. Deploy. API link will be like `https://your-server-site.netlify.app/api/cycles`.
4. Put that server link + `/api` in client site `VITE_API_URL`.
