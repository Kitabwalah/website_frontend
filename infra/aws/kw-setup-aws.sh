#!/usr/bin/env bash
# kw-setup-aws.sh  -  one script for AWS CloudShell (ap-south-1) that sets up the
# website's AWS pieces from the CloudFormation templates in this folder.
#
#   git clone https://github.com/Kitabwalah/website_frontend.git && cd website_frontend/infra/aws
#   ALERT_EMAIL=you@kitabwalah.com bash kw-setup-aws.sh            # preview: shows what would be created
#   ALERT_EMAIL=you@kitabwalah.com bash kw-setup-aws.sh apply      # creates / updates the stacks
#
# Optional env:
#   MONTHLY_BUDGET_USD=150          budget alert ceiling (gross cost, before credits)
#   SES_FEEDBACK_WEBHOOK=https://api.kitabwalah.com/crm/ses/feedback   (after the CRM backend is live)
#   ALB_FULL_NAME=app/kw-api-alb/abc123  TG_FULL_NAME=targetgroup/kw-api-tg/def456   (enables monitoring stack)
#   WITH_WAF=1                      also create the website WAF in us-east-1 (about $10/month)
#   GITHUB_TOKEN=ghp_...            also create the Amplify app for Kitabwalah/website_frontend (main branch)
#
# Safe to re-run: CloudFormation updates in place; nothing is deleted.
set -euo pipefail
cd "$(dirname "$0")"

MODE="${1:-preview}"
REGION="ap-south-1"
: "${ALERT_EMAIL:?Set ALERT_EMAIL=you@kitabwalah.com}"
BUDGET="${MONTHLY_BUDGET_USD:-150}"

run() { if [ "$MODE" = "apply" ]; then echo "+ $*"; "$@"; else echo "would run: $*"; fi; }
deploy() { # stack template region params...
  local stack=$1 tpl=$2 region=$3; shift 3
  run aws cloudformation deploy --region "$region" --stack-name "$stack" --template-file "$tpl" \
    --no-fail-on-empty-changeset --capabilities CAPABILITY_NAMED_IAM ${*:+--parameter-overrides "$@"}
}

echo "== Kitabwalah AWS setup ($MODE) account $(aws sts get-caller-identity --query Account --output text)"

# 1. Cost guard + ops alerts (first, the other stacks use its topic).
deploy kw-alerts-budget alerts-and-budget.yaml "$REGION" "AlertEmail=$ALERT_EMAIL" "MonthlyBudgetUsd=$BUDGET"

# 2. SES for CRM campaigns and transactional mail.
deploy kw-ses ses-marketing.yaml "$REGION" "Domain=kitabwalah.com" "FeedbackWebhookUrl=${SES_FEEDBACK_WEBHOOK:-}"
if [ "$MODE" = "apply" ]; then
  echo; echo "Add these DKIM CNAME records in Hostinger DNS for kitabwalah.com:"
  aws cloudformation describe-stacks --region "$REGION" --stack-name kw-ses \
    --query "Stacks[0].Outputs[?starts_with(OutputKey,'Dkim')].OutputValue" --output text | tr '\t' '\n'
  echo "Then request SES production access (Console > SES > Account dashboard) so mail can go to any address."
fi

# 3. Monitoring (needs the ALB and target group names).
if [ -n "${ALB_FULL_NAME:-}" ] && [ -n "${TG_FULL_NAME:-}" ]; then
  deploy kw-monitoring monitoring.yaml "$REGION" "LoadBalancerFullName=$ALB_FULL_NAME" "TargetGroupFullName=$TG_FULL_NAME"
else
  echo "skip monitoring: set ALB_FULL_NAME and TG_FULL_NAME (EC2 console > Load balancers / Target groups)"
fi

# 4. Website WAF (CloudFront scope lives in us-east-1).
if [ "${WITH_WAF:-0}" = "1" ]; then deploy kw-waf waf.yaml us-east-1; else echo "skip WAF: set WITH_WAF=1"; fi

# 5. Amplify Hosting for the website (SSR).
if [ -n "${GITHUB_TOKEN:-}" ]; then
  APP_ID=$(aws amplify list-apps --region "$REGION" --query "apps[?name=='kitabwalah-web'].appId" --output text)
  if [ -z "$APP_ID" ] || [ "$APP_ID" = "None" ]; then
    run aws amplify create-app --region "$REGION" --name kitabwalah-web --platform WEB_COMPUTE \
      --repository https://github.com/Kitabwalah/website_frontend --access-token "$GITHUB_TOKEN" \
      --environment-variables "NEXT_PUBLIC_API_BASE=https://api.kitabwalah.com,NEXT_PUBLIC_SITE_URL=https://kitabwalah.com,NEXT_PUBLIC_ASSET_BASE=https://images.kitabwalah.com/static/web"
    [ "$MODE" = "apply" ] && APP_ID=$(aws amplify list-apps --region "$REGION" --query "apps[?name=='kitabwalah-web'].appId" --output text)
  fi
  [ -n "$APP_ID" ] && [ "$APP_ID" != "None" ] && run aws amplify create-branch --region "$REGION" --app-id "$APP_ID" \
    --branch-name main --framework "Next.js - SSR" --stage PRODUCTION --enable-auto-build || true
  echo "Amplify app: ${APP_ID:-<created on apply>}. Add the custom domain in the Amplify console; it prints the Hostinger DNS records."
else
  echo "skip Amplify: set GITHUB_TOKEN to create the app from the CLI (or create it in the console)"
fi

echo; echo "Done ($MODE). Remember: add the website origin to the backend CORS_ORIGINS secret (kw/staging/app) and redeploy the backend."
