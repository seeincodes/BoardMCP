export interface PieceSet {
  name: string;
  modelFile: string;
  version: string;
  description: string;
  games: string[];
  combinedSets?: string[];
}

export const PIECE_SETS: PieceSet[] = [
  {
    name: "arcade",
    modelFile: "arcade.bytes",
    version: "1.3.7",
    description:
      "Standard arcade piece set. General-purpose pieces for arcade-style Board games.",
    games: ["Board Arcade"],
  },
  {
    name: "thrasos_arcade",
    modelFile: "thrasos_arcade.bytes",
    version: "1.0.2",
    description:
      "Thrasos arcade variant piece set. Specialized pieces for the Thrasos arcade game.",
    games: ["Thrasos Arcade"],
  },
  {
    name: "chop_chop",
    modelFile: "chop_chop.bytes",
    version: "1.3.0",
    description:
      "Chop Chop game piece set. Pieces designed for the Chop Chop game.",
    games: ["Chop Chop"],
  },
  {
    name: "mushka",
    modelFile: "mushka.bytes",
    version: "1.3.1",
    description:
      "Mushka game piece set. Pieces designed for the Mushka game.",
    games: ["Mushka"],
  },
  {
    name: "chop_chop_mushka",
    modelFile: "chop_chop_mushka.bytes",
    version: "1.0.0",
    description:
      "Combined piece set that recognizes both Chop Chop and Mushka pieces simultaneously. Use when a game session involves pieces from both sets.",
    games: ["Chop Chop", "Mushka"],
    combinedSets: ["chop_chop", "mushka"],
  },
  {
    name: "omakase",
    modelFile: "omakase.bytes",
    version: "1.3.2",
    description:
      "Omakase game piece set. Pieces designed for the Omakase game.",
    games: ["Omakase"],
  },
  {
    name: "save_the_bloogs",
    modelFile: "save_the_bloogs.bytes",
    version: "1.3.2",
    description:
      "Save the Bloogs game piece set. Pieces designed for the Save the Bloogs game.",
    games: ["Save the Bloogs"],
  },
];

export const PIECE_SET_NAMES = PIECE_SETS.map((ps) => ps.name);

export function findPieceSet(name: string): PieceSet | undefined {
  return PIECE_SETS.find(
    (ps) => ps.name === name || ps.modelFile === name
  );
}

export function formatPieceSetCatalog(): string {
  const lines = [
    "# Board Piece Set Catalog",
    "",
    "Physical game pieces are detected by the Board's camera using TensorFlow Lite recognition models.",
    "Each piece set is a `.bytes` model file placed in `StreamingAssets/Board/PieceSets/`.",
    "Configure the active piece set via `BoardInputSettings.pieceSetModelFilename`.",
    "",
    "## Available Piece Sets",
    "",
    "| Piece Set | Model File | Version | Games |",
    "|-----------|-----------|---------|-------|",
  ];

  for (const ps of PIECE_SETS) {
    lines.push(
      `| ${ps.name} | \`${ps.modelFile}\` | ${ps.version} | ${ps.games.join(", ")} |`
    );
  }

  lines.push(
    "",
    "## Combined Piece Sets",
    "",
    "Some piece sets combine glyphs from multiple games into a single model, enabling cross-game piece recognition in a single session.",
    "",
  );

  const combined = PIECE_SETS.filter((ps) => ps.combinedSets);
  for (const ps of combined) {
    lines.push(
      `- **${ps.name}** (v${ps.version}): Combines ${ps.combinedSets!.map((s) => `\`${s}\``).join(" + ")}. ${ps.description}`
    );
  }

  lines.push(
    "",
    "## Setup Instructions",
    "",
    "### 1. Place the model file",
    "Copy the `.bytes` file to `Assets/StreamingAssets/Board/PieceSets/` in your Unity project.",
    "",
    "### 2. Configure the piece set at runtime",
    "```csharp",
    "using Board.Input;",
    "",
    "var settings = BoardInput.Settings;",
    'settings.pieceSetModelFilename = "arcade.bytes";',
    "BoardInput.Settings = settings;",
    "```",
    "",
    "### 3. Detect pieces",
    "```csharp",
    "var glyphs = BoardInput.GetActiveContacts(BoardContactType.Glyph);",
    "foreach (var glyph in glyphs)",
    "{",
    '    Debug.Log($"Piece {glyph.glyphId} at {glyph.screenPosition}");',
    "}",
    "```",
    "",
    "## Key Concepts",
    "",
    "- **glyphId**: Each physical piece in a set has a unique integer `glyphId` assigned by the recognition model. IDs are stable across sessions for the same piece set version.",
    "- **orientation**: Glyph contacts include an `orientation` field (radians clockwise from vertical) indicating the piece's rotation on the surface.",
    "- **isTouched**: Indicates whether a finger is simultaneously touching the glyph piece — useful for detecting intentional manipulation vs. a piece resting on the surface.",
    "- **bounds**: The screen-space bounding box of the detected piece, useful for hit-testing and visual alignment.",
    "- **Combined sets**: When using a combined set (e.g., `chop_chop_mushka`), glyph IDs span both source sets. Use the combined set when your game uses pieces from multiple games simultaneously.",
    "",
    "## Version Compatibility",
    "",
    "Piece set models are versioned independently of the Board SDK. Always use the model version that matches the physical pieces shipped with your game. Mismatched versions may cause incorrect glyph ID mappings or failed piece recognition.",
  );

  return lines.join("\n");
}
