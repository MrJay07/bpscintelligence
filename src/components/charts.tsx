"use client";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Scatter,
  ComposedChart, Tooltip, XAxis, YAxis, ReferenceLine,
} from "recharts";

const PALETTE = ["#3b6fe0", "#e0663b", "#2a9d8f", "#8e44ad", "#d4a017", "#16a34a", "#0ea5e9", "#db2777", "#64748b", "#f97316", "#84cc16", "#14b8a6"];
const axis = { fontSize: 11, fill: "#64748b" };

export function HBar({ data, x = "value", y = "name", color = "#3b6fe0", height, onClick, unit = "" }: {
  data: any[]; x?: string; y?: string; color?: string | ((d: any) => string); height?: number; onClick?: (d: any) => void; unit?: string;
}) {
  const h = height ?? Math.max(160, data.length * 24 + 30);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
        <XAxis type="number" tick={axis} unit={unit} />
        <YAxis type="category" dataKey={y} width={190} tick={{ ...axis, fontSize: 11 }} interval={0} />
        <Tooltip />
        <Bar isAnimationActive={false} dataKey={x} radius={[0, 4, 4, 0]} onClick={(d: any) => onClick?.(d.payload ?? d)} cursor={onClick ? "pointer" : undefined}>
          {data.map((d, i) => <Cell key={i} fill={typeof color === "function" ? color(d) : color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function VBar({ data, x = "name", bars, height = 260, stacked = false, unit = "" }: {
  data: any[]; x?: string; bars: { key: string; name?: string; color?: string }[]; height?: number; stacked?: boolean; unit?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey={x} tick={axis} interval={0} angle={data.length > 6 ? -40 : 0} textAnchor={data.length > 6 ? "end" : "middle"} height={data.length > 6 ? 70 : 24} />
        <YAxis tick={axis} unit={unit} />
        <Tooltip />
        {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {bars.map((b, i) => <Bar isAnimationActive={false} key={b.key} dataKey={b.key} name={b.name ?? b.key} fill={b.color ?? PALETTE[i % PALETTE.length]} stackId={stacked ? "s" : undefined} radius={stacked ? 0 : [4, 4, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Lines({ data, x = "name", lines, height = 280, unit = "" }: {
  data: any[]; x?: string; lines: { key: string; name?: string; color?: string; dashed?: boolean }[]; height?: number; unit?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ left: 0, right: 12, top: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey={x} tick={axis} interval={0} angle={-45} textAnchor="end" height={50} />
        <YAxis tick={axis} unit={unit} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {lines.map((l, i) => <Line isAnimationActive={false} key={l.key} type="monotone" dataKey={l.key} name={l.name ?? l.key} stroke={l.color ?? PALETTE[i % PALETTE.length]} strokeWidth={2} dot={{ r: 2 }} strokeDasharray={l.dashed ? "5 4" : undefined} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, height = 240, inner = 55 }: { data: { name: string; value: number; color?: string }[]; height?: number; inner?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie isAnimationActive={false} data={data} dataKey="value" nameKey="name" innerRadius={inner} outerRadius={90} paddingAngle={1} label={(d: any) => `${d.name} ${(d.percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
          {data.map((d, i) => <Cell key={i} fill={d.color ?? PALETTE[i % PALETTE.length]} />)}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function Calibration({ bins, height = 260 }: { bins: { bin: string; mean_pred: number; observed: number; n: number }[]; height?: number }) {
  const data = bins.map((b) => ({ pred: +(b.mean_pred * 100).toFixed(1), obs: +(b.observed * 100).toFixed(1), n: b.n, bin: b.bin }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ left: 0, right: 12, top: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="pred" type="number" domain={[0, 100]} tick={axis} unit="%" name="Predicted" />
        <YAxis dataKey="obs" type="number" domain={[0, 100]} tick={axis} unit="%" name="Observed" />
        <Tooltip formatter={(v: any, n: any) => [`${v}%`, n]} labelFormatter={(l: any) => `Predicted ${l}%`} />
        <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} stroke="#94a3b8" strokeDasharray="4 4" />
        <Line isAnimationActive={false} dataKey="obs" name="Observed frequency" stroke="#3b6fe0" strokeWidth={2} dot={false} />
        <Scatter isAnimationActive={false} dataKey="obs" name="Bin" fill="#e0663b" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export { PALETTE };
