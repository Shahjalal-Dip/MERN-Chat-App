import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_DIR = path.resolve(__dirname, "..", "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
	fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Map([
	["image/jpeg", ".jpg"],
	["image/png", ".png"],
	["image/webp", ".webp"],
	["image/gif", ".gif"],
	["application/pdf", ".pdf"],
	["text/plain", ".txt"],
	["application/zip", ".zip"],
	["application/x-zip-compressed", ".zip"],
	["application/msword", ".doc"],
	["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"],
]);

const storage = multer.diskStorage({
	destination: (_req, _file, cb) => {
		cb(null, UPLOADS_DIR);
	},
	filename: (_req, file, cb) => {
		const ext = ALLOWED_MIME_TYPES.get(file.mimetype) || "";
		cb(null, `${crypto.randomUUID()}${ext}`);
	},
});

const upload = multer({
	storage,
	limits: {
		fileSize: env.maxFileSizeBytes,
		files: 4,
	},
	fileFilter: (_req, file, cb) => {
		if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
			return cb(
				new AppError(
					"Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, PDF, TXT, DOC, DOCX, ZIP.",
					400
				)
			);
		}
		return cb(null, true);
	},
});

export const optionalAttachmentsUpload = (req, res, next) => {
	if (req.is("multipart/form-data")) {
		return upload.array("attachments", 4)(req, res, next);
	}
	return next();
};

export const cleanupUploadedFiles = async (files = []) => {
	await Promise.all(
		files.map((file) =>
			fs.promises.unlink(file.path).catch(() => {
				// Ignore cleanup errors for already-removed files
			})
		)
	);
};

export const deleteStoredUploadByUrl = async (url) => {
	if (!url || !url.startsWith("/uploads/")) return;
	const filename = path.basename(url);
	if (!filename || filename === ".gitkeep") return;
	const targetPath = path.join(UPLOADS_DIR, filename);
	await fs.promises.unlink(targetPath).catch(() => {});
};
