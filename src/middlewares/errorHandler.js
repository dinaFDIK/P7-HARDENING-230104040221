// src/middlewares/errorHandler.js (Langkah 8)

module.exports = (err, req, res, next) => {
    // Tampilkan stack trace di konsol server (untuk debugging)
    console.error(err.stack);

    // Mengirim respons JSON yang konsisten
    res.status(err.status || 500).json({
        status: "error",
        message: err.message || "Internal Server Error"
    });
};