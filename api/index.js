module.exports = (req, res) => {
    try {
        const app = require('../server.js');
        return app(req, res);
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error loading server",
            error: error.message,
            stack: error.stack
        });
    }
};
