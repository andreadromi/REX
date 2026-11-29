// Read-only accessibility capture for a user-selected, authorized running app.
// Compile: swiftc capture.swift -o rex-ax
import Foundation
import ApplicationServices
guard CommandLine.arguments.count == 2, let pid = Int32(CommandLine.arguments[1]), pid > 0 else {
    fputs("Usage: rex-ax <authorized-app-pid>\n", stderr); exit(2)
}
guard AXIsProcessTrusted() else {
    fputs("Accessibility authorization required. Grant it explicitly in System Settings.\n", stderr); exit(2)
}
func attr(_ e: AXUIElement, _ name: String) -> CFTypeRef? {
    var value: CFTypeRef?
    return AXUIElementCopyAttributeValue(e, name as CFString, &value) == .success ? value : nil
}
func point(_ e: AXUIElement) -> CGPoint? {
    guard let v = attr(e,kAXPositionAttribute), CFGetTypeID(v) == AXValueGetTypeID() else { return nil }
    var p = CGPoint.zero
    return AXValueGetValue(v as! AXValue,.cgPoint,&p) ? p : nil
}
func size(_ e: AXUIElement) -> CGSize? {
    guard let v = attr(e,kAXSizeAttribute), CFGetTypeID(v) == AXValueGetTypeID() else { return nil }
    var s = CGSize.zero
    return AXValueGetValue(v as! AXValue,.cgSize,&s) ? s : nil
}
let app = AXUIElementCreateApplication(pid)
guard let windows = attr(app,kAXWindowsAttribute) as? [AXUIElement], let window = windows.first,
      let origin = point(window), let dimensions = size(window), dimensions.width > 0, dimensions.height > 0 else {
    fputs("No accessible window. Open the selected application first.\n",stderr); exit(2)
}
var elements: [[String:Any]] = []
var seen = Set<AXUIElement>()
func visit(_ e: AXUIElement, _ path: String, _ depth: Int) {
    guard depth <= 30, elements.count < 3000, !seen.contains(e) else { return }
    seen.insert(e)
    if let p = point(e), let s = size(e), s.width > 0, s.height > 0,
       let role = attr(e,kAXRoleAttribute) as? String {
        // No AXValue or contents of text-entry fields are collected.
        var item: [String:Any] = ["id":path, "role":role,
            "bounds":["x":p.x-origin.x,"y":p.y-origin.y,"width":s.width,"height":s.height],
            "style":[: ] as [String:Any]]
        if !["AXTextField","AXTextArea","AXSecureTextField"].contains(role),
           let title = attr(e,kAXTitleAttribute) as? String { item["text"] = String(title.prefix(500)) }
        elements.append(item)
    }
    let children = attr(e,kAXChildrenAttribute) as? [AXUIElement] ?? []
    for (i,child) in children.enumerated() { visit(child,path+"/"+String(i),depth+1) }
}
visit(window,"window",0)
let result: [String:Any] = ["schemaVersion":1,"unit":"pt","capture":["pid":pid,"bounds":["x":origin.x,"y":origin.y,"width":dimensions.width,"height":dimensions.height]],"states":[["id":"window","viewport":["width":dimensions.width,"height":dimensions.height],"elements":elements,"checks":[:] as [String:Any]]]]
do {
    let data = try JSONSerialization.data(withJSONObject:result,options:[.prettyPrinted,.sortedKeys])
    FileHandle.standardOutput.write(data); print("")
} catch { fputs("Could not serialize capture\n",stderr); exit(2) }
