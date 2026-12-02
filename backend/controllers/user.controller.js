import mongoose from "mongoose";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { isUserOnline } from "../socket/socket.js";
import { escapeRegex } from "../validators/chat.validator.js";

export const getUsersForSidebar = asyncHandler(async (req, res) => {
	const loggedInUserId = req.user._id;
	const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
	const rawLimit = Number.parseInt(req.query.limit, 10);
	const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;

	const filter = { _id: mongoose.trusted({ $ne: loggedInUserId }) };
	if (search) {
		const pattern = new RegExp(escapeRegex(search), "i");
		filter.$or = [{ fullName: pattern }, { username: pattern }];
	}

	const users = await User.find(filter)
		.select("_id fullName username gender profilePicture lastSeenAt")
		.sort({ fullName: 1 })
		.limit(limit)
		.lean();

	const payload = users.map((u) => ({
		...u,
		isOnline: isUserOnline(u._id),
	}));

	res.status(200).json(payload);
});
