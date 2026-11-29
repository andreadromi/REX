# Unified native structural analysis

`node src/cli.js inspect-native <authorized-file>` selects ELF, thin Mach-O, PE or universal Mach-O from actual bytes, with strict file and table bounds, a 64 MiB input limit and SHA-256 of the parsed bytes. PE32/PE32+ section metadata and presence of a declared CLR directory are supported; imports, exports, CLR contents and signatures are not validated. Universal containers support bounded nonoverlapping thin slices and architecture identity checks with individual digests. Java class files sharing a magic value are not accepted as Mach-O unless the container validates. No binary execution or decompilation.

Five tests passed in Node 22 on Linux, including a real cross-compiled PE executable and two Apple object files assembled into a universal container and independently checked with LLVM. Reproduce with `REX_NATIVE_TEST=1 node --test test/native.test.js` with Clang, LLD and LLVM objdump installed. CLI wiring and Windows/macOS runtime execution are not covered by these tests.

## Evidence bridge

`native-evidence authorized-file required-claims.json` accepts a JSON array of required claim IDs (e.g. `["format","architecture","sections"]`). It returns an evidence document and fusion report derived from the same locally parsed bytes. Unknown claims remain unresolved; absent ELF section tables and unsupported library inventories are not represented as empty observed results. Library names for thin Mach-O cover only the selected recognized load commands. Section values are bounded; PE sizes are virtual sizes. No claim of complete architecture recovery or trusted attestation of exported reports. Three Node tests passed, including an actual compiled ELF fixture. The combined new native/evidence tests passed 8/8.
