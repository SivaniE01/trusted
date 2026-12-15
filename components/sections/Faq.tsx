import { FaqList } from "@/components/sections/FaqList";
import { toFaqs } from "@/lib/content/editable";
import { getSection } from "@/lib/server/content";

export async function Faq() {
  const faqs = toFaqs(await getSection("faqs"));
  return (
    <section className="faq section-shell" id="faq">
      <div className="faq-heading">
        <p className="eyebrow">Questions, answered</p>
        <h2>
          Before you
          <br />
          <span>make the move.</span>
        </h2>
      </div>
      <FaqList faqs={faqs} />
    </section>
  );
}
