import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const protectRoute = asyncHandler(async (req, _res, next) => {
	const token = req.cookies?.jwt;

	if (!token) {
		throw new AppError("Unauthorized - No token provided", 401);
	}

	const decoded = jwt.verify(token, env.JWT_SECRET);
	if (!decoded?.userId) {
		throw new AppError("Unauthorized - Invalid token", 401);
	}

	const user = await User.findById(decoded.userId).select("-password");
	if (!user) {
		throw new AppError("Unauthorized - User not found", 401);
	}

	req.user = user;
	next();
});

export default protectRoute;
