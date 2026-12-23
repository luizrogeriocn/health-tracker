import {
  LineChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { Reading } from "./model";
export default function History({ rows }: { rows: Reading[] }) {
  const last = rows[rows.length - 1];
  const chart = rows.some((r) => r.number !== undefined);
  return (
    <article>
      <small>{last.category}</small>
      <h3>{last.name}</h3>
      {last.detail && <small>{last.detail}</small>}
      <p>
        <strong>{last.result}</strong> {last.unit} · {last.day}{" "}
        {!last.verified && <mark>Unverified</mark>}
      </p>
      {chart && (
        <ResponsiveContainer width="100%" height={185}>
          <LineChart data={rows} margin={{ right: 24, top: 10 }}>
            <CartesianGrid vertical={false} stroke="#e3ebea" />
            <XAxis dataKey="day" tick={{ fontSize: 11 }} minTickGap={24} />
            <YAxis
              width={48}
              domain={["auto", "auto"]}
              tick={{ fontSize: 11 }}
            />
            <Tooltip />
            {["low", "high"].map((key) => (
              <Line
                key={key}
                dataKey={key}
                stroke="#ac752d"
                strokeDasharray="4 4"
                isAnimationActive={false}
                dot={{ r: 2 }}
              />
            ))}
            <Line
              dataKey="number"
              name={last.name}
              stroke="#08786a"
              strokeWidth={3}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
      {rows.some((r) => r.low !== undefined || r.high !== undefined) &&
        chart && <small>Gold marks show laboratory limits</small>}
      {last.reference && <p>Reference · {last.reference}</p>}
      <details open={!chart}>
        <summary>History ({rows.length})</summary>
        {rows
          .slice()
          .reverse()
          .map((r, i) => (
            <div className="row" key={i}>
              <span>{r.day}</span>
              <b>
                {r.result} {r.unit} {!r.verified && <mark>Unverified</mark>}
              </b>
              <span>
                {r.reference}
                {r.detail && (
                  <small style={{ display: "block" }}>{r.detail}</small>
                )}
              </span>
            </div>
          ))}
      </details>
    </article>
  );
}
