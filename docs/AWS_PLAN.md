# AWS plan for the website, CRM and outreach

Region: **ap-south-1 (Mumbai)**, where the backend already runs (ASG `kw-api-asg` behind an ALB, settings in Secrets Manager `kw/staging/app`, images on S3 + CloudFront `images.kitabwalah.com`, deploys via GitHub Actions). Setup code: `infra/aws/` (CloudFormation + one CloudShell script, `kw-setup-aws.sh`, preview by default).

## What to use, and why

| Service | Use | Setup |
|---|---|---|
| **Amplify Hosting (WEB_COMPUTE)** | The Next.js website with SSR/ISR, built from GitHub `main`, preview branches for the team | `kw-setup-aws.sh` with `GITHUB_TOKEN`, or the console |
| **CloudFront + S3** (existing) | Product images and the website's static art (`static/web/`) | `scripts/kw-10dec-web-static-assets.sh` |
| **Amazon SES** | CRM campaigns, quote emails, order and lead notifications; DKIM on kitabwalah.com; bounces/complaints back to the CRM | `ses-marketing.yaml` |
| **SNS** | Ops alerts by email; SES feedback to the backend | `alerts-and-budget.yaml`, `ses-marketing.yaml` |
| **AWS Budgets** | Email at 50% / 80% / forecast 100% of the monthly ceiling, counting gross usage so credits are not burned silently | `alerts-and-budget.yaml` |
| **CloudWatch** | Alarms on API 5xx, p95 latency, unhealthy hosts, CPU; one dashboard | `monitoring.yaml` |
| **WAF** (optional) | Managed rules + per-IP rate limit in front of the website, for bot and ad-click abuse | `waf.yaml` (us-east-1) |
| Not needed now | ElastiCache (Redis already runs), RDS changes, Pinpoint (being retired; SES covers email), Lambda (the backend's scheduler already runs jobs) | |

WhatsApp messages are not an AWS service: they go through Meta's WhatsApp Business API with approved templates, and Meta bills per conversation.

## Monthly cost estimate (USD, list prices, before credits)

Assumptions: ~150k page views/month at launch, ~1M at ad-driven peaks; 20k marketing emails/month.

| Item | Launch | Busy month |
|---|---|---|
| Amplify: builds (~60 builds x 5 min x $0.01) | 3 | 3 |
| Amplify: SSR requests ($0.30/M) + compute ($0.20/GB-hour) | 3-8 | 15-35 |
| Amplify: data out ($0.15/GB; mostly cached HTML/JS, images on CloudFront) | 2-5 | 15-30 |
| CloudFront for images (first 1 TB/month free tier, then about $0.11/GB) | 0 | 0-20 |
| SES (20k emails x $0.10/1000) + attachments | 2 | 5 |
| CloudWatch (4 alarms + 1 dashboard) | 3.5 | 3.5 |
| WAF (1 ACL + 4 rules + $0.60/M requests), optional | 9-10 | 10-12 |
| SNS, Budgets (2 budgets free) | 0 | 0 |
| **Total for the website pieces** | **about $15-30** | **about $50-110** |

The existing backend (EC2/ASG, ALB, database, Redis, S3) is not included; it is already running. At these rates the $4,000 credit covers the new pieces for years; the budget alarm warns long before.

## Order of setup (tomorrow)
1. CloudShell: clone the repo, `ALERT_EMAIL=... bash infra/aws/kw-setup-aws.sh` (preview), then `... apply`.
2. Add the DKIM CNAMEs it prints in Hostinger; request SES production access.
3. Upload the art: `scripts/kw-10dec-web-static-assets.sh apply`.
4. Amplify: create the app (script or console), set env vars (`NEXT_PUBLIC_API_BASE`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ASSET_BASE`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_CLARITY_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`; never `NEXT_PUBLIC_API_PROXY` in production), connect the domain.
5. Backend: add the website origins to `CORS_ORIGINS` and the new keys (`B2B_NOTIFY_EMAILS=akshay@kitabwalah.com`, `SES_*`, `CRM_TRACKING_SECRET`) to `kw/staging/app`, run the pending DB scripts, merge and deploy.
6. Monitoring: rerun the script with `ALB_FULL_NAME` and `TG_FULL_NAME`.
