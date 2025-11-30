// src/app.js

// --- 1. REQUIRE/IMPORT PACKAGES ---
// PENTING: Path harus di require paling awal jika digunakan oleh dotenv.config()
const path = require('path');
const fs = require('fs');

// Langkah 3: Load Environment Variables
// Path diresolve agar mengarah ke .env di root folder (satu tingkat di atas src)
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') }); 

const express = require('express');
const helmet = require('helmet');           // Langkah 4
const cors = require('cors');               // Langkah 5
const morgan = require('morgan');           // Langkah 7
const rateLimit = require('express-rate-limit'); // Langkah 6
const errorHandler = require('./middlewares/errorHandler'); // Langkah 8

const app = express();
app.use(express.json()); // Body parser
app.use(express.urlencoded({ extended: true }));

// --- 2. MIDDLEWARE KEAMANAN (Langkah 4, 5, 6) ---

// Helmet: Menambahkan security headers
app.use(helmet()); 

// CORS: Membatasi Origin yang diizinkan
app.use(cors({ 
    // Menggunakan nilai dari .env atau fallback
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173' 
}));

// Rate Limiter: Cegah serangan DDoS sederhana
const limiter = rateLimit({
    // windowMs: Diambil dari ENV, fallback 15 menit
    windowMs: process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS) : 900000, 
    // max: Diambil dari ENV, fallback 100 requests
    max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 100, 
    message: { status: "fail", message: "Terlalu banyak request, coba lagi nanti."}
});
app.use(limiter);

// --- 3. MIDDLEWARE LOGGING (Langkah 7) ---

// Persiapan direktori logs di root folder (satu tingkat di atas src)
const logDirectory = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory);
}
const accessLogStream = fs.createWriteStream(
    path.join(logDirectory, 'access.log'),
    { flags: 'a' } // 'a' = append (log ditambahkan, bukan menimpa)
);

// Logging request ke konsol (dev) dan ke file (combined)
app.use(morgan("dev")); 
app.use(morgan("combined", { stream: accessLogStream }));


// --- 4. ROUTING UTAMA (KODE UTS ANDA) ---
const articleRoutes = require('./routes/articles.routes'); 
app.use('/api/articles', articleRoutes); 

// Endpoint /api/info (Dari UTS - Discoverability)
// Asumsi articles.controller memiliki fungsi getServiceInfo, atau buat sederhana:
app.get('/api/info', (req, res) => {
    res.json({ service: 'Article API (Hardened)', version: '1.0.0', resource: '/api/articles' });
});

// --- 5. MONITORING ENDPOINT (Langkah 9) ---

// Endpoint Health Check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: "ok", 
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString() 
    });
});
// Endpoint Metrics (Monitoring sederhana)
app.get('/api/metrics', (req, res) => {
    res.json({
        uptime_seconds: process.uptime(),
        memory_usage_mb: (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2),
        rate_limit_max: process.env.RATE_LIMIT_MAX || 100
    });
});


// --- 6. 404 NOT FOUND HANDLER ---
// Menangkap semua route yang tidak didefinisikan
app.use((req, res, next) => {
    res.status(404).json({
        status: "fail",
        message: `Endpoint ${req.originalUrl} tidak ditemukan`
    });
});


// --- 7. GLOBAL ERROR HANDLER (Langkah 8) ---
// HARUS ditempatkan paling akhir, setelah semua routing dan 404 handler
app.use(errorHandler);


// --- 8. START SERVER (Gunakan Port dari ENV) ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));