# Setting up photo storage (Backblaze B2)

Photos you add in Docker are saved in Backblaze B2. The first 10 GB are free, which is roughly 40,000 photos at the size the app saves them.
You set this up once. It takes about 10 minutes.

> **Keep your keys secret.** Type them only into Backblaze and Vercel. Never send them in a chat, email or message.
> Backblaze's screens change from time to time, so some button names may differ slightly from the ones below.

## 1. Create a Backblaze account

1. Go to **backblaze.com** and sign up for **B2 Cloud Storage**. B2 is not the same as "Computer Backup".
2. When it asks for a **region**, choose **EU Central** (Europe). It is closer to Ethiopia than the US regions.
   You can't change the region later.

## 2. Create a private bucket

A bucket is the folder that will hold all the photos.

1. Open **B2 Cloud Storage → Buckets → Create a Bucket**.
2. Fill it in:
   - **Bucket name:** something unique, e.g. `docker-photos-` followed by a few random letters.
   - **Files in bucket are:** **Private**. This matters, because payment slips must not be public.
   - **Default encryption:** Enable.
   - **Object lock:** Disable.
3. Click **Create a Bucket**.
4. On the new bucket, write down the **Endpoint**. It looks like `s3.eu-central-003.backblazeb2.com`.

## 3. Make deleted photos really disappear

By default Backblaze keeps old copies of deleted files, and those still count towards your 10 GB.

1. On the bucket, open **Lifecycle Settings**.
2. Choose **Keep only the last version of the file**, then **Update Bucket**.

## 4. Create a key just for the app

1. Open **Application Keys → Add a New Application Key**.
2. Fill it in:
   - **Name of key:** `docker-app`
   - **Allow access to bucket(s):** choose **only your photo bucket**, not "All".
   - **Type of access:** **Read and Write**.
   - Leave the other options empty.
3. Click **Create New Key**.
4. Backblaze shows the **keyID** and the **applicationKey** **only once**. Keep that page open for the next step.

## 5. Add the settings in Vercel

1. In **Vercel**, open your project, then go to **Settings → Environment Variables**.
2. Add these five, ticking **Production** and **Preview** for each:

| Name | Value |
|---|---|
| `STORAGE_S3_ENDPOINT` | `https://` followed by the Endpoint from step 2, e.g. `https://s3.eu-central-003.backblazeb2.com` |
| `STORAGE_S3_REGION` | the middle part of the Endpoint, e.g. `eu-central-003` |
| `STORAGE_S3_BUCKET` | your bucket's name |
| `STORAGE_S3_KEY_ID` | the **keyID** from step 4 |
| `STORAGE_S3_SECRET` | the **applicationKey** from step 4 |

3. Save, then go to **Deployments**. Open the latest one and use **⋯ → Redeploy** so the app picks up the new settings.

## 6. Check it works

1. Open Docker, then any customer, and scroll to **Photos**.
2. Tap **+ Add photos** and choose a picture.
3. It should appear within a few seconds. Tap it to see it full size.

If you see "Couldn't save the photo to storage", one of the five settings is wrong. Usually it's a missing `https://` or a key without access to the bucket.
If you see "Photo storage isn't connected yet", the settings are missing or the app hasn't been redeployed.

## Where photos can be added

| Page | What to add |
|---|---|
| A customer request | Photos the customer sent of what they want |
| Products (Requested and Potential) | A picture of the product |
| A supplier search | Photos suppliers sent of the item or price list |
| A customer order | Payment slips, receipts and delivery photos |
| A supplier order | Goods as they arrived, damage, supplier payment slips and cost receipts |
| A customer | Shop front, sign or business card |
| A supplier | Shop, business card or catalogue |

## Good to know

- The app shrinks each photo on the phone before uploading, to about 200–400 KB, with a small preview as well.
- Photos are private. Only people signed in to Docker can open them, through links that expire after 10 minutes.
- The **full backup** in Settings lists which photos exist, but it doesn't contain the pictures themselves.
  They stay in Backblaze, and you can download them from the bucket.
- **Start fresh** in Settings also deletes every photo in the bucket.
- To move to other storage later (Cloudflare R2, or MinIO on your own server), only these five settings need to change.
