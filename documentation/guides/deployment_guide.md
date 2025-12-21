### Deploying Games to S3 and CloudFront

This guide explains how to deploy your Phaser game to Amazon S3 and automatically invalidate CloudFront cache using a single streamlined script.

### Prerequisites - REQUIRED FIRST-TIME SETUP

**⚠️ IMPORTANT: You must complete AWS CLI SSO setup before deploying.**

Before you can deploy, you need to configure AWS CLI SSO authentication. This is a **one-time setup** that must be completed first.

**Complete the initial SSO setup:**
1. Follow the guide: `documentation/sso/LLG_AWS_CLI_SSO_Setup_Guide.txt`
2. Run `aws configure sso` and follow the prompts
3. Complete the browser authentication
4. Verify setup with: `aws sso login --profile llg-dev`

**After initial setup, authentication is automatic:**
- The deployment scripts automatically check and refresh your SSO session
- If your session is valid, it uses the existing session
- If your session has expired, the script will automatically prompt you to login
- You don't need to manually run `aws sso login` before deploying

### Quick Start

**One command deploys everything:**

```bash
node scripts/deploy/deploy.js
```

The script automatically handles SSO authentication - if your session has expired, it will prompt you to login automatically.

This single command automatically:
- ✅ Syncs your project files to S3 (`llg-games/games/scratch-cards/`)
- ✅ Invalidates CloudFront cache for updated paths
- ✅ Shows preview of changes and asks for confirmation (unless `--yes` is used)

### Deployment Process

The `deploy.js` script automates the entire deployment process in two steps:

1. **S3 Sync Step**: Uploads/syncs your files to S3
   - Detects new, changed, deleted, and renamed files
   - Only uploads files that have actually changed (uses hash comparison)
   - Maintains directory structure
   - Shows preview of all changes before proceeding

2. **CloudFront Invalidation Step**: Invalidates CDN cache for updated paths
   - Automatically invalidates only the paths you deployed
   - Uses domain: `d2dtpxz4sf6hir.cloudfront.net`
   - Automatically watches invalidation status until completion (polls every 10 seconds)
   - Shows progress updates and completion alerts
   - Ensures users get fresh content immediately

### AWS Access & Hosting Layout

