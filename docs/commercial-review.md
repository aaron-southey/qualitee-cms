# QUALITEE commercial and positioning review (December 2026)

This records the reasoning behind the December 2026 update to the site, what was deliberately left alone, and the
decisions that still need the founder. It is an evolution of QUALITEE, not a rebrand: the name, tagline
("AI speed. Quality to a tee."), visual identity, CMS, contact journey and fixed-price model are unchanged.

## What was already strong, and kept

- **Honest proof.** No invented logos, testimonials or statistics. Proof sections stay hidden until real,
  consented evidence exists. This is a strength with technical buyers and was preserved.
- **A low-risk commercial ladder.** Free call → fixed-price health check → fixed-price pilot → retainer/day rate,
  plus packaged offers built around buying triggers. The structure was right; it was the boundaries and the story
  connecting the steps that were weak.
- **Human oversight of AI** as the core promise, and a published AI governance model and AI use statement.

## What was weak, and what changed

| Weakness                                                                                                                                              | Change                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI positioning was generic ("AI agents draft tests, specialists review") and could be claimed by anyone.                                              | Eight named AI workflows, each split into _what the AI does_, _what the engineer does_ and _the control_. Distinctive controls: every new test must prove it can fail; flakiness screening by repeated runs before merge; **no run-time self-healing**, so maintenance fixes arrive as reviewed pull requests. On How we work (all eight) and Home (four).                                                    |
| Positioned as "quality engineering" broadly, with test automation as one service among seven.                                                         | Hero, site description and services lead with **AI-led quality engineering and test automation**. Services re-ordered so automation architecture and AI-led test automation come first. Services intro: "We own the automation transformation, not just the scripts."                                                                                                                                         |
| Little evidence of technical depth across the testing lifecycle.                                                                                      | New "Across the whole testing lifecycle" section: unit, API, integration, UI, end-to-end, performance, CI/CD, architecture, AI-assisted generation and maintenance, strategy. Automation and performance service pages rewritten with layer-by-layer detail.                                                                                                                                                  |
| Sold activities, not outcomes, and had no way to show results without fabricating them.                                                               | Six **outcome measures** (regression feedback time, pipeline duration, flaky test rate, critical journey coverage, escaped defects, test maintenance effort). They are baselined in the health check, compared before and after in the pilot, and reported monthly on a retainer. They are presented as what we measure, never as claimed results. This is also how real case studies will get their numbers. |
| The relationship between health check, pilot and retainer was implied, not shown. Journey ended at "Handover", which works against recurring revenue. | Journey is now **Discovery → Assessment → Roadmap → Implementation → Ongoing optimisation**, each step linked to the engagement and price that delivers it. "Leave you stronger" is kept as a principle inside the retainer (shift from doing to coaching) rather than as an exit.                                                                                                                            |
| Prices were hard-coded in a page template, and packages had no stated boundaries.                                                                     | New `/pricing` page and CMS collection. Every engagement and offer now states deliverables, assumptions, exclusions, duration and effort.                                                                                                                                                                                                                                                                     |
| Founder credibility relied on generic capability statements.                                                                                          | About rewritten around the combination buyers rarely find in one person: senior leadership, architecture, hands-on delivery, CI/CD, performance engineering and governed AI. It states that Aaron personally leads every health check and pilot.                                                                                                                                                              |

## Package boundaries: how the prices are protected

All prices are unchanged from the December 2026 benchmark against the £625 day rate. What changed is that each
price now has a defined scope, so it can't drift.

| Engagement                  | Price                           | Effort basis                         | Key boundaries                                                                                                                                                                                                                                                                 |
| --------------------------- | ------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Discovery call              | Free                            | 30 minutes                           | No system access, no written assessment                                                                                                                                                                                                                                        |
| QA health check             | from £2,950                     | ~5 days over 2 weeks (~£590/day)     | One product, up to 2 repos and 1 pipeline, 6 interviews, access within 2 days. No automation work.                                                                                                                                                                             |
| Automation pilot            | from £6,500                     | ~10 days over 3–4 weeks (~£650/day)  | One web app and its APIs, **up to 5 critical journeys**, stable environment and data from day one, named developer contact. Excludes native mobile, performance, environment build, suite rescue, product defects.                                                             |
| Monthly retainer            | from £2,400 / 4 days (£600/day) | Fixed days per month                 | **3-month initial term**, then 30 days' notice. Unused days carry over one month only. Invoiced in advance. No on-call.                                                                                                                                                        |
| Full quality transformation | Contact us for pricing          | 6–12 months, usually 2–4 days a week | **Always scoped from a paid health check**, then priced as phased fixed-price milestones with sign-off and the right to stop after any phase. Exec sponsor and engineering lead required. Excludes environments, ongoing manual regression, defect fixing, on-call and hiring. |
| Day rate                    | from £625                       | Half-day increments                  | **Minimum one day**. Remote by default, travel at cost.                                                                                                                                                                                                                        |

