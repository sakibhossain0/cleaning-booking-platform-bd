# Cleaning Services Booking Platform (Bangladesh)

A booking platform for a home and office cleaning company in Dhaka, built with the MERN stack (MongoDB, Express, React, Node.js). CSE391 course project.

- **Languages:** English (default) and Bangla (বাংলা)
- **Payments:** card through Stripe (sandbox / test mode), bKash, Nagad, and cash after the job
- **Services:** home, deep, kitchen, bathroom, sofa and carpet, water tank, office, move-in / move-out, post-construction, part-time maid

## Status

| Part | State |
| --- | --- |
| Database schema (12 MongoDB collections) | Done |
| Mongoose models (`server/models`) | Done, 40 checks pass on MongoDB 8.2 |
| Wireframes (30 screens) | Done |
| User management: register, log in, log out, my account, customer and admin roles | Done |
| Services list with a photo on every service and a category filter; admin adds services, changes prices and pictures, hides or shows them | Done |
| Contact form with the office details and a Google map; admin reads messages, changes their status, deletes them | Done |
| Booking page: area, service, size of the job, date and time, extras, preferences, address, promo code and payment, with a live price worked out by the server | Done |
| Payments: card through Stripe Checkout (test mode); bKash, Nagad or cash after the job, marked paid by the admin | Done |
| My bookings: pay by card, cancel up to 12 hours before, review a completed cleaning | Done |
| English / Bangla switch on every customer page, with Bangla digits for prices and dates | Done |
| Admin panel: dashboard, bookings (status, assign cleaners, mark paid), services, cleaners, customers (block or unblock), areas, promo codes, reviews, messages, settings | Done |
| SMS, live bKash and Nagad checkout, Google reviews, a page for each service, schedule view and reports | Next |

## Repository layout

| Path | Contents |
| --- | --- |
| [`server/`](server) | Express API: `server.js`, `routes/`, `controllers/`, `middleware/`, `models/`, `seed.js` |
| [`client/`](client) | React website (Vite): `src/App.jsx`, `src/pages/`, `src/components/`, `src/api.js` (requests to the API), `src/text.js` (every word in English and Bangla), `src/format.js` (Taka and dates) |
| [`client/public/images/services/`](client/public/images/services) | The 10 service photos, named after each service's slug |
| [`docs/doc/feature-list.txt`](docs/doc/feature-list.txt) | Full feature list, mapped to the project brief |
| [`docs/database-schema.md`](docs/database-schema.md) | Schema reference with a Mermaid ER diagram (renders on GitHub) |
| [`docs/schema.html`](docs/schema.html) | The same schema as a styled page (open it in a browser) |
| [`docs/images/schema/00-er-diagram.png`](docs/images/schema/00-er-diagram.png) | ER diagram |
| [`docs/images/wireframes/`](docs/images/wireframes) | All 30 wireframe screens as PNG |
| [`docs/wireframes/project/`](docs/wireframes/project) | Wireframe source files |
| [`server/models/`](server/models) | Mongoose models (ES modules) |
| [`start-servers.bat`](start-servers.bat) | Windows: starts the API and the website in two cmd windows |

## Wireframes

| Home | Review and pay | Admin dashboard |
| --- | --- | --- |
| ![Home](docs/images/wireframes/01-site-home.png) | ![Review and pay](docs/images/wireframes/14-booking-8-review-pay.png) | ![Admin dashboard](docs/images/wireframes/18-admin-dashboard.png) |

Screens: public site (5), booking flow (8 steps, a Bangla mobile step and the confirmation), customer account (2) and admin panel (13).

## Main design decisions

