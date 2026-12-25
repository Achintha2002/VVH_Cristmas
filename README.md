# VVH Christmas 2026

## Development

Run `npm ci`, then `node scripts/poll-codes.mjs` once and `npm run dev`.
The code generator leaves existing codes in place. Development uses the ignored
`data/community.json` and keeps the previous version in `data/community.json.bak`
when no Redis credentials are set. Run `npm run lint` and `npm run build` before release.

## Vercel deployment

1. Check [Vercel Hobby usage terms](https://vercel.com/legal/terms) for this project.
2. Import this Git repository in Vercel. Connect an [Upstash Redis](https://vercel.com/marketplace/upstash) free database to the project. Use the REST URL and **write** token. Supported variable pairs are `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Set them in Production. Keep Vercel system variables enabled so preview and production keys stay separate.
3. In Project Settings → Environment Variables add `POLL_CODES` to Production. Copy only the JSON object from the generated .env.local line, from the opening brace to the closing brace. Exclude the single quotes. Keep all three settings server-only. Never commit .env.local, expose it through NEXT_PUBLIC variables or share the complete list with staff. Use separate credentials and dummy codes for previews.
4. Redeploy. Check /api/community for HTTP 200 and votingReady true. Production needs Redis even when running npm start locally. Without storage, the API returns 503. The default production poll starts empty. Nothing uploads local data automatically.
5. Send each person only their own private code through a trusted channel. They use it to create their six-digit PIN or to choose a new PIN via **Forgot PIN?**. The entered display name only suggests a voter. Keep the private code for recovery. The poll, notes and report are visible to anyone with the site link. Share the site accordingly.
6. Test with a real participant, reopen the poll and check the report. The active page refreshes team data every 15 seconds. The report stays fixed until Refresh. Monitor usage in Vercel and Upstash.

## Backups and recovery

Production keeps the last 30 successful community snapshots in the Redis list
`vvh:{christmas-2026-production}:community:history`. A separate list ending in
`:votes` keeps the last 30 vote snapshots, even during heavy activity elsewhere.
These snapshots contain the full state including PIN hashes. Index 0 is newest.
This history is in the same database. For an independent copy use the following
commands on a trusted machine with the production Redis REST credentials in
.env.local. Use Node 22 or later and a fresh filename for every export.

```sh
mkdir -p data
node --env-file=.env.local scripts/community-backup.mjs export data/community.json.backup1
# Export a previous state by history index
node --env-file=.env.local scripts/community-backup.mjs export data/community.json.backup2 1
```

Keep the files and private codes securely outside the deployment. To initialise
an **empty** production database from a verified export, point .env.local at
that database and run the following. Existing production data cannot be overwritten
by this command. For initial migration of the development file use data/community.json
as the input instead. Check the contents before uploading staff information.

```sh
node --env-file=.env.local scripts/community-backup.mjs seed data/community.json.backup1
```

For recovery into a new database, update Vercel credentials and redeploy after
checking the restored data. Keep the original POLL_CODES. A restored snapshot
uses the PINs in effect at that time.

### Scheduled local backup on macOS

After the first production vote or wish, run `npm run backup:install` on the
organiser's Mac. The first run creates a blank private configuration and stops.
Open it with the following command.

```sh
open -e "$HOME/Library/Application Support/VVH Christmas Backup/.env.backup.local"
```

Fill in the production Upstash REST URL and **read-only** REST token. Use
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_READ_ONLY_TOKEN`. Never
put a write token or voting codes in this file. Run `npm run backup:install`
again. Installation requires a successful initial backup. It copies the script
outside the repository, so pulling future changes does not modify the job.

The login agent runs at 00:17, 06:17, 12:17 and 18:17 Mac local time. Keep the Mac
logged in and online for backups. Check the newest file in
`~/Library/Application Support/VVH Christmas Backup/data/` and check
`errors.log` in its parent directory if snapshots stop. These local files contain
names, notes and PIN hashes in plain JSON. They are readable only by the owner
by default. Keep the Mac protected, use disk encryption, and periodically archive
or remove old copies. No local copy expires automatically.

Run `npm run backup:stop` to stop the schedule. This leaves the snapshots and
configuration on disk. To recover, copy the chosen snapshot to a new file
named `data/community.json.recovery` in this project. Follow the empty database
seed instructions above with this filename and a new database's write credentials.
Keep the original voting codes. Verify the restored report before switching Vercel.
