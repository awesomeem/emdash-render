import { describe, it, expect } from "vitest";
import { escapeHtml, portableTextToHtml } from "./portable-text";

describe("escapeHtml", () => {
  it("escapes all five dangerous chars exactly", () => {
    expect(escapeHtml(`<a href="x" class='y'>&</a>`))
      .toBe("&lt;a href=&quot;x&quot; class=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
  });

  it("leaves safe ascii unchanged", () => {
    expect(escapeHtml("hello world 123")).toBe("hello world 123");
  });

  it("neutralises a script tag exactly", () => {
    expect(escapeHtml("<script>alert(1)</script>"))
      .toBe("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("portableTextToHtml", () => {
  it("renders a normal block as <p>", () => {
    expect(portableTextToHtml([
      { _type: "block", style: "normal", children: [{ _type: "span", text: "hi" }] },
    ])).toBe("<p>hi</p>");
  });

  it("renders h2 blocks", () => {
    expect(portableTextToHtml([
      { _type: "block", style: "h2", children: [{ _type: "span", text: "Title" }] },
    ])).toBe("<h2>Title</h2>");
  });

  it("applies strong/em/code marks in documented order", () => {
    expect(portableTextToHtml([{
      _type: "block", style: "normal",
      children: [
        { _type: "span", text: "bold", marks: ["strong"] },
        { _type: "span", text: "/" },
        { _type: "span", text: "italic", marks: ["em"] },
        { _type: "span", text: "/" },
        { _type: "span", text: "code", marks: ["code"] },
      ],
    }])).toBe("<p><strong>bold</strong>/<em>italic</em>/<code>code</code></p>");
  });

  it("stacks overlapping marks code(em(strong()))", () => {
    expect(portableTextToHtml([{
      _type: "block", style: "normal",
      children: [{ _type: "span", text: "x", marks: ["strong", "em", "code"] }],
    }])).toBe("<p><code><em><strong>x</strong></em></code></p>");
  });

  it("escapes hostile span text exactly", () => {
    expect(portableTextToHtml([
      { _type: "block", style: "normal", children: [{ _type: "span", text: "<img onerror=x>" }] },
    ])).toBe("<p>&lt;img onerror=x&gt;</p>");
  });

  it("accepts a JSON string", () => {
    expect(portableTextToHtml(JSON.stringify([
      { _type: "block", style: "normal", children: [{ _type: "span", text: "ok" }] },
    ]))).toBe("<p>ok</p>");
  });

  it("non-block nodes produce empty string and join cleanly", () => {
    expect(portableTextToHtml([
      { _type: "image", asset: { _ref: "x" } },
      { _type: "block", style: "normal", children: [{ _type: "span", text: "after" }] },
    ])).toBe("\n<p>after</p>");
  });

  it("unknown block style falls back to <p>", () => {
    expect(portableTextToHtml([
      { _type: "block", style: "mystery", children: [{ _type: "span", text: "a" }] },
    ])).toBe("<p>a</p>");
  });

  it("returns empty on null/undefined", () => {
    expect(portableTextToHtml(null)).toBe("");
    expect(portableTextToHtml(undefined)).toBe("");
  });

  it("returns empty on malformed or non-array JSON", () => {
    expect(portableTextToHtml("{not json")).toBe("");
    expect(portableTextToHtml("null")).toBe("");
    expect(portableTextToHtml('"plain"')).toBe("");
  });

  it("tolerates block with missing children", () => {
    expect(portableTextToHtml([{ _type: "block", style: "normal" } as never]))
      .toBe("<p></p>");
  });

  it("coerces non-string span.text", () => {
    expect(portableTextToHtml([
      { _type: "block", style: "normal", children: [{ _type: "span", text: 42 as unknown as string }] },
    ])).toBe("<p>42</p>");
  });

  it("rejects oversized JSON (>1MB) silently", () => {
    const huge = JSON.stringify([{ _type: "block", style: "normal", children: [{ _type: "span", text: "x".repeat(1_000_001) }] }]);
    expect(portableTextToHtml(huge)).toBe("");
  });
});
