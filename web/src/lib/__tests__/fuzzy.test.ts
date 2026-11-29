import { describe, expect, it } from "vitest";
import { CORA_VOCAB, CUPA_VOCAB, fuzzyPick, typoHints } from "../fuzzy";

describe("typo tolerance", () => {
  it("maps visitor typos to fest terms", () => {
    expect(typoHints("How do I do the booking for VUpass", CUPA_VOCAB)).toContainEqual({ typed: "vupass", meant: "vip pass" });
    expect(typoHints("How do I get to the gymkana", CUPA_VOCAB)).toContainEqual({ typed: "gymkana", meant: "gymkhana" });
    expect(typoHints("accomodation price?", CUPA_VOCAB)).toContainEqual({ typed: "accomodation", meant: "accommodation" });
  });
  it("leaves ordinary words and small talk alone", () => {
    expect(typoHints("how r u doing", CUPA_VOCAB)).toEqual([]);
    expect(typoHints("verification is taking long", CUPA_VOCAB).map((h) => h.meant)).not.toContain("parking");
  });
  it("maps staff typos to campaigns and metrics", () => {
    expect(typoHints("how is paid socail doing", CORA_VOCAB)).toContainEqual({ typed: "paid socail", meant: "paid social" });
    expect(typoHints("sponsorhip pipline", CORA_VOCAB).map((h) => h.meant)).toEqual(["sponsorship", "pipeline"]);
  });
  it("fuzzy-picks campaign names", () => {
    const names = ["Paid Social", "Student Referrals", "Creator Partners", "Brand Leader LinkedIn"];
    const lab = (o: string) => [o, o.split(" ").slice(-1)[0]];
    expect(fuzzyPick("paid socail", names, lab)).toBe("Paid Social");
    expect(fuzzyPick("refferals", names, lab)).toBe("Student Referrals");
    expect(fuzzyPick("linkdin", names, lab)).toBe("Brand Leader LinkedIn");
    expect(fuzzyPick("tiktok", names, lab)).toBeNull();
  });
});

describe("phrase hints stay sensible", () => {
  it("does not glue a correct word to a short word", () => {
    expect(typoHints("can i get refund if i cant come", CUPA_VOCAB)).toEqual([]);
  });
});
