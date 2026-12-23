# Personal English Lexicon

A local-first English dictionary PWA built with React, TypeScript, Vite, PouchDB (IndexedDB), MiniSearch, and Zod. No server, account, API key, or sync configuration is required for local use.

## Interface languages

Use the language selector in the header to switch between English and فارسی. The app remembers the choice on this device. On a first visit it uses the browser language, with English as the fallback. Farsi uses right-to-left layout and a bundled Vazirmatn font; English vocabulary, audio URLs, and JSON remain left-to-right.

Translations use i18next and react-i18next. Each page has a separate namespace and a matching JSON file in `src/i18n/locales/en/` and `src/i18n/locales/fa/`: `library`, `entry-detail`, `editor`, `assistant`, `reports`, `settings`, and `trash`. Shared navigation and controls live in `common.json`; model and gateway error translations live in `errors.json`. All translations and fonts are bundled for offline use.

In a page, use `const {t} = useTranslation('library')` and render `t('yourLexiconStartsHere')`. Use `t('addEntry', {ns: 'common'})` for shared text. Add matching keys to both language files, use interpolation such as `{{count}}` for dynamic messages, and `_one` / `_other` suffixes for plurals. Register new namespaces in `src/i18n/index.ts`. Keep stored content, enum values, prompts, and API payloads independent of the interface language; translate option labels while keeping explicit stable `value` attributes. Use `formatDate` for displayed dates and `dir="auto"` for mixed-language user content. Translation tests check namespace/key parity and interpolation placeholders.

## Run and verify

Use Node.js 22.22.2+ in the 22 LTS line, 24.15+ in the 24 LTS line, or Node 26+, and npm. On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm`.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. An empty local library starts with 65 sample entries and 37 linked examples extracted from `data.txt`. Start with a sample, **Add entry**, or **Add example**. Save meanings, forms, and examples, then reload to check persistence.

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run check:build
npm run preview
```

The production preview enables service-worker installation; the development server does not. After a successful production load, wait for the offline-ready message, then reopen offline. Test adding/editing and searching while offline. Install with the browser's **Install app** / **Add to Home Screen** option. Browser storage is tied to the exact origin and browser profile; clearing site data removes the local library. Use backups and optional sync. Private browsing may have ephemeral storage. Moving between localhost ports or deployment domains creates a separate library.

## GitHub Pages

1. Push this repository to a GitHub repository on branch `main`.
2. In **Settings → Pages → Build and deployment**, choose **GitHub Actions**.
3. Run **Deploy Lexicon to GitHub Pages**, or push to `main`.
4. Open the deployment URL; test `#/library`, `#/settings`, and refreshing an entry URL.

The workflow tests, lints, builds, and publishes `dist`. Vite's relative `base: './'`, relative manifest scope/start URL, and hash routing support both `https://OWNER.github.io/REPO/` project pages and `https://OWNER.github.io/` user pages, including a custom domain. `.nojekyll` is included. No deployment secrets are required. GitHub Pages hosts only static application files; it hosts neither CouchDB nor Mistral. Runtime credentials never belong in a Vite environment variable or repository file. The local `.codex` and `.env*` paths are ignored because they may contain machine credentials.

## Local records and search

- Initial sample content lives in `src/models/library/data/initial-sample-data.json`. It includes English collocations, Persian meanings, usage/correction notes, regional variants, the saved forms of **lead**, and four senses of **run**. Samples are tagged `sample` and marked unverified so you can review or remove them like other records. Missing translations and pronunciation recordings are left empty.
- The application initializes samples only in an empty database. A device-only `_local/initial-sample-data` marker prevents repeated seeding, including after deletion; existing libraries and trash are left intact. Interrupted initialization resumes without overwriting existing records. Fixed IDs and timestamps avoid duplicate starter records when two devices synchronize.
- After changing the lesson, run `npm run samples:extract` to regenerate the bundled dataset, then run the tests and build. Regeneration affects future initialization; it does not overwrite existing libraries. Tests that need an empty library can use `createAppServices({seedSamples: false})`.

