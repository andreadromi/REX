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
