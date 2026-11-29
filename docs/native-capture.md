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
