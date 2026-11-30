export function detectTarget(input){
  if(!input||typeof input!=="object"||Array.isArray(input))throw TypeError("Target descriptor required");
  const {kind,format,platform,signals=[]}=input;
  if(!Array.isArray(signals)||signals.length>100||!signals.every(x=>typeof x==="string"&&x.length<=100))throw TypeError("Invalid signals");
  if(kind!==undefined&&!["desktop","web","mobile","cli","game","api","file","binary","unknown"].includes(kind))throw TypeError("Invalid kind");
  if(platform!==undefined&&!["macos","windows","linux","android","ios","web","unknown"].includes(platform))throw TypeError("Invalid platform");
  if(format!==undefined&&typeof format!=="string")throw TypeError("Invalid format");
  const f=(format??"").toLowerCase(),candidates=new Set();
  if(["elf","mach-o","mach-o universal","pe"].includes(f))candidates.add("native");
  if(["dex","apk","aab"].includes(f)||platform==="android")candidates.add("android");
  if(["dotnet","managed-pe"].includes(f)||signals.includes("dotnet-metadata"))candidates.add("dotnet");
  if(f==="asar"||signals.includes("electron-package")||signals.includes("asar"))candidates.add("electron");
  if(kind==="web"||platform==="web")candidates.add("web");
  if(kind==="desktop"&&platform==="macos")candidates.add("macos-ui");
  if(kind==="desktop"&&platform==="windows")candidates.add("windows-ui");
  if(kind==="desktop"&&platform==="linux")candidates.add("linux-ui");
  if(kind==="cli"||kind==="api"||kind==="file"||kind==="game")candidates.add(kind);
  if(!candidates.size)candidates.add("unknown");
  return {candidates:[...candidates].sort(),scope:"routing based on caller-supplied descriptors; not independently detected software identity"};
}

export function providers(descriptor,available=[]){
  if(!Array.isArray(available)||!available.every(x=>typeof x==="string"))throw TypeError("Available provider IDs must be strings");
  const catalog=[
    {id:"rex-elf-dependencies",targets:["native"],formats:["elf"],operations:["direct dynamic library declarations","digest-bound dependency evidence"],integration:"implemented",requires:null},
    {id:"rex-asar",targets:["electron"],operations:["bounded ASAR inventory"],integration:"experimental",requires:null},
    {id:"rex-zip",targets:["android","file"],formats:["zip","apk","aab"],operations:["ZIP inventory and Android filename hints"],integration:"experimental",requires:null},
    {id:"rex-pe",targets:["native"],formats:["pe"],operations:["PE32/PE32+ section metadata","CLR directory hint","artifact digest"],integration:"implemented",requires:null},
    {id:"rex-universal",targets:["native"],formats:["mach-o universal"],operations:["universal slice validation","thin metadata and per-slice digests"],integration:"implemented",requires:null},
    {id:"rex-macho",targets:["native"],formats:["mach-o"],operations:["thin Mach-O section and selected library metadata","artifact digest"],integration:"implemented",requires:null},
    {id:"rex-elf",targets:["native"],formats:["elf"],operations:["bounded ELF section metadata","artifact digest"],integration:"implemented",requires:null},
    {id:"rex-binary",targets:["native","unknown"],operations:["header metadata"],integration:"implemented",requires:null},
    {id:"rex-ghidra",targets:["native"],operations:["static function inventory","digest-bound report query","bounded callers and callees"],integration:"experimental",requires:"ghidra"},
    {id:"rex-web",targets:["web","electron"],operations:["local web snapshots","controlled actions"],integration:"experimental",requires:"playwright"},
    {id:"rex-macos",targets:["macos-ui"],operations:["accessibility snapshot","selected-window screenshot"],integration:"experimental",requires:"macos"},
    {id:"rex-io",targets:["cli","api","file","game"],operations:["supplied input/output fixture comparison"],integration:"implemented",requires:null},
    {id:"jadx",targets:["android"],operations:["bounded local decompiler orchestration","generated Java inventory"],integration:"experimental",requires:"jadx"},
    {id:"ilspy",targets:["dotnet"],operations:["bounded local decompiler orchestration","generated C# inventory"],integration:"experimental",requires:"ilspy"},
    {id:"pywinauto",targets:["windows-ui"],operations:["selected-window UIA inventory","physical pixel goal bridge"],integration:"experimental",requires:"pywinauto"},
    {id:"lief",targets:["native"],operations:["executable structure"],integration:"planned",requires:"lief"},
    {id:"linux-accessibility",targets:["linux-ui"],operations:["accessibility capture"],integration:"planned",requires:"at-spi"},
    {id:"electron-package",targets:["electron"],operations:["authorized package inventory"],integration:"planned",requires:"asar"},
    {id:"rea-binary",targets:["native","unknown"],operations:["deep binary analysis","decompilation","call graph","architecture mapping","Frida instrumentation","GDB debugging"],integration:"experimental",requires:"rea"},
    {id:"rea-android",targets:["android"],operations:["ADB device control","APK analysis","Android class inspection","Frida instrumentation","JEB decompilation"],integration:"experimental",requires:"rea"},
    {id:"rea-web",targets:["web","electron"],operations:["browser automation","web capture","JavaScript analysis","Electron fuse inspection"],integration:"experimental",requires:"rea"},
    {id:"rea-managed",targets:["dotnet"],operations:["managed artifact inspection","native boundary verification","IL2CPP metadata"],integration:"experimental",requires:"rea"},
    {id:"rea-firmware",targets:["native","unknown"],formats:["uefi","firmware"],operations:["firmware extraction","UEFI analysis","device tree inspection"],integration:"experimental",requires:"rea"},
    {id:"rea-macos-ui",targets:["macos-ui"],operations:["native UI capture","accessibility observation","Apple application graph"],integration:"experimental",requires:"rea"},
    {id:"rea-windows-ui",targets:["windows-ui"],operations:["native UI capture","desktop application inspection"],integration:"experimental",requires:"rea"},
    {id:"rea-build",targets:["native","web","android"],operations:["build capture","environment export","build measurement"],integration:"experimental",requires:"rea"},
    {id:"rea-network",targets:["native","web","unknown"],operations:["packet capture analysis","PCAP inspection","signal decoding"],integration:"experimental",requires:"rea"}
  ];
  const route=detectTarget(descriptor);
  return {...route,providers:catalog.filter(p=>p.targets.some(t=>route.candidates.includes(t))&&(!p.formats||p.formats.includes((descriptor.format??"").toLowerCase()))).map(p=>({...p,availability:p.integration==="planned"?"not_integrated":p.requires===null?"built_in":available.includes(p.requires)?"reported_present":"unverified",ready:p.integration==="implemented"&&p.requires===null})),scope:"routing hints; installed tools and integration readiness are distinct"};
}
