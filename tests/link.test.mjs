import test from "node:test";
import assert from "node:assert/strict";
import { spreadsheetId } from "../src/link.ts";
const id = "synthetic_test_sheet";
test("only extract the ID from Google Sheets links", () => {
  for (const path of ["d/", "u/1/d/"]) {
    assert.equal(
      spreadsheetId(
        "https://docs.google.com/spreadsheets/" +
          path +
          id +
          "/edit?usp=sharing#gid=123",
      ),
      id,
    );
  }
});
test("reject unrelated, insecure, published or deceptive links", () => {
  for (const prefix of [
    "https://docs.google.com.example.org/spreadsheets/d/",
    "http://docs.google.com/spreadsheets/d/",
    "https://docs.google.com/document/d/",
    "https://docs.google.com/spreadsheets/d/e/",
    "invalid",
  ]) {
    assert.equal(spreadsheetId(prefix + id), undefined);
  }
});
