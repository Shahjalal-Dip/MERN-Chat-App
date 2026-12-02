import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MessageInput from "./MessageInput";

const mockSendMessage = vi.fn();
const mockEmit = vi.fn();

vi.mock("../../hooks/useSendMessage", () => ({
	default: () => ({
		loading: false,
		sendMessage: mockSendMessage,
	}),
}));

vi.mock("../../hooks/useSocketContext", () => ({
	useSocketContext: () => ({
		socket: { emit: mockEmit },
	}),
}));

describe("MessageInput", () => {
	beforeEach(() => {
		mockSendMessage.mockReset();
		mockEmit.mockReset();
	});

	it("sends message on Enter and preserves newline on Shift+Enter", async () => {
		const user = userEvent.setup();
		render(<MessageInput conversationId='conv-123' />);

		const textbox = screen.getByLabelText(/message input/i);
		const sendButton = screen.getByRole("button", { name: /send message/i });
		expect(sendButton).toBeDisabled();

		await user.type(textbox, "Line 1");
		await user.keyboard("{Shift>}{Enter}{/Shift}");
		await user.type(textbox, "Line 2");
		expect(mockSendMessage).not.toHaveBeenCalled();
		expect(sendButton).toBeEnabled();

		await user.keyboard("{Enter}");
		expect(mockSendMessage).toHaveBeenCalledWith({
			text: "Line 1\nLine 2",
			files: [],
		});
		expect(mockEmit).toHaveBeenCalledWith("typing", { conversationId: "conv-123" });
		expect(mockEmit).toHaveBeenCalledWith("stopTyping", { conversationId: "conv-123" });
	});
});
