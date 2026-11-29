// List only windows belonging to a user-selected authorized PID.
import Foundation
import CoreGraphics
guard CommandLine.arguments.count == 2, let pid = Int32(CommandLine.arguments[1]), pid > 0 else {
    fputs("Usage: rex-windows <authorized-app-pid>\n",stderr);exit(2)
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
    let bytes = try JSONSerialization.data(withJSONObject:windows,options:[.prettyPrinted,.sortedKeys])
    FileHandle.standardOutput.write(bytes);print("")
} catch { fputs("Could not serialize windows\n",stderr);exit(2) }
