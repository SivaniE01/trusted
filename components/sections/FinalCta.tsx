import { ModalTrigger } from "@/components/modals/ModalTrigger";

/** What happens after the visitor takes the first step: information, not more links. */
const steps = [
  {
    title: "Take the assessment",
    body: "Seven questions, two minutes. No account needed.",
  },
  {
    title: "Get your route",
    body: "We match you to the programme that fits where you are today.",
  },
  {
    title: "Build and get certified",
    body: "Learn with practitioners, build against real briefs and leave with work an employer can inspect.",
  },
] as const;

export function FinalCta() {
  return (
    <section className="final-cta section-shell">
      <div className="cta-orbit cta-orbit-one" />
      <div className="cta-orbit cta-orbit-two" />
      <p className="eyebrow">Your next move starts here</p>
      <h2>
        Ready to become
        <br />
        <span>trusted with AI?</span>
      </h2>
      <p>Three steps from where you are now to work you can prove.</p>
      <ol className="cta-steps">
        {steps.map((step, i) => (
          <li key={step.title} className="cta-step">
            <span className="cta-step-num">{String(i + 1).padStart(2, "0")}</span>
            <strong>{step.title}</strong>
            <span className="cta-step-body">{step.body}</span>
          </li>
        ))}
      </ol>
      <div className="cta-action">
        <ModalTrigger action="assessment" className="button button-gold button-large">
          Find my route{" "}
        </ModalTrigger>
      </div>
    </section>
  );
}
