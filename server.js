require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const winston = require('winston');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET?.trim() ||
  (process.env.NODE_ENV === 'production' ? undefined : randomBytes(32).toString('hex'));

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Middleware
app.use(express.json());
// CORS: allow production domain and common local dev origins (e.g. Live Server at 127.0.0.1:5500)
const allowedOrigins = [
  // Render primary and alternate domains (add any others you use)
  'https://boxdome.onrender.com',
  'https://boxdome-app.onrender.com',
  // local development hosts (add more as needed)
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  ...(process.env.CORS_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean)
];

app.use(cors({
  origin: function(origin, callback) {
    // allow requests with no origin (e.g., mobile apps, curl)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    } else {
      return callback(new Error('CORS policy: This origin is not allowed: ' + origin));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
}));
const buildDir = path.join(__dirname, 'dist');
const legacyDir = path.join(__dirname, 'Frontend');
const hasReactBuild = require('node:fs').existsSync(path.join(buildDir, 'index.html'));
const frontendDir = hasReactBuild ? buildDir : legacyDir;
app.use(express.static(frontendDir));

// Serve uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const uploadProfilePicture = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1, fields: 0 },
}).single('profilePic');

function receiveProfilePicture(req, res, next) {
  uploadProfilePicture(req, res, error => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Choose an image no larger than 1 MB.' });
    return res.status(400).json({ message: 'Choose one JPEG, PNG, or WebP image.' });
  });
}

function profilePictureType(bytes) {
  if (bytes.length < 12) return '';
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return '';
}

// The driver handles reconnects after its first successful connection.
const mongoUri = (process.env.MONGODB_URI || process.env.MONGO_URI || process.env.MONGODB_URL)?.trim();
const databaseReady = () => mongoose.connection.readyState === 1;
const connectMongo = async () => {
  if (!mongoUri) {
    logger.error('MongoDB is not configured. Set MONGODB_URI.');
    return;
  }
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
    logger.info('MongoDB connected', { database: mongoose.connection.name, accountCollection: User.collection.name });
  } catch (error) {
    logger.error('MongoDB connection failed', { type: error.name, code: error.code });
    setTimeout(connectMongo, 5000).unref();
  }
};

mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
if (!JWT_SECRET) logger.error('Set JWT_SECRET to enable account sessions.');

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  profilePic: { type: String, default: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2240%22%20height%3D%2240%22%20viewBox%3D%220%200%2040%2040%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%2328343d%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%236b7780%22%20font-family%3D%22Arial%2C%20Helvetica%2C%20sans-serif%22%20font-size%3D%2212%22%3ENo%3C/text%3E%3C/svg%3E' },
});
const User = mongoose.model('User', userSchema);
connectMongo();

// Wishlist Schema
const wishlistSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  movieId: { type: String, required: true },
  movieTitle: { type: String, required: true },
  movieImg: { type: String, required: true },
});
const Wishlist = mongoose.model('Wishlist', wishlistSchema);

// Watch Later Schema
const watchLaterSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  movieId: { type: String, required: true },
  movieTitle: { type: String, required: true },
  movieImg: { type: String, required: true },
});
const WatchLater = mongoose.model('WatchLater', watchLaterSchema);

// Contact Schema
const contactSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const Contact = mongoose.model('Contact', contactSchema);

// Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    logger.error('Token verification error:', err);
    res.status(401).json({ message: 'Invalid token' });
  }
};

const normalizeAccountInput = (req, res, next) => {
  if (typeof req.body?.username === 'string') req.body.username = req.body.username.trim();
  if (typeof req.body?.email === 'string') req.body.email = req.body.email.trim().toLowerCase();
  next();
};

const duplicateAccount = (res, field) => res.status(409).json({
  field,
  message: field === 'email'
    ? 'An account already uses this email. Log in with its username.'
    : 'This username is already taken. Choose another one.'
});

function accountEmailQuery(email) {
  const literal = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return { $regex: `^${literal}$`, $options: 'i' };
}