- **Money:** whole Taka integers everywhere; Stripe receives poisha (Tk × 100). Prices include 15% VAT.
- **Two languages:** every translatable field in the database stores `{ en, bn }`; English is required and Bangla falls back to it. The website's own words are in `client/src/text.js`, and the switch in the top bar remembers the choice in the browser. The admin pages are in English.
- **Accounts:** the mobile number (`+8801XXXXXXXXX`) is the login; email is optional. Passwords are stored as bcrypt hashes and the API uses JWT tokens. Login with a 6-digit SMS code is planned (the model already has the fields).
- **Prices are worked out on the server:** the booking page sends only the customer's choices (service, area, cleaners, hours, extras, promo code). `calculatePrice()` in `server/controllers/bookingController.js` works out the price for the live summary and again when the booking is saved, so nobody can change what they pay.
- **Service areas:** the customer picks a Dhaka area from a list, and each area has a travel fee. The schema also keeps GeoJSON polygons for a map pin later.
- **Times:** start times from 8 AM to 5 PM, Dhaka time; at least 12 hours and at most 30 days ahead; no starts on Fridays 12:30–2:30 PM (Jumu'ah). A booking is accepted only if enough active cleaners are free, counting a 60-minute travel gap between jobs. The admin then assigns cleaners who match the customer's gender preference and have no other job at that time.
- **Payments:** card payments use Stripe Checkout in test mode. When Stripe sends the customer back, the server asks Stripe whether the payment went through and records it once. bKash, Nagad and cash are paid after the job, and the admin marks the booking paid.
- **Promo codes:** a percentage or an amount of Taka off, with an optional minimum order and last day; one code per booking.
- **Reviews:** only for a completed booking, one per booking. A review appears on the home page after the admin approves it.
- **Pictures:** the database stores only a link to each service photo (`images.thumbnail`), not the image itself. The files are in `client/public/images/services/`, and the admin can also use the address of any picture online.

## Tech stack

- MongoDB 8 on MongoDB Atlas (or a local MongoDB), with Mongoose 9
- Express 5 and Node.js 20+
- React 19 with Vite and React Router
- Stripe Checkout (test mode) for card payments, Google Maps on the Contact page
- Planned: bKash and Nagad gateways, an SMS gateway, a map pin on the booking page

## Getting started

You need Node.js 20 or newer and a MongoDB database. In Windows cmd, add `/d` when the folder is on another drive, for example `cd /d E:\path\to\project\server`.

**1. Database**

Use one of these two, and put its address in `MONGO_URI` in `server/.env` (the file is made from `server/.env.example` in step 2).

*MongoDB Atlas (cloud, free)*

1. At [cloud.mongodb.com](https://cloud.mongodb.com), create a free **M0** cluster (this project uses AWS, Mumbai).
2. **Database & Network Access → Database Users:** add a database user with a password.
3. **Database & Network Access → IP Access List:** add your IP address, or `0.0.0.0/0` to allow any network.
4. **Clusters → Connect → Drivers:** copy the connection string. Put the password in it (without the `< >`) and add the database name `cleaning_services` after `.net/`:

   ```
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-address>.mongodb.net/cleaning_services?appName=Cluster0
   ```

*MongoDB on your computer*

Install MongoDB Community Server (keep "Install MongoD as a Service" ticked), then use `127.0.0.1` rather than `localhost`:

```
MONGO_URI=mongodb://127.0.0.1:27017/cleaning_services
```

The collections are created by themselves. `npm run seed` in step 2 fills them with the starting data. You can run it again at any time to start fresh: it deletes bookings, payments and reviews and puts back the services, extras, areas, cleaners, promo codes, settings and messages. Customer accounts are kept.

**2. API** (first terminal)

```bash
cd server
npm install
cp .env.example .env    # Windows: copy .env.example .env  (then set MONGO_URI and JWT_SECRET)
npm run seed            # admin account, 10 services with photos, 8 extras, 10 Dhaka areas, 6 cleaners, 2 promo codes, 2 sample messages
npm run dev             # http://localhost:5000
```

**3. Website** (second terminal)

```bash
cd client
npm install
npm run dev             # http://localhost:5173
```

The admin login is at the top of `server/seed.js`. Customers create their own account on the Register page.

**Start both with one click (Windows)**

Once `server/.env` exists, double-click `start-servers.bat` in the project folder, or type `start-servers.bat` in cmd. It installs the packages if they are missing, opens the API and the website in two cmd windows, and then opens http://localhost:5173. Close a window, or press Ctrl + C in it, to stop that server.

**4. Card payments** (optional)

Card payments use Stripe in test mode, so no real money moves. Sign in at [dashboard.stripe.com](https://dashboard.stripe.com), switch on **Test mode**, copy the secret key that starts with `sk_test_` from **Developers → API keys**, put it in `server/.env` as `STRIPE_SECRET_KEY`, and restart the API. Pay with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. Without a key, the booking page asks the customer to choose bKash, Nagad or cash instead.

### API endpoints

| Method and URL | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/register` | everyone | create a customer account |
| `POST /api/auth/login` | everyone | log in with mobile number and password |
| `GET /api/auth/me` | logged in | my profile |
| `GET /api/services?category=` | everyone | visible services |
| `GET /api/services/addons` | everyone | extras for the booking page |
| `GET /api/services/all` | admin | all services, hidden ones too |
| `POST /api/services` | admin | add a service, with an optional picture link (`image`) |
| `PUT /api/services/:id` | admin | change the price (`price`), the picture (`image`), or show / hide (`isActive`) |
| `POST /api/contact` | everyone | send a contact message |
| `GET /api/contact?status=` | admin | read messages |
| `PUT /api/contact/:id` | admin | change a message's status |
| `DELETE /api/contact/:id` | admin | delete a message |
| `POST /api/bookings/quote` | everyone | the price for the customer's choices (live summary) |
| `POST /api/bookings` | logged in | book a cleaning |
| `GET /api/bookings/my` | logged in | my bookings, and which ones I have reviewed |
| `PUT /api/bookings/:id/cancel` | logged in | cancel, up to 12 hours before the start |
| `GET /api/bookings?status=` | admin | all bookings, soonest first |
| `PUT /api/bookings/:id` | admin | change the status (`status`), assign cleaners (`cleaners`) or mark paid (`paid`) |
| `POST /api/payments/checkout/:bookingId` | logged in | open Stripe's payment page for a card booking |
| `POST /api/payments/confirm` | logged in | back from Stripe: check the payment and record it (`sessionId`) |
| `GET /api/reviews` | everyone | the 6 newest approved reviews |
| `POST /api/reviews` | logged in | review a completed cleaning |
| `GET /api/reviews/all` | admin | every review |
| `PUT /api/reviews/:id` | admin | approve or reject a review |
| `GET /api/areas` | everyone | the Dhaka areas we serve |
| `GET /api/areas/all` | admin | all areas, hidden ones too |
| `POST /api/areas` | admin | add an area with its travel fee |
| `PUT /api/areas/:id` | admin | change the travel fee (`travelFee`) or show / hide (`isActive`) |
| `GET /api/promotions/active` | everyone | offers shown on the home page |
| `GET /api/promotions` | admin | every promo code |
| `POST /api/promotions` | admin | add a promo code |
| `PUT /api/promotions/:id` | admin | switch a promo code on or off |
| `GET /api/cleaners` | admin | the cleaning team |
| `POST /api/cleaners` | admin | add a cleaner |
| `PUT /api/cleaners/:id` | admin | active, on leave or inactive |
| `GET /api/users` | admin | customers with their bookings and money spent |
| `PUT /api/users/:id` | admin | block or unblock a customer |
| `GET /api/settings` | everyone | hotline, WhatsApp number, email, address |
| `PUT /api/settings` | admin | change the business details |
| `GET /api/dashboard` | admin | the numbers on the admin dashboard |

## Service photos

The 10 service photos in `client/public/images/services/` come from [Unsplash](https://unsplash.com) and are free to use under the [Unsplash License](https://unsplash.com/license). Thanks to the photographers:

| Service | Photographer |
| --- | --- |
| [Home cleaning](https://unsplash.com/photos/2NcTLdFHpH8) | [@silverkblack](https://unsplash.com/@silverkblack) |
| [Deep cleaning](https://unsplash.com/photos/-dc38HdQR1M) | [@purocleanoffortworth](https://unsplash.com/@purocleanoffortworth) |
| [Kitchen cleaning](https://unsplash.com/photos/duaRPSJzGXU) | [@lloyd_williams](https://unsplash.com/@lloyd_williams) |
| [Bathroom cleaning](https://unsplash.com/photos/LB3y1u7h61c) | [@aurumkassel](https://unsplash.com/@aurumkassel) |
| [Sofa and carpet shampoo](https://unsplash.com/photos/5TXz228u4eo) | [@giorgiotrovato](https://unsplash.com/@giorgiotrovato) |
| [Water tank cleaning](https://unsplash.com/photos/gRRFvq0ewaI) | [@divaris](https://unsplash.com/@divaris) |
| [Office cleaning](https://unsplash.com/photos/CVcIMnH_7so) | [@webseoweb](https://unsplash.com/@webseoweb) |
| [Move-in / move-out](https://unsplash.com/photos/wS40ELZROLE) | [@silverkblack](https://unsplash.com/@silverkblack) |
| [Post-construction](https://unsplash.com/photos/kLZs4yoR0uU) | [@thegraphicspace](https://unsplash.com/@thegraphicspace) |
| [Part-time maid](https://unsplash.com/photos/FhsFUo-Wfc0) | [@josuemichelphotography](https://unsplash.com/@josuemichelphotography) |
