import test from "node:test";
import assert from "node:assert/strict";
import { decode, filter, date } from "../src/model.ts";
const headers = (s) => s.split(" ");
function fixture() {
  return [
    [headers("profile_id display_name"), ["p", "Example"]],
    [
      headers("exam_id profile_id exam_type collected_date"),
      ["a", "p", "lab", 45292],
      ["b", "p", "lab", "02/01/2024"],
    ],
    [["review_status"], ["verified"], ["pending"]],
    [
      headers("biomarker_id name category canonical_unit"),
      ["m", "Test", "Group", "u"],
    ],
    [
      headers(
        "result_id exam_id biomarker_id original_name original_value comparator numeric_value original_unit reference_text reference_min reference_max reference_unit lab_flag normalized_value normalized_unit conversion_rule specimen method source_page review_status",
      ),
      [
        "1",
        "a",
        "m",
        "",
        "0",
        "",
        0,
        "u",
        "",
        0,
        5,
        "u",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "verified",
      ],
      [
        "2",
        "a",
        "m",
        "",
        "absent",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "pending",
      ],
      [
        "3",
        "b",
        "m",
        "",
        "<3",
        "<",
        3,
        "u",
        "",
        1,
        4,
        "v",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "verified",
      ],
    ],
    [
      headers(
        "result_id exam_id metric_id original_name original_value numeric_value original_unit normalized_value normalized_unit device method body_region reference_text source_page review_status",
      ),
      [
        "4",
        "a",
        "metric",
        "Example metric",
        "2,5",
        "2,5",
        "u",
        "",
        "",
        "Device",
        "BIA",
        "Arm",
        "",
        "",
        "verified",
      ],
    ],
  ];
}
test("verified exam and result required, zero retained", () => {
  const { readings } = decode(fixture());
  const rows = filter(readings, "p", false, false);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].number, 0);
  assert.equal(rows[0].low, 0);
  assert.equal(rows[0].high, 5);
  assert.equal(filter(readings, "other", false, true).length, 0);
});
test("search, category and inclusive dates, censored and qualitative values", () => {
  const { readings } = decode(fixture());
  const rows = filter(
    readings,
    "p",
    false,
    true,
    "TEST",
    "Group",
    "2024-01-01",
    "2024-01-02",
  );
  assert.deepEqual(
    rows.map((r) => r.result),
    ["0", "absent", "<3"],
  );
  assert.equal(rows[1].number, undefined);
  assert.equal(rows[2].number, undefined);
  assert.equal(rows[2].high, undefined);
  assert.equal(filter(rows, "p", false, true, "", "", "2024-01-02").length, 1);
  assert.equal(filter(rows, "p", false, true, "", "Other").length, 0);
});
test("body dashboard separates region and parses decimal comma", () => {
  const [r] = filter(decode(fixture()).readings, "p", true, false);
  assert.equal(r.category, "Arm");
  assert.equal(r.number, 2.5);
});
test("invalid dates, orphan rows and schema mismatch", () => {
  assert.equal(date("2025-02-29"), "");
  const t = fixture();
  t[4].push(["5", "missing"]);
  assert.equal(decode(t).skipped, 1);
  assert.throws(() => decode([]), /headers/);
});
