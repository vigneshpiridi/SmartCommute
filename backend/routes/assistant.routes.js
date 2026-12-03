const express = require("express");
const router = express.Router();
const { askAssistant } = require("../controllers/assistant.controller");

// PASSENGER: ASK THE SMARTCOMMUTE ASSISTANT
router.post("/ask", askAssistant);

module.exports = router;
