# FITAI — Complete Starter Project

## Included now
- Responsive fitness dashboard, profile and wellbeing focus
- Exercise library and activity logging
- Food journal and general nutrition/protein information
- Activity calendar and local history
- Water check-ins
- GPS walk tracking with route display (HTTPS + location permission required)
- AI provider configuration screen and browser-based direct test mode
- PWA manifest and service worker shell
- Secure AI proxy starter for Cloudflare Workers (OpenAI, Gemini, Claude, and trusted OpenAI-compatible endpoint)

## Important: what is and is not complete
This is a substantial working web-app starter, **not a finished commercial-grade product**. There is no user account system, cloud database/sync, verified medical content system, reliable scheduled background reminders, full translation coverage, AI image understanding, or payment system. The secure proxy code is included but must be deployed and connected before the public app can use it. Test all features before relying on them.

## Preview
Open `public/index.html` in Chrome or Edge. GPS needs HTTPS or localhost; external map assets need internet.

## Publish the frontend for free
1. Create a GitHub repository with a parent/guardian's help.
2. Upload the contents of `public/` to the repository root.
3. In repository Settings → Pages, choose Deploy from a branch → `main` → `/ (root)`.
4. Save and wait for GitHub Pages to provide the public URL.

Static hosting can serve the front-end, but cannot protect AI secrets.

## Deploy the secure AI proxy
1. Install Cloudflare Wrangler on a computer with Node.js, or use Cloudflare's supported dashboard workflow.
2. In `worker/wrangler.toml`, set `ALLOWED_ORIGIN` to your actual published frontend origin.
3. From the `worker/` folder, deploy the Worker with Wrangler.
4. Add provider keys as Worker secrets (never in HTML or GitHub):
   - `wrangler secret put OPENAI_API_KEY`
   - `wrangler secret put GEMINI_API_KEY`
   - `wrangler secret put ANTHROPIC_API_KEY`
   - `wrangler secret put CUSTOM_OPENAI_API_KEY`
5. For a custom OpenAI-compatible endpoint, set `CUSTOM_OPENAI_ENDPOINT` as a Worker variable to a trusted HTTPS endpoint.
6. The Worker endpoint is `/api/chat`. The front-end still needs the final integration/configuration to route its chat and connection tests through your deployed Worker. Do not enter production keys in the current browser-only form.

## API cost and safety
API billing is separate from ChatGPT. Ask a parent/guardian before creating or using a paid API account. Keep keys server-side. The Worker has basic origin restriction but is not a complete abuse-prevention/authentication system; add authentication, rate limiting, quotas and monitoring before public launch.

## Teen-safe product guidance
This app is for healthy habits, not weight-loss targets. It should not set calorie deficits, restrictive meal plans, body comparisons or extreme training goals. For health concerns, involve a trusted adult and qualified health professional.
