import { useState } from "react";
import { addMonths, format, startOfMonth } from "date-fns";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FinancialEntry } from "../types";
import { categories, spending, type Category } from "../utils/spending";

const money = (n: number) => "$" + n.toFixed(2);
export default function Spending({ entries }: { entries: FinancialEntry[] }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [filter, setFilter] = useState<Category | "All">("All");
  const { data, actual, count, plan, due } = spending(entries, month, filter);
  const delta = Math.round((actual - due) * 100) / 100;
  return <section className="rounded-xl border border-ops-border bg-ops-card p-4 space-y-4" aria-label="Spending">
    <div className="flex items-center justify-between flex-wrap">
      <h2 className="font-orbitron text-white">Spending</h2>
      <div className="flex items-center gap-2 text-sm text-white">
        <button aria-label="Previous month" className="p-2" onClick={() => setMonth(addMonths(month,-1))}>←</button>
        {format(month,"MMM yyyy")}
        <button aria-label="Next month" className="p-2" onClick={() => setMonth(addMonths(month,1))}>→</button>
      </div>
    </div>
    <div className="flex gap-1 flex-wrap">
      {(["All", ...categories] as const).map(c => <button key={c} aria-pressed={filter===c}
        className={"px-2 py-2 text-xs rounded " + (filter===c ? "bg-ops-accent text-ops-bg" : "bg-ops-panel text-white")}
        onClick={() => setFilter(c)}>{c === "Gasoline" ? "Gas" : c}</button>)}
    </div>
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-mono">
      <span className="text-teal-300">━ Logged {count ? money(actual) : "—"}</span>
      <span className="text-slate-300">┄ Month plan {money(plan)}</span>
    </div>
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ right: 12, top: 8 }}>
          <CartesianGrid vertical={false} stroke="#293949" />
          <XAxis dataKey="day" ticks={[1,8,15,22,data.length]} fontSize={11} stroke="#94a3b8" />
          <YAxis width={48} tickFormatter={v => "$"+v} fontSize={11} stroke="#94a3b8" />
          <Tooltip contentStyle={{background:"#101b2a",borderColor:"#334155"}} labelFormatter={v=>format(month,"MMM")+" "+v} formatter={v => money(Number(v))}/>
          <Line name="Plan" type="stepAfter" dataKey="plan" stroke="#cbd5e1" strokeDasharray="5 5" dot={false} isAnimationActive={false}/>
          {count > 0 && <Line name="Logged" type="stepAfter" dataKey="actual" stroke="#5eead4" strokeWidth={3} dot={{r:1.5}} isAnimationActive={false}/>}
        </LineChart>
      </ResponsiveContainer>
    </div>
    <p className="text-xs text-slate-300">{count ? money(Math.abs(delta)) + (delta > 0 ? " above" : delta < 0 ? " below" : " from") + " plan to date · "+count+" logged" : "No purchases logged for this selection yet."} Only gas, nicotine and groceries are shown.</p>
  </section>;
}
