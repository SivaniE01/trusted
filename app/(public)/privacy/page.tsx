import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { site } from "@/lib/content/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How TrustedtrAiner collects, uses and protects your personal data.",
  alternates: { canonical: "/privacy" },
};

// TODO(legal): draft written from what the site actually collects. Have it reviewed before launch.
export default function PrivacyPage() {
  return (
    <LegalPage eyebrow="Legal" title="Privacy policy" updated="14 December 2026">
      <p>
        This policy explains what personal data TrustedtrAiner (“we”, “us”) collects through this website, why we
        collect it and the choices you have. We act as the data controller for this information.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your name, email address and password (stored only in scrambled form), and the
          IP address and browser of each sign-in.
        </li>
        <li>
          <strong>Purchases:</strong> the courses in your cart and the orders you place. Card details are entered on
          Stripe’s page and never reach us.
        </li>
        <li>
          <strong>Contact form:</strong> the name, email address, topic and message you send us through the contact
          form, so we can reply to you.
        </li>
        <li>
          <strong>Earlier enquiries:</strong> the name, email address and programme from enquiry forms sent before we
          offered online enrolment.
        </li>
        <li>
          <strong>Assessment answers:</strong> your answers to the 2-minute AI level assessment and the programme we
          recommended.
        </li>
        <li>
          <strong>Security checks:</strong> our sign-up, password, contact and assessment forms use Cloudflare Turnstile
          to block spam and abuse. Cloudflare processes technical signals such as your IP address and browser
          characteristics for this purpose.
        </li>
        <li>
          <strong>Sign-in cookie:</strong> keeps you signed in. It is essential and set only when you sign in.
        </li>
        <li>
          <strong>Your cookie choice:</strong> stored in your browser so we don’t ask again.
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        We use your details to run your account, take payment, give you the courses you bought, send account and order
        emails and recommend a programme. Our lawful basis is performing our contract with you, meeting legal duties
        such as keeping payment records, and our legitimate interest in running the site securely.
      </p>
      <p>We don’t sell your personal data, and we don’t send marketing emails without your consent.</p>

      <h2>Analytics</h2>
      <p>
        We only use analytics cookies if you accept them in the cookie banner. You can change your choice at any time by
        clearing this site’s data in your browser.
      </p>

      <h2>Who we share it with</h2>
      <p>
        We use trusted service providers to run the site, store data securely, deliver email, take payments (Stripe) and
        protect our forms.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep account data while your account is open, and payment records for as long as the law requires. Enquiry
        and assessment data is kept for up to 24 months, unless you ask us to delete it sooner.
      </p>

      <h2>Your rights</h2>
      <p>
        Under UK data protection law you can ask to access, correct or delete your personal data, object to or restrict
        how we use it, and ask for a copy in a portable format. Email{" "}
        <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>. You also have the right to complain to the
        Information Commissioner’s Office (ico.org.uk).
      </p>
    </LegalPage>
  );
}