const validateUserInput = (req, res, next) => {
  const { username, email, password } = req.body || {};
  if ([username, email, password].some(value => typeof value !== 'string')) {
    return res.status(400).json({ message: 'Username, email, and password are required.' });
  }
  if (!username || !email || !password) return res.status(400).json({ message: 'All fields are required' });
  if (!/^[a-zA-Z0-9]+$/.test(username)) return res.status(400).json({ message: 'Username must be alphanumeric' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Invalid email' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be 6+ characters' });
  next();
};

const checkMongoConnection = (req, res, next) => {
  if (!databaseReady()) return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  next();
};

const checkSessionConfiguration = (req, res, next) => {
  if (!JWT_SECRET) return res.status(503).json({ message: 'Account services are temporarily unavailable.' });
  next();
};

app.get('/api/health', (req, res) => {
  const database = databaseReady();
  const sessions = Boolean(JWT_SECRET);
  res.status(database && sessions ? 200 : 503).json({
    database: database ? 'ready' : 'unavailable',
    sessions: sessions ? 'ready' : 'unavailable'
  });
});

// Routes
app.post('/api/signup', checkMongoConnection, checkSessionConfiguration, normalizeAccountInput, validateUserInput, async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const [emailTaken, usernameTaken] = await Promise.all([
      User.exists({ email: accountEmailQuery(email) }), User.exists({ username })
    ]);
    if (emailTaken || usernameTaken) return duplicateAccount(res, emailTaken ? 'email' : 'username');
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, email, password: hashedPassword });
    await newUser.save();
    const token = jwt.sign({ userId: newUser._id }, JWT_SECRET, { expiresIn: '1h' });
    res.status(201).json({ message: 'User created', token, user: { username, email, profilePic: newUser.profilePic } });
  } catch (err) {
    if (err.code === 11000) return duplicateAccount(res, err.keyPattern?.email || err.keyValue?.email ? 'email' : 'username');
    logger.error('Signup failed', { type: err.name, code: err.code });
    res.status(500).json({ message: 'Unable to create an account right now.' });
  }
});

app.post('/api/login', checkMongoConnection, checkSessionConfiguration, normalizeAccountInput, async (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) return res.status(400).json({ message: 'Username and password required' });
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ message: 'Login successful', token, user: { username: user.username, email: user.email, profilePic: user.profilePic } });
  } catch (err) {
    logger.error('Login failed', { type: err.name, code: err.code });
    res.status(500).json({ message: 'Unable to sign in right now.' });
  }
});

app.get('/api/user', authenticateToken, checkMongoConnection, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ username: user.username, email: user.email, profilePic: user.profilePic });
  } catch (err) {
    logger.error('User info error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/update-profile-pic', authenticateToken, checkMongoConnection, receiveProfilePicture, async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Profile picture required.' });
  const type = profilePictureType(req.file.buffer);
  if (!type) return res.status(415).json({ message: 'Choose a JPEG, PNG, or WebP image.' });

  const profilePic = `data:${type};base64,${req.file.buffer.toString('base64')}`;
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.profilePic = profilePic;
    await user.save();
    res.json({ message: 'Profile picture saved.', profilePic });
  } catch (err) {
    logger.error('Profile picture update failed', { type: err.name, code: err.code });
    res.status(500).json({ message: 'Unable to save the profile picture right now.' });
  }
});

