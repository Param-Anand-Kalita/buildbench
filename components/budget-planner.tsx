'use client';

import { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Info, TriangleAlert, X } from 'lucide-react';
import { planBuilds, retailerCoverage, SLOT_LABEL, SLOT_ORDER, type ExcludedModel, type PartSlot, type PlannedBuild, type PricedPart } from '@/lib/build-planner';
import { NOT_CONSULTED, RESEARCHED } from '@/lib/price-catalogue';
import { useRememberedState } from '@/lib/remembered-state';
import { AppHeader, ContextStrip, type Mode } from './app-header';

/** A starting point with several hundred qualifying builds; the cheapest six-part build is a little under ₹67,000. */
const DEFAULT_BUDGET = '1,00,000';
const PAGE_SIZE = 20;
const MAX_BUDGET = 10_000_000;
const ALL_BUDGETS = Number.MAX_SAFE_INTEGER;
const COVERAGE = retailerCoverage();
const PRICE_DATE = new Date(`${RESEARCHED}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const rupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;
const range = (min: number, max: number) => (min === max ? rupees(min) : `${rupees(min)} – ${rupees(max)}`);
const count = (value: number) => value.toLocaleString('en-IN');
// Slot labels read mid-sentence: 'CPU' stays upper case, the others are lower case.
const inSentence = (slot: PartSlot) => (slot === 'cpu' ? 'CPU' : SLOT_LABEL[slot].toLowerCase());
const joinList = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** Whole rupees only; commas and spaces are ignored. Returns null for anything else, including an empty box. */
function parseBudget(text: string): number | null {
  const digits = text.replace(/[,\s]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return value > 0 && value <= MAX_BUDGET ? value : null;
}

function PartRow({ part }: { part: PricedPart }) {
  return (
    <li className="plan-part">
      <span className="plan-part-slot">{SLOT_LABEL[part.slot]}</span>
      <div className="plan-part-main">
        <strong>{part.name}</strong>
        {part.variant && <span className="plan-part-variant">Variant priced: {part.variant}</span>}
        {part.unusuallyHigh && (
          <span className="plan-caution"><TriangleAlert size={13} aria-hidden="true" /><span><strong>Unusually high price.</strong> {part.unusuallyHigh}</span></span>
        )}
      </div>
      <div className="plan-part-price">
        <strong>{range(part.min, part.max)}</strong>
        {part.lowConfidence && <span className="plan-single">Single listing</span>}
      </div>
    </li>
  );
}

function BuildCard({ build, rank }: { build: PlannedBuild; rank: number }) {
  return (
    <li className={`plan-card plan-card--${build.budgetStatus}`}>
      <div className="plan-card-head">
        <span className="plan-rank" aria-label={`Rank ${rank}`}>{rank}</span>
        <div className="plan-card-total">
          <strong>Total: {range(build.min, build.max)}</strong>
          <span>Six parts · median {rupees(build.median)} · storage and cooling not included</span>
        </div>
        <span className="plan-part-slot">Price</span>
      </div>
      <ul className="plan-parts">{build.parts.map((part) => <PartRow key={part.id} part={part} />)}</ul>
      <details className="plan-sources">
        <summary>Price sources</summary>
        {build.parts.map((part) => (
          <div key={part.id} className="plan-source-group">
            <h4>{SLOT_LABEL[part.slot]}: {part.name}</h4>
            <ul>
              {part.price.observations.map((o) => (
                <li key={o.url}><a href={o.url} target="_blank" rel="noreferrer">{o.retailer}</a> · {rupees(o.priceInr)}</li>
              ))}
            </ul>
          </div>
        ))}
      </details>
    </li>
  );
}

/** One group's builds that fall on the current page. `total` is the whole group; `first` is the rank of the first shown. */
function BuildSection({ title, intro, builds, total, first }: { title: string; intro?: string; builds: PlannedBuild[]; total: number; first: number }) {
  return (
    <section className="plan-section" aria-label={title}>
      <h3 className="plan-heading">{title} <span className="plan-count">{count(total)}</span></h3>
      {intro && <p className="compat-intro">{intro}</p>}
      <ol className="plan-list" start={first}>{builds.map((build, index) => <BuildCard key={build.parts.map((p) => p.id).join('+')} build={build} rank={first + index} />)}</ol>
    </section>
  );
}

/** At the first or last page a button is marked disabled but stays focusable, so keyboard focus is not lost. */
function Pager({ page, pages, label, onPage }: { page: number; pages: number; label: string; onPage: (page: number) => void }) {
  const button = (name: string, target: number, Icon: typeof ChevronLeft) => {
    const off = target === page;
    return (
      <button type="button" className="outlined-button" aria-label={name} title={name} aria-disabled={off} onClick={() => { if (!off) onPage(target); }}>
        <Icon size={16} aria-hidden="true" />
      </button>
    );
  };
  return (
    <nav className="plan-pager" aria-label={label}>
      {button('First page', 1, ChevronsLeft)}
      {button('Previous page', Math.max(1, page - 1), ChevronLeft)}
      <span>Page {count(page)} of {count(pages)}</span>
      {button('Next page', Math.min(pages, page + 1), ChevronRight)}
      {button('Last page', pages, ChevronsRight)}
    </nav>
  );
}

function ExcludedList({ excluded }: { excluded: ExcludedModel[] }) {
  const bySlot = SLOT_ORDER.map((slot) => ({ slot, models: excluded.filter((model) => model.slot === slot) })).filter((group) => group.models.length > 0);
  return (
    <details className="compat-limits">
      <summary><Info size={14} /> Models excluded from pricing ({excluded.length})</summary>
      {bySlot.map(({ slot, models }) => (
        <div key={slot} className="plan-source-group">
          <h4>{SLOT_LABEL[slot]}</h4>
          <ul>{models.map((model) => <li key={model.id}>{model.name}</li>)}</ul>
        </div>
      ))}
    </details>
  );
}

export default function BudgetPlanner({ onModeChange }: { onModeChange: (mode: Mode) => void }) {
  const [text, setText] = useRememberedState('planner-budget', DEFAULT_BUDGET);
  const [wantedPage, setPage] = useRememberedState('planner-page', 1);
  const summary = useRef<HTMLOutputElement>(null);
  const budget = parseBudget(text);
  const blank = text.trim() === '';
  const invalid = budget === null && !blank; // an empty box is just waiting for input, not an error
  // The search is complete: every qualifying build is found and counted. Only what is drawn is paged.
  const plan = useMemo(() => (budget === null ? null : planBuilds(budget)), [budget]);
  const found = plan ? plan.within.length + plan.mayExceed.length : 0;
  const cheapest = useMemo(() => {
    if (!plan || found > 0) return undefined;
    const all = planBuilds(ALL_BUDGETS);
    return [...all.within, ...all.mayExceed].reduce<number | undefined>((low, build) => (low === undefined || build.min < low ? build.min : low), undefined);
  }, [plan, found]);

  const pages = Math.max(1, Math.ceil(found / PAGE_SIZE));
  const page = Math.min(wantedPage, pages);
  const from = (page - 1) * PAGE_SIZE;
  const withinCount = plan?.within.length ?? 0;
  // One running list, "within budget" first, cut into pages. Ranks restart in each group, as they always have.
  const withinShown = plan?.within.slice(from, from + PAGE_SIZE) ?? [];
  const mayStart = Math.max(0, from - withinCount);
  const mayShown = plan?.mayExceed.slice(mayStart, mayStart + PAGE_SIZE - withinShown.length) ?? [];

  const change = (value: string) => { setText(value); setPage(1); };
  const turn = (next: number) => { setPage(next); summary.current?.scrollIntoView({ block: 'nearest' }); };

  return (
    <div className="lab-app">
      <AppHeader mode="planner" onModeChange={onModeChange} />
      <ContextStrip title="Budget planner" />

      <main className="compat-layout">
        <section className="compat-panel plan-panel" aria-label="Budget">
          <label className="plan-label" htmlFor="plan-budget">Budget</label>
          <div className={`plan-input${invalid ? ' plan-input--invalid' : ''}`}>
            <span aria-hidden="true">₹</span>
            <input id="plan-budget" inputMode="numeric" autoComplete="off" placeholder="Enter your budget here" value={text} onChange={(event) => change(event.target.value)} aria-invalid={invalid} aria-describedby={invalid ? 'plan-budget-error' : undefined} />
            {text !== '' && <button type="button" className="icon-button" onClick={() => change('')} aria-label="Clear budget" title="Clear"><X size={16} aria-hidden="true" /></button>}
          </div>
          {invalid && <p id="plan-budget-error" className="plan-error" role="alert">Enter a whole number of rupees between 1 and {MAX_BUDGET.toLocaleString('en-IN')}, for example {DEFAULT_BUDGET}.</p>}

          <div className="plan-prices">
            <h2>What a total includes</h2>
            <ul>
              <li>CPU, motherboard, RAM kit, case, graphics card and power supply.</li>
              <li><strong>Not included:</strong> storage, CPU cooler and case fans. A working PC needs them, so allow for their cost.</li>
              <li><strong>Assumes no front radiator is fitted</strong> in the case.</li>
              <li>Builds pass six rules only. This does not guarantee that the whole system is compatible or has enough power.</li>
            </ul>
            <details className="plan-retailers">
              <summary>Retailer details</summary>
              <ul>
                <li><strong>Counted from:</strong> {joinList(COVERAGE.counted)}.</li>
                <li><strong>Not consulted:</strong> {joinList(NOT_CONSULTED.map((item) => item.retailer))}.</li>
                <li><strong>Prices read:</strong> {PRICE_DATE}. They are not live and exclude shipping.</li>
              </ul>
            </details>
          </div>
        </section>

        <section className="compat-results" aria-label="Planned builds">
          <output ref={summary} className="plan-summary">
            {found > 0 && <><strong>{count(found)} qualifying {found === 1 ? 'configuration' : 'configurations'}</strong> · showing {count(from + 1)}–{count(from + withinShown.length + mayShown.length)}, cheapest first</>}
          </output>
          {plan === null && <div className="compat-empty"><p>{blank ? 'Enter a budget to see planned builds.' : 'Enter a valid budget to see planned builds.'}</p></div>}
          {plan && plan.emptySlots.length > 0 && (
            <div className="compat-empty"><p>No {plan.emptySlots.map((slot) => inSentence(slot)).join(' or ')} has a verified price, so no build can be priced.</p></div>
          )}
          {plan && plan.emptySlots.length === 0 && (
            <>
              {pages > 1 && <Pager page={page} pages={pages} label="Result pages, top" onPage={turn} />}
              {withinShown.length > 0 && <BuildSection title="Within budget" builds={withinShown} total={withinCount} first={from + 1} />}
              {mayShown.length > 0 && <BuildSection title="May exceed budget" intro={`Lowest estimated total fits ${rupees(plan.budget)}, but the highest does not. Ranked by estimated cost, cheapest first.`} builds={mayShown} total={plan.mayExceed.length} first={mayStart + 1} />}
              {pages > 1 && <Pager page={page} pages={pages} label="Result pages, bottom" onPage={turn} />}
              {found === 0 && (
                <div className="compat-empty">
                  <p>No priced build fits {rupees(plan.budget)}.{cheapest !== undefined && ` The lowest estimated total among all priced builds is ${rupees(cheapest)}.`}</p>
                </div>
              )}
            </>
          )}
          {plan && <ExcludedList excluded={plan.excluded} />}
        </section>
      </main>
    </div>
  );
}
