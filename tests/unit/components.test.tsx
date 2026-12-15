import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ submitAssessment: vi.fn() }));

vi.mock("@/lib/actions/submitAssessment", () => ({ submitAssessment: mocks.submitAssessment }));
// Turnstile can't load in jsdom: emit a token immediately.
vi.mock("@/components/modals/Turnstile", async () => {
  const { useEffect } = await import("react");
  return {
    Turnstile: ({ onToken }: { onToken: (t: string) => void }) => {
      // fire once per mount, like the real widget
      // eslint-disable-next-line react-hooks/exhaustive-deps
      useEffect(() => onToken("test-token"), []);
      return null;
    },
  };
});

import { MobileMenu } from "@/components/layout/MobileMenu";
import { AssessmentModal } from "@/components/modals/AssessmentModal";
import { FaqList } from "@/components/sections/FaqList";
import { faqs } from "@/lib/content/faqs";

beforeEach(() => vi.clearAllMocks());

describe("FaqList", () => {
  it("opens the first answer by default and keeps only one open", async () => {
    const user = userEvent.setup();
    render(<FaqList faqs={faqs} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAttribute("aria-expanded", "true");
    expect(buttons[1]).toHaveAttribute("aria-expanded", "false");

    await user.click(buttons[1]!);
    expect(buttons[0]).toHaveAttribute("aria-expanded", "false");
    expect(buttons[1]).toHaveAttribute("aria-expanded", "true");
    expect(buttons[1]!.closest("article")).toHaveClass("open");

    await user.click(buttons[1]!);
    expect(buttons[1]).toHaveAttribute("aria-expanded", "false");
  });

  it("makes closed answers inert", () => {
    render(<FaqList faqs={faqs} />);
    const regions = screen.getAllByRole("region", { hidden: true });
    expect(regions[0]).not.toHaveAttribute("inert");
    expect(regions[1]).toHaveAttribute("inert");
  });
});

describe("MobileMenu", () => {
  it("is hidden and inert when closed", () => {
    const { container } = render(<MobileMenu open={false} onNavigate={() => {}} />);
    const menu = container.querySelector("#mobile-menu");
    expect(menu).toHaveAttribute("aria-hidden", "true");
    expect(menu).toHaveAttribute("inert");
  });

  it("closes on navigation and links to the courses, cart and account", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<MobileMenu open onNavigate={onNavigate} />);
    await user.click(screen.getByRole("link", { name: /programs/i }));
    expect(onNavigate).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /browse courses/i })).toHaveAttribute("href", "/#programs");
    expect(screen.getByRole("link", { name: /cart/i })).toHaveAttribute("href", "/cart");
    expect(screen.getByRole("link", { name: /my account/i })).toHaveAttribute("href", "/account");
  });
});

describe("AssessmentModal", () => {
  it("walks through 7 questions, scores on the server and links to the recommended course", async () => {
    mocks.submitAssessment.mockResolvedValue({
      ok: true,
      data: { id: "resp_9", track: "AI Leadership", blurb: "Translate your experience…" },
    });
    const user = userEvent.setup();
    render(<AssessmentModal onClose={() => {}} />);

    expect(screen.getByText("1/7")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /built into how i work/i }));
    expect(screen.getByText("2/7")).toBeInTheDocument();
    for (const answer of [
      /shipped something using an api/i,
      /build in checks/i,
      /i write python/i,
      /leading ai adoption/i,
      /a team, a budget/i,
      /getting buy-in/i,
    ]) {
      await user.click(screen.getByRole("button", { name: answer }));
    }

    expect(await screen.findByRole("heading", { name: "AI Leadership" })).toBeInTheDocument();
    expect(mocks.submitAssessment).toHaveBeenCalledWith({
      answers: [2, 2, 2, 2, 2, 2, 2],
      turnstileToken: "test-token",
    });

    expect(screen.getByRole("link", { name: /view ai leadership/i })).toHaveAttribute("href", "/courses/ai-leadership");
  });

  it("can retake the assessment", async () => {
    mocks.submitAssessment.mockResolvedValue({
      ok: true,
      data: { id: "resp_1", track: "AI Practitioner", blurb: "Build confident foundations…" },
    });
    const user = userEvent.setup();
    render(<AssessmentModal onClose={() => {}} />);
    for (const answer of [
      /rarely or never/i,
      /asked a chatbot/i,
      /use it\. it sounded/i,
      /don't write code/i,
      /getting more done/i,
      /my own tasks/i,
      /not knowing where/i,
    ]) {
      await user.click(screen.getByRole("button", { name: answer }));
    }
    await waitFor(() => expect(screen.getByRole("button", { name: /retake/i })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /retake/i }));
    expect(screen.getByText("1/7")).toBeInTheDocument();
  });
});

describe("state classes (regression: formatter once merged them into the base class)", () => {
  it("MobileMenu and PortalStage keep separate state classes", async () => {
    const { PortalStage } = await import("@/components/modals/PortalStage");
    const { container } = render(
      <>
        <MobileMenu open onNavigate={() => {}} />
        <PortalStage current={1} />
      </>,
    );
    expect(container.querySelector("#mobile-menu")).toHaveClass("mobile-menu", "open");
    const dots = container.querySelectorAll(".portal-dots .dot");
    expect(dots[1]).toHaveClass("dot", "active");
    expect(dots[0]).not.toHaveClass("active");
    expect(container.querySelectorAll(".portal-card")[1]).toHaveClass("portal-card", "active");
  });
});