**AWS Access:**
- Access to AWS resources is managed through **AWS IAM Identity Center (SSO)**
- **AWS Access Portal:** [https://d-9067f7e1e7.awsapps.com/start/](https://d-9067f7e1e7.awsapps.com/start/)
- **Authentication Method:** AWS CLI SSO (configured via `aws configure sso`)
- See `documentation/sso/LLG_AWS_CLI_SSO_Setup_Guide.txt` for initial setup
- After setup, authenticate with: `aws sso login --profile llg-dev`

**Hosting Configuration:**
- **Bucket:** `llg-games`
- **Region:** `us-east-1`
- **S3 Prefix:** `games/scratch-cards/` (files upload to `llg-games/games/scratch-cards/`)
- **CloudFront Domain:** `d2dtpxz4sf6hir.cloudfront.net`
- **AWS Console (Direct Link):** [https://582916680784-rxpz77fc.us-east-1.console.aws.amazon.com/s3/buckets/llg-games?region=us-east-1&tab=objects](https://582916680784-rxpz77fc.us-east-1.console.aws.amazon.com/s3/buckets/llg-games?region=us-east-1&tab=objects)

### Deployment Options

#### Deploy Entire Project (Default)

When you run the script with no paths specified, it syncs all default files/folders:

```bash
node scripts/deploy/deploy.js
```

**Default paths synced:**
- ✅ `assets/` (entire folder)
- ✅ `css/` (entire folder)
- ✅ `phaserjs_editor_scripts_base/` (entire folder)
- ✅ `src/` (entire folder)
- ✅ `Themes/` (entire folder)
- ✅ `index.html`
- ✅ `favicon.ico`

This also invalidates `/games/scratch-cards/*` in CloudFront to clear the entire prefix cache.

#### Deploy Specific Paths

You can deploy only specific folders or files:

```bash
# Deploy only the Themes folder
node scripts/deploy/deploy.js /Themes

# Deploy multiple specific paths
node scripts/deploy/deploy.js /Themes /css /index.html

# Deploy a single file
node scripts/deploy/deploy.js /index.html
```

**Path format:**
- Use `/` prefix for clarity (e.g., `/Themes`, `/index.html`)
- Paths without `/` are also accepted (e.g., `Themes`, `index.html`)
- Folders are synced recursively (all files inside)
- Files are synced individually

**What gets excluded automatically:**
- ❌ `cors-proxy.js` (local dev only)
- ❌ `documentation/` (internal docs)
- ❌ `testResults/` (test artifacts)
- ❌ Developer/IDE artifacts (`.vscode/`, `.idea/`, etc.)
- ❌ Local-only files (README.md, test data, notes)

### Optional Flags

#### Boolean Flags (no value needed)

- **`--dry-run`**: Preview changes without actually deploying
  - Shows what would be uploaded/updated/deleted
  - Does not make any changes
  - Useful for testing before actual deployment

- **`--yes`**: Skip preview and confirmation prompts
  - Automatically proceeds with deployment
  - Useful for CI/CD pipelines or when you're confident in the changes
  - Skips confirmation for both S3 sync and CloudFront invalidation

- **`--force`**: Force upload all files, ignoring hash checks
  - Uploads all files even if they haven't changed
  - Useful for troubleshooting or when hash detection isn't working correctly

- **`--skip-watch`**: Disable automatic watching of invalidation status
  - By default, the script automatically monitors invalidation until completion
  - Use this flag to exit immediately after creating the invalidation
  - Useful for CI/CD pipelines or when you don't want to wait

#### Value Flags (require a value)

- **`--bucket <name>`**: Override S3 bucket name (default: `llg-games`)
  ```bash
  node scripts/deploy/deploy.js /Themes --bucket my-custom-bucket
  ```

- **`--prefix <prefix>`**: Override S3 prefix/path (default: `games/scratch-cards/`)
  ```bash
  node scripts/deploy/deploy.js /Themes --prefix games/my-game/
  ```

- **`--region <region>`**: Override AWS region (default: `us-east-1`)
  ```bash
  node scripts/deploy/deploy.js /Themes --region us-west-2
  ```

- **`--python-path <path>`**: Use a specific Python executable (default: `python`)
  ```bash
  node scripts/deploy/deploy.js /Themes --python-path "C:\Python312\python.exe"
  ```
  Alternatively, set the `PYTHON` environment variable.

- **`--interval <seconds>`**: Set polling interval for watching invalidation status (default: `10`)
  ```bash
  node scripts/deploy/deploy.js /index.html --interval 60
  ```
  Controls how often the script checks invalidation status when watching (in seconds).

- **`--preview-paths`**: Show detailed preview for each path before summary
  - Provides more granular preview information for each path being synced
  - Forwarded to the sync script

- **`--invalidate-all`**: Invalidate everything in the S3 prefix folder
  - Instead of invalidating only the paths you specified, invalidates the entire prefix (e.g., `/games/scratch-cards/*`)
  - Useful when you want to ensure all cached content is cleared regardless of what was synced

### Invalidation Behavior

The script intelligently maps your sync paths to CloudFront invalidations:

| Paths you specify | What gets invalidated |
|-------------------|----------------------|
| *(none - default deployment)* | `/games/scratch-cards/*` (entire prefix cache) |
| `/index.html` (only) | `/games/scratch-cards/` and `/games/scratch-cards/index.html` |
| `/index.html` + other paths | All specified paths + `/games/scratch-cards/` and `/games/scratch-cards/index.html` |
| Any other paths | Same paths you specified (normalized with prefix) |

**Special handling for `index.html`:**
- If you deploy `index.html` (alone or with other paths), the script always invalidates both `/games/scratch-cards/` (prefix root) and `/games/scratch-cards/index.html`
- This ensures the root page and the index file both get fresh content

### Usage Examples

1. **Preview deployment without making changes:**
   ```bash
   node scripts/deploy/deploy.js /Themes --dry-run
   ```

2. **Deploy only Themes folder (with confirmation):**
   ```bash
   node scripts/deploy/deploy.js /Themes
   ```

3. **Deploy Themes folder without confirmation:**
   ```bash
   node scripts/deploy/deploy.js /Themes --yes
   ```

4. **Deploy index.html (invalidates both / and /index.html):**
   ```bash
   node scripts/deploy/deploy.js /index.html --yes
   ```

5. **Deploy multiple paths:**
   ```bash
   node scripts/deploy/deploy.js /Themes /css /index.html --yes
   ```

6. **Full deployment (all default paths, invalidates /games/scratch-cards/*):**
   ```bash
   node scripts/deploy/deploy.js --yes
   ```

7. **Force update all files (ignore hash checks):**
   ```bash
   node scripts/deploy/deploy.js /Themes --force --yes
   ```

8. **Deploy without watching invalidation (exit immediately after creation):**
   ```bash
   node scripts/deploy/deploy.js /index.html --skip-watch
   ```

9. **Deploy with custom invalidation watch interval (check every 60 seconds):**
   ```bash
   node scripts/deploy/deploy.js /index.html --interval 60
   ```

### Prerequisites

- **Node.js 16+** (to run the deploy script)
- **Python 3.8+** with AWS SDK (boto3) installed
- **AWS CLI v2** installed (verify with: `aws --version`)
- **AWS CLI SSO configured** (one-time setup required):
  - Complete the setup in `documentation/sso/LLG_AWS_CLI_SSO_Setup_Guide.txt`
  - This creates a profile named `llg-dev` with access to:
    - S3 bucket: `llg-games`
    - CloudFront distribution for `d2dtpxz4sf6hir.cloudfront.net`
  - **Note:** You don't need to manually login - the deployment scripts handle SSO authentication automatically

### Testing After Deployment

After deployment, test your game using the CloudFront URL:

```
https://d2dtpxz4sf6hir.cloudfront.net/games/scratch-cards/
```

You can also test different game configurations/themes via URL parameters:

```
https://d2dtpxz4sf6hir.cloudfront.net/games/scratch-cards/?config=piggy
https://d2dtpxz4sf6hir.cloudfront.net/games/scratch-cards/?config=zodiac-leo
```

**Note:** CloudFront invalidations typically take 5-15 minutes to complete, though often complete faster. The deploy script automatically watches the invalidation status and notifies you when it completes. Use `--no-watch` to disable this behavior.

### Troubleshooting

**Confirmation prompts:**
- The script shows a preview and asks for confirmation before deploying
- Use `--yes` flag to skip confirmation prompts
- Each path gets its own preview, but you confirm once for all paths

**Files not uploading:**
- Check that paths are spelled correctly (case-sensitive)
- Use `--dry-run` first to see exactly what will be synced
- The deployment scripts automatically handle SSO authentication - if authentication fails, follow the prompts
- Verify AWS CLI SSO is configured (see `documentation/sso/LLG_AWS_CLI_SSO_Setup_Guide.txt`)

**CloudFront still showing old content:**
- Invalidations take 5-15 minutes to propagate (the script watches and notifies you when complete)
- The script automatically monitors invalidation status unless `--skip-watch` is used
- You can check the invalidation status manually using: `python scripts/aws/cloudfront/check_invalidation.py`
- Check the invalidation status in AWS Console using the invalidation ID shown in the output

**Permission errors:**
- Ensure you've completed the AWS CLI SSO setup (see `documentation/sso/LLG_AWS_CLI_SSO_Setup_Guide.txt`)
- The deployment scripts automatically handle SSO login - if authentication fails, the script will prompt you
- If you want to manually verify your SSO session: `aws sts get-caller-identity --profile llg-dev`
- Check IAM permissions in AWS Console (via AWS IAM Identity Center portal)

### Notes

- The script intelligently detects file changes using hash comparison - only changed files are uploaded
- Directory structure is preserved automatically
- File renames are detected automatically (by content hash and filename similarity)
- Files deleted locally are automatically deleted from S3
- Local-only files (like `cors-proxy.js`) are automatically excluded
- The game's API calls in production use the live endpoint configured in `src/scenes/Level.js` (not the local CORS proxy)


