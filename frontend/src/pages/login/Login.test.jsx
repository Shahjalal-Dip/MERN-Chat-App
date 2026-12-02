import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import Login from "./Login";

const mockLogin = vi.fn();

vi.mock("../../hooks/useLogin", () => ({
	default: () => ({
		loading: false,
		login: mockLogin,
	}),
}));

describe("Login page", () => {
	it("associates accessible labels with inputs and submits credentials", async () => {
		const user = userEvent.setup();
		render(
			<MemoryRouter>
				<Login />
			</MemoryRouter>
		);

		const usernameInput = screen.getByLabelText(/username/i);
		const passwordInput = screen.getByLabelText(/password/i);
		const submitBtn = screen.getByRole("button", { name: /login/i });

		await user.type(usernameInput, "alice");
		await user.type(passwordInput, "secret123");
		await user.click(submitBtn);

		expect(mockLogin).toHaveBeenCalledWith("alice", "secret123");
	});
});
