"use client";

import { useEffect, useRef } from "react";
import { AnchorLink } from "@/components/layout/AnchorLink";
import { useModals } from "@/components/modals/ModalProvider";
import { prefersReducedMotion } from "@/lib/motion/env";

/**
 * The lower half of the hero, ported from the POC "Orchestrated Hero Sequence":
 * letter-by-letter copy → reveal actions → odometer-roll 0→7 and 0K→12K+ together.
 * Text is written through refs (no React state), so typing never re-renders the tree.
 */
/**
 * Odometer-style number: every digit sits on a vertical reel that slides continuously, so the count rolls
 * smoothly instead of ticking through whole numbers. `set(v)` accepts fractional values.
 */
function makeRoller(el: HTMLElement, digits: number, suffix: string, final: string) {
  el.textContent = "";
  el.setAttribute("aria-label", final);
  const cols: HTMLElement[] = [];
  const wraps: HTMLElement[] = [];
  for (let i = 0; i < digits; i++) {
    const wrap = document.createElement("i");
    wrap.className = "dg";
    wrap.setAttribute("aria-hidden", "true");
    const col = document.createElement("i");
    col.className = "dg-col";
    col.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<i>${d}</i>`).join("");
    wrap.appendChild(col);
    el.appendChild(wrap);
    wraps.push(wrap);
    cols.push(col);
  }
  if (suffix) {
    const suf = document.createElement("i");
    suf.className = "dg-suffix";
    suf.setAttribute("aria-hidden", "true");
    suf.textContent = suffix;
    el.appendChild(suf);
  }
  const set = (v: number) => {
    const ones = v % 10;
    cols[digits - 1].style.transform = `translate3d(0,${-ones}em,0)`;
    if (digits === 2) {
      const tens = Math.floor(v / 10) + Math.max(0, ones - 9);
      cols[0].style.transform = `translate3d(0,${-tens}em,0)`;
      /* the leading digit only appears once the count reaches two figures */
      const grow = Math.min(1, Math.max(0, v - 9));
      wraps[0].style.width = `${grow * 0.6}em`;
      wraps[0].style.opacity = String(grow);
    }
  };
  set(0);
  return { set };
}

export function HeroSequence({ copy }: { copy: string }) {
  const { openAssessment } = useModals();
  const typedRef = useRef<HTMLSpanElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const proofRef = useRef<HTMLDivElement>(null);
  const stat7Ref = useRef<HTMLElement>(null);
  const stat12kRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const typed = typedRef.current;
    const actions = actionsRef.current;
    const proof = proofRef.current;
    const stat7 = stat7Ref.current;
    const stat12k = stat12kRef.current;
    const heroSec = typed?.closest<HTMLElement>("#top");
    if (!typed || !actions || !proof || !stat7 || !stat12k || !heroSec) return;

    const roll7 = makeRoller(stat7, 1, "", "7");
    const roll12k = makeRoller(stat12k, 2, "K+", "12K+");
    const reduced = prefersReducedMotion();
    let typingTimeout = 0;
    let stepTimeouts: number[] = [];
    let animFrameId = 0;

    const clearHeroTimeline = () => {
      window.clearTimeout(typingTimeout);
      stepTimeouts.forEach((t) => window.clearTimeout(t));
      stepTimeouts = [];
      cancelAnimationFrame(animFrameId);
      typed.textContent = "";
      actions.classList.remove("is-revealed");
      proof.classList.remove("is-revealed");
      roll7.set(0);
      roll12k.set(0);
    };

    /* both counters roll together on a long ease-out so they glide to a stop */
    const countUp = () => {
      const start = performance.now();
      const animate = (now: number) => {
        const t = now - start;
        const p7 = Math.min(t / 2000, 1);
        const p12 = Math.min(t / 2600, 1);
        roll7.set(7 * (1 - Math.pow(1 - p7, 4)));
        roll12k.set(12 * (1 - Math.pow(1 - p12, 4)));
        if (p12 < 1) animFrameId = requestAnimationFrame(animate);
      };
      animFrameId = requestAnimationFrame(animate);
    };

    const typeTextLetterByLetter = () => {
      let charIndex = 0;
      const typeNextChar = () => {
        if (charIndex < copy.length) {
          typed.textContent += copy.charAt(charIndex);
          charIndex++;
          typingTimeout = window.setTimeout(typeNextChar, 14);
        } else {
          actions.classList.add("is-revealed");
          stepTimeouts.push(
            window.setTimeout(() => {
              proof.classList.add("is-revealed");
              countUp();
            }, 350),
          );
        }
      };
      typeNextChar();
    };

    const startHeroSequence = () => {
      clearHeroTimeline();
      if (reduced) {
        typed.textContent = copy;
        actions.classList.add("is-revealed");
        proof.classList.add("is-revealed");
        roll7.set(7);
        roll12k.set(12);
        return;
      }
      /* typing starts right after the heading finishes (t = 1250ms) */
      stepTimeouts.push(window.setTimeout(typeTextLetterByLetter, 1250));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            heroSec.classList.add("is-visible");
            startHeroSequence();
          } else {
            heroSec.classList.remove("is-visible");
            clearHeroTimeline();
          }
        });
      },
      { threshold: 0.15 },
    );
    observer.observe(heroSec);

    return () => {
      observer.disconnect();
      clearHeroTimeline();
    };
  }, [copy]);

  return (
    <>
      <p className="hero-copy hero-copy-animated" id="typed-hero-copy">
        <span className="sr-only">{copy}</span>
        <span aria-hidden="true" ref={typedRef} />
      </p>
      <div className="hero-actions hero-actions-animated" ref={actionsRef}>
        <AnchorLink href="/#programs" className="button button-gold button-large">
          Browse courses
        </AnchorLink>
        <button type="button" className="button button-ghost button-large" onClick={openAssessment}>
          <span className="play-dot" aria-hidden="true">
            ◆
          </span>{" "}
          Take the 2-minute assessment
        </button>
      </div>
      <div className="hero-proof hero-proof-animated" aria-label="Program highlights" ref={proofRef}>
        <div>
          <strong className="stat-count count-7" ref={stat7Ref}>
            0
          </strong>
          <span>
            week flagship
            <br />
            cohort
          </span>
        </div>
        <div>
          <strong className="stat-count count-12k" ref={stat12kRef}>
            0K+
          </strong>
          <span>
            reviewed
            <br />
            AI builds
          </span>
        </div>
        <div>
          <strong>1:1</strong>
          <span>
            career
            <br />
            matching
          </span>
        </div>
      </div>
    </>
  );
}
