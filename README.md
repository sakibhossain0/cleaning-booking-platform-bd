# CleanDhaka

CleanDhaka is a booking website for a home and office cleaning company in Dhaka, Bangladesh. Customers choose a service, see the full price and book a cleaning, in English or Bangla. The company runs everything from an admin panel.

This is a CSE391 course project, built with the MERN stack: MongoDB, Express, React and Node.js.

![The home page of CleanDhaka, with a box to choose a service and an area](docs/images/website/home.png)

[Features](#features) · [Screenshots](#screenshots) · [How it works](#how-it-works) · [Getting started](#getting-started) · [API](#api) · [Database](#database) · [Project folders](#project-folders) · [Next steps](#next-steps) · [Photo credits](#photo-credits)

## Features

**For customers**

- 10 cleaning services with photos, prices in Taka and a filter by category
- Booking on one page, in eight short steps. The price changes after every choice and includes 15% VAT.
- Female or male cleaners on request, extras such as window grills or ceiling fans, and promo codes
- Payment by card (Stripe in test mode), or with bKash, Nagad or cash after the job
- My bookings: pay by card, cancel up to 12 hours before the start, and review a completed cleaning
- English and Bangla (বাংলা) on every customer page, with Bangla digits in prices and dates
- Pages that fit a phone, a tablet and a laptop

**For the admin**

- Dashboard: bookings today, money received this month, jobs without cleaners, new messages, reviews to check and the next jobs
- Bookings: change the status, assign cleaners, mark as paid
- Services, areas and promo codes: add new ones, change prices, pictures and travel fees, hide them or switch them off
- Cleaners and customers: add cleaners and mark them on leave, search customers, block or unblock them
- Reviews and messages: approve or reject reviews, read the contact messages and change their status
- Settings: the hotline, WhatsApp number, email and address on the website

## Screenshots

The names and bookings in these pictures are sample data.

| Services | Booking page with the live price |
| --- | --- |
| ![Services page with photos, prices and a category filter](docs/images/website/services.jpg) | ![Booking page with the steps and the price box](docs/images/website/booking.png) |
| **My bookings** | **The home page in Bangla** |
| ![My bookings, with a cancel button and a review form](docs/images/website/my-bookings.png) | ![The home page in Bangla](docs/images/website/home-bangla.png) |
| **Admin: dashboard** | **Admin: bookings** |
| ![Admin dashboard with numbers, payment methods and the next jobs](docs/images/website/admin-dashboard.png) | ![Admin bookings page with the status and the cleaners of each booking](docs/images/website/admin-bookings.png) |

On a phone, the parts of a page are below each other:

![The home page, the services and the booking page on a phone](docs/images/website/phones.jpg)

## How it works

```mermaid
flowchart LR
    site["React website<br/>port 5173"] <-->|JSON| api["Express API<br/>port 5000"]
    api <-->|Mongoose| db[("MongoDB<br/>12 collections")]
    api <-->|card payments| stripe["Stripe Checkout<br/>test mode"]
```

The website never talks to the database itself. It sends requests to the API, and the API checks them before it reads or saves anything.

**A booking from start to finish**

1. **Price.** After every choice, the website sends the choices to the API, and the API answers with the price.
2. **Booking.** *Confirm booking* sends the choices again, but never a price. The API works out the price again, checks the date, the time and the free cleaners, and saves the booking.
3. **Card payment.** The customer pays on Stripe's own page. When they come back, the API asks Stripe whether the payment went through and records it once.
4. **The job.** The admin assigns cleaners and changes the status: confirmed, in progress, completed. bKash, Nagad and cash are marked as paid after the job.
5. **Review.** The customer can write one review for each completed cleaning. The home page shows it after the admin approves it.

**Rules and decisions**

- **Price:** prices are in whole Taka and include 15% VAT. `calculatePrice()` in [`bookingController.js`](server/controllers/bookingController.js) works out the price in step 1 and again in step 2, so nobody can change what they pay. Stripe gets the amount in poisha (Taka × 100).
- **Time:** start times are from 8 AM to 5 PM (Dhaka time), at least 12 hours and at most 30 days ahead. There are no start times on Fridays from 12:30 to 2:30 PM (Jumu'ah prayer).
- **Cleaners:** a time can be booked only when enough cleaners are free, with 60 minutes between two jobs for the trip. The admin can assign only cleaners who match the customer's wish and have no other job at that time.
- **Old bookings stay the same:** every booking keeps its own copy of the service name, the address and the price.
- **Promo codes:** a percentage or an amount of Taka off, with an optional minimum order and last day. One code per booking.
- **Accounts:** customers log in with their mobile number; email is optional. Passwords are saved as bcrypt hashes, and a login token (JWT) is valid for 7 days.
- **Two languages:** every word of the customer pages is in [`client/src/text.js`](client/src/text.js), once in English and once in Bangla. Names in the database are saved as `{ en, bn }`. The admin pages are in English.
- **Pictures:** the database saves only the link of a photo, not the photo itself.
- **Screen sizes:** two media queries at the end of [`client/src/index.css`](client/src/index.css), at 960 px and 800 px, fit the pages to tablets and phones.

**Made with**

| Part | Tools |
| --- | --- |
| Website | React 19, React Router 7, Vite 8, plain CSS |
| API | Node.js, Express 5, JSON Web Tokens, bcrypt |
| Database | MongoDB 8 on MongoDB Atlas (or on your computer), Mongoose 9 |
| Payments | Stripe Checkout in test mode |
| Map | Google Maps on the Contact page |

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer and a MongoDB database.

### 1. Download the project

```
git clone https://github.com/sakibhossain0/cleaning-booking-platform-bd.git
cd cleaning-booking-platform-bd
```

### 2. Prepare a database

Use one of these two.

**MongoDB Atlas (free, in the cloud)**

1. At [cloud.mongodb.com](https://cloud.mongodb.com), create a free **M0** cluster (this project uses AWS, Mumbai).
2. **Database & Network Access → Database Users:** add a database user with a password.
3. **Database & Network Access → IP Access List:** add your IP address, or `0.0.0.0/0` to allow any network.
4. **Clusters → Connect → Drivers:** copy the connection string for the next step.

**MongoDB on your computer**

Install MongoDB Community Server and keep "Install MongoD as a Service" ticked.

### 3. Create the settings file

In the `server` folder, make a copy of `.env.example` with the name `.env`. In Windows cmd:

```
cd server
copy .env.example .env
```

Then open `.env` and fill it in:

| Name | What to write |
| --- | --- |
| `MONGO_URI` | the address of your database, see below |
| `JWT_SECRET` | a long random text; the API signs the login tokens with it |
| `STRIPE_SECRET_KEY` | only for card payments, see step 6 |
| `PORT`, `CLIENT_URL` | already filled in: the API runs on port 5000 and the website on http://localhost:5173 |

For Atlas, put your password in the connection string (without the `< >`) and the database name `cleaning_services` after `.net/`:

```
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-address>.mongodb.net/cleaning_services?appName=Cluster0
```

For MongoDB on your computer, use `127.0.0.1` rather than `localhost`:

```
MONGO_URI=mongodb://127.0.0.1:27017/cleaning_services
```

`.env` stays on your computer: `.gitignore` keeps it out of GitHub.

### 4. Start it

First terminal, in the `server` folder, for the API:

```
npm install
npm run seed
npm run dev
```

Second terminal, in the `client` folder, for the website:

```
npm install
npm run dev
```

Now open http://localhost:5173. To go to a folder on another drive in Windows cmd, add `/d`, for example `cd /d E:\path\to\project\client`.

> [!WARNING]
> `npm run seed` is needed only once. It fills the database with the admin account, 10 services, 8 extras, 10 Dhaka areas, 6 cleaners, 2 promo codes and 2 sample messages. If you run it again, it starts fresh: all bookings, payments and reviews are deleted. Customer accounts are kept.

**Windows, with one double-click:** when `server/.env` is ready, open [`start-servers.bat`](start-servers.bat). It installs the packages if they are missing, starts the API and the website in two cmd windows, and opens the website. On a new database, also run `npm run seed` once in the `server` folder. Close a window, or press Ctrl + C in it, to stop that server.

### 5. Log in

- **Customer:** create an account on the Register page with a Bangladeshi mobile number.
- **Admin:** the mobile number and the password are at the top of [`server/seed.js`](server/seed.js). Before you put the website online, change this password and run the seed again.

### 6. Card payments (optional)

Stripe runs in test mode, so no real money moves.

1. Sign in at [dashboard.stripe.com](https://dashboard.stripe.com) and switch on **Test mode**.
2. Copy the secret key that starts with `sk_test_` from **Developers → API keys**.
3. Put it in `server/.env` as `STRIPE_SECRET_KEY` and restart the API.
4. Pay with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC.

Without a key, customers choose bKash, Nagad or cash.

### If something does not work

| What you see | What to do |
| --- | --- |
| `bad auth : authentication failed` | The password in `MONGO_URI` is wrong, or the `< >` signs are still there. |
| `Could not connect to any servers in your MongoDB Atlas cluster` | Add your IP address to the IP Access List in Atlas. |
| `connect ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running on your computer. Start the MongoDB service. |
| `EADDRINUSE` with port 5000 | The API is already running in another window. Close that window. |
| "Cannot reach the server" on the website | The API is not running, or it is still connecting to the database. |
| No services and no areas on the website | The database is empty. Run `npm run seed` in the `server` folder. |

## API

Requests and answers are JSON. After login, the website sends the token with every request as `Authorization: Bearer <token>`. If something is wrong, the answer is `{ "message": "..." }` with a status code such as 400, 401, 403 or 404.

<details>
<summary><b>All 40 endpoints</b></summary>

**Accounts and customers**

| Method and URL | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/register` | everyone | create a customer account |
| `POST /api/auth/login` | everyone | log in with mobile number and password |
| `GET /api/auth/me` | logged in | my profile |
| `GET /api/users` | admin | customers with their bookings and money spent |
| `PUT /api/users/:id` | admin | block or unblock a customer |

**Bookings and payments**

| Method and URL | Access | Purpose |
| --- | --- | --- |
| `POST /api/bookings/quote` | everyone | the price for the customer's choices |
| `POST /api/bookings` | logged in | book a cleaning |
| `GET /api/bookings/my` | logged in | my bookings, and which ones I have reviewed |
| `PUT /api/bookings/:id/cancel` | logged in | cancel, up to 12 hours before the start |
| `GET /api/bookings?status=` | admin | all bookings, soonest first |
| `PUT /api/bookings/:id` | admin | change the status (`status`), assign cleaners (`cleaners`) or mark as paid (`paid`) |
| `POST /api/payments/checkout/:bookingId` | logged in | open Stripe's payment page for a card booking |
| `POST /api/payments/confirm` | logged in | back from Stripe: check the payment and record it (`sessionId`) |

**Services, areas and promo codes**

| Method and URL | Access | Purpose |
| --- | --- | --- |
| `GET /api/services?category=` | everyone | visible services |
| `GET /api/services/addons` | everyone | extras for the booking page |
| `GET /api/services/all` | admin | all services, hidden ones too |
| `POST /api/services` | admin | add a service, with an optional picture link (`image`) |
| `PUT /api/services/:id` | admin | change the price (`price`) or the picture (`image`), show or hide (`isActive`) |
| `GET /api/areas` | everyone | the Dhaka areas we serve |
| `GET /api/areas/all` | admin | all areas, hidden ones too |
| `POST /api/areas` | admin | add an area with its travel fee |
| `PUT /api/areas/:id` | admin | change the travel fee (`travelFee`), show or hide (`isActive`) |
| `GET /api/promotions/active` | everyone | offers on the home page |
| `GET /api/promotions` | admin | every promo code |
| `POST /api/promotions` | admin | add a promo code |
| `PUT /api/promotions/:id` | admin | switch a promo code on or off |

**Reviews and messages**

| Method and URL | Access | Purpose |
| --- | --- | --- |
| `GET /api/reviews` | everyone | the 6 newest approved reviews |
| `POST /api/reviews` | logged in | review a completed cleaning |
| `GET /api/reviews/all` | admin | every review |
| `PUT /api/reviews/:id` | admin | approve or reject a review |
| `POST /api/contact` | everyone | send a contact message |
| `GET /api/contact?status=` | admin | read the messages |
| `PUT /api/contact/:id` | admin | change a message's status |
| `DELETE /api/contact/:id` | admin | delete a message |

**Cleaners, settings and dashboard**

| Method and URL | Access | Purpose |
| --- | --- | --- |
| `GET /api/cleaners` | admin | the cleaning team |
| `POST /api/cleaners` | admin | add a cleaner |
| `PUT /api/cleaners/:id` | admin | active, on leave or inactive |
| `GET /api/settings` | everyone | hotline, WhatsApp number, email, address |
| `PUT /api/settings` | admin | change the business details |
| `GET /api/dashboard` | admin | the numbers on the admin dashboard |

</details>

## Database

MongoDB has 12 collections: `users`, `cleaners`, `services`, `addons`, `serviceAreas`, `bookings`, `payments`, `promotions`, `reviews`, `contactMessages`, `notifications` and `settings`. Mongoose creates them by itself, and the rules for every field are in the models in [`server/models/`](server/models).

![Diagram of the 12 collections and how they are connected](docs/images/schema/00-er-diagram.png)

Every field is described in [`docs/database-schema.md`](docs/database-schema.md), and as a styled page in [`docs/schema.html`](docs/schema.html) (open it in a browser).

## Project folders

```
├── client/                   the website (React)
│   ├── public/images/        the service photos
│   └── src/
│       ├── App.jsx           the address of every page, the login and the language
│       ├── api.js            sends every request to the API
│       ├── text.js           every word in English and Bangla
│       ├── format.js         shows prices and dates
│       ├── index.css         all the styles, also for phones
│       ├── components/       the top bar and the admin menu
│       └── pages/            8 customer pages and 10 admin pages
├── server/                   the API (Express)
│   ├── server.js             starts the API and connects to MongoDB
│   ├── routes/               which URL calls which function
│   ├── controllers/          what each function does
│   ├── middleware/           checks the login and the admin role
│   ├── models/               the 12 Mongoose models
│   └── seed.js               fills the database with the first data
├── docs/                     feature list, database schema, wireframes and pictures
└── start-servers.bat         starts everything on Windows
```

The project started with a [feature list](docs/doc/feature-list.txt) and [30 wireframes](docs/images/wireframes) of the website, the booking steps and the admin panel. The source files of the wireframes are in [`docs/wireframes/project/`](docs/wireframes/project).

<details>
<summary><b>Three of the wireframes</b></summary>

| Home | Review and pay | Admin dashboard |
| --- | --- | --- |
| ![Wireframe of the home page](docs/images/wireframes/01-site-home.png) | ![Wireframe of the last booking step](docs/images/wireframes/14-booking-8-review-pay.png) | ![Wireframe of the admin dashboard](docs/images/wireframes/18-admin-dashboard.png) |

</details>

## Next steps

These parts are planned but not built yet:

- SMS: login codes, booking confirmations and reminders
- Online checkout for bKash and Nagad
- Stripe webhooks and refunds
- A page for each service, Google reviews, and weekly or monthly bookings
- A map pin for the customer's address
- A schedule view and reports for the admin

## Photo credits

The 10 service photos in [`client/public/images/services/`](client/public/images/services) come from [Unsplash](https://unsplash.com) and are free to use under the [Unsplash License](https://unsplash.com/license). Thanks to the photographers:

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
