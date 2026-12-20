# Deployment Preparation

This guide covers the accounts, domain, and resources to prepare before deploying the email system.

## Requirements

| Item | Purpose | Required? | Approximate cost |
|:--|:--|:--:|:--|
| Cloudflare account | Run the Worker and store mail data | Yes | Free plan available |
| Domain | Receive and send mail | Yes | About $10/year for `.com` |
| Resend account | Send outbound mail | Optional | Free plan available |
| R2 bucket | Store inbound attachments | Optional | Free tier available |
| Node.js | Deploy locally | Optional | Free |

For a personal setup, the domain is typically the only paid item. Prices and free-tier limits can change; check the providers' current pricing.

## 1. Cloudflare account

The project uses Cloudflare to:

- Run the Worker.
- Store messages and user data in KV.
- Host DNS for your domain.
- Receive mail through Email Routing.

To create an account:

1. Visit [Cloudflare sign up](https://dash.cloudflare.com/sign-up).
2. Enter your email address and password.
3. Select **Sign Up** and verify your email.
4. Sign in to the Cloudflare dashboard.

You will need to add a domain, create two KV namespaces, and optionally create an R2 bucket. Cloudflare provides free tiers for Workers, KV, R2, and Email Routing; review the current limits in your dashboard.

## 2. Domain

Your domain is used for addresses such as `alice@example.com` and `noreply@example.com`.

### Buy a domain through Cloudflare

Cloudflare Registrar sells supported domains at registrar cost and includes WHOIS privacy where available. Availability and prices depend on the top-level domain.

1. Sign in to the Cloudflare dashboard.
2. Open **Domain Registration** → **Register Domains**.
3. Search for a domain and add it to your cart.
4. Enter the required contact and payment information.
5. Complete the purchase. DNS is managed in the same Cloudflare account.

Not all domain extensions are available. Internationalized domain names and payment methods may also be limited; check the current Cloudflare Registrar documentation before purchasing.

### Use a domain purchased elsewhere

1. In Cloudflare, select **Add a site** and enter your domain, such as `example.com`.
2. Select a plan.
3. Cloudflare will provide two nameservers.
4. At your domain registrar, replace the existing nameservers with the Cloudflare nameservers.
5. Wait for Cloudflare to show the domain as **Active**.

## 3. Resend account (outbound mail)

Resend provides the API used to send messages, password-recovery links, and automatic replies.

1. Create an account at [resend.com](https://resend.com).
2. In the Resend dashboard, open **Domains** and add your domain.
3. Add the DNS records Resend provides (such as SPF, DKIM, and DMARC) in Cloudflare.
4. Wait for Resend to verify the domain.
5. Under **API Keys**, create a key with **Send** permission and save it securely.

Add the key to your Worker as a secret:

```bash
npx wrangler secret put RESEND_API_KEY
```

Do not put the API key in `wrangler.toml` or commit it to GitHub. Without this secret, inbound mail can still be received and stored, but outbound mail, password recovery, and automatic replies will not work.

## 4. R2 bucket (inbound attachments)

R2 stores attachments received with incoming messages. Create a bucket named `attachments`:

```bash
npx wrangler r2 bucket create attachments
```

Alternatively, open **R2** in the Cloudflare dashboard, select **Create bucket**, and use the name `attachments`.

The Wrangler binding should look like this:

```toml
[[r2_buckets]]
binding = "ATTACHMENTS"
bucket_name = "attachments"
```

### Deploy without R2

The email system can still handle messages without R2, but it will not save or download inbound attachments. To disable attachment storage:

1. In `src/index.ts`, replace the attachment-saving call in the inbound email handler:

   ```typescript
   // Before
   const attachments = await saveAttachments(env, parsed.attachments, messageId);

   // After
   const attachments = [];
   ```

2. Remove the `[[r2_buckets]]` binding from `wrangler.toml`.
3. Run the checks and deploy again.

| Feature | With R2 | Without R2 |
|:--|:--:|:--:|
| Receive and send mail | Yes | Yes |
| Web interface | Yes | Yes |
| Save inbound attachments | Yes | No |
| Send attachments | Yes | Yes |
| Download inbound attachments | Yes | No |

## 5. Node.js (local deployment)

Node.js is required to run Wrangler locally. It is not required if you deploy through GitHub Actions or another hosted workflow.

### Windows

1. Download the current LTS installer from [nodejs.org](https://nodejs.org).
2. Run the `.msi` installer and keep the default options.
3. Open Command Prompt or PowerShell and verify the installation:

   ```bash
   node -v
   npm -v
   ```

### macOS

```bash
brew install node
```

### Debian/Ubuntu

```bash
sudo apt install nodejs npm
```

Use a Node.js version supported by the current Wrangler release. If the system package is too old, install the current LTS release from Node.js or use a version manager.

## Deployment checklist

- [ ] Cloudflare account is active.
- [ ] Domain is active in Cloudflare.
- [ ] Two KV namespaces have been created and their IDs are configured.
- [ ] Resend domain is verified and `RESEND_API_KEY` is configured, if outbound mail is needed.
- [ ] R2 bucket is configured, if inbound attachment storage is needed.
- [ ] Node.js is installed, if deploying locally.
- [ ] `wrangler.toml` contains your domain, route, and resource IDs. Keep secrets out of this file.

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
│   ├── modules.d.ts       # HTML/CSS/JS text module declarations
│   └── 404.html           # 404 Page
├── scripts/
│   └── check-frontend.mjs # Frontend syntax, DOM, event, CSP, and version checks
├── .github/workflows/
│   └── ci.yml             # CI: tsc, frontend checks, and Wrangler dry run
├── wrangler.toml          # Cloudflare config template; replace placeholders
├── package.json           # Dependencies and npm scripts
├── tsconfig.json          # TypeScript configuration
├── README.md              # Chinese project guide
├── README_EN.md           # English project guide
├── README_.md             # Chinese deployment-preparation guide
├── README_EN_.md          # English deployment-preparation guide
└── LICENSE                # License
```

The repository's `wrangler.toml` contains example domains and placeholder IDs. Replace them with your own values before deploying. Keep `RESEND_API_KEY` in Worker secrets, not in this file.

## Next steps

Continue with the deployment guide:

- [English README](README_EN.md)
- [简体中文 README](README.md)

## Useful links

- [Cloudflare Workers documentation](https://developers.cloudflare.com/workers/)
- [Cloudflare Email Routing documentation](https://developers.cloudflare.com/email-routing/)
- [Cloudflare R2 documentation](https://developers.cloudflare.com/r2/)
- [Resend documentation](https://resend.com/docs)
- [Node.js](https://nodejs.org)
