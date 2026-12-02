import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import generateTokenAndSetCookie, { clearTokenCookie } from "../utils/generateToken.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { loginSchema, signupSchema } from "../validators/auth.validator.js";

// Precomputed valid bcrypt hash used to mitigate username-enumeration timing differences
const DUMMY_PASSWORD_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8hN6M/x8n9e1T5xY0O7p1F2jK3l4mS";

const toPublicUser = (user) => ({
	_id: user._id,
	fullName: user.fullName,
	username: user.username,
	gender: user.gender,
	profilePicture: user.profilePicture,
	lastSeenAt: user.lastSeenAt,
	createdAt: user.createdAt,
});

const buildAvatarUrl = (gender, username) => {
	const encoded = encodeURIComponent(username);
	if (gender === "male") {
		return `https://avatar.iran.liara.run/public/boy?username=${encoded}`;
	}
	if (gender === "female") {
		return `https://avatar.iran.liara.run/public/girl?username=${encoded}`;
	}
	return `https://avatar.iran.liara.run/public?username=${encoded}`;
};

export const signup = asyncHandler(async (req, res) => {
	const { fullName, username, password, gender } = signupSchema.parse(req.body);

	const existingUser = await User.findOne({ username }).lean();
	if (existingUser) {
		throw new AppError("Username already exists", 409);
	}

	const salt = await bcrypt.genSalt(10);
	const hashedPassword = await bcrypt.hash(password, salt);

	const newUser = await User.create({
		fullName,
		username,
		password: hashedPassword,
		gender,
		profilePicture: buildAvatarUrl(gender, username),
		lastSeenAt: new Date(),
	});

	generateTokenAndSetCookie(newUser._id, res);
	res.status(201).json(toPublicUser(newUser));
});

export const login = asyncHandler(async (req, res) => {
	const { username, password } = loginSchema.parse(req.body);

	const user = await User.findOne({ username }).select("+password");
	const passwordToCheck = user?.password || DUMMY_PASSWORD_HASH;
	const isPasswordCorrect = await bcrypt.compare(password, passwordToCheck);

	if (!user || !isPasswordCorrect) {
		throw new AppError("Invalid username or password", 400);
	}

	user.lastSeenAt = new Date();
	await user.save();

	generateTokenAndSetCookie(user._id, res);
	res.status(200).json(toPublicUser(user));
});

export const logout = asyncHandler(async (_req, res) => {
	clearTokenCookie(res);
	res.status(200).json({ message: "Logged out successfully" });
});

export const getMe = asyncHandler(async (req, res) => {
	res.status(200).json(toPublicUser(req.user));
});
