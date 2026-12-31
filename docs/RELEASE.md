# রিলিজ ও deploy গাইড

`main`-এ merge হলেই ভার্সন, রিলিজ নোট, GitHub Release আর npm publish নিজে হয়। কোন ভার্সন হবে তা ঠিক করে
commit-এর লেখা। এই ফাইলে প্রথমবারের সেটআপ, প্রতিদিনের কাজ, আর ভুল হলে কী করবেন।

ধাপগুলো ৩১ ডিসেম্বর ২০২৬-এ npm, pnpm ও semantic-release-এর অফিসিয়াল ডকের সঙ্গে মেলানো, আর রিপোর একটা আলাদা
কপি ও একটা পরীক্ষামূলক registry-তে মহড়া দেওয়া: `fix`, `feat!`, `docs`, pre-release, আর মাঝপথে থেমে যাওয়া
publish আবার চালানো। আসল npm-এ publish ও trusted publishing এখনো চলেনি; সেটা প্রথম আসল রিলিজেই বোঝা যাবে।

- [এক নজরে](#এক-নজরে)
- [ক. প্রতিদিনের কাজ](#ক-প্রতিদিনের-কাজ)
- [খ. প্রথম রিলিজ (একবারই)](#খ-প্রথম-রিলিজ-একবারই)
- [গ. পরীক্ষামূলক (pre-release) ভার্সন](#গ-পরীক্ষামূলক-pre-release-ভার্সন)
- [ঘ. ১.০-এ যাওয়া](#ঘ-১০-এ-যাওয়া)
- [ঙ. নতুন প্যাকেজ](#ঙ-নতুন-প্যাকেজ)
- [চ. ডক সাইট deploy](#চ-ডক-সাইট-deploy)
- [ছ. ভুল হলে কী করবেন](#ছ-ভুল-হলে-কী-করবেন)
- [জ. Checklist](#জ-checklist)

## এক নজরে

```
PR (সবুজ check) ─► main-এ merge ─► আবার সব পরীক্ষা ─► ভার্সন, tag, GitHub Release ─► npm
```

| জিনিস                      | কী করে                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `release.config.mjs`       | কোন commit-এ কোন ভার্সন, কোন ব্রাঞ্চ থেকে। **নিয়ম এখানেই**, নিচের টেবিল তার ব্যাখ্যা      |
| `release.yml`              | পুরো কাজটা চালায়। `RELEASE_ENABLED` চালু না থাকলে কিছুই করে না                          |
| `scripts/release.mjs`      | ১৪টা প্যাকেজে একই ভার্সন বসায়, npm-এ যা নেই শুধু তা-ই পাঠায়                              |
| `scripts/release.test.mjs` | উপরের নিয়মগুলোর পরীক্ষা; `pnpm verify`-এ চলে                                           |
| Trusted publishing         | npm সরাসরি এই workflow-কে চেনে, তাই কোনো npm token কোথাও নেই। provenance নিজে যোগ হয় |

`package.json`-এ ভার্সন সবসময় `0.0.0` থাকে; আসল ভার্সন git tag-এ (`v0.2.0`)। রিলিজ `main`-এ কোনো commit ফেরত
পাঠায় না। রিলিজের ইতিহাস: [GitHub Releases](https://github.com/almamun2b/lipikit/releases)।

## ক. প্রতিদিনের কাজ

1. ব্রাঞ্চে কাজ করুন, [Conventional Commits](https://www.conventionalcommits.org) মেনে commit দিন।
2. PR খুলুন, check সবুজ হলে merge করুন।
3. রিলিজ হওয়ার মতো কিছু থাকলে বাকিটা নিজে হয়। দেখতে চাইলে: **Actions → Release**, বা `npm view lipikit version`।

### কোন commit-এ কী হয়

| Commit                                                | `1.0`-এর আগে (এখন) | `1.0`-এর পরে |
| ----------------------------------------------------- | ------------------ | ------------ |
| `fix: …`, `perf: …`                                   | `0.1.0` → `0.1.1`  | patch        |
| `feat: …`                                             | `0.1.0` → `0.2.0`  | minor        |
| `feat!: …`, `fix!: …` বা নিচে `BREAKING CHANGE: …`    | `0.1.0` → `0.2.0`  | major        |
| `docs` `chore` `ci` `test` `refactor` `build` `style` | রিলিজ হয় না        | রিলিজ হয় না  |

- একসঙ্গে অনেক commit গেলে সবচেয়ে বড় বদলটাই ভার্সন ঠিক করে, আর সবগুলো একই নোটে আসে।
- **ব্যবহারকারী টের পায় এমন কাজেই `fix` বা `feat`।** ডক সাইট, playground, টেস্ট বা workflow ঠিক করলে `docs`, `test`,
  `ci`; না হলে অকারণে npm-এ একটা রিলিজ যায়।
- **Squash merge** করলে PR-এর শিরোনামটাই commit হয়, তাই শিরোনামও একই নিয়মে লিখুন। CI দুটোই যাচাই করে।

### রিলিজ নোট মানেই commit-এর লেখা

নোটে শুধু commit-এর প্রথম লাইন আর `BREAKING CHANGE`-এর লেখা আসে। ইংরেজিতে, আর যে প্যাকেজ ব্যবহার করে তার চোখে লিখুন:

| এমন নয়                    | এমন                                                          |
| ------------------------- | ------------------------------------------------------------ |
| `fix: dialog mouseup bug` | `fix(react): keep a window open when text is selected in it` |
| `feat: update link stuff` | `feat(react): open and copy a link from a card under it`     |
| `feat!: rename prop`      | নিচের নমুনা                                                   |

```
feat(react)!: rename the menu prop to moreMenu

BREAKING CHANGE: write `moreMenu` where you wrote `menu`:
`<LipikitEditor moreMenu="find" />`.
```

ভার্সন বেরোনোর পরও GitHub Release-এর লেখা **Edit** করা যায়, যেমন বড় রিলিজে শুরুতে দুই লাইনের সারাংশ দিতে।

### না পাঠিয়ে দেখা

`main`-এ দাঁড়িয়ে (push-এর অনুমতি লাগে) পরের ভার্সন আর নোট দেখায়, কিছু বদলায় না:

```sh
GITHUB_TOKEN=$(gh auth token) pnpm exec semantic-release --dry-run --no-ci
```

## খ. প্রথম রিলিজ (একবারই)

trusted publishing বসাতে হলে প্যাকেজ আগে থেকেই npm-এ থাকতে হয়। তাই `0.1.0` নিজের কম্পিউটার থেকে একবার হাতে
পাঠাতে হবে; তারপর সব workflow করবে।

> **সময় হাতে নিয়ে বসুন।** ধাপ ৪-এর পর **২ দিনের মধ্যে** ধাপ ৬ শেষ করতে হবে, না হলে npm ওই সেটিং বাতিল করে
> দেয় আর নতুন করে বসাতে হয়। এক বসায় ধাপ ৩ থেকে ৬ করে ফেলা সবচেয়ে সহজ।

### ধাপ ১: npm অ্যাকাউন্ট ও organization

1. [npmjs.com](https://www.npmjs.com/signup)-এ অ্যাকাউন্ট খুলুন, আর **Account → Two-Factor Authentication** চালু
   করুন। এটা ছাড়া publish করা যায় না।
2. উপরের মেনু থেকে **Add Organization**; নাম দিন ঠিক `lipikit`, আর **Unlimited public packages** (ফ্রি) বেছে নিন।
   এই organization না থাকলে `@lipikit/...` নামে কিছু publish হবে না।

`lipikit` নামটা ৩০ ডিসেম্বর ২০২৬-এ npm-এ খালি ছিল। আবার দেখে নিন; `404` মানে খালি:

```sh
npm view lipikit
```

### ধাপ ২: "এখনো npm-এ নেই" লেখা সরানো

```sh
git switch main && git pull
pnpm install --frozen-lockfile
git switch -c docs/on-npm
node scripts/drop-development-notes.mjs
git commit -am "docs: say that Lipikit is on npm"
git push -u origin docs/on-npm
```

PR খুলে merge করুন। `CHANGELOG.md`-এ `0.1.0`-এর নোটও এখনই পড়ে নিন, চাইলে এই PR-এই বদলান।

### ধাপ ৩: হাতে publish

```sh
git switch main && git pull
pnpm install --frozen-lockfile
pnpm verify
npm login
npm whoami
```

আগে মহড়া। এটা কিছুই পাঠায় না; ১৪টা প্যাকেজের নাম ও `0.1.0` দেখায়:

```sh
pnpm release:first --dry-run
```

সব ঠিক থাকলে আসলটা:

```sh
pnpm release:first
```

- ভার্সন বসায়, build করে, publish করে, তারপর `v0.1.0` tag GitHub-এ পাঠায়। আপনার ফাইলগুলো আগের মতোই থাকে।
- প্রথম প্যাকেজে npm ব্রাউজারে 2FA চাইবে। সেখানে **"skip 2FA for 5 minutes"** টিক দিন, না হলে ১৪ বার চাইবে।
- মাঝপথে থেমে গেলে একই কমান্ড আবার চালান; যা চলে গেছে তা বাদ দিয়ে বাকিগুলো পাঠায়। Ctrl+C
  দিয়ে থামালে আগে `git restore packages`।

তারপর মিলিয়ে দেখুন:

```sh
npm view lipikit version
mkdir /tmp/try && cd /tmp/try && npm init -y && npm install lipikit react react-dom
```

### ধাপ ৪: Trusted publishing

npm-এর নতুন ভার্সনে (11.15 থেকে) এক কমান্ডেই হয়। রিপোর ফোল্ডারে:

```sh
for name in $(node -p "fs.readdirSync('packages').map((d) => JSON.parse(fs.readFileSync('packages/' + d + '/package.json')).name).join(' ')"); do
  npx npm@latest trust github "$name" --file release.yml --repo almamun2b/lipikit --env npm --allow-publish --yes
done
```

ওয়েবসাইট থেকেও করা যায়, ১৪টা প্যাকেজের প্রতিটায়: **Settings → Trusted publishing → GitHub Actions**

| ঘর                   | যা লিখবেন                           |
| -------------------- | ----------------------------------- |
| Organization or user | `almamun2b`                         |
| Repository           | `lipikit`                           |
| Workflow filename    | `release.yml` (শুধু নাম, পুরো path নয়) |
| Environment name     | `npm`                               |
| Allowed actions      | `npm publish`                       |

npm সেভ করার সময় ভুল ধরে দেয় না, তাই বানান মিলিয়ে নিন। কী বসেছে দেখতে: `npx npm@latest trust list lipikit`।

### ধাপ ৫: GitHub সেটিং

| কোথায়                                                      | কী                                                                          |
| ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Settings → Environments → New environment**              | নাম ঠিক `npm`। **Deployment branches: Selected branches** → `main` ও `next` |
| **Settings → Rules → Rulesets → New branch ruleset**       | নিচে দেখুন                                                                   |
| **Settings → Secrets and variables → Actions → Variables** | সবার শেষে: নতুন variable `RELEASE_ENABLED`, মান `true`                       |
| **Settings → Pages**                                       | Source: "GitHub Actions" (আগে থেকেই আছে)                                    |
| **Settings → Advanced security**                           | Dependency graph চালু; না হলে "Dependency review" সবসময় লাল থাকে             |

**Ruleset**, কারণ এখন থেকে `main`-এ যা যায় তা-ই npm-এ যায়। Target: `main`; Enforcement: Active; তারপর টিক দিন:

- **Restrict deletions**, **Block force pushes**
- **Require a pull request before merging**; একা কাজ করলে approvals `0`
- **Require status checks to pass**: `Verify`, `Playwright (Chromium, mobile, Firefox, WebKit)`, `Build the site`,
  `No agent identity in history`, `Conventional Commits`

প্রতিটা রিলিজ নিজে দেখে ছাড়তে চাইলে `npm` environment-এ **Required reviewers**-এ নিজেকে দিন: ভার্সন ও নোট তৈরি হয়ে
যাবে, npm-এ যাওয়ার আগে আপনার "Approve" চাইবে।

রিপোর প্রথম পাতায় **About**-এর ⚙ চেপে বসান, এতে খুঁজে পাওয়া সহজ হয়:

- Description: `Rich text editor (WYSIWYG) for React and any website, built on TipTap. Customisable toolbar, plugins, comments, track changes, collaboration, AI, Word and Markdown.`
- Topics: `rich-text-editor` `wysiwyg` `wysiwyg-editor` `text-editor` `editor` `react` `react-component` `tiptap` `prosemirror` `web-components` `typescript` `markdown` `collaborative-editing` `accessibility` `bangla`

### ধাপ ৬: workflow দিয়ে প্রথম রিলিজ (২ দিনের মধ্যে)

এতে trusted publishing পাকা হয়, আর জানা যায় পুরো ব্যবস্থাটা চলছে। যেকোনো ছোট সত্যিকারের `fix` নিয়ে PR করে merge
করুন। **Actions → Release** সবুজ হলে `npm view lipikit version` দেখাবে `0.1.1`।

তারপর প্রতিটা প্যাকেজের **Settings → Publishing access**-এ **"Require two-factor authentication and disallow
tokens"** বেছে নিন। এরপর চুরি হওয়া token দিয়ে কেউ publish করতে পারবে না; workflow আগের মতোই চলবে।

### ধাপ ৭: প্রথম রিলিজ নোট ও সার্চ

- `0.1.0` হাতে গেছে, তাই তার GitHub Release-ও হাতে:
  [নতুন Release](https://github.com/almamun2b/lipikit/releases/new?tag=v0.1.0) খুলে `CHANGELOG.md`-এর `0.1.0` অংশ
  বসান। `0.1.1` বেরিয়ে থাকলে **Set as the latest release** থেকে টিক তুলে দিন।
- [Google Search Console](https://search.google.com/search-console)-এ সাইট যোগ করে
  `https://almamun2b.github.io/lipikit/sitemap.xml` জমা দিন।
- dependency নিজে থেকে হালনাগাদ রাখতে রিপোতে [Renovate](https://github.com/apps/renovate) app বসান;
  `renovate.json` আগে থেকেই আছে। প্যাকেজের dependency বদলালে সে `fix(deps)` লেখে, মানে একটা patch রিলিজ।

## গ. পরীক্ষামূলক (pre-release) ভার্সন

বড় বদল আগে কয়েকজনকে দিয়ে দেখাতে চাইলে `next` নামের ব্রাঞ্চে দিন:

```sh
git switch main && git pull
git switch -c next
git push -u origin next
```

`next`-এ যা merge হয় তা `0.3.0-next.1`, `0.3.0-next.2`… নামে npm-এর `next` tag-এ যায়। সাধারণ `npm install` পুরোনোটাই
পায়; পরীক্ষা করতে `npm install lipikit@next`। শেষ হলে `next` থেকে `main`-এ PR করে **merge commit** দিয়ে merge করুন
(squash নয়, তাহলে সব commit-এর নোট থাকে); তখন আসল `0.3.0` বের হয়। এরপর `next` মুছে দিন।

## ঘ. ১.০-এ যাওয়া

1. [FEATURES.md](../FEATURES.md)-এর "Stable API (1.0)" সারিটা দেখুন।
2. `release.config.mjs` থেকে `releaseRules` বাদ দিন, আর `release.test.mjs`-এর "before 1.0" টেস্টটা `major` করুন।
3. ওই PR-এর commit: `feat!: make the API stable`। merge হলেই `1.0.0`, আর এর পর প্রতিটা breaking বদল নতুন major।

## ঙ. নতুন প্যাকেজ

npm-এ নেই এমন প্যাকেজে trusted publisher বসানো যায় না, তাই একবার হাতে পাঠাতে হয়। প্যাকেজটা `main`-এ যাওয়ার **আগে**,
তার ব্রাঞ্চে দাঁড়িয়ে (`plugin-new`-এর জায়গায় তার ফোল্ডারের নাম):

```sh
pnpm install && pnpm build
pnpm --filter ./packages/plugin-new publish --access public --no-git-checks
npx npm@latest trust github @lipikit/plugin-new --file release.yml --repo almamun2b/lipikit --env npm --allow-publish --yes
```

এতে `0.0.0` নামে একটা খালি জায়গা তৈরি হয়; ২ দিনের মধ্যে `feat` হিসেবে merge করলে আসল ভার্সন তার জায়গা নেয়।

## চ. ডক সাইট deploy

কিছু করতে হয় না: `main`-এ কিছু গেলেই `docs.yml` সাইট ও Storybook বানিয়ে
[almamun2b.github.io/lipikit](https://almamun2b.github.io/lipikit/)-এ দেয়। PR-এ শুধু বানিয়ে পরীক্ষা করে, প্রকাশ
করে না।

- নিজের কম্পিউটারে দেখা: `pnpm docs:dev`
- পরীক্ষা: `pnpm docs:build && pnpm docs:check` (link, title, description, heading)
- হাতে আবার চালানো: **Actions → Docs → Run workflow**
- নতুন পেজে নিজের `description` লাগে, না হলে check আটকায়। নতুন পেজ `apps/docs/sidebars.ts`-এ যোগ করুন।

নিজের domain বসাতে চাইলে: **Settings → Pages → Custom domain**, তারপর `apps/docs/docusaurus.config.ts`-এর `url` ও
`baseUrl`, আর প্যাকেজগুলোর `homepage`।

## ছ. ভুল হলে কী করবেন

npm-এ একবার যাওয়া ভার্সন নম্বর আর কখনো ব্যবহার করা যায় না, মুছে ফেললেও না। তাই প্রায় সব ক্ষেত্রেই ঠিক উপায় হলো
**নতুন একটা `fix`**।

| সমস্যা                                       | কী করবেন                                                                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| রিলিজে ত্রুটি ধরা পড়ল                         | `fix:` দিয়ে ঠিক করে merge। ততক্ষণ সবাইকে আগেরটায় ফেরাতে নিচের "আগের ভার্সনে ফেরানো"                                                 |
| ভার্সনটা ব্যবহার করা উচিত নয়                  | `npm deprecate lipikit@0.1.2 "Use 0.1.3: 0.1.2 loses tables on save."`; install করলে সতর্কতা দেখায়                                 |
| পুরোপুরি মুছতে চাই                             | মুছবেন না (`npm unpublish`): নম্বরটা চিরতরে যায়, আর যারা ব্যবহার করছে তাদের install ভাঙে। `deprecate` করুন                            |
| Tag আর GitHub Release হয়েছে, npm-এ যায়নি    | কারণটা ঠিক করে **Actions → Release → Re-run failed jobs**, বা **Run workflow**। npm-এ যা নেই শুধু তা-ই পাঠায়                        |
| Merge হলো, রিলিজ হলো না                     | commit-গুলো `fix`/`feat` ছিল কি না; "Version, tag and notes" ধাপের লেখায় কারণ থাকে                                                 |
| ভুল করে `docs`-এর জায়গায় `fix` লেখা হয়েছে    | ক্ষতি নেই, একটা বাড়তি patch যায়। উল্টোটা হলে (`fix`-কে `chore`): পরের `fix`-এর সঙ্গে যাবে                                            |
| "No version is released yet"                | `v0.1.0` tag নেই: [অংশ খ](#খ-প্রথম-রিলিজ-একবারই) আগে। এই বাধা না থাকলে প্রথম রিলিজ সোজা `1.0.0` হতো                                 |
| `404` বা `ENEEDAUTH` (workflow-তে)          | ওই প্যাকেজে trusted publisher নেই, বানান বা environment-এর নাম ভুল, বা ২ দিনে বাতিল হয়েছে: ধাপ ৪। `npx npm@latest trust list <নাম>` |
| `404` বা `403` (হাতে)                       | `npm whoami` ঠিক আছে কি না, আর আপনি `lipikit` organization-এর সদস্য কি না দেখুন                                                     |
| Release workflow চলে, কিন্তু সব ধাপ "skipped" | `RELEASE_ENABLED` ঠিক `true` কি না                                                                                                |
| "Conventional Commits" লাল                  | commit বা PR-এর শিরোনাম নিয়মে নেই। শেষ commit হলে `git commit --amend`, তারপর নিজের ব্রাঞ্চে `git push --force-with-lease`          |
| "No agent identity in history" লাল          | কোনো commit বা PR-এর বর্ণনায় agent-এর স্বাক্ষর আছে; সরান। squash করলে PR-এর বর্ণনাই commit-এ যায়                                      |
| token বা পাসওয়ার্ড ভুলে commit হয়েছে          | আগে সেটা বাতিল করুন, পরে ইতিহাস নিয়ে ভাবুন                                                                                          |

**আগের ভার্সনে ফেরানো।** নতুন install যেন আগেরটা পায়; ১৪টা প্যাকেজেই করতে হবে:

```sh
for name in $(node -p "fs.readdirSync('packages').map((d) => JSON.parse(fs.readFileSync('packages/' + d + '/package.json')).name).join(' ')"); do
  npm dist-tag add "$name@0.1.1" latest
done
```

পরের রিলিজ নিজেই আবার `latest` হয়ে যায়।

## জ. Checklist

**প্রথমবার**

- [ ] npm অ্যাকাউন্ট, 2FA, `lipikit` organization
- [ ] "এখনো npm-এ নেই" লেখা সরানোর PR merge
- [ ] `pnpm verify`, `pnpm release:first --dry-run`, `pnpm release:first`
- [ ] ১৪টা প্যাকেজে trusted publisher, environment `npm`
- [ ] GitHub: `npm` environment, `main`-এর ruleset, Dependency graph, description ও topics, শেষে `RELEASE_ENABLED`
- [ ] ২ দিনের মধ্যে workflow দিয়ে `0.1.1`
- [ ] প্রতিটা প্যাকেজে "disallow tokens"
- [ ] `0.1.0`-এর GitHub Release, Search Console

**প্রতিবার**

- [ ] PR-এর শিরোনাম ও commit-এর ধরন ঠিক, লেখা পড়ে ব্যবহারকারী বোঝে
- [ ] breaking বদলে `!` আর `BREAKING CHANGE:`-এ নতুন করে কী লিখতে হবে
- [ ] merge-এর পর **Release** সবুজ

## সূত্র

[Trusted publishing](https://docs.npmjs.com/trusted-publishers) ·
[npm trust](https://docs.npmjs.com/cli/v11/commands/npm-trust) ·
[Unpublish-এর নিয়ম](https://docs.npmjs.com/policies/unpublish) ·
[pnpm publish](https://pnpm.io/cli/publish) ·
[semantic-release](https://semantic-release.gitbook.io/semantic-release/) ·
[Conventional Commits](https://www.conventionalcommits.org) ·
[GitHub environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
