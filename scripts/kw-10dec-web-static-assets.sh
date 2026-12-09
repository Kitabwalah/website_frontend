#!/usr/bin/env bash
# kw-10dec-web-static-assets.sh
#
# Uploads the website's static art (illustrations, Lottie, mascot, brand files)
# to the backend's public image bucket, under static/web/, so the site loads
# them from https://images.kitabwalah.com/static/web/... like product images.
#
# Run in AWS CloudShell (one command):
#   curl -sL https://raw.githubusercontent.com/Kitabwalah/website_frontend/main/scripts/kw-10dec-web-static-assets.sh | bash            # preview only
#   curl -sL https://raw.githubusercontent.com/Kitabwalah/website_frontend/main/scripts/kw-10dec-web-static-assets.sh | bash -s apply   # upload
#
# Then set NEXT_PUBLIC_ASSET_BASE=https://images.kitabwalah.com/static/web in
# Amplify and redeploy the website. Safe to re-run: it only adds/overwrites
# files under static/web/ and never deletes anything.
set -euo pipefail

MODE="${1:-preview}"
CDN_HOST="images.kitabwalah.com"
PREFIX="static/web"
REPO_TARBALL="https://codeload.github.com/Kitabwalah/website_frontend/tar.gz/refs/heads/main"

echo "== Kitabwalah web static assets -> s3 ($MODE)"

# 1. Find the bucket behind the CDN (read-only lookup).
ORIGIN=$(aws cloudfront list-distributions --output text \
  --query "DistributionList.Items[?Aliases.Items && contains(Aliases.Items, '${CDN_HOST}')].Origins.Items[0].DomainName" | head -1)
if [ -z "$ORIGIN" ] || [ "$ORIGIN" = "None" ]; then
  echo "Could not find a CloudFront distribution for ${CDN_HOST}. Set BUCKET=... and re-run." >&2
  [ -z "${BUCKET:-}" ] && exit 1
fi
BUCKET="${BUCKET:-${ORIGIN%%.s3*}}"
echo "CDN origin : ${ORIGIN:-n/a}"
echo "Bucket     : ${BUCKET}"
echo "Target     : s3://${BUCKET}/${PREFIX}/"

# 2. Fetch the files from the website repo.
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
curl -sSL "$REPO_TARBALL" | tar -xz -C "$WORK"
SRC=$(find "$WORK" -maxdepth 2 -type d -name public | head -1)
[ -d "$SRC" ] || { echo "public/ folder not found in the repo tarball" >&2; exit 1; }

FILES=$(cd "$SRC" && find illustrations lottie brand -type f 2>/dev/null | sort)
COUNT=$(echo "$FILES" | grep -c . || true)
echo "Files      : ${COUNT}"
echo "$FILES" | sed 's/^/  /'

if [ "$MODE" != "apply" ]; then
  echo
  echo "Preview only. Re-run with 'apply' to upload."
  exit 0
fi

# 3. Upload with explicit content types and long-lived caching.
ctype() {
  case "$1" in
    *.webp) echo image/webp ;; *.png) echo image/png ;; *.jpg|*.jpeg) echo image/jpeg ;;
    *.svg) echo image/svg+xml ;; *.json) echo application/json ;; *.lottie) echo application/zip ;;
    *) echo application/octet-stream ;;
  esac
}
echo
UPLOADED=0
while IFS= read -r f; do
  [ -z "$f" ] && continue
  aws s3 cp "$SRC/$f" "s3://${BUCKET}/${PREFIX}/$f" \
    --content-type "$(ctype "$f")" \
    --cache-control "public, max-age=31536000, immutable" \
    --only-show-errors
  UPLOADED=$((UPLOADED + 1))
  echo "  uploaded $f"
done <<< "$FILES"

# 4. Verify one file through the CDN.
FIRST=$(echo "$FILES" | head -1)
CODE=$(curl -s -o /dev/null -w '%{http_code}' "https://${CDN_HOST}/${PREFIX}/${FIRST}")
echo
echo "Uploaded ${UPLOADED} of ${COUNT} files."
echo "CDN check  : https://${CDN_HOST}/${PREFIX}/${FIRST} -> HTTP ${CODE}"
[ "$CODE" = "200" ] && echo "Done. Now set NEXT_PUBLIC_ASSET_BASE=https://${CDN_HOST}/${PREFIX} in Amplify and redeploy." \
  || echo "The CDN did not return 200 yet. Check the bucket policy / CloudFront origin for the static/ prefix."
