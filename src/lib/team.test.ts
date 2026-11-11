import { describe, expect, it } from "vitest";
import { groupTeamByRole, teamRoleHeading } from "./team";

describe("teamRoleHeading", () => {
  it("capitalises the first letter only", () => {
    expect(teamRoleHeading("delivery_lead")).toBe("Delivery lead");
    expect(teamRoleHeading("ux_researcher")).toBe("UX researcher");
    expect(teamRoleHeading("qa_engineer")).toBe("QA engineer");
  });
});

describe("groupTeamByRole", () => {
  it("orders roles by the role list and keeps people in listed order", () => {
    const groups = groupTeamByRole([
      { role: "front_end_developer", person: "Ali" },
      { role: "delivery_lead", person: "Noor" },
      { role: "front_end_developer", person: "Hira" },
    ]);
    expect(groups).toEqual([
      { role: "delivery_lead", label: "Delivery lead", people: ["Noor"] },
      { role: "front_end_developer", label: "Front-end developer", people: ["Ali", "Hira"] },
    ]);
  });

  it("returns nothing for an empty team", () => {
    expect(groupTeamByRole([])).toEqual([]);
  });
});
