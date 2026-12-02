import express from "express";
import protectRoute from "../middleware/protectRoute.js";
import {
	createGroupConversation,
	getConversations,
	getOrCreateDMConversation,
	leaveGroupConversation,
	markConversationAsRead,
	updateGroupConversation,
} from "../controllers/conversation.controller.js";

const router = express.Router();

router.use(protectRoute);

router.get("/", getConversations);
router.post("/dm", getOrCreateDMConversation);
router.post("/group", createGroupConversation);
router.patch("/:id/group", updateGroupConversation);
router.post("/:id/leave", leaveGroupConversation);
router.post("/:id/read", markConversationAsRead);

export default router;
