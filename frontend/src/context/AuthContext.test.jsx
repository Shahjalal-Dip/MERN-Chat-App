import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContextProvider } from "./AuthContext";
import { useAuthContext } from "../hooks/useAuthContext";

const Probe = () => {
	const { authUser, checkingAuth } = useAuthContext();
	if (checkingAuth) return <div>checking</div>;
	return <div>{authUser ? `user:${authUser.username}` : "unauthenticated"}</div>;
};

describe("AuthContextProvider", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("clears invalid cached user and treats non-JSON /api/auth/me response as unauthenticated", async () => {
		localStorage.setItem("chat-user", JSON.stringify({ message: "<html>" }));
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(
				new Response("<!doctype html><html></html>", {
					status: 200,
					headers: { "content-type": "text/html" },
				})
			)
		);

		render(
			<AuthContextProvider>
				<Probe />
			</AuthContextProvider>
		);

		await waitFor(() => {
			expect(screen.getByText("unauthenticated")).toBeInTheDocument();
		});
		expect(localStorage.getItem("chat-user")).toBeNull();
	});

	it("hydrates valid authenticated user from /api/auth/me", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ _id: "u1", username: "alice", fullName: "Alice" }), {
					status: 200,
					headers: { "content-type": "application/json" },
				})
			)
		);

		render(
			<AuthContextProvider>
				<Probe />
			</AuthContextProvider>
		);

		await waitFor(() => {
			expect(screen.getByText("user:alice")).toBeInTheDocument();
		});
	});
});
