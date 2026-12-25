# VVH Christmas 2026

## Supabase and Vercel

1. Create a dedicated project in [Supabase](https://supabase.com/dashboard). Store the database password in a password manager.
2. Run [supabase/community.sql](supabase/community.sql) in the SQL Editor. This creates the private tables, history trigger and backup view. Running it again preserves existing votes. Keep `vvh_private` outside the exposed Data API schemas.
3. Open **Connect** and copy the [Transaction pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) URI on port 6543. Replace the password placeholder with the URL-encoded database password. Keep the project suffix in the username. The app uses verified TLS and disables prepared statements for transaction pooling.
4. Set these **server-only** variables in Vercel Production, then redeploy.

| Variable | Value |
| --- | --- |
| `SUPABASE_DATABASE_URL` | Transaction pooler URI from step 3 |
| `POLL_CODES` | Optional for PIN recovery. The JSON object in .env.local, including braces but excluding the outer single quotes |

Never use a NEXT_PUBLIC prefix. Keep these values out of chat, screenshots and Git.
Use Vercel system variables to distinguish preview and production. Use a separate database and dummy codes for previews.
Check [Vercel Hobby terms](https://vercel.com/legal/terms) for eligibility.

5. Check that `/api/community` returns HTTP 200 and, if recovery is configured, `pinRecoveryAvailable` is true. Verify a saved vote by reopening the poll and refreshing the report. The page checks for changes every 15 seconds. The report stays fixed until Refresh.
6. Anyone with the link can claim an unused name by setting a six-digit PIN on the first vote. Updates and deletions require that PIN. Deleting a response removes its dates and note from the live poll and refreshed reports. The PIN still protects the name for future votes. History and previous backups may retain old responses. For **Forgot PIN?** or older votes without a PIN, verify the voter and give them only their own recovery code through a trusted channel. PIN reset leaves the saved dates and note unchanged. The display name only suggests a voter. Anyone with the site link can view the names, responses, notes and report.

## Local development

Run `npm ci`, then `node scripts/poll-codes.mjs` once and `npm run dev`. Existing codes are preserved.
Without a database URL, development uses the ignored data/community.json and saves the previous version in data/community.json.bak.
With a database URL, development uses a separate development row. Production builds require Supabase at runtime and show a storage error if disconnected.
No local or prior cloud records are uploaded automatically. To initialise an empty production database with your reviewed local data, use the seed command below with data/community.json as its input.

## Backups and recovery

The production row in vvh_private.community is named `christmas-2026-production`.
The history table retains the latest 30 changes plus the last 30 vote changes, sharing overlapping snapshots. Failed PIN attempts do not consume history slots.
Snapshots contain PIN hashes and staff data. Store them privately. Production export and seed commands target the production row even on a development machine.
Use Node 22 or later with the appropriate SUPABASE_DATABASE_URL in .env.local.

```sh
node --env-file=.env.local scripts/community-backup.mjs export data/community.json.backup1
# History position 0 is newest
node --env-file=.env.local scripts/community-backup.mjs export data/community.json.backup2 1
```

To recover, create an empty Supabase project, run community.sql and point .env.local at that project. Use the following command with your chosen snapshot. Existing data cannot be overwritten.

```sh
node --env-file=.env.local scripts/community-backup.mjs seed data/community.json.backup1
```

Verify the restored data before changing Vercel credentials. Keep the original POLL_CODES.
Restored votes use the PINs saved at the time of the snapshot.

## Scheduled Mac backup

1. After the first production save, run [supabase/backup-role.sql](supabase/backup-role.sql) in the SQL Editor. Save the returned password privately. Running this optional script again rotates the backup password.
2. Run `npm run backup:install` to create a blank configuration on the first run. Open it using the command below.

```sh
open -e "$HOME/Library/Application Support/VVH Christmas Backup/.env.supabase-backup.local"
```

3. Set `SUPABASE_BACKUP_URL` using the transaction pooler URI with the username changed from `postgres.PROJECT_REF` to `vvh_christmas_backup.PROJECT_REF` and the password replaced with the backup password. Never put the main database password or voting codes in this file.
4. Run `npm run backup:install` again. The schedule is installed only after a successful snapshot. Stop an older installed schedule with `npm run backup:stop` before reinstalling.

The login agent runs at 00:17, 06:17, 12:17 and 18:17 Mac local time. Keep the Mac logged in and online. Check the newest file in `~/Library/Application Support/VVH Christmas Backup/data/` and the parent directory's errors.log. Files are plain JSON with owner-only permissions. Protect the Mac and archive or remove old copies periodically. They do not expire automatically. Stopping the job preserves the saved files. To restore, copy a snapshot into the project's data folder under a fresh community.json.* filename and use the seed procedure above.
