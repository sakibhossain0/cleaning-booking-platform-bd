import mongoose from 'mongoose';
import { money } from './shared.js';

const { Schema } = mongoose;

export const PAYMENT_RECORD_METHODS = ['card', 'bkash', 'nagad', 'cash', 'bank_transfer'];
// stripe = cards, Apple Pay and Google Pay · bkash / nagad = their merchant APIs ·
// manual = cash or a bank transfer recorded by staff
export const PAYMENT_PROVIDERS = ['stripe', 'bkash', 'nagad', 'manual'];

const refundSchema = new Schema(
  {
    amount: money({ required: true, min: 1 }),
    reason: { type: String, trim: true },
    gatewayRefundId: String, // Stripe re_… or the wallet's refund id
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false },
);

// One document per payment attempt; a booking can have several (a declined card, then bKash).
const paymentSchema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: money({ required: true }), // whole Taka; Stripe receives stripeAmount(amount) in poisha
    currency: { type: String, default: 'BDT' },
    method: { type: String, enum: PAYMENT_RECORD_METHODS, required: true },
    provider: { type: String, enum: PAYMENT_PROVIDERS, required: true },
    livemode: { type: Boolean, default: false }, // false = Stripe sandbox or wallet sandbox (test money)
    gatewayRef: String, // Stripe PaymentIntent id (pi_…), bKash paymentID or Nagad paymentRefId
    gatewayTrxId: String, // id the customer sees: card charge id, bKash TrxID, Nagad issuer reference
    payerAccount: String, // "Visa •••• 4242" or a masked wallet number "017•••••678"
    status: {
      type: String,
      enum: ['initiated', 'pending', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded', 'partially_refunded'],
      default: 'initiated',
    },
    paidAt: Date,
    failureReason: String,
    refunds: [refundSchema],
    // Cash paid to the team after the job, until the cleaner hands it in at the office.
    cashCollection: {
      collectedBy: { type: Schema.Types.ObjectId, ref: 'Cleaner' },
      collectedAt: Date,
      depositedAt: Date, // empty = the cash is still with the cleaner
    },
    gatewayEvents: [String], // webhook and callback ids already handled (Stripe evt_…)
  },
  { timestamps: true },
);

paymentSchema.virtual('refunded').get(function refunded() {
  return this.refunds.reduce((sum, r) => sum + r.amount, 0);
});

paymentSchema.index({ booking: 1, createdAt: -1 });
paymentSchema.index({ status: 1, paidAt: -1 }); // sales reports
paymentSchema.index(
  { provider: 1, gatewayRef: 1 },
  { unique: true, partialFilterExpression: { gatewayRef: { $type: 'string' } } },
); // a repeated webhook finds the same payment
paymentSchema.index({ 'cashCollection.collectedBy': 1, 'cashCollection.depositedAt': 1 }); // cash to hand in

export default mongoose.model('Payment', paymentSchema);
