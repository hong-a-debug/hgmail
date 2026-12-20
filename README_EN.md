<div align="center">

# Email System

[简体中文](README.md) | [English](README_EN.md)

**A full-featured email system built with Cloudflare Workers, KV, R2, and Email Routing**

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/hong-a-debug/hgmail)

[![CI](https://github.com/hong-a-debug/hgmail/actions/workflows/ci.yml/badge.svg)](https://github.com/hong-a-debug/hgmail/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/hong-a-debug/hgmail?label=release&color=success)](https://github.com/hong-a-debug/hgmail/releases/latest)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green.svg)
![PWA](https://img.shields.io/badge/PWA-Supported-5A0FC8?logo=pwa&logoColor=white)

</div>

---

> Current version: **[v2.4.0](https://github.com/hong-a-debug/hgmail/releases/latest)**.
> See [all releases](https://github.com/hong-a-debug/hgmail/releases) for change history.

## Features

- Receive mail through Cloudflare Email Routing and store messages in KV.
- Store attachments in R2; support HTML mail, inline images, search, and pagination.
- Register multiple users with addresses in the configured `DOMAIN`.
- Registration does not require email verification. The first registered user becomes the administrator.
- Switch the interface between Chinese and English; the selection is remembered.
- Send mail with Resend, including HTML and attachments.
- Normal users send from their own address. Administrators send from their signed-in username at `DOMAIN`.
- Configure PWA name, short name, description, and colors in `wrangler.toml`.
- Block manual replies and automatic replies to `noreply@`, `no-reply@`, and the common typo `no-relpy@` senders.
- Spam quarantine, sender/domain block lists, account recovery, device/session management, and account deletion.
- Install the site as a PWA and handle `mailto:` links.

## Quick start

### Deploy from GitHub

Use the **Deploy to Cloudflare Workers** button above, then finish the configuration below.

### Deploy locally

```bash
npm install
npm run check
npm run check:build
npx wrangler deploy
```

The repository's `wrangler.toml` is a safe template containing example domains and placeholder resource IDs. Replace these values with your own. Do not put API keys or other secrets in the file.

## Cloudflare configuration

### 1. Create storage resources

Create two KV namespaces and enter their IDs in `wrangler.toml`:

```bash
npx wrangler kv:namespace create EMAIL
npx wrangler kv:namespace create EMAIL_USER
```

Create the `attachments` R2 bucket if you want to support attachments:

```bash
npx wrangler r2 bucket create attachments
```

Then configure the bindings in `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "EMAIL"
id = "YOUR_EMAIL_KV_ID"

[[kv_namespaces]]
binding = "EMAIL_USER"
id = "YOUR_EMAIL_USER_KV_ID"

[[r2_buckets]]
binding = "ATTACHMENTS"
bucket_name = "attachments"
```

### 2. Set your domain and route

Update the example values in `wrangler.toml`:

```toml
[route]
pattern = "mail.example.com/*"
zone_name = "example.com"

[vars]
DOMAIN = "example.com"
ADMIN_ACCOUNT = "admin"
```

Set PWA metadata in the same `[vars]` section:

```toml
PWA_NAME = "My Mail"
PWA_SHORT_NAME = "Mail"
PWA_DESCRIPTION = "A lightweight email service"
PWA_THEME_COLOR = "#667eea"
PWA_BACKGROUND_COLOR = "#667eea"
```

### 3. Configure outbound mail (optional)

Add and verify your sending domain with [Resend](https://resend.com), then store the API key as a Worker secret:

```bash
npx wrangler secret put RESEND_API_KEY
```

Without this secret, inbound mail and storage can still work, but outbound mail, password-recovery messages, and automatic replies are unavailable.

### 4. Deploy and enable Email Routing

```bash
npx wrangler deploy
```

In the Cloudflare dashboard, enable Email Routing for your domain and create a catch-all rule that sends mail to the deployed Worker.

## Accounts and mail

- Register with a username/prefix. The system creates an address such as `alice@example.com` using `DOMAIN`.
- Email verification is not required after registration.
- The first account becomes the administrator. Later users need a registration code generated in the admin settings.
- A recovery email is optional. Without one, password recovery by email is unavailable.
- Normal users send from their own address. The administrator's manual mail uses the signed-in username at `DOMAIN`.
- The automatic-reply sender prefix can be configured by the administrator.
- Messages from `noreply`, `no-reply`, or `no-relpy` senders cannot be replied to, even if a reply control is shown. Automatic replies are also suppressed for these senders.
- Web Push notifications are not included.

## PWA installation

Open the site in Edge or Chrome and choose **Install** in the address bar or browser menu. To use it for `mailto:` links, allow the browser to open those links in the installed app.

PWA metadata is configured through `PWA_NAME`, `PWA_SHORT_NAME`, `PWA_DESCRIPTION`, `PWA_THEME_COLOR`, and `PWA_BACKGROUND_COLOR` in `wrangler.toml`.

## Security and limits

- Passwords use salted PBKDF2-SHA256; sessions use HttpOnly cookies.
- Login attempts are rate limited. Password recovery uses short-lived, single-use tokens.
- Email HTML is sanitized and rendered in a sandboxed frame.
- Spam is quarantined rather than immediately discarded. Administrators can review quarantined messages.
- Administrators can block senders by address or domain.
- Messages allow up to 50 recipients and attachments up to 10 MB per message; daily sending quotas apply.
- Account deletion requires the current password and permanently removes the account's personal mailbox data.

## API overview

| Endpoint | Method | Purpose |
|:--|:--:|:--|
| `/` | GET | Web interface |
| `/manifest.json` | GET | PWA manifest |
| `/icon.png` | GET | PWA icon |
| `/register` | POST | Register an account |
| `/login`, `/logout` | POST | Sign in or out |
| `/password/request`, `/password/reset` | POST | Request or complete password recovery |
| `/user/password` | POST | Change the current user's password |
| `/user/delete` | POST | Delete the current account |
| `/user/sessions` | GET | List the current user's sessions |
| `/user/sessions/revoke` | POST | Revoke a session |
| `/mails` | GET | List mail; supports search and pagination |
| `/mail/:id` | GET, DELETE | Read or delete a message |
| `/send` | POST | Send a message |
| `/admin/spam` | GET | List quarantined messages |
| `/admin/spam/:id` | DELETE | Remove a quarantined message |
| `/admin/blocks` | GET, POST, DELETE | Manage sender/domain blocks |
| `/admin/settings` | GET, POST | Read or update administrator settings |
| `/admin/regcode` | POST | Generate a registration code |

## Development

```bash
npm run check
npm run check:build
npm run dev
```

The CI workflow runs TypeScript checks, frontend contract checks, and a Wrangler dry-run build on pushes and pull requests.

Deployment preparation: [English](README_EN_.md) | [简体中文](README_.md).

## Project structure

```text
.
├── src/
│   ├── index.ts           # Worker entry point and HTTP/mail handling
│   ├── app.js             # Browser frontend script
│   ├── style.css          # Frontend styles
│   ├── template.html      # HTML template
│   ├── auth.ts            # Users, sessions, and password hashing
│   ├── admin.ts           # Administrator settings and registration codes
│   ├── attachment.ts      # R2 attachment handling
│   ├── blocklist.ts       # Email/domain sender blocking
│   ├── email-parser.ts    # Email parsing and spam filtering
│   ├── resend-client.ts   # Resend client
│   ├── utils.ts           # Shared utilities
│   ├── types.ts           # Type definitions
│   └── modules.d.ts       # HTML/CSS/JS text module declarations
├── scripts/
│   └── check-frontend.mjs # Frontend syntax, DOM, event, CSP, and version checks
├── .github/workflows/
│   └── ci.yml             # CI: tsc, frontend checks, and Wrangler dry run
├── wrangler.toml          # Cloudflare config template
├── package.json           # Dependencies and npm scripts
├── tsconfig.json          # TypeScript configuration
├── .npmrc                 # npm peer dependency configuration
├── .gitignore             # Ignored local state and secrets
├── .gitattributes         # Consistent line endings
├── README.md              # Chinese project guide
├── README_.md             # Chinese deployment preparation
├── README_EN.md           # English project guide
├── README_EN_.md          # English deployment preparation
├── LICENSE                # MIT license
└── 部署.bat               # Windows deployment script
```

## License

[MIT](LICENSE)
