# Native macOS capture (experimental)

Build on macOS with the Swift compiler:

```sh
swiftc native/macos/capture.swift -o rex-ax
swiftc native/macos/windows.swift -o rex-windows
./rex-ax <authorized-app-pid> > snapshot.json
./rex-windows <authorized-app-pid>
node src/screen-cli.js <authorized-window-id> snapshot.png
```

Grant Accessibility and Screen Recording permissions in System Settings only if you want these operations. Do not capture third-party data or sensitive windows. Use test accounts and the same window size, display scale, locale and theme on both sides. The AX helper selects the first accessible window; confirm the screenshot ID is the same window. The capture code does not override permissions or attach to protected processes. It has not been compiled or run on macOS yet.

## Native window goal bridge (experimental)

The AX helper now includes PID and absolute window bounds; `rex-windows PID --envelope` emits a PID-scoped inventory with normalized bounds. Default window-list output remains unchanged. Capture the authorized window inventory before and after screenshot acquisition. `rex native-window-bundle native-measurements.json` accepts pid, windowId, ax, before, after, image (one supported RGBA encoding), optional excludedKinds and additionalScenarios. It checks geometry against a unique selected window in each inventory and preserves point coordinates and actual pixel dimensions (including Retina). It generates a draft and target contract; missing motion and interaction remain unresolved unless explicitly excluded for operator review. The inputs are supplied by the operator, not independently authenticated; same geometry does not prove capture identity or simultaneous state. The AX helper still selects the first accessible window. No live Mac acquisition, Swift compilation against Apple frameworks, PNG decoding workflow or CLI execution has been verified. Five Node.js tests passed using synthetic measurements.

`native-window-files approved-native-file-spec.json` imports the three JSON captures and a PNG directly. Specify approved:true, pid, windowId, axPath, beforePath, afterPath, pngPath and optional excludedKinds/additionalScenarios. It checks regular-file sizes and PNG dimensions before decoding with optional pngjs. No screenshot capture is performed by this command. Three tests exercise actual file reads and rejection cases with a mock PNG decoder; real decoding and macOS captures remain unverified.

## Windows UI Automation bridge (experimental)

On a Windows test machine with trusted Python and optional pywinauto installed, run `python native/windows/capture.py --approved --pid PID --hwnd HWND --output before.json` for an explicitly selected authorized fixture window. Obtain a separately authorized screenshot cropped to the UIA bounds and repeat the helper to produce after.json. `windows-window-bundle` accepts a JSON document with pid, decimal-string windowId, before, after, image (supported encoded RGBA observation), and optional excludedKinds/additionalScenarios. It validates ownership labels, exact stable bounds, nontruncated controls, enabled checks and screenshot dimensions. Coordinates are device-px, distinct from CSS pixels and macOS points. It drafts a measured AutoGoal contract; motion and interaction remain required unless reviewed exclusions are supplied. Tree paths are not stable semantic identities across changed layouts. No automated screenshot capture, interaction execution, independent capture authentication or atomicity is provided. The helper does not collect text field values or labels. Cross-process subtrees and oversized inventories fail. UIA may block; an external operator timeout is advised. Python syntax was checked on Linux; pywinauto and Windows UIA execution were not tested. Five new Node tests passed and the selected native suite passed 13/13. CLI transport and real Windows screenshots remain unverified.

Alternatively use `windows-window-files approved-native-file-spec.json` with approved:true, pid, decimal-string windowId, beforePath, afterPath, pngPath and optional exclusions/additional scenarios. It shares bounded file reading and PNG header validation with macOS. PNG decoding uses optional pngjs; the tests use a mock decoder and synthetic headers. Three new file bridge tests passed; selected native suite 16/16. No screenshot acquisition is performed by this command.