app.post('/api/update-profile', authenticateToken, checkMongoConnection, normalizeAccountInput, async (req, res) => {
  const { username, email } = req.body;
  if (typeof username !== 'string' || typeof email !== 'string' || !username || !email) return res.status(400).json({ message: 'Username and email required' });
  if (!/^[a-zA-Z0-9]+$/.test(username)) return res.status(400).json({ message: 'Username must be alphanumeric' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Invalid email' });
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const other = { $ne: req.userId };
    const [emailTaken, usernameTaken] = await Promise.all([
      User.exists({ _id: other, email: accountEmailQuery(email) }), User.exists({ _id: other, username })
    ]);
    if (emailTaken || usernameTaken) return duplicateAccount(res, emailTaken ? 'email' : 'username');
    user.username = username;
    user.email = email;
    await user.save();
    res.json({ message: 'Profile updated' });
  } catch (err) {
    if (err.code === 11000) return duplicateAccount(res, err.keyPattern?.email || err.keyValue?.email ? 'email' : 'username');
    logger.error('Update profile error', { type: err.name, code: err.code });
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/change-password', authenticateToken, checkMongoConnection, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Current and new passwords required' });
  if (newPassword.length < 6) return res.status(400).json({ message: 'New password must be 6+ characters' });
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Current password incorrect' });
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedNewPassword;
    await user.save();
    res.json({ message: 'Password changed' });
  } catch (err) {
    logger.error('Change password error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/wishlist', authenticateToken, checkMongoConnection, async (req, res) => {
  const { movieId, movieTitle, movieImg } = req.body;
  if (!movieId || !movieTitle || !movieImg) return res.status(400).json({ message: 'Movie details required' });
  try {
    const existingItem = await Wishlist.findOne({ userId: req.userId, movieId });
    if (existingItem) return res.status(400).json({ message: 'Movie already in wishlist' });
    const wishlistItem = new Wishlist({ userId: req.userId, movieId, movieTitle, movieImg });
    await wishlistItem.save();
    res.json({ message: 'Added to wishlist' });
  } catch (err) {
    logger.error('Add to wishlist error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.get('/api/wishlist', authenticateToken, checkMongoConnection, async (req, res) => {
  try {
    const wishlist = await Wishlist.find({ userId: req.userId });
    res.json({ wishlist });
  } catch (err) {
    logger.error('Get wishlist error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.delete('/api/wishlist', authenticateToken, checkMongoConnection, async (req, res) => {
  const { movieId } = req.body;
  if (!movieId) return res.status(400).json({ message: 'Movie ID required' });
  try {
    await Wishlist.deleteOne({ userId: req.userId, movieId });
    res.json({ message: 'Removed from wishlist' });
  } catch (err) {
    logger.error('Remove from wishlist error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/watchlater', authenticateToken, checkMongoConnection, async (req, res) => {
  const { movieId, movieTitle, movieImg } = req.body;
  if (!movieId || !movieTitle || !movieImg) return res.status(400).json({ message: 'Movie details required' });
  try {
    const existingItem = await WatchLater.findOne({ userId: req.userId, movieId });
    if (existingItem) return res.status(400).json({ message: 'Movie already in watch later' });
    const watchLaterItem = new WatchLater({ userId: req.userId, movieId, movieTitle, movieImg });
    await watchLaterItem.save();
    res.json({ message: 'Added to watch later' });
  } catch (err) {
    logger.error('Add to watch later error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.get('/api/watchlater', authenticateToken, checkMongoConnection, async (req, res) => {
  try {
    const watchLater = await WatchLater.find({ userId: req.userId });
    res.json({ watchLater });
  } catch (err) {
    logger.error('Get watch later error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.delete('/api/watchlater', authenticateToken, checkMongoConnection, async (req, res) => {
  const { movieId } = req.body;
  if (!movieId) return res.status(400).json({ message: 'Movie ID required' });
  try {
    await WatchLater.deleteOne({ userId: req.userId, movieId });
    res.json({ message: 'Removed from watch later' });
  } catch (err) {
    logger.error('Remove from watch later error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/contact', checkMongoConnection, async (req, res) => {
  const { username, email, message } = req.body;
  if (!username || !email || !message) return res.status(400).json({ message: 'All fields required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Invalid email' });
  try {
    const contactMessage = new Contact({ username, email, message });
    await contactMessage.save();
    res.json({ message: 'Message sent' });
  } catch (err) {
    logger.error('Contact form error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.get(['/dashboard.html', '/index.html', '/'], (req, res) => {
  const page = !hasReactBuild && req.path === '/dashboard.html' ? 'dashboard.html' : 'index.html';
  res.sendFile(path.join(frontendDir, page));
});
app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));
app.get('*', (req, res) => {
  if (req.accepts('html') && !path.extname(req.path)) {
    return res.sendFile(path.join(frontendDir, 'index.html'));
  }
  res.sendStatus(404);
});

app.use((err, req, res, next) => {
  logger.error('Server error:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });
  res.status(500).json({ message: 'Something went wrong', error: process.env.NODE_ENV === 'development' ? err.message : undefined });
});

app.listen(PORT, '0.0.0.0', () => {
  logger.info(`Server listening on port ${PORT}`);
});
