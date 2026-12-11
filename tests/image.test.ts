import { describe, it, expect } from "vitest";
import { fitWithin } from "../src/lib/image";

describe("fitWithin", () => {
  it("keeps small images unchanged", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it("scales the long edge down and keeps aspect ratio", () => {
    expect(fitWithin(3200, 1600)).toEqual({ width: 1600, height: 800 });
    expect(fitWithin(1000, 4000)).toEqual({ width: 400, height: 1600 });
  });
});
