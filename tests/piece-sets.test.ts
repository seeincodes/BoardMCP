import { describe, it, expect } from "vitest";
import {
  PIECE_SETS,
  PIECE_SET_NAMES,
  findPieceSet,
  formatPieceSetCatalog,
  type PieceSet,
} from "../src/piece-sets.js";

describe("PIECE_SETS catalog", () => {
  it("should contain all 7 piece sets", () => {
    expect(PIECE_SETS).toHaveLength(7);
  });

  it("should have unique names", () => {
    const names = PIECE_SETS.map((ps) => ps.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("should have unique model files", () => {
    const files = PIECE_SETS.map((ps) => ps.modelFile);
    expect(new Set(files).size).toBe(files.length);
  });

  it("should use .bytes extension for all model files", () => {
    for (const ps of PIECE_SETS) {
      expect(ps.modelFile).toMatch(/\.bytes$/);
    }
  });

  it("should have semver-formatted versions", () => {
    for (const ps of PIECE_SETS) {
      expect(ps.version).toMatch(/^\d+\.\d+\.\d+$/);
    }
  });

  it("should have at least one game per piece set", () => {
    for (const ps of PIECE_SETS) {
      expect(ps.games.length).toBeGreaterThanOrEqual(1);
    }
  });

  const expectedSets = [
    "arcade",
    "thrasos_arcade",
    "chop_chop",
    "mushka",
    "chop_chop_mushka",
    "omakase",
    "save_the_bloogs",
  ];

  it.each(expectedSets)("should include '%s' piece set", (name) => {
    const ps = PIECE_SETS.find((p) => p.name === name);
    expect(ps).toBeDefined();
    expect(ps!.modelFile).toBe(`${name}.bytes`);
  });
});

describe("PIECE_SET_NAMES", () => {
  it("should match names from PIECE_SETS", () => {
    expect(PIECE_SET_NAMES).toEqual(PIECE_SETS.map((ps) => ps.name));
  });
});

describe("findPieceSet", () => {
  it("should find by exact name", () => {
    const result = findPieceSet("arcade");
    expect(result).toBeDefined();
    expect(result!.name).toBe("arcade");
    expect(result!.version).toBe("1.3.7");
  });

  it("should find by model filename", () => {
    const result = findPieceSet("chop_chop.bytes");
    expect(result).toBeDefined();
    expect(result!.name).toBe("chop_chop");
  });

  it("should return undefined for unknown name", () => {
    expect(findPieceSet("nonexistent")).toBeUndefined();
  });

  it("should return undefined for empty string", () => {
    expect(findPieceSet("")).toBeUndefined();
  });

  it("should find every piece set by name", () => {
    for (const ps of PIECE_SETS) {
      expect(findPieceSet(ps.name)).toBe(ps);
    }
  });

  it("should find every piece set by model file", () => {
    for (const ps of PIECE_SETS) {
      expect(findPieceSet(ps.modelFile)).toBe(ps);
    }
  });
});

describe("combined piece sets", () => {
  it("should have exactly one combined set (chop_chop_mushka)", () => {
    const combined = PIECE_SETS.filter((ps) => ps.combinedSets);
    expect(combined).toHaveLength(1);
    expect(combined[0].name).toBe("chop_chop_mushka");
  });

  it("should reference valid source sets in combinedSets", () => {
    const combined = PIECE_SETS.filter((ps) => ps.combinedSets);
    for (const ps of combined) {
      for (const sourceName of ps.combinedSets!) {
        const source = findPieceSet(sourceName);
        expect(source).toBeDefined();
      }
    }
  });

  it("should list games from both source sets", () => {
    const combined = findPieceSet("chop_chop_mushka")!;
    expect(combined.games).toContain("Chop Chop");
    expect(combined.games).toContain("Mushka");
  });
});

describe("formatPieceSetCatalog", () => {
  const catalog = formatPieceSetCatalog();

  it("should return a non-empty markdown string", () => {
    expect(catalog.length).toBeGreaterThan(0);
    expect(catalog).toContain("# Board Piece Set Catalog");
  });

  it("should include a markdown table with all piece sets", () => {
    for (const ps of PIECE_SETS) {
      expect(catalog).toContain(ps.name);
      expect(catalog).toContain(ps.modelFile);
      expect(catalog).toContain(ps.version);
    }
  });

  it("should include setup instructions", () => {
    expect(catalog).toContain("StreamingAssets/Board/PieceSets/");
    expect(catalog).toContain("pieceSetModelFilename");
    expect(catalog).toContain("BoardInput.Settings");
  });

  it("should document key glyph concepts", () => {
    expect(catalog).toContain("glyphId");
    expect(catalog).toContain("orientation");
    expect(catalog).toContain("isTouched");
    expect(catalog).toContain("bounds");
  });

  it("should document combined sets section", () => {
    expect(catalog).toContain("Combined Piece Sets");
    expect(catalog).toContain("chop_chop_mushka");
  });

  it("should document version compatibility", () => {
    expect(catalog).toContain("Version Compatibility");
  });
});

describe("piece set data integrity", () => {
  const versionMap: Record<string, string> = {
    arcade: "1.3.7",
    thrasos_arcade: "1.0.2",
    chop_chop: "1.3.0",
    mushka: "1.3.1",
    chop_chop_mushka: "1.0.0",
    omakase: "1.3.2",
    save_the_bloogs: "1.3.2",
  };

  it.each(Object.entries(versionMap))(
    "%s should be version %s",
    (name, expectedVersion) => {
      const ps = findPieceSet(name)!;
      expect(ps.version).toBe(expectedVersion);
    },
  );

  it("every piece set should have a non-empty description", () => {
    for (const ps of PIECE_SETS) {
      expect(ps.description.length).toBeGreaterThan(10);
    }
  });
});
