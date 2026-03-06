const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Snapshot of items at time of order
  // Never reference live product price — prices change
  items: [
    {
      product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      name:     { type: String, required: true },   // snapshot
      image:    { type: String, required: true },   // snapshot
      price:    { type: Number, required: true },   // snapshot ← critical
      quantity: { type: Number, required: true, min: 1 }
    }
  ],

  shippingAddress: {
    address: { type: String, required: true },
    city:    { type: String, required: true },
    zip:     { type: String, required: true },
    country: { type: String, required: true }
  },

  paymentMethod:   { type: String, default: 'stripe' },
  paymentIntentId: { type: String }, // Stripe payment intent ID

  itemsPrice:    { type: Number, required: true }, // subtotal
  shippingPrice: { type: Number, default: 0 },
  totalPrice:    { type: Number, required: true },

  isPaid:  { type: Boolean, default: false },
  paidAt:  { type: Date },

  status: {
    type: String,
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  deliveredAt: { type: Date }

}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);