import mongoose from 'mongoose';
import { BD_MOBILE, HHMM, money } from './shared.js';

const { Schema } = mongoose;

// One working window, e.g. { day: 6, start: '08:00', end: '17:00' } (6 = Saturday).
const availabilitySchema = new Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 }, // 0 = Sunday … 5 = Friday, 6 = Saturday
    start: { type: String, required: true, match: HHMM },
    end: { type: String, required: true, match: HHMM },
  },
  { _id: false },
);
availabilitySchema.path('end').validate(function endAfterStart(end) {
  return !this.start || end > this.start;
}, 'end must be later than start');

// Leave, Eid holidays, sick days … `to` is exclusive: one day off = from 2026-12-15 to 2026-12-16.
const timeOffSchema = new Schema(
  {
    from: { type: Date, required: true },
    to: { type: Date, required: true },
    reason: { type: String, enum: ['leave', 'eid', 'sick', 'other'], default: 'leave' },
    note: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true },
);
timeOffSchema.path('to').validate(function toAfterFrom(to) {
  return !this.from || to > this.from;
}, 'to must be later than from');

const cleanerSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User' }, // optional login for a cleaner app
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, match: BD_MOBILE },
    gender: { type: String, enum: ['female', 'male'], required: true }, // for "female cleaners only"
    photoUrl: String,
    languages: { type: [String], default: ['bn'] }, // spoken: 'bn', 'en'
    services: [{ type: Schema.Types.ObjectId, ref: 'Service' }], // services they are trained for
    serviceAreas: [{ type: Schema.Types.ObjectId, ref: 'ServiceArea' }],
    weeklyAvailability: [availabilitySchema],
    timeOff: [timeOffSchema],
    maxHoursPerDay: { type: Number, min: 1, max: 12, default: 8 },
    employmentType: { type: String, enum: ['employee', 'contract'], default: 'employee' },
    hourlyCost: money(), // what the company pays per hour; for margin reports
    // Trust checks customers ask about. Only the last 4 NID digits are stored; the copy stays in HR.
    verification: {
      nidLast4: { type: String, match: /^\d{4}$/ },
      nidVerifiedAt: Date,
      policeClearanceAt: Date, // police verification certificate checked
      trainingCompletedAt: Date,
    },
    rating: {
      average: { type: Number, min: 0, max: 5, default: 0 },
      count: { type: Number, min: 0, default: 0 },
    },
    status: { type: String, enum: ['active', 'on_leave', 'inactive'], default: 'active' },
    joinedAt: Date,
    adminNotes: { type: String, maxlength: 2000 },
  },
  { timestamps: true },
);

cleanerSchema.virtual('isVerified').get(function isVerified() {
  return Boolean(this.verification?.nidVerifiedAt && this.verification?.policeClearanceAt);
});

/** True if the weekly hours cover start–end ("HH:MM") on that weekday. */
cleanerSchema.methods.worksDuring = function worksDuring(day, start, end) {
  return this.weeklyAvailability.some((w) => w.day === day && w.start <= start && w.end >= end);
};

/** True if any time off overlaps the given period. */
cleanerSchema.methods.isOffDuring = function isOffDuring(from, to) {
  return this.timeOff.some((t) => t.from < to && t.to > from);
};

// MongoDB can't put two array fields in one compound index, so each array gets its own.
cleanerSchema.index({ status: 1, services: 1 });
cleanerSchema.index({ serviceAreas: 1 });
cleanerSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } },
);

export default mongoose.model('Cleaner', cleanerSchema);
