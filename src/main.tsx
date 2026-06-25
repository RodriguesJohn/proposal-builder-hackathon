import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Check,
  Clipboard,
  Clock3,
  DollarSign,
  FileText,
  Layers3,
  Sparkles,
  TriangleAlert,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import "./styles.css";

const exampleBrief = `Client: Northstar Studio
Boutique fitness brand launching in September.
Needs a lightweight member portal.
Must include class packages, trainer bios, forms, and Stripe checkout.
Budget is around $12k.
Target timeline is 5 weeks.
Concern: they do not want a complex CMS.
Nice to have: referral codes and welcome emails.`;

type Proposal = {
  title: string;
  client: string;
  budgetLabel: string;
  timelineLabel: string;
  summary: string;
  objectives: string[];
  scope: string[];
  timeline: string[];
  assumptions: string[];
  risks: string[];
  tiers: Array<{ name: string; price: string; description: string; includes: string[] }>;
  nextSteps: string[];
};

const splitSentences = (text: string) =>
  text
    .split(/\n|\.|;/)
    .map((item) => item.trim())
    .filter(Boolean);

const parseAmount = (value: string, suffix?: string) => {
  const amount = Number(value.replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;
  return suffix?.toLowerCase() === "k" ? amount * 1000 : amount;
};

const findBudget = (text: string) => {
  const range = text.match(/\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*[-–]\s*\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?/i);
  if (range) {
    const min = parseAmount(range[1], range[2]);
    const max = parseAmount(range[3], range[4] || range[2]);
    if (min && max) return { value: max, label: `${formatCurrency(min)}-${formatCurrency(max)}` };
  }

  const labeled = text.match(/(?:budget|around|about|roughly|up to|under|cap|not exceed)[:\s]*(?:\$|USD\s*)?(\d[\d,]*(?:\.\d+)?)(k)?/i);
  const direct = text.match(/(?:\$|USD\s*)(\d[\d,]*(?:\.\d+)?)(k)?/i);
  const match = labeled || direct;
  if (!match) return null;

  const value = parseAmount(match[1], match[2]);
  return value ? { value, label: formatCurrency(value) } : null;
};

const findTimeline = (text: string) => {
  const clauses = splitSentences(text);
  const timelineClause = clauses.find((clause) =>
    /timeline|launch|ready|deadline|asap|week|month|day|quarter|q[1-4]|by\s+[a-z]+/i.test(clause)
  );
  if (!timelineClause) return null;

  const bounded = timelineClause.match(/\b(\d+\s*(?:weeks?|months?|days?)|asap|end of [a-z]+|by [a-z]+ \d{1,2}|q[1-4]|[a-z]+)\b/i);
  return bounded?.[1]?.trim() ?? timelineClause.replace(/target timeline is|timeline is|ready in|launching in/gi, "").trim();
};

const cleanClientName = (text: string) => {
  const labelMatch = text.match(/(?:client|company|brand)\s*[:\-]\s*([^\n.,]+)/i);
  if (labelMatch) return labelMatch[1].trim();
  const firstLine = text.split("\n").find(Boolean);
  return firstLine?.replace(/client|company|brand/gi, "").replace(/[:\-]/g, "").trim() || "Client";
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const inferProposal = (input: string): Proposal => {
  const text = input.trim() || exampleBrief;
  const sentences = splitSentences(text);
  const client = cleanClientName(text);
  const budget = findBudget(text);
  const timeline = findTimeline(text);

  const riskSentences = sentences.filter((sentence) =>
    /concern|risk|worried|without|no final|not want|do not want|complex|deadline|blocked|missing|unclear/i.test(sentence)
  );
  const wants = sentences.filter(
    (sentence) =>
      !riskSentences.includes(sentence) &&
      /need|must|include|want|asked|nice to have|looking|build|create|automate|portal|checkout|dashboard|email|form|stripe|hubspot|salesforce/i.test(sentence)
  );

  const scope = [
    ...wants.slice(0, 5),
    wants.length < 2 ? "Discovery workshop, solution outline, implementation, launch support, and handoff documentation." : "",
  ].filter(Boolean);

  const base = budget?.value ?? 12000;
  const tierOne = Math.max(3000, Math.round(base * 0.65 / 500) * 500);
  const tierTwo = Math.max(tierOne + 1500, Math.round(base / 500) * 500);
  const tierThree = Math.max(tierTwo + 2500, Math.round(base * 1.35 / 500) * 500);

  return {
    title: `${client} Proposal`,
    client,
    budgetLabel: budget?.label ?? "Tiered",
    timelineLabel: timeline ?? "4 weeks",
    summary: `${client} needs a focused implementation that turns the current requirements into a launch-ready experience with clear ownership, a short delivery plan, and a simple operating model after handoff.`,
    objectives: [
      "Convert rough requirements into a clear launch scope.",
      "Ship the highest-value workflow first, with optional enhancements separated from core delivery.",
      "Reduce client lift by clarifying content, approvals, and handoff responsibilities up front.",
    ],
    scope,
    timeline: [
      "Week 1: discovery, requirements cleanup, success criteria, and content inventory.",
      "Weeks 2-3: core build, review loops, integrations, and first usable version.",
      "Week 4: polish, QA, launch checklist, and client handoff.",
      timeline ? `Target constraint: ${timeline}.` : "Target constraint: confirm launch date before final pricing.",
    ],
    assumptions: [
      "Client provides brand assets, account access, and one decision maker for approvals.",
      "Copy and content can be finalized during the first delivery phase.",
      "Third-party tools are already selected or can be selected during discovery.",
      "Major scope changes after kickoff are handled as change requests.",
    ],
    risks: [
      ...(riskSentences.length ? riskSentences.slice(0, 3) : ["Unclear content ownership can slow delivery.", "Nice-to-have features may compete with launch-critical work."]),
      budget ? `Budget signal: ${budget.label} should be protected by separating core scope from add-ons.` : "Budget is not explicit yet; pricing should be presented as tiers.",
    ],
    tiers: [
      {
        name: "Launch",
        price: formatCurrency(tierOne),
        description: "Core workflow, clean delivery, and basic handoff.",
        includes: ["Discovery", "Primary user flow", "Responsive implementation", "Launch checklist"],
      },
      {
        name: "Growth",
        price: formatCurrency(tierTwo),
        description: "Core build plus integrations and stronger operational handoff.",
        includes: ["Everything in Launch", "Key integration setup", "Analytics events", "Team training"],
      },
      {
        name: "Scale",
        price: formatCurrency(tierThree),
        description: "Fuller rollout with automation, polish, and post-launch support.",
        includes: ["Everything in Growth", "Automation layer", "Advanced QA", "30-day support"],
      },
    ],
    nextSteps: [
      "Confirm final launch deadline and decision maker.",
      "Approve the preferred tier and any add-ons.",
      "Collect assets, access, and content owners.",
      "Schedule kickoff and first review checkpoint.",
    ],
  };
};

const Section = ({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) => (
  <section className="section-card">
    <div className="section-title">
      <span className="icon-chip">
        <Icon size={16} />
      </span>
      <h2>{title}</h2>
    </div>
    {children}
  </section>
);

const BulletList = ({ items }: { items: string[] }) => (
  <ul className="bullet-list">
    {items.map((item) => (
      <li key={item}>
        <Check size={16} />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const Stat = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) => (
  <div className="stat">
    <div className="stat-label">
      <Icon size={14} />
      {label}
    </div>
    <p>{value}</p>
  </div>
);

const App = () => {
  const [brief, setBrief] = useState(exampleBrief);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const proposal = useMemo(() => inferProposal(brief), [brief]);

  const proposalText = useMemo(
    () =>
      [
        proposal.title,
        "",
        "Project Details",
        `Client: ${proposal.client}`,
        `Budget: ${proposal.budgetLabel}`,
        `Timeline: ${proposal.timelineLabel}`,
        "",
        "Summary",
        proposal.summary,
        "",
        "Objectives",
        ...proposal.objectives.map((item) => `- ${item}`),
        "",
        "Scope",
        ...proposal.scope.map((item) => `- ${item}`),
        "",
        "Timeline",
        ...proposal.timeline.map((item) => `- ${item}`),
        "",
        "Risks",
        ...proposal.risks.map((item) => `- ${item}`),
        "",
        "Pricing Tiers",
        ...proposal.tiers.flatMap((tier) => [`- ${tier.name}: ${tier.price}`, `  ${tier.description}`, `  Includes: ${tier.includes.join(", ")}`]),
        "",
        "Next Steps",
        ...proposal.nextSteps.map((item) => `- ${item}`),
      ].join("\n"),
    [proposal]
  );

  const copyProposal = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(proposalText);
      } else {
        throw new Error("Clipboard unavailable");
      }
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
    window.setTimeout(() => setCopyStatus("idle"), 1800);
  };

  return (
    <main>
      <div className="shell">
        <header className="hero">
          <div>
            <div className="badge">
              <Sparkles size={14} />
              Proposal Builder
            </div>
            <h1>
              Turn rough client notes
              <span>into a proposal.</span>
            </h1>
            <p>Paste requirements and get scope, risks, pricing tiers, and next steps.</p>
          </div>
          <button aria-label="Copy generated proposal draft" className="copy-button" type="button" onClick={copyProposal}>
            <Clipboard size={16} />
            {copyStatus === "copied" ? "Copied" : copyStatus === "error" ? "Copy failed" : "Copy Draft"}
          </button>
          <p className="sr-only" aria-live="polite">
            {copyStatus === "copied" ? "Proposal copied." : copyStatus === "error" ? "Copy failed." : ""}
          </p>
        </header>

        <div className="workspace">
          <section className="notes-card">
            <div className="notes-head">
              <div>
                <label htmlFor="brief">Client Notes</label>
                <p>Requirements, budget, timeline, concerns.</p>
              </div>
              <button type="button" onClick={() => setBrief(exampleBrief)}>
                Reset
              </button>
            </div>
            <textarea id="brief" value={brief} onChange={(event) => setBrief(event.target.value)} />
          </section>

          <div className="result-stack">
            <section className="proposal-card">
              <div className="proposal-head">
                <div>
                  <p>Generated Draft</p>
                  <h2>{proposal.title}</h2>
                </div>
                <Wand2 size={20} />
              </div>
              <div className="proposal-body">
                <div className="stats">
                  <Stat icon={FileText} label="Client" value={proposal.client} />
                  <Stat icon={DollarSign} label="Budget" value={proposal.budgetLabel} />
                  <Stat icon={Clock3} label="Plan" value={proposal.timelineLabel} />
                </div>
                <p>{proposal.summary}</p>
              </div>
            </section>

            <div className="grid">
              <Section icon={ArrowRight} title="Objectives">
                <BulletList items={proposal.objectives} />
              </Section>
              <Section icon={Layers3} title="Scope">
                <BulletList items={proposal.scope} />
              </Section>
              <Section icon={Clock3} title="Timeline">
                <BulletList items={proposal.timeline} />
              </Section>
              <Section icon={TriangleAlert} title="Risks">
                <BulletList items={proposal.risks} />
              </Section>
            </div>

            <Section icon={FileText} title="Pricing Tiers">
              <div className="tiers">
                {proposal.tiers.map((tier) => (
                  <article key={tier.name}>
                    <h3>{tier.name}</h3>
                    <strong>{tier.price}</strong>
                    <p>{tier.description}</p>
                    <ul>
                      {tier.includes.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </Section>
          </div>
        </div>
      </div>
    </main>
  );
};

createRoot(document.getElementById("root")!).render(<App />);
