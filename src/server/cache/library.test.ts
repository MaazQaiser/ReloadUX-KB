import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife, cacheTag } from "next/cache";
import { LIBRARY_CACHE_LIFE } from "@/lib/constants";
import * as projects from "@/server/services/projects";
import * as tags from "@/server/services/tags";
import { cachedGridFilterOptions, cachedProjectDetail, cachedProjectsForGrid, cachedTagCatalog } from "./library";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/server/services/projects");
vi.mock("@/server/services/tags");
vi.mock("@/server/services/people");
vi.mock("@/server/services/visuals");

beforeEach(() => {
  vi.resetAllMocks();
});

describe("cached library reads", () => {
  it("live five minutes at most and are tagged with every kind of data they show", async () => {
    await cachedProjectsForGrid({ industry: "fintech" }, { page: 2, page_size: 24 });

    expect(projects.listProjectsForGrid).toHaveBeenCalledWith({ industry: "fintech" }, { page: 2, page_size: 24 });
    expect(cacheLife).toHaveBeenCalledWith(LIBRARY_CACHE_LIFE);
    expect(LIBRARY_CACHE_LIFE.expire).toBe(300);
    expect(cacheTag).toHaveBeenCalledWith("library:projects", "library:people", "library:visuals");
  });

  it.each([
    ["the tag catalog", () => cachedTagCatalog(), () => tags.getTagCatalog, ["library:tags"]],
    ["filter options", () => cachedGridFilterOptions(), () => projects.getGridFilterOptions, ["library:projects", "library:people"]],
    ["a project page", () => cachedProjectDetail("vocable"), () => projects.getProjectDetail, ["library:projects", "library:people"]],
  ] as const)("tag %s", async (_name, read, service, expected) => {
    await read();
    expect(service()).toHaveBeenCalled();
    expect(cacheTag).toHaveBeenCalledWith(...expected);
  });
});
