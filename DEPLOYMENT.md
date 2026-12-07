# Deployment

This project deploys the Express API to Render, the Vite SPA to Vercel, and uses MongoDB Atlas. No production URLs or credentials are checked into this repository.

## 1. Prepare MongoDB Atlas

- Create a cluster and a dedicated database user for the API. Grant only the database permissions the app needs, and use a strong unique password.
- Add the Render service's outbound IP addresses/ranges to Atlas **Network Access** where available. If your Render plan does not provide suitable fixed egress addresses, a broad `0.0.0.0/0` entry is less secure; use it only if required, protect it with a strong least-privilege database user, and review it regularly.
- Copy the Atlas connection string and set its database name to `student_management`. URL-encode special characters in the database username or password.

## 2. Deploy the API on Render

Create a Render Blueprint from the repository root using `render.yaml`. It creates a Node web service rooted at `server`, installs with `npm ci`, starts with `npm start`, and checks `/api/health`. The Blueprint uses Render's free web-service plan; free instances may spin down when idle.

The Blueprint sets `NODE_ENV=production` and `JWT_EXPIRES_IN=8h`. Enter these prompted values in Render's Blueprint setup/service environment:

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Atlas connection string for `student_management` |
| `JWT_SECRET` | A private random string of at least 32 characters |
| `CLIENT_ORIGIN` | Exact browser origin of the deployed Vercel site; set the final value after deploying the client |

For example, generate a JWT secret locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and enter it directly in Render. Do not commit it. Render supplies `PORT`; do not set it yourself.

Because Render prompts for `CLIENT_ORIGIN` before the Vercel domain is available, use `http://localhost:5173` temporarily for the first API deploy, then replace it with the Vercel origin in step 4.

After the service starts, check `https://<your-render-service>.onrender.com/api/health`. A healthy response is `{"status":"ok","database":"connected"}`. A `503`/disconnected response usually means the Atlas URI, database user, or Atlas network access needs attention.

### Create the initial administrator

The API does not create an administrator automatically. For a one-time seed, temporarily add `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` to the Render service environment (`ADMIN_PASSWORD` must be at least 12 characters), then run `npm run seed:admin` in the service's `server` directory using Render Shell. Remove the temporary password and other seed-only variables afterward. The command uses the service's existing `MONGODB_URI` and `JWT_SECRET`.

## 3. Deploy the Vite client on Vercel

Import the repository into Vercel and set **Root Directory** to `client`. Use these build settings:

- Install command: `npm ci`
- Build command: `npm run build`
- Output directory: `dist`

Set this environment variable for each Vercel environment you deploy (Production, and Preview only if needed):

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api` |

Replace the placeholder with the Render service URL, including `/api`. This variable is bundled into browser code, so it is public; do not put secrets in `VITE_*` variables. `client/vercel.json` rewrites client-side routes to `index.html`, allowing direct visits and refreshes on SPA paths.

## 4. Set CORS and verify

In Render, set `CLIENT_ORIGIN` to the exact Vercel production origin, for example `https://<your-vercel-domain>` (without a path or trailing slash), then redeploy the API. The API matches origins exactly. If additional stable custom domains must be allowed, list their origins separated by commas. Avoid allowing arbitrary origins; preview deployments need explicit origins too.

Confirm the health URL returns a connected database response, open the Vercel site, and verify login and an API-backed page. If browser requests fail while the health check succeeds, check `VITE_API_URL` and the exact `CLIENT_ORIGIN` value.

## 5. Backups and recovery

- Enable Atlas's scheduled backups/snapshots when the chosen Atlas tier supports them. Set a retention period that matches your recovery needs.
- For an additional manual archive, run `mongodump --uri $env:MONGODB_URI --archive=student-management.archive.gz --gzip` from PowerShell on a trusted machine. Keep the archive encrypted and outside the repository; it contains student personal information.
- Test restoration periodically into a separate database before relying on a backup. For example, restore the archive into `student_management_restore` with `mongorestore --uri $env:MONGODB_URI --archive=student-management.archive.gz --gzip --nsFrom="student_management.*" --nsTo="student_management_restore.*"`.
- Do not use a destructive restore option against the production database unless a deliberate recovery has been approved and the current data has also been backed up.
- Render's configured `/api/health` check reports whether MongoDB is connected. Add an external uptime alert if you need notifications when the service becomes unavailable.
