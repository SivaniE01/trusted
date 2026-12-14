import { Fragment } from "react";
import { getSection } from "@/lib/server/content";

export async function SignalBand() {
  const roles = (await getSection("roles")) as { role: string }[];
  return (
    <section className="signal-band" id="signal">
      <p>Built for ambitious people inside</p>
      <div className="signal-logos" aria-label="Roles our learners work in">
        {roles.map(({ role }, i) => (
          <Fragment key={i}>
            {i > 0 && <i aria-hidden="true" />}
            <span>{role}</span>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
