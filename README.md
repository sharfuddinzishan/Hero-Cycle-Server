# Hero Cycle Server

Server side of Hero Cycle bicycle selling website.
Made with Node, Express and MongoDB. Firebase Admin is used for login token check.
Stripe is used for card payment.

## Live Link

- Server API: https://hero-cycle-server.netlify.app/api/cycles
- Website: https://hero-cycle.netlify.app

## Client Repo

Frontend code is in this repo: https://github.com/sharfuddinzishan/Hero-Cycle-Client

## Technology

- Node.js
- Express 5
- MongoDB Atlas
- Firebase Admin (login token verify)
- Stripe (card payment)
- Netlify Functions (deploy)

## API

Public:

- `GET /api/cycles` - all cycles
- `GET /api/cycles/:cycleID` - single cycle
- `GET /api/reviews` - all reviews
- `GET /api/user/admin?email=` - check user is admin or not

Login needed (Firebase token in `authorization: Bearer <token>` header):

- `POST /api/users` - save user after login/register
- `POST /api/order` - place order
- `GET /api/user/orders?email=` - own orders. Admin can see all orders without email
- `GET /api/orders/:orderID` - single order (own order or admin)
- `PUT /api/order/:orderID` - update order status
- `DELETE /api/order/:orderID` - delete order
- `POST /api/reviews` - add review
- `DELETE /api/reviews/:reviewID` - delete review

Admin only:

- `POST /api/cycle` - add cycle
- `PUT /api/cycle` - update cycle
- `DELETE /api/cycles/:cycleID` - delete cycle
- `PUT /api/user/admin` - make user admin

Payment:

- `POST /api/create-payment-intent` - Stripe payment
- `PUT /api/payment/order` - save payment info in order

## Run in Local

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
   Client repo: https://github.com/sharfuddinzishan/Hero-Cycle-Client
