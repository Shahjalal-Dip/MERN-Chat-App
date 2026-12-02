import express from "express";
import protectRoute from "../middleware/protectRoute.js";
import { optionalAttachmentsUpload } from "../middleware/upload.js";
import {
	deleteMessage,
	editMessage,
	getMessages,
	searchMessages,
	sendMessage,
	toggleReaction,
} from "../controllers/message.controller.js";

const router = express.Router();

router.use(protectRoute);

router.get("/search", searchMessages);
router.get("/:conversationId", getMessages);
router.post("/:conversationId", optionalAttachmentsUpload, sendMessage);
router.patch("/:messageId", editMessage);
router.delete("/:messageId", deleteMessage);
router.post("/:messageId/reactions", toggleReaction);

export default router;
