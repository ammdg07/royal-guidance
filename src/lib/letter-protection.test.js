import { describe, expect, test } from "bun:test";
import { letterProtection } from "./letter-protection.ts";

describe("letter payment protection", () => {
  test("unpaid drafts show three clear lines and block selection, exports and printing", () => {
    expect(letterProtection(false)).toEqual({ blurred: true, selectable: false, canExport: false, canPrint: false, clearLines: 3 });
  });
  test("verified payment removes blur and enables full text, selection, exports and printing", () => {
    expect(letterProtection(true)).toEqual({ blurred: false, selectable: true, canExport: true, canPrint: true, clearLines: null });
  });
});