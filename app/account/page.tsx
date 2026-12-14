import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { ShopShell } from "@/components/shop/ShopShell";
import { isStaff } from "@/lib/admin/access";
import { formatDate, titleCase } from "@/lib/admin/format";
import { formatPrice } from "@/lib/content/programs";
import { contactHref } from "@/lib/content/site";
import { publicCourses } from "@/lib/server/courses";
import { getDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/session";
import { formatPence } from "@/lib/shop/money";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

const heading = "m-0 text-2xl font-[520] tracking-[-0.03em] text-cream";

export default function AccountPage() {
  return (
    <ShopShell>
      <Account />
    </ShopShell>
  );
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const artwork = (slug: string) => `/images/programs/${slug}.svg`;

async function Account() {
  const user = await requireUser("/account");
  const db = getDb();
  const [orders, cart, courses] = await Promise.all([
    /* only finished payments: abandoned attempts would just be noise here */
    db.order.findMany({
      where: { userId: user.id, status: { in: ["PAID", "REFUNDED"] } },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    }),
    db.cartItem.findMany({ where: { userId: user.id }, select: { courseSlug: true } }),
    publicCourses(),
  ]);

  const enrolled = orders
    .filter((order) => order.status === "PAID")
    .flatMap((order) => order.items.map((item) => ({ ...item, date: order.paidAt ?? order.createdAt })));
  const owned = new Set(enrolled.map((item) => item.courseSlug));
  const notOwned = courses.filter((course) => !owned.has(course.slug));
  const waiting = notOwned.filter(
    (course) => course.priceGbp !== null && cart.some((item) => item.courseSlug === course.slug),
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-6 border-b border-line pb-10">
        <span
          aria-hidden="true"
          className="grid size-20 shrink-0 place-items-center rounded-full border border-line-gold bg-ink-soft text-2xl font-[520] text-gold-bright"
        >
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="m-0 text-[clamp(32px,5vw,52px)] leading-tight font-[500] tracking-[-0.05em] break-words text-cream">
            {user.name}
          </h1>
          <p className="m-0 mt-1 break-all text-muted">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isStaff(user.role) && (
            <Link href="/admin" className="button button-gold">
              Open admin portal
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>

      {waiting.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border border-line-gold bg-ink-soft p-6">
          <p className="m-0 text-cream">
            {waiting.map((course) => course.name).join(", ")}
            <span className="block text-sm text-muted">
              Waiting in your cart, {formatPence(waiting.reduce((sum, course) => sum + course.priceGbp! * 100, 0))}
            </span>
          </p>
          <a href="/cart" className="button button-gold">
            Go to cart
          </a>
        </div>
      )}

      {enrolled.length > 0 && (
        <section className="mt-12" aria-labelledby="my-courses">
          <h2 id="my-courses" className={heading}>
            My courses
          </h2>
          <ul className="m-0 mt-6 grid list-none gap-4 p-0">
            {enrolled.map((item) => (
              <li
                key={item.id}
                className="grid items-center gap-6 border border-line-gold bg-ink-soft p-5 sm:grid-cols-[220px_minmax(0,1fr)_auto]"
              >
                <Image src={artwork(item.courseSlug)} alt="" width={400} height={220} className="h-auto w-full" />
                <div>
                  <h3 className="m-0 text-xl font-[520] text-cream">{item.name}</h3>
                  {courses
                    .find((course) => course.slug === item.courseSlug)
                    ?.meta.map((line) => (
                      <p key={line} className="m-0 mt-1 text-sm text-muted">
                        {line}
                      </p>
                    ))}
                  <p className="m-0 mt-3 text-sm text-gold-bright">Enrolled on {formatDate(item.date)}</p>
                </div>
                <Link href={`/courses/${item.courseSlug}`} className="button button-gold justify-self-start">
                  View course
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {notOwned.length > 0 && (
        <section className="mt-12" aria-labelledby="other-courses">
          <h2 id="other-courses" className={heading}>
            {enrolled.length > 0 ? "Take your next course" : "Choose your first course"}
          </h2>
          {enrolled.length === 0 && (
            <p className="m-0 mt-2 text-muted">You haven’t enrolled yet. Courses you buy will appear here.</p>
          )}
          <ul className="m-0 mt-6 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {notOwned.map((course) => (
              <li key={course.slug}>
                <Link
                  href={`/courses/${course.slug}`}
                  className="group flex h-full flex-col border border-line bg-ink-soft transition-colors hover:border-line-gold"
                >
                  <Image src={artwork(course.slug)} alt="" width={400} height={220} className="h-auto w-full" />
                  <span className="flex flex-1 flex-col p-5">
                    <span className="text-lg font-[520] text-cream group-hover:text-gold-bright">{course.name}</span>
                    {course.meta.map((line) => (
                      <span key={line} className="mt-1 text-sm text-muted">
                        {line}
                      </span>
                    ))}
                    <span className="mt-auto pt-5 text-xl text-cream">{formatPrice(course.priceGbp)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {orders.length > 0 && (
        <section className="mt-12" aria-labelledby="orders">
          <h2 id="orders" className={heading}>
            Orders
          </h2>
          <ul className="m-0 mt-4 list-none p-0 text-sm">
            {orders.map((order) => (
              <li
                key={order.id}
                className="grid gap-x-6 gap-y-1 border-b border-line py-4 text-muted sm:grid-cols-[180px_minmax(0,1fr)_100px_180px]"
              >
                <span>{formatDate(order.paidAt ?? order.createdAt)}</span>
                <span className="text-cream">{order.items.map((item) => item.name).join(", ")}</span>
                <span className="text-cream">{formatPence(order.totalPence)}</span>
                <span className="flex flex-wrap gap-x-4">
                  {titleCase(order.status)}
                  {order.status === "PAID" &&
                    order.refundedPence > 0 &&
                    ` (${formatPence(order.refundedPence)} refunded)`}
                  {order.receiptUrl && (
                    <a
                      href={order.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gold-bright! underline!"
                    >
                      Receipt
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-12 mb-0 text-sm text-muted">
        Question about a course or payment?{" "}
        <a href={contactHref("Help with my account")} className="text-gold-bright! underline!">
          Email us
        </a>
      </p>
    </>
  );
}
