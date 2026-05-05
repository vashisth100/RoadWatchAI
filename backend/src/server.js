const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── FILE STORAGE ─────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename:    (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ─── MONGOOSE MODELS ──────────────────────────────────────────────────────────
const reportSchema = new mongoose.Schema({
  imageUrl:    { type: String, required: true },
  location:    { name: String, lat: Number, lng: Number },
  type:        { type: String, enum: ['Pothole', 'Crack'], required: true },
  severity:    { type: String, enum: ['low', 'medium', 'high'], required: true },
  riskScore:   { type: Number, min: 0, max: 100, required: true },
  confidence:  { type: Number, min: 0, max: 1 },
  status:      { type: String, enum: ['Reported', 'In Progress', 'Resolved'], default: 'Reported' },
  reporter:    { type: String, default: 'Anonymous' },
  detections:  [{ label: String, confidence: Number, bbox: [Number], severity: String }],
  createdAt:   { type: Date, default: Date.now },
  updatedAt:   { type: Date, default: Date.now },
});
const Report = mongoose.model('Report', reportSchema);

// ─── RISK SCORE LOGIC ─────────────────────────────────────────────────────────
function computeRiskScore({ severity, frequencyScore = 50, hoursSinceReport = 0 }) {
  const severityMap = { low: 20, medium: 55, high: 90 };
  const sevVal = severityMap[severity] || 50;
  const decayFactor = Math.max(0, 1 - hoursSinceReport / (24 * 30)); // decays over 30 days
  const raw = sevVal * 0.6 + frequencyScore * 0.3 + decayFactor * 10;
  return Math.min(100, Math.max(0, Math.round(raw)));
}

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// GET /api/reports — list with filters
app.get('/api/reports', async (req, res) => {
  try {
    const { severity, status, limit = 50, page = 1 } = req.query;
    const filter = {};
    if (severity && severity !== 'all') filter.severity = severity;
    if (status   && status   !== 'all') filter.status   = status;
    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));
    const total = await Report.countDocuments(filter);
    res.json({ reports, total, page: Number(page) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/:id
app.get('/api/reports/:id', async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Not found' });
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports — create with image + AI detection
app.post('/api/reports', upload.single('image'), async (req, res) => {
  try {
    const { lat, lng, locationName, reporter } = req.body;
    const imageUrl = `/uploads/${req.file.filename}`;

    // Call AI microservice
    let detections = [], severity = 'medium', confidence = 0.8;
    try {
      const aiRes = await axios.post(
        `${process.env.AI_SERVICE_URL || 'http://localhost:8000'}/detect`,
        { image_path: path.join(__dirname, 'uploads', req.file.filename) },
        { timeout: 15000 }
      );
      detections = aiRes.data.detections || [];
      severity   = aiRes.data.severity   || 'medium';
      confidence = aiRes.data.confidence || 0.8;
    } catch {
      console.warn('AI service unavailable — using mock detection');
      severity   = ['low','medium','high'][Math.floor(Math.random()*3)];
      confidence = 0.7 + Math.random() * 0.25;
      detections = [{ label: 'pothole', confidence, bbox:[40,60,200,160], severity }];
    }

    const riskScore = computeRiskScore({ severity });
    const report = await Report.create({
      imageUrl,
      location: { name: locationName || 'Unknown', lat: Number(lat), lng: Number(lng) },
      type: detections[0]?.label === 'crack' ? 'Crack' : 'Pothole',
      severity,
      riskScore,
      confidence,
      reporter: reporter || 'Anonymous',
      detections,
    });
    res.status(201).json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/reports/:id/status
app.patch('/api/reports/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Reported','In Progress','Resolved'].includes(status))
      return res.status(400).json({ error: 'Invalid status' });
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status, updatedAt: new Date() },
      { new: true }
    );
    if (!report) return res.status(404).json({ error: 'Not found' });
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats — dashboard summary
app.get('/api/stats', async (req, res) => {
  try {
    const [total, high, pending, resolved, byType] = await Promise.all([
      Report.countDocuments(),
      Report.countDocuments({ severity: 'high' }),
      Report.countDocuments({ status: 'Reported' }),
      Report.countDocuments({ status: 'Resolved' }),
      Report.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
    ]);
    res.json({ total, high, pending, resolved, byType });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/top-dangerous
app.get('/api/top-dangerous', async (req, res) => {
  try {
    const top = await Report.find({ status: { $ne: 'Resolved' } })
      .sort({ riskScore: -1 })
      .limit(10);
    res.json(top);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── START ────────────────────────────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/roadwatch')
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Backend on http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB error:', err.message);
    // Start anyway for demo purposes
    app.listen(PORT, () => console.log(`🚀 Backend on http://localhost:${PORT} (no DB)`));
  });

module.exports = app;
