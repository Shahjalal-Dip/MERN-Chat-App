export const API_BASE_URL = (import.meta.env.VITE_SERVER_URL || "").replace(/\/+$/, "");

export const resolveApiUrl = (path, baseUrl = API_BASE_URL) => {
	if (!path) return baseUrl || "";
	if (/^(https?:|blob:|data:)/i.test(path)) return path;
	const normalizedBase = (baseUrl || "").replace(/\/+$/, "");
	const normalizedPath = path.startsWith("/") ? path : `/${path}`;
	return `${normalizedBase}${normalizedPath}`;
};

export const resolveAssetUrl = (path, baseUrl = API_BASE_URL) => resolveApiUrl(path, baseUrl);

export async function apiRequest(url, options = {}) {
	const { body, headers = {}, ...rest } = options;
	const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

	const response = await fetch(resolveApiUrl(url), {
		credentials: "include",
		...rest,
		headers: {
			...(isFormData ? {} : { "Content-Type": "application/json" }),
			...headers,
		},
		body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
	});

	const contentType = response.headers.get("content-type") || "";
	let data = null;
	if (contentType.includes("application/json")) {
		data = await response.json();
	} else {
		const text = await response.text();
		data = text ? { message: text } : null;
	}

	if (!response.ok) {
		const err = new Error(data?.error || data?.message || `Request failed (${response.status})`);
		err.status = response.status;
		err.details = data?.details;
		throw err;
	}

	return data;
}
