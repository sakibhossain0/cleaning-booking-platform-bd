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
| Express REST API | Next |
| React frontend | Next |
| Stripe, bKash, Nagad and SMS integrations | Next |

## Repository layout

| Path | Contents |
| --- | --- |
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
- **Accounts:** the mobile number (`+8801XXXXXXXXX`) is the login, confirmed with a 6-digit SMS code; email is optional.
- **Service areas:** Dhaka areas are GeoJSON polygons; the customer's map pin is matched with `$geoIntersects`.
- **Time slots:** only free cleaners who are trained, in the area and match the gender preference; a 60-minute travel buffer between jobs; no starts on Fridays 12:30–2:30 PM (Jumu'ah); Eid days closed.
- **Payments:** Stripe runs in sandbox (test) mode; each payment records whether it was a test or live payment; webhooks confirm payments once.
- **Promotions:** coupon codes and automatic offers; one offer per booking.

## Tech stack

- MongoDB 8 with Mongoose 9
- Express and Node.js 20+
- React
- Stripe, bKash and Nagad payment gateways, an SMS gateway, Google Maps or Barikoi

## Getting started

Only the data layer exists so far.

```bash
cd server
npm install
```

The models are in `server/models` and are exported from `server/models/index.js`.
