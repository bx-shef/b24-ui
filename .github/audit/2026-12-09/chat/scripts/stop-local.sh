#!/usr/bin/env bash
W="$(cd "$(dirname "$0")/.." && pwd)"
for f in "$W"/run/*.pid; do [ -f "$f" ] && kill "$(cat "$f")" 2>/dev/null; rm -f "$f"; done
