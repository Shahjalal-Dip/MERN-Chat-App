import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const COOKIE_MAX_AGE_MS = 15 * 24 * 60 * 60 * 1000;

export const getCookieOptions = () => ({
	maxAge: COOKIE_MAX_AGE_MS,
	httpOnly: true,
	sameSite: env.cookieSameSite,
	secure: env.isProd || env.cookieSameSite === "none",
	path: "/",
});

export const generateTokenAndSetCookie = (userId, res) => {
	const token = jwt.sign({ userId: userId.toString() }, env.JWT_SECRET, {
		expiresIn: "15d",
	});

	res.cookie("jwt", token, getCookieOptions());
	return token;
};

export const clearTokenCookie = (res) => {
	res.clearCookie("jwt", {
		httpOnly: true,
		sameSite: env.cookieSameSite,
		secure: env.isProd || env.cookieSameSite === "none",
		path: "/",
	});
};

export default generateTokenAndSetCookie;
