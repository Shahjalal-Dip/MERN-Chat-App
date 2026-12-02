import { z } from "zod";

export const signupSchema = z
	.object({
		fullName: z
			.string({ required_error: "Full name is required" })
			.trim()
			.min(2, "Full name must be at least 2 characters")
			.max(60, "Full name must be at most 60 characters"),
		username: z
			.string({ required_error: "Username is required" })
			.trim()
			.toLowerCase()
			.min(3, "Username must be at least 3 characters")
			.max(30, "Username must be at most 30 characters")
			.regex(
				/^[a-z0-9_.-]+$/,
				"Username may only contain letters, numbers, dots, underscores, and hyphens"
			),
		password: z
			.string({ required_error: "Password is required" })
			.min(6, "Password must be at least 6 characters")
			.max(128, "Password must be at most 128 characters"),
		confirmPassword: z.string({ required_error: "Please confirm your password" }),
		gender: z.enum(["male", "female", "other"], {
			errorMap: () => ({ message: "Please select a gender option" }),
		}),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: "Passwords don't match",
		path: ["confirmPassword"],
	});

export const loginSchema = z.object({
	username: z
		.string({ required_error: "Username is required" })
		.trim()
		.toLowerCase()
		.min(1, "Username is required")
		.max(30, "Invalid username"),
	password: z
		.string({ required_error: "Password is required" })
		.min(1, "Password is required")
		.max(128, "Invalid password"),
});
