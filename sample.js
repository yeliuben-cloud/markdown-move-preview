// The on-disk example and this embedded copy are compared in the test suite.
(function (root, sample) {
  if (typeof module === "object" && module.exports) module.exports = sample;
  else root.MoveExample = sample;
})(this, {
  "from": "Field/Route.md",
  "to": "Archive/Survey.md",
  "files": [
    {
      "path": "Index.md",
      "text": "# Field atlas\n\nWalk the [route](Field/Route.md#north-loop \"map\") at sunrise.\nTake a look at [[Field/Route#North loop|the original route]].\nReview last season’s [[Survey]] before leaving.\nA planned destination is [[Archive/Survey]].\nAn older unresolved note is [[Equipment]].\nRead the [local forecast](Field/Weather.md).\n"
    },
    {
      "path": "Field/Route.md",
      "text": "# Route\n\n## North loop\n\nCheck the [weather](Weather.md#wind) before starting.\nPack the [[./Permit|paper copy]].\nReturn to the [atlas](../Index.md).\n\n`[[Example only]]` and [the park website](https://example.org/park) are outside the scan.\n"
    },
    {
      "path": "Field/Permit.md",
      "text": "# Permit\n\nInclude a printed copy of ![[Route#North loop]].\nBring the [forecast](Weather.md).\n"
    },
    {
      "path": "Field/Weather.md",
      "text": "# Weather\n\n## Wind\n\nMornings are usually calm.\n\n```md\n[[A syntax example]]\n```\n"
    },
    {
      "path": "Archive/Weather.md",
      "text": "# Historical weather\n\n## Wind\n\nRecordings from last winter. See [[Index]].\n"
    },
    {
      "path": "Drafts/Survey.md",
      "text": "# Survey\n\nDraft questions for returning walkers.\nThe current [route](../Field/Route.md) is still under review.\n"
    }
  ]
});
