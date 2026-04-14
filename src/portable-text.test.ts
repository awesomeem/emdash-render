import { describe, it, expect } from "vitest";
import { escapeHtml, portableTextToHtml } from "./portable-text";

describe("escapeHtml", () => {
  it("escapes the five dangerous chars", () => {
    expect(escapeHtml(`<a href="x" class='y'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; class=&#39;y&#39;&gt;&amp;&lt;/a&gt;"
    );
  });

  it("is idempotent on safe text", () => {
    expect(escapeHtml("hello world 123")).toBe("hello world 123");
  });

  it("neutralises a script tag", () => {
    expect(escapeHtml("<script>alert(1)</script>")).not.toContain("<script>");
  });
});

describe("portableTextToHtml", () => {
  it("renders a normal block as <p>", () => {
    const out = portableTextToHtml([
      { _type: "block", style: "normal", children: [{ _type: "span", text: "hi" }] },
    ]);
    expect(out).toBe("<p>hi</p>");
  });

  it("renders h2 blocks", () => {
    const out = portableTextToHtml([
      { _type: "block", style: "h2", children: [{ _type: "span", text: "Title" }] },
    ]);
    expect(out).toBe("<h2>Title</h2>");
  });

  it("applies strong/em/code marks", () => {
    const out = portableTextToHtml([
      {
        _type: "block",
        style: "normal",
        children: [
          { _type: "span", text: "bold", marks: ["strong"] },
          { _type: "span", text: "/" },
          { _type: "span", text: "italic", marks: ["em"] },
          { _type: "span", text: "/" },
          { _type: "span", text: "code", marks: ["code"] },
        ],
      },
    ]);
    expect(out).toBe("<p><strong>bold</strong>/<em>italic</em>/<code>code</code></p>");
  });

  it("escapes HTML in span text", () => {
    const out = portableTextToHtml([
      { _type: "block", style: "normal", children: [{ _type: "span", text: "<img onerror=x>" }] },
    ]);
    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;img");
  });

  it("accepts a JSON string too", () => {
    const json = JSON.stringify([
      { _type: "block", style: "normal", children: [{ _type: "span", text: "ok" }] },
    ]);
    expect(portableTextToHtml(json)).toBe("<p>ok</p>");
  });

  it("skips non-block nodes", () => {
    const out = portableTextToHtml([
      { _type: "image", asset: { _ref: "x" } },
      { _type: "block", style: "normal", children: [{ _type: "span", text: "after" }] },
    ]);
    expect(out.trim()).toBe("<p>after</p>");
  });
});
