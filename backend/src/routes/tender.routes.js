const express = require("express");
const router = express.Router();

const auth = require("../middlewares/auth.middleware");
const {
  getTenderDocumentJson,
  getTenderDocumentPath
} = require("../controllers/tenderDocuments.controller");

router.get(
  "/tenders/:tenderId/documents/json",
  getTenderDocumentJson
);

router.get(
  "/tenders/:tenderId/documents/path",
  getTenderDocumentPath
);

module.exports = router;
