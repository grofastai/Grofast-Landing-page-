# Cloud follower updates: one-time setup

When this is done, GitHub checks every follower count at **10:00 and 18:00
every day, even when the office PC is off**, and the site updates by itself.

You need three keys:

| Key | What it is | Time |
|---|---|---|
| `YT_API_KEY` | Google key for YouTube subscriber counts | 5 min |
| `IG_USER_ID` | The ID number of the grofast_digital Instagram account | 20–30 min, together with the next one |
| `IG_ACCESS_TOKEN` | Facebook key that lets grofast_digital look up other accounts' follower counts | |

Then you put them in GitHub (Part C).

---

## Part A — YouTube key (`YT_API_KEY`)

1. Open https://console.cloud.google.com and sign in with your Google account.
2. At the top, click the project picker → **New project** → name it
   `Grofast followers` → **Create**. Make sure it is selected.
3. Left menu → **APIs & Services** → **Library**. Search
   **YouTube Data API v3** → open it → **Enable**.
4. Left menu → **APIs & Services** → **Credentials** → **+ Create credentials**
   → **API key**. Copy the key that appears. **This is `YT_API_KEY`.**
5. Recommended: click **Edit API key** → under *API restrictions* choose
   **Restrict key** → tick **YouTube Data API v3** → **Save**.

It is free. The site uses about 20 of the 10,000 free requests a day.

---

## Part B — Instagram keys (`IG_USER_ID` and `IG_ACCESS_TOKEN`)

Instagram only lets a **Business or Creator** account look up follower counts,
so grofast_digital has to be one and has to be linked to your Facebook Page.

### B1. Make grofast_digital a Business account linked to the Facebook Page

1. In the Instagram app, logged in as **grofast_digital**: profile → ☰ menu →
   **Settings and privacy** → **Account type and tools** →
   **Switch to professional account** → **Business**. (Skip if it already is.)
2. Profile → **Edit profile** → **Page** → connect the **Grofast Digital**
   Facebook Page.

### B2. Create a Facebook app

1. Open https://developers.facebook.com and log in with the Facebook account
   that manages the Grofast Digital Page. If asked, register as a developer.
2. **My Apps** → **Create App**.
   - Use case: **Other** → Next.
   - App type: **Business** → Next.
   - App name: `Grofast Followers` → **Create app**.
3. In the app dashboard, find **Instagram** → **Set up** → choose
   **API setup with Facebook login**.

The app can stay in **Development** mode. It does not need App Review, because
only you use it.

### B3. Create a permanent token (`IG_ACCESS_TOKEN`)

A normal token stops working after 60 days. A *system user* token never
expires, so the updates keep working without you.

1. Open https://business.facebook.com/settings (Meta Business Suite settings
   for the business that owns the Grofast Digital Page).
2. **Users** → **System users** → **Add** → name `follower-bot`, role
   **Admin** → **Create system user**.
3. With `follower-bot` selected → **Assign assets**:
   - **Apps** → `Grofast Followers` → **Full control**.
   - **Pages** → `Grofast Digital` → **Full control**.
   - **Instagram accounts** → `grofast_digital` → **Full control**.
   → **Save changes**.
4. Still on `follower-bot` → **Generate new token**:
   - App: `Grofast Followers`.
   - Token expiration: **Never**.
   - Permissions: tick **instagram_basic**, **pages_show_list**,
     **pages_read_engagement**, **business_management**.
   - **Generate token** → copy it. **This is `IG_ACCESS_TOKEN`.**
   Facebook shows it only once — paste it somewhere safe right away.

### B4. Find the Instagram account ID (`IG_USER_ID`)

1. Open https://developers.facebook.com/tools/explorer
2. Paste the token from B3 into **Access Token** at the top right.
3. In the query box, replace the text with:

   ```
   me/accounts?fields=name,instagram_business_account
   ```

   and click **Submit**.
4. In the answer, under **Grofast Digital**, copy the number in
   `"instagram_business_account": { "id": "1784…" }`.
   **This is `IG_USER_ID`.** It is a long number starting with 178.

To check it works, run this query with the same token (replace the number):

```
1784xxxxxxxxxxx?fields=business_discovery.username(manohar_electricals_shop){followers_count}
```

It should answer with Manohar's follower count.

---

## Part C — Put the keys in GitHub

1. Open
   https://github.com/grofastai/Grofast-Landing-page-/settings/secrets/actions
2. **New repository secret**, three times:

   | Name | Secret |
   |---|---|
   | `YT_API_KEY` | the key from Part A |
   | `IG_USER_ID` | the number from B4 |
   | `IG_ACCESS_TOKEN` | the token from B3 |

   The name must be exactly as written, in capitals.
3. Test it: open
   https://github.com/grofastai/Grofast-Landing-page-/actions/workflows/followers.yml
   → **Run workflow** → **Run workflow**. After about a minute the run should
   turn green ✓. Click it to see which counts changed.

From then on it runs by itself at 10:00 and 18:00 every day.

## Part D — The same keys on the office PC (optional, recommended)

The PC still runs an hour after the cloud (11:00 and 19:00) to cover any
client whose Instagram is a personal account, which the API cannot read. Give
it the keys too, so both read the counts the same way:

1. In the project folder, copy `.env.example` to a new file named `.env`.
2. Fill in the three values after the `=` signs and save.

`.env` is never uploaded to GitHub.

## If something stops working

- **GitHub emails you that "Follower counts" failed:** open the run and read the
  lines starting with `!`.
  - `Instagram token expired or invalid` → redo B3 and update the
    `IG_ACCESS_TOKEN` secret.
  - `YouTube API: API key not valid` → redo Part A and update `YT_API_KEY`.
- **`... is not a Business or Creator account`:** that client's Instagram is
  a personal account. The office PC's run still updates it whenever the PC is
  on. Or ask the client to switch to a professional account, which is free.
