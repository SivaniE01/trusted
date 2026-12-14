import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AnchorLink } from "@/components/layout/AnchorLink";
import { Footer } from "@/components/layout/Footer";
import { AddToCart } from "@/components/shop/AddToCart";
import { ParticleStage } from "@/components/webgl/ParticleStage";
import { formatPrice, programs } from "@/lib/content/programs";
import { contactHref } from "@/lib/content/site";
import { publicCourses } from "@/lib/server/courses";

/* The course is looked up before anything is sent, so a wrong address still gets a real 404. */
export const instant = false;

export function generateStaticParams() {
  return programs.map(({ slug }) => ({ slug }));
}

async function findCourse(slug: string) {
  return (await publicCourses()).find((course) => course.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const course = await findCourse((await params).slug);
  if (!course) return {};
  return { title: course.name, description: course.summary, alternates: { canonical: `/courses/${course.slug}` } };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const course = await findCourse((await params).slug);
  if (!course) notFound();

  return (
    <>
      <ParticleStage animated={false} />
      <main>
        <article className="section-shell pt-36 pb-24">
          <p className="mb-8 text-sm text-muted">
            <AnchorLink href="/#programs">← All courses</AnchorLink>
          </p>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div>
              <p className="program-level">{course.level}</p>
              <h1 className="mt-4 mb-6 text-[clamp(36px,6vw,68px)] leading-none font-[535] tracking-[-0.05em] text-cream">
                {course.name}
              </h1>
              <p className="max-w-[62ch] text-[17px] leading-[1.7] text-muted">{course.summary}</p>
              {course.details && (
                <p className="mt-6 max-w-[62ch] text-[15px] leading-[1.75] whitespace-pre-line text-muted">
                  {course.details}
                </p>
              )}
              <ul className="mt-8 grid list-none gap-2 p-0 text-sm text-muted">
                {course.meta.map((item) => (
                  <li key={item}>
                    <span aria-hidden="true" className="mr-2 text-gold">
                      ◆
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <aside className="h-fit border border-line-gold bg-ink-soft p-7">
              <Image
                src={`/images/programs/${course.slug}.svg`}
                alt=""
                width={400}
                height={220}
                loading="eager"
                className="mb-6"
              />
              <p className="mb-5 text-3xl font-[520] tracking-[-0.04em] text-cream">{formatPrice(course.priceGbp)}</p>
              {course.priceGbp === null ? (
                <a className="button button-gold w-full" href={contactHref(`${course.name} enquiry`)}>
                  Contact us
                </a>
              ) : (
                <AddToCart slug={course.slug} />
              )}
            </aside>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
