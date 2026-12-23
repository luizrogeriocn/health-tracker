const clean = (x: unknown) => String(x ?? "").trim();
const normalize = (x: unknown) =>
  clean(x)
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[_-]+/g, " ");
export function date(x: unknown) {
  if (typeof x === "number")
    return x >= 1 && x < 2958466
      ? new Date(Date.UTC(1899, 11, 30) + Math.floor(x) * 86400000)
          .toISOString()
          .slice(0, 10)
      : "";
  const d = clean(x).replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, "$3-$2-$1");
  return /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d)
    ? d
    : "";
}
function numeric(x: unknown) {
  const s = clean(x).replace(",", ".");
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) &&
    Number.isFinite(+s)
    ? +s
    : undefined;
}
const schema = [
  "profile_id display_name",
  "exam_id profile_id exam_type collected_date",
  "review_status",
  "biomarker_id name category canonical_unit",
  "result_id exam_id biomarker_id original_name original_value comparator numeric_value original_unit reference_text reference_min reference_max reference_unit lab_flag normalized_value normalized_unit conversion_rule specimen method source_page review_status",
  "result_id exam_id metric_id original_name original_value numeric_value original_unit normalized_value normalized_unit device method body_region reference_text source_page review_status",
];
export function decode(tables: unknown[][][]) {
  const [profiles, exams, status, markers, labs, bodyRows] = schema.map(
    (fields, i) => {
      const keys = fields.split(" ");
      const table = tables[i];
      if (keys.some((k, j) => table?.[0]?.[j] !== k))
        throw Error(
          "Unexpected database headers. Select a Health database with the original column order.",
        );
      return table
        .slice(1)
        .map((row) => Object.fromEntries(keys.map((k, j) => [k, row[j]])));
    },
  );
  const people = new Map(
    profiles.map((p) => [
      clean(p.profile_id),
      clean(p.display_name) || clean(p.profile_id),
    ]),
  );
  const biomarker = new Map(markers.map((m) => [clean(m.biomarker_id), m]));
  const byExam = new Map(
    exams.map((e, i) => [
      clean(e.exam_id),
      { ...e, review_status: status[i]?.review_status } as Record<
        string,
        unknown
      >,
    ]),
  );
  let skipped = 0;
  const readings = [labs, bodyRows].flatMap((rows, index) =>
    rows.flatMap((r) => {
      if (!Object.values(r).some(clean)) return [];
      const body = index === 1;
      const exam = byExam.get(clean(r.exam_id));
      const profile = clean(exam?.profile_id);
      const day = date(exam?.collected_date);
      const id = clean(body ? r.metric_id : r.biomarker_id);
      const marker = body ? undefined : biomarker.get(id);
      const name = clean(marker?.name) || clean(r.original_name) || id;
      const original = clean(r.original_value);
      const fallback = !original && !clean(r.numeric_value);
      const value = fallback ? r.normalized_value : r.numeric_value;
      const comparator =
        clean(r.comparator) || original.match(/^[<>≤≥]+/)?.[0] || "";
      const raw = original || clean(value);
      const result =
        comparator && comparator !== "=" && !raw.startsWith(comparator)
          ? comparator + " " + raw
          : raw;
      if (!day || !profile || !name || !raw || !clean(r.exam_id)) {
        skipped++;
        return [];
      }
      if (!people.has(profile)) people.set(profile, profile);
      const unit = clean(fallback ? r.normalized_unit : r.original_unit);
      const comparable = clean(r.reference_unit)
        ? clean(r.reference_unit) === unit
        : !fallback;
      const category =
        clean(body ? r.body_region : marker?.category) ||
        (body ? "Whole body" : "Other");
      const verified = [exam?.review_status, r.review_status].every(
        (v) => normalize(v) === "verified",
      );
      return [
        {
          profile,
          body,
          day,
          name,
          category,
          unit,
          result,
          verified,
          // A lab's method and specimen notes may change or be missing over time.
          key: JSON.stringify(
            body
              ? [
                  "body",
                  id || name,
                  unit,
                  category,
                  clean(r.method),
                  clean(r.device),
                ]
              : id
                ? ["lab", id, unit]
                : ["unmapped", name, unit, category, normalize(r.specimen)],
          ),
          detail: [r.specimen, r.method, r.device]
            .map(clean)
            .filter(Boolean)
            .join(" · "),
          number:
            comparator && comparator !== "="
              ? undefined
              : (numeric(value) ?? numeric(original)),
          low: comparable ? numeric(r.reference_min) : undefined,
          high: comparable ? numeric(r.reference_max) : undefined,
          reference:
            clean(r.reference_text) ||
            ([clean(r.reference_min), clean(r.reference_max)].some(Boolean)
              ? [
                  clean(r.reference_min) || "…",
                  clean(r.reference_max) || "…",
                ].join(" – ") +
                " " +
                (clean(r.reference_unit) || unit)
              : ""),
        },
      ];
    }),
  );
  return { people, readings, skipped };
}
export type Database = ReturnType<typeof decode>;
export type Reading = Database["readings"][number];
export function filter(
  rows: Reading[],
  profile: string,
  body: boolean,
  all: boolean,
  q = "",
  category = "",
  start = "",
  end = "",
) {
  return rows
    .filter(
      (r) =>
        r.profile === profile &&
        r.body === body &&
        (all || r.verified) &&
        normalize(r.name).includes(normalize(q)) &&
        (!category || category === r.category) &&
        (!start || r.day >= start) &&
        (!end || r.day <= end),
    )
    .sort((a, b) => a.day.localeCompare(b.day));
}
