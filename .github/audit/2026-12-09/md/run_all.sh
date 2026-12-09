#!/usr/bin/env bash
# Re-runnable pipeline. Cached responses live in ./cache ; pass --refresh to refetch pages in step 1
# (delete ./cache to refetch everything, including MCP answers and link targets).
set -euo pipefail
cd "$(dirname "$0")"
for s in b24-ui b24-js-sdk b24-icons; do
  curl -s -o $s.llms.txt https://$s.bx-shef.by/llms.txt
  curl -s -o $s.llms-full.txt https://$s.bx-shef.by/llms-full.txt
  curl -s -o $s.sitemap.xml https://$s.bx-shef.by/sitemap.xml
done
node 01_collect.mjs "$@"      # routes.csv, routes.json
python3 02_parity.py          # parity.json, parity.md, md_links.json
node 03_links.mjs             # links.csv, links_summary.json
node 04_mcp_dump.mjs          # mcp_dump/, mcp_index.json
python3 05_channels.py        # channels.csv
node 06_icons.mjs > /dev/null # icons_check.json
