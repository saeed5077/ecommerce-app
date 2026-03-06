const mongoose = require('mongoose');
const slugify = require('slugify');

// ── Review sub-schema ───────────────────────────────────────────
// Embedded inside Product — reviews don't need their own collection
// because they're always accessed with their product
const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name:    { type: String, required: true },  // snapshot of user name
  rating:  { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true }
}, { timestamps: true });

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Name cannot exceed 200 characters']
  },
  slug: {
    type: String,
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  discountPrice: {
    type: Number,
    default: 0
  },
  images: [
    {
      url:      { type: String, required: true },
      publicId: { type: String, required: true }
    }
  ],
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['electronics', 'clothing', 'books', 'home', 'sports', 'other']
  },
  brand:  { type: String, default: '' },
  stock:  { type: Number, required: true, default: 0, min: 0 },
  reviews: [reviewSchema],  // embedded reviews
  ratings: { type: Number, default: 0 },     // average rating
  numReviews: { type: Number, default: 0 },  // total review count
  published: { type: Boolean, default: true }
}, { timestamps: true });

// ── Auto generate slug ──────────────────────────────────────────
productSchema.pre('save', function (next) {
  if (!this.isModified('name')) return next();
  this.slug = slugify(this.name, {
    lower: true,
    strict: true
  }) + '-' + Date.now();
  next();
});

// ── Auto recalculate ratings when reviews change ────────────────
// This runs every time we save a product after modifying reviews
productSchema.methods.calculateRatings = function () {
  if (this.reviews.length === 0) {
    this.ratings = 0;
    this.numReviews = 0;
    return;
  }
  const total = this.reviews.reduce((sum, r) => sum + r.rating, 0);
  this.ratings = (total / this.reviews.length).toFixed(1);
  this.numReviews = this.reviews.length;
};

module.exports = mongoose.model('Product', productSchema);
// ```

// **New concept — embedded vs referenced:**
// ```
// Reviews embedded in Product    Comments referenced from Post
// ───────────────────────────    ──────────────────────────────
// Always loaded with product     Loaded separately on demand
// Can't query reviews alone      Can query comments independently
// Good for: small, always        Good for: large, sometimes
// needed sub-documents           needed sub-documents

// Reviews are always shown       Comments have their own page,
// with their product → embed     pagination, likes → reference