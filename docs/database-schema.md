# Database schema

Cleaning services booking platform for Bangladesh (CSE391, MERN). MongoDB + Mongoose 9.12.1; models live in [`server/models`](../server/models). This file is generated from the models, so it matches the code.

Conventions: every document has an `_id`; money is whole Taka (`2340` = ৳2,340; Stripe receives it × 100 in poisha); `Text {en, bn}` fields are maps keyed by language, English required and Bangla falling back to English; dates are stored in UTC and shown in Asia/Dhaka time; phone numbers are Bangladeshi mobiles in `+8801XXXXXXXXX` form.

## Entity-relationship diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    USERS |o--o| CLEANERS : "logs in as"
    PROMOTIONS |o--o{ BOOKINGS : discounts
    SERVICES ||--o{ BOOKINGS : "booked as"
    SERVICE_AREAS ||--o{ BOOKINGS : "located in"
    CLEANERS }o--o{ BOOKINGS : "assigned to"
    BOOKINGS ||--o{ PAYMENTS : "paid by"
    BOOKINGS ||--o| REVIEWS : "reviewed in"
    BOOKINGS |o--o{ NOTIFICATIONS : triggers
    ADDONS }o--o{ SERVICES : "offered with"
    SERVICE_AREAS }o--o{ SERVICES : offers
    CLEANERS }o--o{ SERVICES : "trained for"
    CLEANERS }o--o{ SERVICE_AREAS : "works in"
    SERVICES |o--o{ CONTACT_MESSAGES : about
    SERVICE_AREAS |o--o{ CONTACT_MESSAGES : "asked from"

    USERS {
        ObjectId _id PK
        String phone UK "+8801XXXXXXXXX"
        String email UK "optional"
        String role "customer, admin, cleaner"
        Boolean isGuest
        Address[] addresses
    }
    CLEANERS {
        ObjectId _id PK
        ObjectId user FK "optional"
        String gender "female, male"
        ObjectId[] services FK
        ObjectId[] serviceAreas FK
        Object verification "NID last 4, police check"
    }
    SERVICES {
        ObjectId _id PK
        String slug UK
        Map name "en, bn"
        String pricingModel "hourly, fixed, per_unit"
        Object[] sizeOptions "bedrooms, sq ft"
        Object[] unitOptions
    }
    ADDONS {
        ObjectId _id PK
        String code UK
        String priceType
        Number price "Taka"
        ObjectId[] services FK
    }
    SERVICE_AREAS {
        ObjectId _id PK
        String slug UK
        Polygon boundary
        String[] postCodes
        Number travelFee "Taka"
        ObjectId[] services FK
    }
    BOOKINGS {
        ObjectId _id PK
        String reference UK
        ObjectId customer FK
        ObjectId service FK
        ObjectId serviceArea FK
        ObjectId[] assignedCleaners FK
        ObjectId promotion FK
        Date startAt "UTC, shown in Dhaka time"
        Object price "copied, Taka"
        String cleanerGender "any, female, male"
        String paymentMethod "card, bkash, nagad, cash"
        String status
    }
    PAYMENTS {
        ObjectId _id PK
        ObjectId booking FK
        Number amount "Taka"
        String provider "stripe, bkash, nagad, manual"
        Boolean livemode "false = sandbox"
        String gatewayRef UK
        Object cashCollection
    }
    PROMOTIONS {
        ObjectId _id PK
        String code UK
        String kind "coupon, automatic"
        Number percentOff
        Number amountOff "Taka"
    }
    REVIEWS {
        ObjectId _id PK
        ObjectId booking FK, UK
        ObjectId service FK
        Number rating "1 to 5"
        String status
    }
    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId booking FK
        String template
        String channel "sms, email, whatsapp"
    }
    CONTACT_MESSAGES {
        ObjectId _id PK
        String kind "contact, quote"
        ObjectId service FK
        ObjectId area FK
        Date consentAt
    }
    SETTINGS {
        String _id PK "site"
        Object booking "Dhaka rules"
        Object payments "methods, sandbox"
        Object integrations
    }
```

## Collections

### `bookings` (Booking.js)

The core record: what is cleaned, where in Dhaka, when, by whom, the agreed price and where it is in its lifecycle.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `reference` | String | unique | Code shown to customers, e.g. BK-7KQ2-9MX4 |
| `customer` | → users | required | Guest or registered user |
| `contact` | Object |  | Who to contact for this booking (copied) |
| &nbsp;&nbsp;└ `name` | String | required, ≤ 100 chars |  |
| &nbsp;&nbsp;└ `phone` | String | required, +8801XXXXXXXXX |  |
| &nbsp;&nbsp;└ `email` | String | email |  |
| `language` | String | `en` / `bn`, default `'en'` | Language of its SMS and emails |
| `timezone` | String | default `'Asia/Dhaka'` | Asia/Dhaka (UTC+6) |
| `serviceArea` | → serviceAreas | required | Step 1: picked from the list or matched from the map pin |
| `service` | → services | required | Step 2 |
| `serviceName` | String | required | Copied service name |
| `pricingModel` | String | required, `hourly` / `fixed` / `per_unit` | Copied pricing model |
| `frequency` | String | `once` / `daily` / `weekly` / `biweekly` / `monthly`, default `'once'` | Step 2: one-off or a recurring plan |
| `series` | → bookings |  | First visit of a recurring plan; links its visits |
| `property` | Object |  | Step 3 |
| &nbsp;&nbsp;└ `type` | String | required, `apartment` / `duplex` / `office` / `commercial` |  |
| &nbsp;&nbsp;└ `sizeCode` | String |  | '3bed', 'upto-1000sqft' |
| &nbsp;&nbsp;└ `bedrooms` | Number |  |  |
| &nbsp;&nbsp;└ `bathrooms` | Number |  |  |
| &nbsp;&nbsp;└ `areaSqft` | Number |  | Floor area in square feet |
| &nbsp;&nbsp;└ `floor` | Number |  |  |
| &nbsp;&nbsp;└ `hasLift` | Boolean | default `true` | The team carries equipment up |
| `cleanersCount` | Number | required | Step 4 |
| `durationHours` | Number | required | Step 4: time on site |
| `units` | Object[] |  | Step 4 for per-unit services |
| &nbsp;&nbsp;└ `code` | String | required |  |
| &nbsp;&nbsp;└ `label` | String | required |  |
| &nbsp;&nbsp;└ `quantity` | Number | required |  |
| &nbsp;&nbsp;└ `unitPrice` | Number (৳) | required, whole Taka |  |
| `startAt` | Date | required | Step 5. Stored in UTC, shown in Dhaka time |
| `endAt` | Date | required | startAt + duration + add-on minutes |
| `addons` | Object[] |  | Step 6. Names and prices copied at booking time |
| &nbsp;&nbsp;└ `addon` | → addons | required |  |
| &nbsp;&nbsp;└ `name` | String | required |  |
| &nbsp;&nbsp;└ `priceType` | String | required, `fixed` / `per_hour` / `per_unit` |  |
| &nbsp;&nbsp;└ `unitPrice` | Number (৳) | required, whole Taka |  |
| &nbsp;&nbsp;└ `quantity` | Number | default `1` |  |
| &nbsp;&nbsp;└ `total` | Number (৳) | required, whole Taka |  |
| &nbsp;&nbsp;└ `extraMinutes` | Number | default `0` |  |
| `specialRequests` | String | ≤ 1000 chars | Step 6 |
| `preferredCleaner` | → cleaners |  | "Same cleaner as last time" |
| `cleanerGender` | String | `any` / `female` / `male`, default `'any'` | Step 6: "female cleaners only" |
| `address` | Address | required | Step 7 |
| `accessNotes` | String | ≤ 500 chars | What to tell the guard, parking |
| `promotion` | → promotions |  | Coupon or automatic offer applied |
| `promoCode` | String |  |  |
| `price` | Object |  | Calculated on the server, never taken from the browser |
| &nbsp;&nbsp;└ `currency` | String | default `'BDT'` |  |
| &nbsp;&nbsp;└ `hourlyRate` | Number (৳) | whole Taka |  |
| &nbsp;&nbsp;└ `base` | Number (৳) | required, whole Taka |  |
| &nbsp;&nbsp;└ `addonsTotal` | Number (৳) | whole Taka, default `0` |  |
| &nbsp;&nbsp;└ `travelFee` | Number (৳) | whole Taka, default `0` |  |
| &nbsp;&nbsp;└ `discount` | Number (৳) | whole Taka, default `0` |  |
| &nbsp;&nbsp;└ `adjustment` | Number (৳) | whole Taka, default `0` | Admin change after the visit; can be negative |
| &nbsp;&nbsp;└ `adjustmentReason` | String |  |  |
| &nbsp;&nbsp;└ `total` | Number (৳) | required, whole Taka |  |
| &nbsp;&nbsp;└ `vatRate` | Number | default `0.15` |  |
| &nbsp;&nbsp;└ `vat` | Number (৳) | whole Taka, default `0` | VAT included in total |
| `paymentMethod` | String | required, `card` / `bkash` / `nagad` / `cash` | Step 8 |
| `paymentStatus` | String | `unpaid` / `pending` / `paid` / `partially_refunded` / `refunded` / `failed`, default `'unpaid'` |  |
| `status` | String | `pending` / `confirmed` / `in_progress` / `completed` / `cancelled` / `no_show`, default `'pending'` | See the status lifecycle |
| `holdExpiresAt` | Date |  | Unpaid online booking: slot released after this |
| `assignedCleaners` | → cleaners[] |  | Set by an admin; at most cleanersCount |
| `statusHistory` | Object[] |  | Appended on every status change |
| &nbsp;&nbsp;└ `status` | String | required, `pending` / `confirmed` / `in_progress` / `completed` / `cancelled` / `no_show` |  |
| &nbsp;&nbsp;└ `at` | Date | default `now` |  |
| &nbsp;&nbsp;└ `by` | → users |  |  |
| &nbsp;&nbsp;└ `note` | String | ≤ 300 chars |  |
| `cancellation` | Object |  |  |
| &nbsp;&nbsp;└ `at` | Date |  |  |
| &nbsp;&nbsp;└ `by` | → users |  |  |
| &nbsp;&nbsp;└ `reason` | String |  |  |
| &nbsp;&nbsp;└ `refund` | Number (৳) | whole Taka |  |
| `source` | String | `website` / `admin` / `phone` / `whatsapp` / `messenger`, default `'website'` | Where the booking came from |
| `adminNotes` | String | ≤ 2000 chars |  |
| `completedAt` | Date |  |  |
| `reviewRequestedAt` | Date |  |  |

Indexes: `{ reference: 1 }` (unique) · `{ startAt: 1, status: 1 }` · `{ assignedCleaners: 1, startAt: 1 }` · `{ customer: 1, startAt: -1 }` · `{ status: 1, holdExpiresAt: 1 }` · `{ series: 1, startAt: 1 }` · `{ promotion: 1, customer: 1 }` · `{ serviceArea: 1, startAt: 1 }`

### `services` (Service.js)

The ten cleaning services, their text in English and Bangla, the pricing model and the options shown in the booking flow.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `slug` | String | required, unique, url-slug | Same in both languages: /services/deep-cleaning, /bn/services/deep-cleaning |
| `name` | Text {en, bn} | required |  |
| `category` | String | required, `home` / `office` / `specialised` |  |
| `shortDescription` | Text {en, bn} | ≤ 200 chars | Text on service cards |
| `description` | Text {en, bn} |  | Service page body (sanitised rich text) |
| `included` | Object[] |  | "What's included" checklist |
| &nbsp;&nbsp;└ `text` | Text {en, bn} | required |  |
| `images` | Object |  |  |
| &nbsp;&nbsp;└ `hero` | String |  |  |
| &nbsp;&nbsp;└ `thumbnail` | String |  |  |
| &nbsp;&nbsp;└ `gallery` | String[] |  |  |
| `propertyTypes` | String[] | `apartment` / `duplex` / `office` / `commercial` | Choices in booking step 3 |
| `frequencies` | String[] | `once` / `daily` / `weekly` / `biweekly` / `monthly`, default `['once']` | One-off, or a plan (daily = part-time maid) |
| `pricing` | Object |  | Inputs of the price formula |
| &nbsp;&nbsp;└ `model` | String | required, `hourly` / `fixed` / `per_unit` | hourly = rate × hours × cleaners · fixed = price per size · per_unit = price × quantity |
| &nbsp;&nbsp;└ `hourlyRate` | Number (৳) | whole Taka | Per cleaner per hour |
| &nbsp;&nbsp;└ `minHours` | Number | default `2` |  |
| &nbsp;&nbsp;└ `maxHours` | Number | default `8` |  |
| &nbsp;&nbsp;└ `hourStep` | Number | default `0.5` |  |
| &nbsp;&nbsp;└ `minCleaners` | Number | default `1` |  |
| &nbsp;&nbsp;└ `maxCleaners` | Number | default `4` |  |
| &nbsp;&nbsp;└ `fromPrice` | Number (৳) | whole Taka | "From ৳350" on cards |
| &nbsp;&nbsp;└ `fromPriceUnit` | Text {en, bn} |  | "/ hour", "/ seat", "/ month" |
| `sizeOptions` | Object[] |  | Home sizes by bedrooms and sq ft; offices by sq ft |
| &nbsp;&nbsp;└ `propertyType` | String | required, `apartment` / `duplex` / `office` / `commercial` |  |
| &nbsp;&nbsp;└ `code` | String | required | '3bed', 'upto-1000sqft' |
| &nbsp;&nbsp;└ `label` | Text {en, bn} | required |  |
| &nbsp;&nbsp;└ `bedrooms` | Number |  |  |
| &nbsp;&nbsp;└ `maxSqft` | Number |  |  |
| &nbsp;&nbsp;└ `recommendedHours` | Number |  | Pre-selects the duration in step 4 |
| &nbsp;&nbsp;└ `recommendedCleaners` | Number | default `1` |  |
| &nbsp;&nbsp;└ `fixedPrice` | Number (৳) | whole Taka | Used when pricing.model is 'fixed' |
| `unitOptions` | Object[] |  | Priced items: sofa seats, bathrooms, water tanks |
| &nbsp;&nbsp;└ `code` | String | required |  |
| &nbsp;&nbsp;└ `label` | Text {en, bn} | required |  |
| &nbsp;&nbsp;└ `price` | Number (৳) | required, whole Taka |  |
| &nbsp;&nbsp;└ `minutesPerUnit` | Number | default `30` | Sizes the time slot |
| &nbsp;&nbsp;└ `maxQuantity` | Number | default `10` |  |
| `faqs` | Object[] |  | Shown on the service page |
| &nbsp;&nbsp;└ `question` | Text {en, bn} | required |  |
| &nbsp;&nbsp;└ `answer` | Text {en, bn} | required |  |
| `seo` | Object |  | Meta title and description per language |
| &nbsp;&nbsp;└ `title` | Text {en, bn} | ≤ 70 chars |  |
| &nbsp;&nbsp;└ `description` | Text {en, bn} | ≤ 170 chars |  |
| &nbsp;&nbsp;└ `ogImage` | String |  |  |
| `isActive` | Boolean | default `true` | "Remove" = deactivate; old bookings keep their link |
| `sortOrder` | Number | default `0` |  |

Indexes: `{ slug: 1 }` (unique) · `{ isActive: 1, sortOrder: 1 }`

### `addons` (Addon.js)

Extras picked in booking step 6: ceiling fans, window grills, inside the fridge, kitchen hood, cleaning supplies.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `code` | String | required, unique | Stable key, e.g. 'ceiling-fan' |
| `name` | Text {en, bn} | required |  |
| `description` | Text {en, bn} | ≤ 200 chars |  |
| `icon` | String |  |  |
| `priceType` | String | `fixed` / `per_hour` / `per_unit`, default `'fixed'` | fixed = once · per_hour = × booked hours · per_unit = × quantity |
| `price` | Number (৳) | required, whole Taka |  |
| `extraMinutes` | Number | default `0` | Added to the job length, per unit |
| `maxQuantity` | Number | default `1` |  |
| `services` | → services[] |  | Empty = offered with every service |
| `isActive` | Boolean | default `true` |  |
| `sortOrder` | Number | default `0` |  |

Indexes: `{ code: 1 }` (unique) · `{ isActive: 1, services: 1 }`

### `serviceAreas` (ServiceArea.js)

Neighbourhoods served, such as Gulshan 2, Banani and Dhanmondi: map boundary, post codes, travel fee and landing page.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `name` | Text {en, bn} | required | { en: "Gulshan 2", bn: "গুলশান ২" } |
| `slug` | String | required, unique | Area landing page: /areas/gulshan-2 |
| `city` | String | required, default `'Dhaka'` |  |
| `zone` | String |  | Operations zone, e.g. North Dhaka |
| `boundary` | GeoJSONPolygon |  | Drawn on the admin map; a pin inside matches the area |
| `center` | GeoJSONPoint |  | Label position on the map |
| `postCodes` | String[] | 4 digits | Optional extra match, e.g. '1212' |
| `travelFee` | Number (৳) | whole Taka, default `0` | Added to bookings in this area |
| `minimumOrder` | Number (৳) | whole Taka, default `0` |  |
| `services` | → services[] |  | Empty = every service |
| `intro` | Text {en, bn} |  | Landing-page text (local SEO) |
| `seo` | Object |  |  |
| &nbsp;&nbsp;└ `title` | Text {en, bn} | ≤ 70 chars |  |
| &nbsp;&nbsp;└ `description` | Text {en, bn} | ≤ 170 chars |  |
| `isActive` | Boolean | default `true` |  |
| `sortOrder` | Number | default `0` |  |

Indexes: `{ slug: 1 }` (unique) · `{ boundary: '2dsphere' }` (geo) · `{ city: 1, isActive: 1, sortOrder: 1 }` · `{ postCodes: 1 }`

### `users` (User.js)

Customers (guests included), admins and optional cleaner logins. The mobile number is the identity; email is optional.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `role` | String | `customer` / `admin` / `cleaner`, default `'customer'` | customer · admin · cleaner (app login) |
| `name` | String | required, ≤ 100 chars | Full name as the person writes it |
| `phone` | String | required, unique, +8801XXXXXXXXX | Login and SMS: +8801XXXXXXXXX |
| `phoneVerifiedAt` | Date |  | Set when an SMS code is confirmed |
| `email` | String | email | Optional; many customers use phone only |
| `isGuest` | Boolean | default `false` | Created by guest checkout; false once they log in |
| `passwordHash` | String |  | Staff only; never returned by queries |
| `otp` | Object |  | Hashed 6-digit SMS code, expiry and attempts |
| &nbsp;&nbsp;└ `codeHash` | String |  |  |
| &nbsp;&nbsp;└ `expiresAt` | Date |  |  |
| &nbsp;&nbsp;└ `attempts` | Number | default `0` |  |
| `stripeCustomerId` | String |  | cus_…, reuses a saved card |
| `bin` | String | 9–13 digits | VAT BIN of business customers, for invoices |
| `preferredLanguage` | String | `en` / `bn`, default `'en'` | Language for SMS, email and the site |
| `addresses` | Address[] |  | Saved address book |
| `marketingConsentAt` | Date |  | Opted in to offers; empty = no marketing |
| `status` | String | `active` / `blocked`, default `'active'` | Blocked users cannot log in or book |
| `lastLoginAt` | Date |  |  |
| `adminNotes` | String | ≤ 2000 chars | Internal, never shown to the customer |
| `stats` | Object |  | Kept in sync for the admin customer list |
| &nbsp;&nbsp;└ `bookings` | Number | default `0` |  |
| &nbsp;&nbsp;└ `totalSpent` | Number (৳) | whole Taka, default `0` |  |
| &nbsp;&nbsp;└ `lastBookingAt` | Date |  |  |
| `passwordReset` | Object |  | Hashed reset token and its expiry |
| &nbsp;&nbsp;└ `tokenHash` | String |  |  |
| &nbsp;&nbsp;└ `expiresAt` | Date |  |  |

Indexes: `{ phone: 1 }` (unique) · `{ email: 1 }` (unique, partial) · `{ role: 1, createdAt: -1 }`

### `cleaners` (Cleaner.js)

Staff profiles: gender, services they are trained for, areas, weekly hours, time off and NID / police checks.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `user` | → users |  | Optional login for a cleaner app |
| `name` | String | required, ≤ 100 chars |  |
| `phone` | String | required, +8801XXXXXXXXX | Bangladeshi mobile number |
| `gender` | String | required, `female` / `male` | Matches "female cleaners only" requests |
| `photoUrl` | String |  |  |
| `languages` | String[] | default `['bn']` | Languages spoken (bn, en) |
| `services` | → services[] |  | Services they are trained for |
| `serviceAreas` | → serviceAreas[] |  | Areas they work in |
| `weeklyAvailability` | Object[] |  | Working windows; several per day allowed |
| &nbsp;&nbsp;└ `day` | Number | required | 0 = Sunday … 5 = Friday, 6 = Saturday |
| &nbsp;&nbsp;└ `start` | String | required, HH:MM | Dhaka time |
| &nbsp;&nbsp;└ `end` | String | required, HH:MM |  |
| `timeOff` | Object[] |  | Leave and Eid holidays; `to` is exclusive |
| &nbsp;&nbsp;└ `from` | Date | required |  |
| &nbsp;&nbsp;└ `to` | Date | required |  |
| &nbsp;&nbsp;└ `reason` | String | `leave` / `eid` / `sick` / `other`, default `'leave'` |  |
| &nbsp;&nbsp;└ `note` | String | ≤ 200 chars |  |
| `maxHoursPerDay` | Number | default `8` | Caps daily assignments |
| `employmentType` | String | `employee` / `contract`, default `'employee'` |  |
| `hourlyCost` | Number (৳) | whole Taka | What the company pays; for margin reports |
| `verification` | Object |  | Trust checks shown to customers |
| &nbsp;&nbsp;└ `nidLast4` | String | 4 digits | Only the last 4 NID digits are kept |
| &nbsp;&nbsp;└ `nidVerifiedAt` | Date |  |  |
| &nbsp;&nbsp;└ `policeClearanceAt` | Date |  | Police verification certificate checked |
| &nbsp;&nbsp;└ `trainingCompletedAt` | Date |  |  |
| `rating` | Object |  | Average of approved reviews |
| &nbsp;&nbsp;└ `average` | Number | default `0` |  |
| &nbsp;&nbsp;└ `count` | Number | default `0` |  |
| `status` | String | `active` / `on_leave` / `inactive`, default `'active'` | Only active cleaners get new jobs |
| `joinedAt` | Date |  |  |
| `adminNotes` | String | ≤ 2000 chars |  |

Indexes: `{ status: 1, services: 1 }` · `{ serviceAreas: 1 }` · `{ user: 1 }` (unique, partial)

### `payments` (Payment.js)

Every payment attempt (Stripe card, bKash, Nagad, or cash after the job), refunds, and cash still held by cleaners.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `booking` | → bookings | required |  |
| `customer` | → users | required |  |
| `amount` | Number (৳) | required, whole Taka | Whole Taka; Stripe receives it × 100 (poisha) |
| `currency` | String | default `'BDT'` |  |
| `method` | String | required, `card` / `bkash` / `nagad` / `cash` / `bank_transfer` | How the money actually arrived |
| `provider` | String | required, `stripe` / `bkash` / `nagad` / `manual` | stripe (cards, Apple Pay, Google Pay) · bkash · nagad · manual (cash, transfer) |
| `livemode` | Boolean | default `false` | false = Stripe or wallet sandbox (test money) |
| `gatewayRef` | String |  | Stripe pi_…, bKash paymentID, Nagad paymentRefId |
| `gatewayTrxId` | String |  | What the customer sees, e.g. bKash TrxID |
| `payerAccount` | String |  | "Visa •••• 4242" or "017•••••678" |
| `status` | String | `initiated` / `pending` / `succeeded` / `failed` / `cancelled` / `expired` / `refunded` / `partially_refunded`, default `'initiated'` |  |
| `paidAt` | Date |  |  |
| `failureReason` | String |  |  |
| `refunds` | Object[] |  |  |
| &nbsp;&nbsp;└ `amount` | Number (৳) | required, whole Taka |  |
| &nbsp;&nbsp;└ `reason` | String |  |  |
| &nbsp;&nbsp;└ `gatewayRefundId` | String |  |  |
| &nbsp;&nbsp;└ `at` | Date | default `now` |  |
| &nbsp;&nbsp;└ `by` | → users |  |  |
| `cashCollection` | Object |  | Cash paid to the team after the job |
| &nbsp;&nbsp;└ `collectedBy` | → cleaners |  |  |
| &nbsp;&nbsp;└ `collectedAt` | Date |  |  |
| &nbsp;&nbsp;└ `depositedAt` | Date |  | Empty = the cash is still with the cleaner |
| `gatewayEvents` | String[] |  | Webhook and callback ids already handled |

Indexes: `{ booking: 1, createdAt: -1 }` · `{ status: 1, paidAt: -1 }` · `{ provider: 1, gatewayRef: 1 }` (unique, partial) · `{ cashCollection.collectedBy: 1, cashCollection.depositedAt: 1 }`

### `promotions` (Promotion.js)

Coupons and automatic offers, with their limits and conditions.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `kind` | String | `coupon` / `automatic`, default `'coupon'` | coupon = needs a code · automatic = applies itself |
| `code` | String | A–Z 0–9, 3–20 | Required for coupons; stored uppercase |
| `name` | Text {en, bn} | required | Shown on banners and in the price summary |
| `description` | Text {en, bn} | ≤ 300 chars |  |
| `percentOff` | Number |  | Set this or amountOff, not both |
| `amountOff` | Number (৳) | whole Taka |  |
| `maxDiscount` | Number (৳) | whole Taka | Cap for percentage discounts |
| `minOrder` | Number (৳) | whole Taka, default `0` |  |
| `startsAt` | Date |  |  |
| `endsAt` | Date |  |  |
| `usageLimit` | Number |  | Total uses; empty = unlimited |
| `perCustomerLimit` | Number | default `1` |  |
| `usedCount` | Number | default `0` |  |
| `services` | → services[] |  | Empty = all services |
| `serviceAreas` | → serviceAreas[] |  | Empty = all areas |
| `frequencies` | String[] | `once` / `daily` / `weekly` / `biweekly` / `monthly` | e.g. weekly plans only |
| `firstBookingOnly` | Boolean | default `false` |  |
| `showOnWebsite` | Boolean | default `false` | Banner on the home and service pages |
| `bannerImage` | String |  |  |
| `isActive` | Boolean | default `true` |  |

Indexes: `{ code: 1 }` (unique, partial) · `{ isActive: 1, kind: 1, endsAt: 1 }`

### `reviews` (Review.js)

Ratings left after a completed booking. Featured ones become home-page testimonials.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `booking` | → bookings | required | One review per booking |
| `customer` | → users | required |  |
| `service` | → services | required |  |
| `cleaners` | → cleaners[] |  |  |
| `authorName` | String | required, ≤ 60 chars | Public name, e.g. "Nusrat J." |
| `rating` | Number | required |  |
| `comment` | String | ≤ 2000 chars | In English or Bangla |
| `language` | String | `en` / `bn` |  |
| `status` | String | `pending` / `approved` / `rejected`, default `'pending'` | Moderated in the admin panel |
| `isFeatured` | Boolean | default `false` | Testimonial on the home page |
| `reply` | Object |  | Public reply from the company |
| &nbsp;&nbsp;└ `text` | String | ≤ 1000 chars |  |
| &nbsp;&nbsp;└ `at` | Date |  |  |
| &nbsp;&nbsp;└ `by` | → users |  |  |

Indexes: `{ booking: 1 }` (unique) · `{ status: 1, isFeatured: -1, createdAt: -1 }` · `{ service: 1, status: 1, createdAt: -1 }` · `{ cleaners: 1, status: 1 }`

### `contactMessages` (ContactMessage.js)

Contact-form messages and quote requests, handled in the admin inbox.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `kind` | String | `contact` / `quote`, default `'contact'` | quote = large offices, building handovers |
| `name` | String | required, ≤ 100 chars |  |
| `phone` | String | +8801XXXXXXXXX | A phone or an email is required |
| `email` | String | email |  |
| `service` | → services |  |  |
| `area` | → serviceAreas |  |  |
| `message` | String | required, ≤ 5000 chars |  |
| `preferredContact` | String | `phone` / `whatsapp` / `messenger` / `email`, default `'phone'` | phone · whatsapp · messenger · email |
| `language` | String | `en` / `bn`, default `'en'` |  |
| `consentAt` | Date | required | Privacy policy accepted |
| `status` | String | `new` / `in_progress` / `closed` / `spam`, default `'new'` |  |
| `assignedTo` | → users |  | Admin handling it |
| `adminNotes` | String | ≤ 2000 chars |  |
| `meta` | Object |  | Page, IP and browser, for spam checks |
| &nbsp;&nbsp;└ `page` | String |  |  |
| &nbsp;&nbsp;└ `ip` | String |  |  |
| &nbsp;&nbsp;└ `userAgent` | String |  |  |

Indexes: `{ status: 1, createdAt: -1 }`

### `notifications` (Notification.js)

Log of SMS codes, confirmations, reminders and emails. Deleted automatically after a year.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `channel` | String | required, `sms` / `email` / `whatsapp` | SMS first; email when given |
| `template` | String | required, `login_code` / `booking_received` / `booking_confirmed` / `payment_receipt` / `payment_failed` / `booking_reminder` / `booking_rescheduled` / `booking_cancelled` / `cleaner_assigned` / `review_request` / `contact_auto_reply` / `password_reset` | Which message was sent |
| `to` | String | required | Phone number or email address |
| `language` | String | `en` / `bn`, default `'en'` |  |
| `booking` | → bookings |  |  |
| `user` | → users |  |  |
| `status` | String | `queued` / `sent` / `failed`, default `'queued'` |  |
| `attempts` | Number | default `0` | Retries after a failure |
| `providerMessageId` | String |  |  |
| `error` | String |  |  |
| `sentAt` | Date |  |  |

Indexes: `{ booking: 1, template: 1 }` · `{ status: 1, createdAt: 1 }` · `{ createdAt: 1 }` (TTL 365 days)

### `settings` (Setting.js)

One document of site-wide settings: business details, booking rules for Dhaka, payment methods and integrations.

| Field | Type | Rules | Notes |
| --- | --- | --- | --- |
| `_id` | String | default `'site'` | Always 'site': there is one document |
| `business` | Object |  |  |
| &nbsp;&nbsp;└ `name` | String |  |  |
| &nbsp;&nbsp;└ `legalName` | String |  |  |
| &nbsp;&nbsp;└ `tradeLicence` | String |  | Trade licence number |
| &nbsp;&nbsp;└ `bin` | String | 9–13 digits | VAT business identification number |
| &nbsp;&nbsp;└ `email` | String | email |  |
| &nbsp;&nbsp;└ `hotline` | String |  | Shown in the header, e.g. a 16XXX short code |
| &nbsp;&nbsp;└ `whatsapp` | String | +8801XXXXXXXXX | Number behind the WhatsApp button |
| &nbsp;&nbsp;└ `messengerUrl` | String |  | https://m.me/<page> for the Messenger button |
| &nbsp;&nbsp;└ `facebookPageUrl` | String |  |  |
| &nbsp;&nbsp;└ `address` | String |  |  |
| &nbsp;&nbsp;└ `openingHours` | Object[] |  |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `day` | Number | required |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `open` | String | HH:MM |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `close` | String | HH:MM |  |
| &nbsp;&nbsp;└ `socials` | Object |  |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `facebook` | String |  |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `instagram` | String |  |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `youtube` | String |  |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `linkedin` | String |  |  |
| `languages` | String[] | default `['en', 'bn']` | Enabled languages, in menu order |
| `defaultLanguage` | String | default `'en'` | English; Bangla is the second language |
| `currency` | String | default `'BDT'` |  |
| `timezone` | String | default `'Asia/Dhaka'` | Asia/Dhaka (UTC+6, no daylight saving) |
| `vatRate` | Number | default `0.15` | Standard VAT; confirm the rate for the service |
| `pricesIncludeVat` | Boolean | default `true` |  |
| `booking` | Object |  | Rules used by the time-slot picker |
| &nbsp;&nbsp;└ `slotMinutes` | Number | default `30` | Time-slot grid |
| &nbsp;&nbsp;└ `minLeadHours` | Number | default `12` | Earliest start, counted from now |
| &nbsp;&nbsp;└ `maxAdvanceDays` | Number | default `30` |  |
| &nbsp;&nbsp;└ `bufferMinutes` | Number | default `60` | Travel between two jobs in Dhaka traffic |
| &nbsp;&nbsp;└ `dayStart` | String | default `'08:00'`, HH:MM |  |
| &nbsp;&nbsp;└ `dayEnd` | String | default `'20:00'`, HH:MM |  |
| &nbsp;&nbsp;└ `workingDays` | Number[] | default `[0, 1, 2, 3, 4, 5, 6]` |  |
| &nbsp;&nbsp;└ `breaks` | Object[] |  | No jobs during these, e.g. Friday Jumu'ah |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `day` | Number | required |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `start` | String | required, HH:MM |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `end` | String | required, HH:MM |  |
| &nbsp;&nbsp;&nbsp;&nbsp;└ `label` | String |  |  |
| &nbsp;&nbsp;└ `blockedDates` | Date[] |  | Eid and other public holidays, set each year |
| &nbsp;&nbsp;└ `freeCancellationHours` | Number | default `12` |  |
| &nbsp;&nbsp;└ `holdMinutes` | Number | default `15` | Slot held while paying online |
| `payments` | Object |  | Payment methods offered at checkout |
| &nbsp;&nbsp;└ `mode` | String | `test` / `live`, default `'test'` | test = Stripe sandbox and wallet sandboxes |
| &nbsp;&nbsp;└ `card` | Boolean | default `true` |  |
| &nbsp;&nbsp;└ `bkash` | Boolean | default `true` |  |
| &nbsp;&nbsp;└ `nagad` | Boolean | default `true` |  |
| &nbsp;&nbsp;└ `cash` | Boolean | default `true` |  |
| &nbsp;&nbsp;└ `cashNeedsVerifiedPhone` | Boolean | default `true` | SMS code before a cash booking is accepted |
| `integrations` | Object |  |  |
| &nbsp;&nbsp;└ `googleAnalyticsId` | String | G-XXXX | GA4 measurement id |
| &nbsp;&nbsp;└ `metaPixelId` | String | digits | Facebook / Meta Pixel for ads |
| &nbsp;&nbsp;└ `googlePlaceId` | String |  | Google rating, read live from the Places API |
| &nbsp;&nbsp;└ `facebookPageId` | String |  | Facebook rating, read live from the Graph API |
| &nbsp;&nbsp;└ `mapsProvider` | String | `google` / `barikoi`, default `'google'` | Google Maps or Barikoi (Bangladeshi maps) |
| `homepage` | Object |  | Hero text per language |
| &nbsp;&nbsp;└ `heroTitle` | Text {en, bn} |  |  |
| &nbsp;&nbsp;└ `heroSubtitle` | Text {en, bn} |  |  |
| &nbsp;&nbsp;└ `heroImage` | String |  |  |
| `seo` | Object |  |  |
| &nbsp;&nbsp;└ `defaultTitle` | Text {en, bn} |  |  |
| &nbsp;&nbsp;└ `defaultDescription` | Text {en, bn} |  |  |
| &nbsp;&nbsp;└ `ogImage` | String |  |  |
| `updatedBy` | → users |  |  |

Indexes: 
