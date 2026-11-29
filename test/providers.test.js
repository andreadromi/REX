import test from "node:test";
import assert from "node:assert/strict";
import {detectTarget,providers} from "../src/providers.js";
test("native routing",()=>assert.ok((()=>detectTarget({format:"Mach-O",kind:"desktop",platform:"macos"}).candidates.join(",")==="macos-ui,native")()));
test("electron and .NET routing",()=>assert.ok((()=>detectTarget({format:"PE",signals:["asar","dotnet-metadata"]}).candidates.join(",")==="dotnet,electron,native")()));
test("planned provider never ready",()=>assert.ok((()=>providers({platform:"android"},["jadx"]).providers.every(p=>!p.ready))()));
test("unknown target not guessed",()=>assert.ok((()=>detectTarget({}).candidates[0]==="unknown")()));
test("reported installed is not validated",()=>assert.ok((()=>providers({kind:"web"},["playwright"]).providers[0].ready===false)()));
test("built-in fixture comparison",()=>assert.ok((()=>providers({kind:"cli"}).providers[0].ready)()));
