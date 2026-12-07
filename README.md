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
| Feature: services list with a photo on every service and a category filter; admin adds services, changes prices and pictures, hides or shows them | Done |
| Feature: contact form; admin reads messages, changes their status, deletes them | Done |
| Booking flow, payments, reviews, English / Bangla switch | Next |
| Stripe, bKash, Nagad and SMS integrations | Next |

## Repository layout

| Path | Contents |
| --- | --- |
| [`server/`](server) | Express API: `server.js`, `routes/`, `controllers/`, `middleware/`, `models/`, `seed.js` |
| [`client/`](client) | React website (Vite): `src/App.jsx`, `src/pages/`, `src/api.js` |
| [`client/public/images/services/`](client/public/images/services) | The 10 service photos, named after each service's slug |
| [`docs/doc/feature-list.txt`](docs/doc/feature-list.txt) | Full feature list, mapped to the project brief |
| [`docs/database-schema.md`](docs/database-schema.md) | Schema reference with a Mermaid ER diagram (renders on GitHub) |
| [`docs/schema.html`](docs/schema.html) | The same schema as a styled page (open it in a browser) |
| [`docs/images/schema/00-er-diagram.png`](docs/images/schema/00-er-diagram.png) | ER diagram |
| [`docs/images/wireframes/`](docs/images/wireframes) | All 30 wireframe screens as PNG |
| [`docs/wireframes/project/`](docs/wireframes/project) | Wireframe source files |
| [`server/models/`](server/models) | Mongoose models (ES modules) |

## Wireframes

| Home | Review and pay | Admin dashboard |
| --- | --- | --- |
| ![Home](docs/images/wireframes/01-site-home.png) | ![Review and pay](docs/images/wireframes/14-booking-8-review-pay.png) | ![Admin dashboard](docs/images/wireframes/18-admin-dashboard.png) |

Screens: public site (5), booking flow (8 steps, a Bangla mobile step and the confirmation), customer account (2) and admin panel (13).

## Main design decisions

- **Money:** whole Taka integers everywhere; Stripe receives poisha (Tk × 100). Prices include 15% VAT.
- **Two languages:** every translatable field stores `{ en, bn }`; English is required and Bangla falls back to it.
- **Accounts:** the mobile number (`+8801XXXXXXXXX`) is the login; email is optional. Passwords are stored as bcrypt hashes and the API uses JWT tokens. Login with a 6-digit SMS code is planned (the model already has the fields).
- **Service areas:** Dhaka areas are GeoJSON polygons; the customer's map pin is matched with `$geoIntersects`.
- **Time slots:** only free cleaners who are trained, in the area and match the gender preference; a 60-minute travel buffer between jobs; no starts on Fridays 12:30–2:30 PM (Jumu'ah); Eid days closed.
- **Payments:** Stripe runs in sandbox (test) mode; each payment records whether it was a test or live payment; webhooks confirm payments once.
- **Promotions:** coupon codes and automatic offers; one offer per booking.
- **Pictures:** the database stores only a link to each service photo (`images.thumbnail`), not the image itself. The files are in `client/public/images/services/`, and the admin can also use the address of any picture online.

## Tech stack

- MongoDB 8 on MongoDB Atlas (or a local MongoDB), with Mongoose 9
- Express 5 and Node.js 20+
- React 19 with Vite and React Router
- Stripe, bKash and Nagad payment gateways, an SMS gateway, Google Maps or Barikoi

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

The collections are created by themselves. `npm run seed` in step 2 fills them with the demo data, and you can run it again at any time to reset the services and messages (customer accounts are kept).

**2. API** (first terminal)

```bash
cd server
npm install
cp .env.example .env    # Windows: copy .env.example .env  (then set MONGO_URI and JWT_SECRET)
npm run seed            # admin account, the 10 services with their photos, 2 sample messages
npm run dev             # http://localhost:5000
```

**3. Website** (second terminal)

```bash
cd client
npm install
npm run dev             # http://localhost:5173
```

The admin login is at the top of `server/seed.js`. Customers create their own account on the Register page.

### API endpoints

| Method and URL | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/register` | everyone | create a customer account |
| `POST /api/auth/login` | everyone | log in with mobile number and password |
| `GET /api/auth/me` | logged in | my profile |
| `GET /api/services?category=` | everyone | visible services |
| `GET /api/services/all` | admin | all services, hidden ones too |
| `POST /api/services` | admin | add a service, with an optional picture link (`image`) |
| `PUT /api/services/:id` | admin | change the price (`price`), the picture (`image`), or show / hide (`isActive`) |
| `POST /api/contact` | everyone | send a contact message |
| `GET /api/contact?status=` | admin | read messages |
| `PUT /api/contact/:id` | admin | change a message's status |
| `DELETE /api/contact/:id` | admin | delete a message |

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