- Schema version 1 user records use stable `entry:UUID` and `example:UUID` IDs; bundled samples use a deterministic `sample-v1` identifier. Senses and forms have stable IDs within an entry. Related entries use explicit `entryId` relationships; examples link to any number of entries and optional `senseId`s. This is a document database, with no SQL tables or foreign keys.
- Entry kinds: word, collocation, phrase, idiom, grammar. Meanings, parts of speech, Persian meanings, usage, forms, tags, notes, IPA and HTTP(S) audio URLs are editable. English UI is LTR; dictionary translations use automatic text direction.
- Entries may be incomplete with zero senses. Every saved sense must have an English definition or Persian meaning. This supports a quick capture flow and reports for incomplete entries.
- Deleting moves a record to recoverable trash, preserving IDs and links. Examples remain independent when an entry is trashed. Removing a sense with linked examples is blocked: edit/reassign those example links first. Restore linked records separately as needed. There is intentionally no automatic permanent purge.
- The local index is rebuilt from current records after database changes, including changes from other tabs/sync. Search uses Unicode whole-word, case-insensitive tokens, with no stemming or hidden fuzzy expansion. Exact entry/form matches rank first, their linked examples second, other sentences containing the query or saved forms third, then related/matching material. An example appears once per search even if it has several links. Persian, translations, notes, tags, forms and grammar are indexed.

## Optional home CouchDB sync