The transformation has no published price on purpose. At 2–4 days a week for 6–12 months it is roughly 50–200
consultant days, so a single headline figure would be either misleading or alarming. Requiring the health check
first means the scoping work is paid for, and milestone billing keeps cash flow healthy on a long engagement. It
is delivered by one person, so take on at most one at a time alongside other work, and don't promise team-scale
capacity unless you have named associates lined up.

Terms that apply to all engagements (Pricing page): 50% on booking and 50% on delivery for fixed-price work, a
change-control clause for client-side delays, VAT excluded, and IP in the client's repository.

## Recommendations I challenged or did not implement

1. **Founding-client discount (20%), now limited.** A 20% discount on a £6,500 pilot leaves £5,200 for about 10
   days, roughly £520 a day. That is below the retainer rate and close to contractor rates, not consultancy
   rates, and it sits awkwardly next to premium positioning. It is now
   restricted to a health check or pilot, never retainers or day-rate work, and framed as a programme with a
   case-study obligation tied to _measured_ results. **Decision for you:** cap it at a stated number of clients
   (for example three), or reduce it to 10–15% once the first case study is live.
2. **No new prices.** I did not raise prices without evidence. The health check is deliberately priced below the
   day rate as the entry point. Review this once you have conversion data from health check to pilot. If more
   than half convert, the health check can absorb a price rise to around £3,450.
3. **No crediting of the health check fee against the pilot.** It is a common conversion lever, but at £2,950 the
   health check is already thin. Consider it only if conversion from health check to pilot turns out to be weak.
4. **No tiered retainers.** Named tiers (for example Bronze, Silver and Gold) add complexity before there is any
   demand data. One retainer with typical shapes (fractional leadership, automation scale-up) is easier to sell
   and to deliver.
5. **No merging or removal of services.** Accessibility and AI product assurance are further from the core
   proposition, but they serve real buying triggers (the European Accessibility Act, AI feature launches) and
   cost nothing to keep. They now sit lower in the order. Revisit after six months of enquiry data.
6. **No named tools or vendors.** Naming frameworks and AI services would strengthen credibility and SEO, but
   only the founder can say which ones he has actually led. They are flagged as a TODO in `approach.yaml`.
7. **No placeholder statistics or case studies.** The brief asked for measurable outcomes. The honest version is
   a measurement framework now, with real numbers in case studies as engagements complete.

## Decisions and inputs still needed from the founder

- [ ] Confirm the payment terms on the Pricing page (`src/content/singletons/pricing.yaml`).
- [ ] Confirm the 3-month initial term on retainers and the one-day minimum on day-rate work.
- [ ] Confirm the founding-client cap or discount level (see point 1 above).
- [ ] Add **real** founder evidence in Keystatic → About: sector background, two or three verifiable highlights
      from previous roles (these show automatically on Home and About), and years of experience.
- [ ] Name the tools and frameworks you have led (`src/content/singletons/approach.yaml`).
- [ ] Make sure your client contract template matches the assumptions and exclusions on the site. The site
      describes the boundaries; the contract enforces them.
- [ ] After each health check and pilot, capture the before-and-after measures and ask for case-study consent.
      The first real case study will do more for conversion than any other change.

## How to judge whether this is working

Track monthly (Vercel Analytics and your CRM): visits to `/pricing`, enquiries that arrive with a pre-filled
engagement or offer in the message (from the "Ask about this" buttons), discovery-call → health-check conversion, health-check → pilot conversion, pilot → retainer conversion,
and recurring revenue as a share of total revenue.
