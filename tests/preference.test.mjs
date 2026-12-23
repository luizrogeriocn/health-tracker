import test from "node:test";
import assert from "node:assert/strict";
import { rememberedId, savePreference } from "../src/preference.ts";

test("remember and forget only the spreadsheet ID", (t) => {
  const items = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => items.get(k),
      setItem: (k, v) => items.set(k, v),
      removeItem: (k) => items.delete(k),
    },
  };
  t.after(() => delete globalThis.window);
  assert.equal(rememberedId(), undefined);
  assert.equal(items.size, 0);
  const id = "synthetic_test_sheet";
  assert.equal(savePreference(id), true);
  assert.deepEqual([...items.values()], [id]);
  assert.equal(rememberedId(), id);
  assert.equal(savePreference(), true);
  assert.equal(items.size, 0);
});
test("unavailable storage does not throw", (t) => {
  globalThis.window = {
    get localStorage() {
      throw Error("disabled");
    },
  };
  t.after(() => delete globalThis.window);
  assert.equal(rememberedId(), undefined);
  assert.equal(savePreference("synthetic_test_sheet"), false);
  assert.equal(savePreference(), false);
});
