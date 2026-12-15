import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/contact/ContactForm";
import { Footer } from "@/components/layout/Footer";
import { ParticleStage } from "@/components/webgl/ParticleStage";
import { isContactInterest } from "@/lib/content/tracks";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Choosing a programme, training your team or hiring our graduates? Send us a message and we'll reply by email.",
  alternates: { canonical: "/contact" },
};

const reasons = [
  "Not sure which programme fits? We'll help you choose.",
  "Training a team? We run private cohorts and executive intensives.",
  "Hiring? Meet certified, portfolio-vetted talent.",
];

export default function ContactPage({ searchParams }: PageProps<"/contact">) {
  return (
    <>
      <ParticleStage animated={false} />
      <main>
        <section className="section-shell pt-36 pb-24">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-20">
            <div>
              <p className="eyebrow">Get in touch</p>
              <h1 className="mt-4 mb-6 text-[clamp(36px,6vw,68px)] leading-none font-[535] tracking-[-0.05em] text-cream">
                Ask the question.
                <br />
                <span className="text-gold-bright">Get a straight answer.</span>
              </h1>
              <p className="max-w-[48ch] text-[17px] leading-[1.7] text-muted">
                Choosing a programme, training a team or hiring graduates? Tell us what you need and someone from the
                team will reply by email.
              </p>
              <ul className="mt-8 grid list-none gap-3 p-0 text-sm text-muted">
                {reasons.map((reason) => (
                  <li key={reason}>
                    <span aria-hidden="true" className="mr-2 text-gold">
                      ◆
                    </span>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
            <div className="h-fit border border-line-gold bg-ink-soft/95 p-5 sm:p-10 [&_form]:mt-0">
              <Suspense>
                <Form searchParams={searchParams} />
              </Suspense>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

/** Links such as /contact?interest=Team%20training pre-select the topic. */
async function Form({ searchParams }: Pick<PageProps<"/contact">, "searchParams">) {
  const { interest } = await searchParams;
  return <ContactForm defaultInterest={isContactInterest(interest) ? interest : "General enquiry"} />;
}
