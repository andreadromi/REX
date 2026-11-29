# Built-in thin Mach-O structural provider

Use `node src/cli.js inspect-macho authorized-file`. No extra analyzer is required. Reads bounded regular files up to 64 MiB without executing them; records SHA-256, CPU and file-type identifiers, load-command counts, sections, segment metadata and selected dynamic library names. Supports thin 32/64-bit little/big endian headers. Rejects universal/fat containers, malformed ranges, invalid names and oversized tables. Unknown load commands are skipped, not validated. This is not decompilation or a complete Mach-O validator.

Five tests passed on Linux with Node.js 22.16.0. Clang generated real ARM64 and x86_64 Apple object files; section names were compared with LLVM objdump. Dylib names and malformed commands were tested synthetically. Reproduce with `REX_MACHO_TEST=1 node --test test/macho.test.js` with clang and llvm-objdump available. Full macOS app bundles, linked executables, fat containers and CLI integration are not yet validated.
