# Errata on TikTok and Instagram

Every **vertical** video the pipeline publishes on YouTube (the Short cut from each film, and later the toon
Shorts) is also posted to **TikTok** and **Instagram Reels**, about an hour after it goes public on YouTube.
Full 16:9 films stay on YouTube only. Code: `src/yt_auto/social.py`. Settings: `crosspost:` in `config.yaml`.
The channel lives on **YouTube, TikTok and Instagram only**: Snapchat was dropped on 2026-12-09.

It posts through **[Zernio](https://zernio.com)**, one API for both apps:

- **TikTok:** TikTok only lets audited apps post publicly, and a personal tool won't pass the audit. Zernio is
  audited, so its posts are public.
- **Instagram:** the direct Instagram API needs a Meta developer account, which needs a Facebook account.
  Zernio uses Instagram's own login instead.
- **Cost:** your first 2 connected Zernio accounts are free (TikTok + Instagram). There is no card and no post cap.
  Each further account is $6/month.

Nothing posts, and nothing is queued, until the `ZERNIO_API_KEY` secret exists.

**Status (set up 2026-12-09):**

| | Account | State |
|---|---|---|
| Instagram | **@erratastories** | Creator account, category Digital creator; toon picture and bio set. The YouTube link is still to add: Instagram only edits links in its phone app |
| TikTok | **@errata55** | Toon picture and bio set. TikTok's website refused every username change (erratastories included, although no account has it); try Edit profile → Username in the app |
| Zernio | profile "Default" | TikTok and Instagram both Connected (free tier, 2 accounts). `ZERNIO_API_KEY` secret saved; `yt-auto crosspost --accounts` lists both |

---

## 1. Profile kit (use the same everywhere)

| | |
|---|---|
| Handle | **erratastories** on Instagram; TikTok is still **errata55** (see Status above) |
| Name | **Errata** |
| Picture | `assets/branding/avatar.png` (800×800), the toon avatar (redrawn 2026-12-09): our host character's white face inside the red ring, on a warm sunset street. Send it to your phone with LocalSend. Use the same picture in YouTube Studio (Customization → Branding), which has no API for it |
| Link | `https://youtube.com/@ErrataStories` |
| Bio, Instagram (150 max) | `Real people. Real tricks. One twist. True cartoon stories about the flaw hiding in every system.` |
| Bio, TikTok (80 max) | `Real people. Real tricks. One twist. More on YouTube: @ErrataStories` |
| Category (Instagram) | Digital creator |

Sign up with an email you control. Keep each password in your password manager, and turn on two-factor login in
each app's security settings.

## 2. Create the accounts (on your phone, ~5 minutes each)

**Instagram**
1. Install Instagram. Sign up with your email, then choose the username `erratastories` and the name `Errata`.
2. Add the picture, bio and link (Edit profile).
3. Switch to a professional account: Settings → *Account type and tools* → *Switch to professional account* →
   **Creator** → category Digital creator. Zernio needs a Creator or Business account. Personal accounts can't be posted to.

**TikTok**
1. Install TikTok. Sign up with your email, then set the username `erratastories` and the name `Errata`.
2. Add the picture and the 80-character bio.
3. Optional: Settings → *Account* → *Switch to Business Account*. It adds analytics, and in most regions a website
   link without the 1,000-follower minimum. Business accounts can't use TikTok's music library, but our videos
   carry their own code-made sound, so nothing is lost.

## 3. Connect them to the pipeline (on the laptop)

1. Sign up at <https://zernio.com>. It's free and needs no card.
2. Create a profile called **Errata**. Then connect **TikTok** and **Instagram**: log in to each one and approve
   Zernio. For Instagram, pick *Instagram login*, the default, which needs no Facebook Page.
3. Create an API key in Zernio's dashboard (Settings → API keys). Save it as a GitHub secret yourself, so it never
   passes through chat. The command prompts for it, and you paste it there:
   ```bash
   gh secret set ZERNIO_API_KEY -R aliasgharab/yt-auto
   ```
4. Check that both accounts show up (this reads the key without echoing it):
   ```bash
   read -rs ZERNIO_API_KEY && export ZERNIO_API_KEY && uv run yt-auto crosspost --accounts
   ```
   You should see a `tiktok` line (`@errata55` until the username changes) and an `instagram` line
   (`@erratastories`).

Cross-posting runs in the cloud with the pipeline (restarted 2026-12-13): the `ZERNIO_API_KEY` secret is set, so
vertical videos cross-post to TikTok + Instagram as they go Live on YouTube.

## 4. How it runs

- **Build:** when a vertical render passes QA, it's uploaded to the GitHub release `crosspost`, because CI runners
  are wiped after each run. The row's **Crosspost** column in Notion gets its title, summary and hashtags.
- **Post:** the 30-minute publish run calls `yt-auto crosspost`. A Live row is posted `delay_hours` (0) after its
  YouTube time, so all three platforms go out within about 30 minutes of each other, and at most `max_age_days` (7) after it, so no backlog is ever dumped. At most `per_run` (2) videos
  go out per run.
- **Caption:** for toons, the writer's best search-first caption plus 4-6 topic hashtags (`#truestory #errata` added,
  generic tags like #fyp stripped; Instagram capped at 5). Older film-cut rows keep the title + summary +
  "Full story on YouTube" caption.
- **Labels:** posts are marked "made with AI" (`ai_label: true`), because the narrator voice and the scripts are
  AI-made. This matches the synthetic-media flag on the YouTube uploads.
- **Consent:** TikTok requires each post to be agreed to. Publishing is fully automatic (`publish.auto_approve`):
  a video that passed the story gate and QA and went live on YouTube counts as approved and is cross-posted.
- **Retries:** a failed platform is retried every `retry_hours` (3), up to `max_tries` (8), using Zernio's retry so
  nothing is posted twice. A post Zernio is still processing is checked again on the next run. Failures are
  log-only, with no phone pushes.
- **Tidy:** once a video is on every platform (or has given up), or its row is rejected, its file is deleted from
  the release.
- **Stats:** the 6-hourly stats sweep pulls each post's views, likes, comments and shares from Zernio into the
  Crosspost column (`v`, `l`, `c`, `s`, plus a `v72` snapshot taken 72-96 h after posting). Posts are matched on
  Zernio's `latePostId` (our post id; the list's `_id` is the analytics record), else the post URL. The learning loop scores TikTok and Instagram on `v72`, next to
  YouTube (`learning.platform_weights`: YouTube 0.6, TikTok 0.2, Instagram 0.2).
- **Weekly report:** one line per platform, e.g. `TikTok: 7 posts, 8,900 views, 610 likes, 300 followers (+55)`.
- **Dry run:** `uv run yt-auto crosspost --dry-run` lists what's due and prints the captions, without posting.

The **Crosspost** column holds JSON like
`{"asset": "...mp4", "p": {"tiktok": {"status": "published", "url": "...", "tries": 0}}}`.
To re-post a platform, delete its entry from `p` and the `gone` flag. It goes out again on the next run, as
long as the video is under `max_age_days` old and its file is still in the release or on the laptop.
