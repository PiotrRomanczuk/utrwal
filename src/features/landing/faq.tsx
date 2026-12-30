import { JsonLd } from "@/components/ui/json-ld";
import { FAQ, REVIEWS } from "./content";

/** FAQ with schema.org FAQPage data, so search engines can show the answers. */
export function Faq() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
  return (
    <section id="faq" className="flex scroll-mt-24 flex-col gap-5">
      <h2 className="section-title text-h2">Częste pytania</h2>
      <div className="flex flex-col">
        {FAQ.map((item) => (
          <details key={item.q} className="group border-b border-line py-3">
            <summary className="cursor-pointer list-none font-semibold marker:hidden">
              <span className="mr-2 inline-block text-accent transition-transform group-open:rotate-90">›</span>
              {item.q}
            </summary>
            <p className="mt-2 pl-5 text-ink-2 text-pretty">{item.a}</p>
          </details>
        ))}
      </div>
      <JsonLd data={jsonLd} />
    </section>
  );
}

/** Parents' words; the section stays hidden until there is at least one real review. */
export function Reviews() {
  if (REVIEWS.length === 0) return null;
  return (
    <section id="opinie" className="flex scroll-mt-24 flex-col gap-5">
      <h2 className="section-title text-h2">Opinie rodziców</h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {REVIEWS.map((review) => (
          <li key={review.name + review.text} className="flex flex-col gap-3 rounded-lg border-[1.5px] border-line bg-surface p-5">
            <p className="text-pretty">„{review.text}”</p>
            <span className="text-small text-ink-2">
              {review.name} · {review.role}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
