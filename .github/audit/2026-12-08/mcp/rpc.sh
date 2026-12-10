#!/bin/bash
# usage: rpc.sh <url> <json> [session]
URL=$1; BODY=$2; SID=$3
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18')
[ -n "$SID" ] && H+=(-H "Mcp-Session-Id: $SID")
curl -s -m 60 -D "${TMPDIR:-/tmp}/mcp-last.hdr" "${H[@]}" -X POST "$URL" -d "$BODY" | sed -n 's/^data: //p;/^{/p'
