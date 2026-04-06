try {
    const app = require('../server.js');
    module.exports = app;
} catch (error) {
    module.exports = (req, res) => {
        res.status(500).json({
            success: false,
            message: "Error loading server",
            error: error.message,
            stack: error.stack
        });
    };
}
