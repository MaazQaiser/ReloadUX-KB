import { describe, expect, it } from "vitest";
import { metricValue, splitTestimonial } from "./story";

describe("metricValue", () => {
  it("sets a leading hyphen as a minus sign and leaves everything else alone", () => {
    expect(metricValue("-62%")).toBe("−62%");
    expect(metricValue(" - 4 days")).toBe("− 4 days");
    expect(metricValue("+21%")).toBe("+21%");
    expect(metricValue("62%")).toBe("62%");
    expect(metricValue("2-3x")).toBe("2-3x");
    expect(metricValue("-")).toBe("-");
  });
});

describe("splitTestimonial", () => {
  it("splits the words from who said them", () => {
    expect(splitTestimonial("Our admissions team finally works from one screen. — Priya Nair, Director of Admissions")).toEqual({
      quote: "Our admissions team finally works from one screen.",
      by: "Priya Nair, Director of Admissions",
    });
    expect(splitTestimonial("“It just works.” – Sam")).toEqual({ quote: "It just works.", by: "Sam" });
  });

  it("keeps a dash inside the quote, and a quote with no speaker, whole", () => {
    expect(splitTestimonial("We shipped fast — really fast.")).toEqual({ quote: "We shipped fast — really fast." });
    expect(splitTestimonial("Calm, clear and on time - Jo")).toEqual({ quote: "Calm, clear and on time - Jo" });
    expect(splitTestimonial("  Great team.  ")).toEqual({ quote: "Great team." });
  });
});
