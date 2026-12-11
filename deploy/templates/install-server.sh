#!/usr/bin/env bash
# Run as bitrix on the bx-shef proxy host. Rerun to resume an interrupted rollout.
set -Eeuo pipefail
sites=(starter starter-vue dashboard dashboard-vue docs landing saas chat calendar editor chat-vue)
proxy=/home/bitrix/b24-proxy
dir=/home/bitrix/b24-ui-templates
renew=$proxy/renew-certs.sh
conf=$proxy/conf.d/b24-ui-templates.conf
mkdir -p "$dir"
cd "$dir"
exec 9>.install.lock
flock -n 9 || { echo "Deployment already running" >&2; exit 1; }
docker network inspect proxy-net >/dev/null
for volume in b24-ui_html b24-ui_certs b24_letsencrypt; do docker volume inspect "$volume" >/dev/null; done
docker exec proxy nginx -t
test -w "$renew"
test -w "$proxy/conf.d"
for site in "${sites[@]}"; do
  addresses=$(getent ahostsv4 "$site.templates.bx-shef.by" | awk '{print $1}' | sort -u)
  [[ $addresses == 178.159.45.87 ]] || { echo "Unexpected DNS for $site: $addresses" >&2; exit 1; }
done

tmp=$(mktemp -d "$dir/install.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
# Keep previous HTTPS routes active during certificate issuance on repeat runs.
reload() { docker exec proxy nginx -t && docker exec proxy nginx -s reload; }
install_config() {
  if [[ -e $conf ]]; then cp "$conf" "$tmp/previous"; fi
  cp "$1" "$conf"
  if ! reload; then
    if [[ -f $tmp/previous ]]; then cp "$tmp/previous" "$conf"; else rm -f "$conf"; fi
    reload
    return 1
  fi
}

echo 'services:' > "$tmp/compose.yml"
for site in "${sites[@]}"; do
  name=b24-ui-template-$site
  cat >> "$tmp/compose.yml" <<YAML
  $site:
    image: ghcr.io/bx-shef/$name:staging
    container_name: $name
    restart: unless-stopped
    networks: [proxy-net]
    labels:
      com.centurylinklabs.watchtower.enable: "true"
    security_opt: [no-new-privileges:true]
    logging:
      options: {max-size: "10m", max-file: "3"}
YAML
  if [[ $site == chat || $site == chat-vue || $site == editor ]]; then
    (umask 077; touch "$dir/$site.env")
    cat >> "$tmp/compose.yml" <<YAML
    env_file: ["$dir/$site.env"]
    environment:
      CHAT_DATA_DIR: /app/data
    volumes: ["$site-data:/app/data"]
YAML
  fi
done
printf 'volumes:\n  chat-data:\n  chat-vue-data:\n  editor-data:\n' >> "$tmp/compose.yml"
printf 'networks:\n  proxy-net:\n    external: true\n' >> "$tmp/compose.yml"
compose=(docker compose -p b24-ui-templates -f "$tmp/compose.yml")
"${compose[@]}" pull
"${compose[@]}" up -d
cp "$tmp/compose.yml" compose.yml
for site in "${sites[@]}"; do
  url=http://b24-ui-template-$site:3000/
  for _ in {1..30}; do docker exec proxy wget -qO /dev/null "$url" && break; sleep 2; done
  docker exec proxy wget -qO /dev/null "$url"
  domain=$site.templates.bx-shef.by
  cat > "$tmp/http-$site" <<NGINX
server {
  listen 80;
  server_name $domain;
  location ^~ /.well-known/acme-challenge/ { root /usr/share/nginx/html; try_files \$uri =404; }
  location / { return 301 https://\$host\$request_uri; }
}
NGINX
  cat "$tmp/http-$site" >> "$tmp/http"
  if [[ ! -f $conf ]] || ! grep -Fqx "  server_name $domain;" "$conf"; then
    cat "$tmp/http-$site" >> "$tmp/missing-http"
  fi
done
if [[ -s $tmp/missing-http ]]; then
  touch "$tmp/bootstrap"
  if [[ -f $conf ]]; then cp "$conf" "$tmp/bootstrap"; fi
  cat "$tmp/missing-http" >> "$tmp/bootstrap"
  install_config "$tmp/bootstrap"
fi
# Verify the proxy actually includes this file before requesting certificates.
docker exec proxy nginx -T > "$tmp/nginx" 2>&1
for site in "${sites[@]}"; do grep -Fq "server_name $site.templates.bx-shef.by;" "$tmp/nginx"; done

for site in "${sites[@]}"; do
  domain=$site.templates.bx-shef.by
  docker run --rm -v b24_letsencrypt:/etc/letsencrypt -v b24-ui_html:/usr/share/nginx/html certbot/certbot \
    certonly --webroot -w /usr/share/nginx/html --non-interactive --agree-tos --register-unsafely-without-email \
    --keep-until-expiring --cert-name "$domain" -d "$domain"
  docker run --rm -v b24_letsencrypt:/le:ro -v b24-ui_certs:/certs alpine sh -ec '
    d=$1; umask 077
    for pair in fullchain.pem:crt privkey.pem:key chain.pem:chain.pem; do
      dst=/certs/$d.${pair#*:}
      cp -L "/le/live/$d/${pair%:*}" "$dst.new"
      mv "$dst.new" "$dst"
    done
    if [ ! -s "/certs/$d.dhparam.pem" ]; then
      cp /certs/b24-js-sdk.bx-shef.by.dhparam.pem "/certs/$d.dhparam.pem"
    fi' sh "$domain"
  body_limit=1m
  case "$site" in
    chat|chat-vue) body_limit=12m ;;
    editor) body_limit=3m ;;
  esac
  cat >> "$tmp/https" <<NGINX
server {
  listen 443 ssl;
  client_max_body_size $body_limit;
  server_name $domain;
  ssl_certificate /etc/nginx/certs/$domain.crt;
  ssl_certificate_key /etc/nginx/certs/$domain.key;
  resolver 127.0.0.11 valid=10s ipv6=off;
  location / {
    set \$backend b24-ui-template-$site:3000;
    proxy_pass http://\$backend;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-Proto \$scheme;
    # Адрес посетителя для лимитов чатов и редактора: перезаписываем, чтобы клиент не подставил свой.
    proxy_set_header X-Forwarded-For \$remote_addr;
    proxy_buffering off;
  }
}
NGINX
done
# The host's renewal script uses a space-separated list of prefixes under bx-shef.by.
python3 - "$renew" "$tmp/renew" "${sites[@]}" <<'PY'
import pathlib, re, sys
src, dest, *sites = sys.argv[1:]
data = pathlib.Path(src).read_text()
pattern = re.compile(r'^DOMAINS="([a-zA-Z0-9. -]+)"$', re.M)
matches = pattern.findall(data)
if len(matches) != 1:
    sys.exit("Unrecognized DOMAINS in " + src)
names = matches[0].split()
names.extend(s + ".templates" for s in sites if s + ".templates" not in names)
pathlib.Path(dest).write_text(pattern.sub('DOMAINS="' + ' '.join(names) + '"', data))
PY
bash -n "$tmp/renew"
if ! cmp -s "$renew" "$tmp/renew"; then
  cp -p "$renew" "$proxy/.backup-renew-templates.$(date +%s)"
  cat "$tmp/renew" > "$renew"
fi
cat "$tmp/http" "$tmp/https" > "$tmp/all"
install_config "$tmp/all"
for site in "${sites[@]}"; do
  domain=$site.templates.bx-shef.by
  curl -fsSL --resolve "$domain:443:127.0.0.1" "https://$domain/" -o /dev/null
  echo "OK https://$domain/"
done
