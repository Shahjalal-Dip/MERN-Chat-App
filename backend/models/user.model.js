import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
	{
		fullName: {
			type: String,
			required: true,
			trim: true,
			minlength: 2,
			maxlength: 60,
		},
		username: {
			type: String,
			required: true,
			unique: true,
			lowercase: true,
			trim: true,
			minlength: 3,
			maxlength: 30,
		},
		password: {
			type: String,
			required: true,
			minlength: 6,
			select: false,
		},
		gender: {
			type: String,
			required: true,
			enum: ["male", "female", "other"],
		},
		profilePicture: {
			type: String,
			default: "",
		},
		lastSeenAt: {
			type: Date,
			default: null,
		},
	},
	{ timestamps: true }
);

userSchema.index({ fullName: 1 });

const User = mongoose.model("User", userSchema);

export default User;
