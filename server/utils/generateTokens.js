const jwt = require('jsonwebtoken');
const crypto = require('crypto'); // built into Node — no install needed

// ── Access Token (15 min) ───────────────────────────────────────
// Short lived, stored in React memory (not localStorage)
const generateAccessToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );
};

// ── Refresh Token (7 days) ──────────────────────────────────────
// Long lived, stored in HTTP-only cookie
// We use crypto to generate a random token instead of JWT
// Why? Because we're storing it in DB anyway — no need for JWT overhead
// A random string that we hash before storing is more secure
const generateRefreshToken = () => {
  // generate a random 40 byte hex string
  const refreshToken = crypto.randomBytes(40).toString('hex');

  // hash it before storing in DB
  // if DB is compromised, attacker gets hash not actual token
  const hashedToken = crypto
    .createHash('sha256')
    .update(refreshToken)
    .digest('hex');

  return { refreshToken, hashedToken };
};

// ── Send tokens to client ───────────────────────────────────────
const sendTokens = (user, statusCode, res) => {
  // 1. Generate both tokens
  const accessToken = generateAccessToken(user._id);
  const { refreshToken, hashedToken } = generateRefreshToken();

  // 2. Save hashed refresh token to user document
  user.refreshToken = hashedToken;
  user.save({ validateBeforeSave: false }); // skip validation on save

  // 3. Set refresh token in HTTP-only cookie
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,                          // JS cannot read this
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict',                      // CSRF protection
    maxAge: 7 * 24 * 60 * 60 * 1000         // 7 days in milliseconds
  });

  // 4. Send access token in response body (frontend stores in memory)
  res.status(statusCode).json({
    accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar
    }
  });
};

module.exports = { generateAccessToken, generateRefreshToken, sendTokens };


// **Key concepts here:**

// **Why `crypto.randomBytes` instead of JWT for refresh token?**
// ```
// JWT refresh token     → contains user data, verifiable without DB
// crypto random token   → just a random string, must check DB to verify
//                         forces server to always validate against DB
//                         revocation works instantly
//                         if DB wiped → all tokens invalid automatically
// ```

// **Why hash before storing?**
// ```
// Scenario: attacker dumps your MongoDB
// Without hashing → attacker has refresh tokens → can impersonate users
// With hashing    → attacker has sha256 hashes → useless without original token
//                   same reason we hash passwords