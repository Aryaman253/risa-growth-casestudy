import { Card, PageHeader } from "@/components/ui";
import { RegStatusForm, SetupPanel, TargetForm } from "@/components/admin-forms";
import { getContext, parseAsOf } from "@/lib/context";
import { dbStatus, listAudit } from "@/lib/db/repo";
import { METRIC_DEFINITIONS } from "@/lib/engine/snapshot";
import { loadSourcePack } from "@/lib/engine/source";
import { inr, num } from "@/lib/format";
import { istDate } from "@/lib/engine/normalize";

export default async function DataPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asOf = parseAsOf((await searchParams).asOf);
  const { raw, snapshot: s } = await getContext(asOf);
  const st = await dbStatus();
  const audit = await listAudit(40);
  const pack = await loadSourcePack();
  const counts = { campaigns: raw.campaigns.length, daily_marketing: raw.daily.length, people: raw.people.length, interactions: raw.interactions.length, registrations: raw.registrations.length, registration_history: raw.regHistory.length, checkins: raw.checkins.length };

  return (
    <div className="space-y-5">
      <PageHeader title="Data & audit"  />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Database">
          <SetupPanel configured={st.configured} initialized={st.initialized} />
          {st.seededAt && <p className="mt-2 text-xs text-muted">Last loaded from source: {new Date(st.seededAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</p>}
          {st.error && <p className="mt-2 text-xs text-rose-700">{st.error}</p>}
          <div className="mt-3 text-xs text-muted">
            Rows after de-duplication:{" "}
            {Object.entries(counts)
              .map(([k, v]) => `${k} ${num(v)}`)
              .join(" · ")}
          </div>
        </Card>
        <Card title="Targets (versioned)" subtitle="A new version applies from its effective time; earlier snapshots keep the old one" className="lg:col-span-2">
          <div className="scroll-thin -mx-1 mb-5 overflow-x-auto px-1 pb-1"><table className="min-w-[540px] w-full text-xs">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-1">Version</th>
                <th>Effective (IST)</th>
                <th className="text-right">Identified</th>
                <th className="text-right">Registrations</th>
                <th className="text-right">Visitors</th>
                <th className="text-right">Budget</th>
              </tr>
            </thead>
            <tbody>
              {raw.targets.map((t, i) => (
                <tr key={i} className={`border-t border-line ${s.target === t ? "bg-indigo-50/60 font-medium" : ""}`}>
                  <td className="py-1">{t.target_version}</td>
                  <td>{istDate(t.effective_at)}</td>
                  <td className="text-right">{num(t.identified_external_people_goal)}</td>
                  <td className="text-right">{num(t.registration_goal)}</td>
                  <td className="text-right">{num(t.unique_external_visitors_goal)}</td>
                  <td className="text-right">{inr(t.marketing_budget_inr)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          {st.initialized && <TargetForm current={(s.target ?? {}) as unknown as Record<string, number | null>} />}
        </Card>
      </div>
      {st.initialized && (
        <Card title="Change a registration status" subtitle="Appends a new full-state version (never overwrites history): use it to test as-of logic">
          <RegStatusForm defaultDate={asOf} />
        </Card>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <details className="rounded-xl border border-line bg-panel px-4 py-3 shadow-sm">
          <summary className="cursor-pointer select-none text-sm font-semibold text-ink">
            Metric definitions <span className="ml-1 text-xs font-normal text-muted">({Object.keys(METRIC_DEFINITIONS).length}, used by the dashboard and Cora)</span>
          </summary>
          <dl className="mt-3 space-y-2 text-xs">
            {Object.entries(METRIC_DEFINITIONS).map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-slate-800">{k}</dt>
                <dd className="text-slate-600">{v}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details className="rounded-xl border border-line bg-panel px-4 py-3 shadow-sm">
          <summary className="cursor-pointer select-none text-sm font-semibold text-ink">
            Source pack notes <span className="ml-1 text-xs font-normal text-muted">({pack.source_file})</span>
          </summary>
          <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-600">
            {pack.readme.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
      </div>
      <Card title="Audit log" subtitle="Every write, who made it and what changed">
        {audit.length ? (
          <div className="scroll-thin max-h-96 overflow-y-auto">
            <table className="w-full text-xs">
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id} className="border-t border-line align-top">
                    <td className="whitespace-nowrap py-1 pr-3 text-muted">{new Date(a.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                    <td className="pr-3">{a.actor}</td>
                    <td className="pr-3 font-medium">{a.action}</td>
                    <td className="pr-3">
                      {a.entity} {a.entity_id}
                    </td>
                    <td className="hidden max-w-md truncate font-mono text-[10px] text-slate-500 md:table-cell">{JSON.stringify(a.detail)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No writes yet.</p>
        )}
      </Card>
    </div>
  );
}