Install CouchDB 3 on your own home computer using the [official installation guide](https://docs.couchdb.org/en/stable/install/index.html), or use the optional local Docker example in `ops/`. Keep admin credentials out of this application.

1. Complete CouchDB single-node setup locally through Fauxton (`http://127.0.0.1:5984/_utils/`). Choose a strong unique **admin** password for server administration only.
2. Create a database named `lexicon`. In Fauxton, create a dedicated regular user (for example `lexicon-device`) in `_users` with `name`, `type: "user"`, `roles: []` and a strong unique `password`. CouchDB hashes it when saved. Do not copy the password into this repository.
3. Set the database security members explicitly, so anonymous users cannot read or write:

```json
{"admins":{"names":[],"roles":[]},"members":{"names":["lexicon-device"],"roles":[]}}
```

4. Keep CouchDB bound to localhost behind your local HTTPS reverse proxy. Restrict the reverse proxy's firewall ingress to your trusted home LAN only. Do not forward ports on your router or expose CouchDB publicly. Alternatively bind CouchDB only to the chosen LAN interface with firewall access limited to trusted devices; deployed HTTPS clients still need trusted HTTPS, not plain HTTP.
5. Configure trusted HTTPS on a local home hostname using a reverse proxy (an example Caddyfile is in `ops/`). Arrange local DNS/hosts resolution and trust its local CA certificate on **every** client device. An untrusted/self-signed certificate that the browser rejects cannot be fixed by this app.
6. Configure CouchDB CORS for the **exact** deployed origin, without a path. See the [official CORS documentation](https://docs.couchdb.org/en/stable/config/http.html#cross-origin-resource-sharing). Example for one project deployment (replace OWNER):

```ini
[chttpd]
enable_cors = true

[cors]
origins = https://OWNER.github.io
credentials = true
methods = GET, PUT, POST, HEAD, DELETE, OPTIONS
headers = accept, authorization, content-type, origin, referer
```

Use your precise localhost origin during local testing instead (for example `http://127.0.0.1:5173`). Never use `origins = *` with credentials. Restart CouchDB when required by its configuration. CORS is not authentication; the database member restriction is essential.

7. In **Sync & settings**, enter the full database URL (for example `https://lexicon.home.arpa/lexicon`), dedicated username and password. **Test connection**, **Save connection**, then **Sync now**. Configure each device separately. Saving stores connection credentials in that device's browser localStorage, separate from database documents and backup files. **Remove connection** clears them. Automatic retry is optional and defaults off; it runs at startup, on return to foreground/online, and every minute while foregrounded. There is no background sync guarantee when the app is closed.

**HTTPS/private-network constraint:** GitHub Pages is HTTPS. Mixed content blocks plain-HTTP CouchDB; the app detects and rejects that combination. Browsers may additionally restrict public-origin access to LAN/private-network addresses even with CORS. Trusted HTTPS, exact-origin CORS, local DNS/certificate trust and browser network permissions must all be configured on your devices. The app cannot bypass these restrictions. An unreachable/off computer, wrong credentials, denied database permissions, CORS or certificate errors produce an honest failure while all local functions continue working. The last successful sync time describes only the last reachable state; it says nothing about changes made later on an offline computer.

Sync is a one-shot two-way PouchDB replication. Only library documents and revision-deletion tombstones replicate; `_local` documents do not. Local changes are indicated without inventing a pending-record count. Concurrent edits preserve CouchDB conflict revisions. Settings shows the full versions, with choices to select one or explicitly edit a merged JSON record. Stale decisions are rejected, references are revalidated, and device-only recovery snapshots are written before discarding conflict revisions. Sync again to propagate a resolution. The app never silently merges divergent versions. Records that fail schema validation remain in the database, are excluded from the UI index, and block export so a partial backup is not mistaken for complete data.

## Mistral AI (optional, online)

In **Sync & settings**, enter the owner's API key, choose a model (default `mistral-small-latest`), and test/save the key preference. Default use is memory for this app session; **Remember key on this device** explicitly persists it in browser localStorage. **Remove key** clears both. Browser keys are accessible to the browser/device and have **no server-side secret protection**. Use only a trusted personal device. Keys are never database documents, build variables, backups, logs or sync payloads.

The assistant calls [Mistral chat completions](https://docs.mistral.ai/api/endpoint/chat) directly from the browser. Account access, billing, rate limits, model availability and provider CORS policy apply. If the provider blocks browser access, the app cannot bypass it; local dictionary functions continue. Key testing uses the models endpoint and does not send library data. For HTTP 401 replace the key; for 429 check limits/account; for network/CORS errors check browser network access and Mistral policy.

Normal chat accepts English or Persian. You may select one entry as context; changing context clears the chat. The full library is never sent. **Prepare to save** requests structured JSON, validates it, and shows a preview. Expand **Edit structured fields** to change meanings/forms/examples/grammar fields in JSON, validate again, select items, then explicitly **Confirm & save**. No suggestions save before confirmation. Likely duplicates are flagged and, if selected, saved as a separate entry without overwriting existing data. The app generates all IDs and sense relationships, and marks accepted items AI-generated and unverified. Review them in Reports. Failed/malformed output remains unsaved and can be edited. Chat history is session-only.

## Pronunciation, backups, and updates

- Speech synthesis offers British and American English voices where installed. Local voices can work offline; provider/network voices and saved remote audio URLs are clearly labeled online-only. Saved audio is never claimed to be cached. Install an English system voice if none is available.
- Reports includes type totals, additions by month, tag/part-of-speech totals, standalone examples, and incomplete/unverified entries. All counts exclude trash.
- **Reports & backup → Download backup** exports the validated library graph including trash. Keep copies outside browser storage. **Choose backup → review → Confirm restore** imports only after validation. If IDs collide, all imported records are copied with remapped record IDs/links, preserving existing records. It is an additive restore, not destructive replacement; review duplicate copies afterward if needed.
- PouchDB multi-document writes are not atomic. Imports and accepted AI suggestions validate the entire graph first and write entries before examples; storage failure may leave partial progress. The error asks you to inspect the library before retrying. Back up before large restores. No code pretends that the database offers SQL transactions or foreign keys.
- A software update caches only the app shell and static assets. It does not cache credentials, chat, or API responses, and does not synchronize dictionary records. An update banner requests a deliberate reload. Finish editing before applying it. **Check for app update** checks software separately from **Sync now**.

## Verification scope

Automated tests use fake IndexedDB/PouchDB and DOM simulation, not real services. They cover schema constraints, CRUD and protected links, database reopen persistence, search ordering/whole-word coverage, export/import graph remapping and secret exclusion, AI output validation and ID ownership, API failure handling/context boundaries, mixed-content refusal, and concurrent edit detection/resolution across two databases. DOM tests exercise entry/example creation, tags, search, trash/undo, and AI's explicit save confirmation. `check:build` verifies production manifest/icons, relative assets, static precaching, and browser dependency resolution. Real-browser visual, installation and offline-relaunch checks are separate; see the completion report for which checks were actually run.

Design source: final Google Stitch project `3437346192976586981`, ten desktop/mobile screens. Its burgundy/warm-neutral tokens, navigation structure, single-column library cards, detail/editor, AI preview, reports and settings layouts are retained. The source interface was Persian/RTL; this implementation translates all UI to English/LTR as requested, removes prototype state-switch buttons and invented data/statuses, and starts empty. Static typography and book app icons are bundled locally.
