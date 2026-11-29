"""Read-only UIA inventory of one authorized Windows fixture window; no text or values."""
import argparse
import ctypes
import json
import sys
from pathlib import Path


def capture(pid, hwnd):
    if sys.platform != "win32":
        raise RuntimeError("Windows required")
    # UIA rectangles are physical screen coordinates. Set awareness before importing UIA.
    user32 = ctypes.WinDLL("user32", use_last_error=True)
    user32.SetThreadDpiAwarenessContext.argtypes = [ctypes.c_void_p]
    user32.SetThreadDpiAwarenessContext.restype = ctypes.c_void_p
    if not user32.SetThreadDpiAwarenessContext(ctypes.c_void_p(-4)):
        raise RuntimeError("Per-monitor DPI awareness unavailable")
    from pywinauto import Desktop
    root = Desktop(backend="uia").window(handle=hwnd).wrapper_object()
    if root.process_id() != pid or root.handle != hwnd:
        raise RuntimeError("Window ownership mismatch")

    def rect(node):
        r = node.rectangle()
        return dict(x=r.left, y=r.top, width=r.width(), height=r.height())

    bounds = rect(root)
    if min(bounds["width"], bounds["height"]) <= 0 or bounds["width"] * bounds["height"] > 4000000:
        raise RuntimeError("Invalid window bounds")
    stack = [(root, "w", 0)]
    elements = []
    visited = 0
    while stack:
        node, path, depth = stack.pop()
        visited += 1
        if visited > 2000 or depth > 32:
            raise RuntimeError("UIA inventory limit; capture incomplete")
        if node.process_id() != pid:
            raise RuntimeError("Cross-process UIA subtree unsupported")
        r = rect(node)
        role = node.element_info.control_type
        if node.is_visible() and r["width"] > 0 and r["height"] > 0:
            if not role or len(role) > 128:
                raise RuntimeError("Unknown control type")
            r["x"] -= bounds["x"]
            r["y"] -= bounds["y"]
            elements.append(dict(id=path, role=role, bounds=r, enabled=bool(node.is_enabled())))
        children = node.children()
        if len(children) + len(stack) + visited > 2000:
            raise RuntimeError("UIA inventory limit; capture incomplete")
        stack.extend((child, path + "/" + str(i), depth + 1) for i, child in reversed(list(enumerate(children))))
    if not elements or rect(root) != bounds or root.process_id() != pid or root.handle != hwnd:
        raise RuntimeError("Window changed during capture")
    return dict(schemaVersion=1, provider="windows-uia", pid=pid, windowId=str(hwnd), truncated=False, bounds=bounds, elements=elements)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--approved", action="store_true", required=True)
    parser.add_argument("--pid", type=int, required=True)
    parser.add_argument("--hwnd", type=int, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if not 0 < args.pid <= 4294967295 or not 0 < args.hwnd < 1 << 64 or args.output.exists():
        parser.error("Select valid PID, HWND and a new output file")
    data = capture(args.pid, args.hwnd)
    with args.output.open("x", encoding="utf-8") as output:
        json.dump(data, output, ensure_ascii=True, allow_nan=False)


if __name__ == "__main__":
    main()
