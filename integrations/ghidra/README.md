# Ghidra integration (experimental)

Use Ghidra's normal authorized analysis workflow. Add the directory containing RexExport.java to Script Manager and run RexExport on an already analyzed program. Choose a new JSON output file. REX imports the bounded function inventory and static call graph with:

```sh
node src/architecture-cli.js exported.json
```

This is read-only analysis, not full decompilation or runtime reconstruction. Ghidra Java compatibility must be verified in a real installation. The script does not bypass protections or execute the analyzed binary.
