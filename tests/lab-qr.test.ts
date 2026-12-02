import { describe, expect, it } from "vitest";
import { encodeQrMatrix, renderQrSvg } from "../apps/web-lab-next/src/lib/qrSvg";
import { createDefaultSession, encodeSessionUrlParam } from "../apps/web-lab-next/src/lib/sessionModel";

describe("Offline QR SVG Generator", () => {
  it("builds valid Version 1 QR matrix with finder, separator, timing, and dark module", () => {
    const qr = encodeQrMatrix("HELLO");
    expect(qr.version).toBe(1); expect(qr.size).toBe(21); const s = qr.size;
    for (const [r0, c0] of [[0, 0], [0, s - 7], [s - 7, 0]]) {
      expect(qr.modules[r0][c0]).toBe(true); expect(qr.modules[r0 + 3][c0 + 3]).toBe(true); expect(qr.modules[r0 + 1][c0 + 1]).toBe(false);
    }
    expect(qr.modules[0][7]).toBe(false); expect(qr.modules[7][0]).toBe(false); expect(qr.modules[s - 8][8]).toBe(true);
    for (let i = 8; i <= s - 9; i += 1) { expect(qr.modules[6][i]).toBe(i % 2 === 0); expect(qr.modules[i][6]).toBe(i % 2 === 0); }
  });
  it("scales cleanly for UTF-8 Arabic/Tifinagh classroom URLs and keeps format copies symmetric", () => {
    const sess = createDefaultSession({ className: "القسم 1", lessonTitle: "التحية ⴰⵣⵓⵍ", dialectId: "kab-tifinagh", teacherCode: "ini(\"ⴰⵣⵓⵍ\")" });
    const url = "https://ajilisaifeddine-lab.github.io/bayda-maghreb/?session=" + encodeSessionUrlParam(sess);
    const qr = encodeQrMatrix(url);
    expect(qr.version).toBeGreaterThanOrEqual(4); expect(qr.size).toBe(qr.version * 4 + 17); const s = qr.size;
    for (let i = 0; i <= 5; i += 1) expect(qr.modules[8][i]).toBe(qr.modules[s - 1 - i][8]);
    expect(qr.modules[8][7]).toBe(qr.modules[s - 7][8]); expect(qr.modules[8][8]).toBe(qr.modules[s - 8][8]);
    expect(qr.modules[7][8]).toBe(qr.modules[8][s - 7]);
    for (let i = 9; i < 15; i += 1) expect(qr.modules[14 - i][8]).toBe(qr.modules[8][s - 15 + i]);
  });
  it("renders crisp SVG and rejects oversized payloads cleanly", () => {
    const res = renderQrSvg("https://ajilisaifeddine-lab.github.io/bayda-maghreb/", { label: "Test <QR>" });
    expect(res.svg).toContain("<svg xmlns=\"http://www.w3.org/2000/svg\"");
    expect(res.svg).toContain("<path d=\"M"); expect(res.svg).toContain("Test &lt;QR&gt;");
    expect(() => renderQrSvg("X".repeat(1200))).toThrow();
  });
});
