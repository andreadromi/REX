// List only windows belonging to a user-selected authorized PID.
import Foundation
import CoreGraphics
let envelope = CommandLine.arguments.count == 3 && CommandLine.arguments[2] == "--envelope"
guard (CommandLine.arguments.count == 2 || envelope), let pid = Int32(CommandLine.arguments[1]), pid > 0 else {
    fputs("Usage: rex-windows <authorized-app-pid> [--envelope]\n",stderr);exit(2)
}
guard CGPreflightScreenCaptureAccess() else {
    fputs("Grant Screen Recording access explicitly in System Settings.\n",stderr);exit(2)
}
let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly,.excludeDesktopElements],kCGNullWindowID) as? [[String:Any]] ?? []
let windows = list.filter { ($0[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value == pid }
    .compactMap { item -> [String:Any]? in
        guard let id = item[kCGWindowNumber as String] as? NSNumber,
              let bounds = item[kCGWindowBounds as String] as? [String:Any] else { return nil }
        return ["id":id,"bounds":bounds]
    }
do {
    let result: Any = envelope ? ["pid":pid,"windows":windows.map { item -> [String:Any] in
        let b = item["bounds"] as! [String:Any]
        return ["id":item["id"]!, "bounds":["x":b["X"] ?? NSNull(),"y":b["Y"] ?? NSNull(),"width":b["Width"] ?? NSNull(),"height":b["Height"] ?? NSNull()]]
    }] as [String:Any] : windows
    let bytes = try JSONSerialization.data(withJSONObject:result,options:[.prettyPrinted,.sortedKeys])
    FileHandle.standardOutput.write(bytes);print("")
} catch { fputs("Could not serialize windows\n",stderr);exit(2) }
