# রিলিজ ও deploy গাইড

প্রথম রিলিজ থেকে পরের প্রতিটা রিলিজ পর্যন্ত কী করবেন, ধাপে ধাপে। ধাপগুলো ৩০ ডিসেম্বর ২০২৬-এ npm, pnpm
ও Changesets-এর অফিসিয়াল ডকের সঙ্গে মিলিয়ে লেখা, আর রিপোর একটা আলাদা কপিতে মহড়া দেওয়া (ভার্সন বদল,
১৪টা প্যাকেজের build ও `publish --dry-run`)। আসল publish এখনো হয়নি।

- [এক নজরে](#এক-নজরে)
- [ক. প্রথম রিলিজ (একবারই)](#ক-প্রথম-রিলিজ-একবারই)
- [খ. পরের প্রতিটা রিলিজ](#খ-পরের-প্রতিটা-রিলিজ)
- [গ. Changeset ও রিলিজ নোট লেখা](#গ-changeset-ও-রিলিজ-নোট-লেখা)
- [ঘ. ভার্সন বাছাই](#ঘ-ভার্সন-বাছাই)
- [ঙ. পরীক্ষামূলক (pre-release) ভার্সন](#ঙ-পরীক্ষামূলক-pre-release-ভার্সন)
- [চ. ডক সাইট deploy](#চ-ডক-সাইট-deploy)
- [ছ. ভুল হলে কী করবেন](#ছ-ভুল-হলে-কী-করবেন)
- [জ. Checklist](#জ-checklist)

## এক নজরে

| কথা                | মানে                                                                            |
| ------------------ | ------------------------------------------------------------------------------- |
| প্যাকেজ             | ১৪টা: `lipikit` আর ১৩টা `@lipikit/*`। সবার ভার্সন সবসময় এক                       |
| Changeset          | `.changeset/`-এর ছোট একটা ফাইল: কী বদলেছে, কত বড় বদল। এটাই পরে রিলিজ নোট হয়     |
| Version PR         | workflow-এর বানানো PR, নাম `chore: version packages`। এটা merge করা মানেই রিলিজ |
| `release.yml`      | `main`-এ কিছু গেলেই চলে; `RELEASE_ENABLED` চালু না থাকলে কিছুই করে না              |
| Trusted publishing | npm সরাসরি GitHub workflow-কে চেনে, তাই কোনো npm token কোথাও রাখতে হয় না        |

প্রথম রিলিজের পরে নিয়মিত কাজ এটুকুই: **PR-এ changeset দিন → merge → Version PR দেখুন → merge।**

## ক. প্রথম রিলিজ (একবারই)

trusted publishing চালু করতে হলে প্যাকেজ আগে থেকেই npm-এ থাকতে হয়। তাই প্রথম ভার্সনটা নিজের কম্পিউটার
থেকে একবার হাতে publish করতে হবে; তারপর থেকে সব workflow করবে।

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

### ধাপ ২: প্রথম ভার্সন বসানো

`main`-এ সরাসরি না দিয়ে একটা ব্রাঞ্চে করুন:

```sh
git switch main && git pull
pnpm install --frozen-lockfile
git switch -c release/0.1.0
pnpm release:version
git add -A
git commit -m "chore: version packages"
git push -u origin release/0.1.0
```

`pnpm release:version` যা করে:

- সব প্যাকেজকে `0.1.0` করে, আর প্রতিটায় `CHANGELOG.md` বানায়।
- `.changeset/`-এর ব্যবহার হয়ে যাওয়া ফাইলগুলো মোছে।
- README ও ডক সাইট থেকে "এখনো npm-এ নেই" লেখা সরায়।

PR খুলে `CHANGELOG.md`-গুলো একবার পড়ুন (এখানে লেখা বদলানো যায়), check সবুজ হলে merge করুন।

### ধাপ ৩: হাতে publish

```sh
git switch main && git pull
pnpm install --frozen-lockfile
pnpm verify
npm login
npm whoami
```

আগে মহড়া দিন। এটা কিছুই পাঠায় না; ১৪টা প্যাকেজের নাম ও `0.1.0` দেখাবে:

```sh
pnpm -r publish --dry-run --access public
```

সব ঠিক থাকলে আসলটা:

```sh
pnpm release:publish
git push origin --tags
```

- প্রথম প্যাকেজে npm ব্রাউজারে 2FA চাইবে। সেখানে **"skip 2FA for 5 minutes"** টিক দিন, না হলে ১৪ বার চাইবে।
- মাঝপথে থেমে গেলে একই কমান্ড আবার চালান; যেগুলো চলে গেছে সেগুলো বাদ দিয়ে বাকিগুলো পাঠায়।
- `pnpm release:publish` প্রতিটা প্যাকেজের git tag বানায় (`lipikit@0.1.0`); দ্বিতীয় লাইন সেগুলো GitHub-এ পাঠায়।

তারপর মিলিয়ে দেখুন:

```sh
npm view lipikit version
mkdir /tmp/try && cd /tmp/try && npm init -y && npm install lipikit react react-dom
```

### ধাপ ৪: Trusted publishing

npm-এর নতুন ভার্সনে (11.15 থেকে) এক কমান্ডেই হয়। রিপোর ফোল্ডারে:

```sh
for name in $(node -p "fs.readdirSync('packages').map((d) => JSON.parse(fs.readFileSync('packages/' + d + '/package.json')).name).join(' ')"); do
  npx npm@latest trust github "$name" --file release.yml --repo almamun2b/lipikit --allow-publish --yes
done
```

ওয়েবসাইট থেকেও করা যায়, ১৪টা প্যাকেজের প্রতিটায়: **Settings → Trusted publishing → GitHub Actions**

| ঘর                   | যা লিখবেন                           |
| -------------------- | ----------------------------------- |
| Organization or user | `almamun2b`                         |
| Repository           | `lipikit`                           |
| Workflow filename    | `release.yml` (শুধু নাম, পুরো path নয়) |
| Environment name     | খালি                                |
| Allowed actions      | `npm publish`                       |

npm সেভ করার সময় ভুল ধরে দেয় না, তাই বানান মিলিয়ে নিন। কী বসেছে দেখতে: `npx npm@latest trust list lipikit`।

### ধাপ ৫: GitHub সেটিং

| কোথায়                                                      | কী                                                              |
| ---------------------------------------------------------- | --------------------------------------------------------------- |
| **Settings → Actions → General → Workflow permissions**    | "Allow GitHub Actions to create and approve pull requests" চালু  |
| **Settings → Secrets and variables → Actions → Variables** | নতুন variable: `RELEASE_ENABLED`, মান `true`                     |
| **Settings → Pages**                                       | Source: "GitHub Actions" (আগে থেকেই আছে)                        |
| **Settings → Advanced security**                           | Dependency graph চালু; না হলে "Dependency review" সবসময় লাল থাকে |
| **Settings → Rules → Rulesets**                            | `main`-এ সরাসরি push বন্ধ, PR ও সবুজ check বাধ্যতামূলক              |

রিপোর প্রথম পাতায় **About**-এর ⚙ চেপে বসান, এতে খুঁজে পাওয়া সহজ হয়:

- Description: `Rich text editor (WYSIWYG) for React and any website, built on TipTap. Customisable toolbar, plugins, comments, track changes, collaboration, AI, Word and Markdown.`
- Topics: `rich-text-editor` `wysiwyg` `wysiwyg-editor` `text-editor` `editor` `react` `react-component` `tiptap` `prosemirror` `web-components` `typescript` `markdown` `collaborative-editing` `accessibility` `bangla`

### ধাপ ৬: workflow দিয়ে ছোট একটা রিলিজ (২ দিনের মধ্যে)

এতে trusted publishing পাকা হয়, আর জানা যায় পুরো ব্যবস্থাটা চলছে। যেকোনো ছোট সত্যিকারের বদল নিন, যেমন কোনো
প্যাকেজের README-র একটা লাইন; সঙ্গে একটা `patch` changeset দিন ([অংশ গ](#গ-changeset-ও-রিলিজ-নোট-লেখা)) আর
[অংশ খ](#খ-পরের-প্রতিটা-রিলিজ)-এর মতো `0.1.1` রিলিজ করুন।

`0.1.1` চলে গেলে প্রতিটা প্যাকেজের **Settings → Publishing access**-এ **"Require two-factor authentication and
disallow tokens"** বেছে নিন। এরপর চুরি হওয়া token দিয়ে কেউ publish করতে পারবে না; workflow আগের মতোই চলবে।

### ধাপ ৭: প্রথম রিলিজ নোট ও সার্চ

- `0.1.0` হাতে publish করায় GitHub Release নিজে তৈরি হয় না। **Releases → Draft a new release** → tag
  `lipikit@0.1.0` → [নমুনা](#github-release-এর-নমুনা) দেখে লিখুন → **Set as the latest release**।
- [Google Search Console](https://search.google.com/search-console)-এ সাইট যোগ করে
  `https://almamun2b.github.io/lipikit/sitemap.xml` জমা দিন।
- dependency নিজে থেকে হালনাগাদ রাখতে রিপোতে [Renovate](https://github.com/apps/renovate) app বসান;
  `renovate.json` আগে থেকেই আছে।

## খ. পরের প্রতিটা রিলিজ

1. **কাজের PR।** ব্যবহারকারী টের পাবে এমন বদলে changeset থাকবে (`pnpm changeset`)। check সবুজ হলে merge।
2. **Version PR।** merge-এর পর workflow `chore: version packages` নামে PR খোলে, বা খোলা থাকলে সেটাই হালনাগাদ
   করে। তাড়া নেই; কয়েকটা কাজ জমিয়ে একসঙ্গে রিলিজ করা যায়।
3. **দেখে নিন।** ভার্সনটা যা ভেবেছিলেন তা-ই কি না, `CHANGELOG.md` পড়ে বোঝা যায় কি না। লেখা বদলাতে চাইলে
   `main`-এর `.changeset/` ফাইল বদলান, PR নিজে মিলে যাবে; PR-এর ভেতরে বদলালে পরের হালনাগাদে মুছে যায়।
4. **Check চালান।** এই PR একটা workflow খুলেছে, তাই GitHub নিজে থেকে check চালায় না। PR-এর নিচে
   **"Approve workflows to run"** চাপুন। বাটন না থাকলে **Actions → CI → Run workflow**, ব্রাঞ্চ
   `changeset-release/main`।
5. **Merge।** workflow আবার সব পরীক্ষা চালিয়ে npm-এ publish করে, tag দেয় আর GitHub Release বানায়।
6. **মিলিয়ে দেখুন।** **Actions → Release** সবুজ, আর `npm view lipikit version` নতুন ভার্সন দেখাচ্ছে।

## গ. Changeset ও রিলিজ নোট লেখা

```sh
pnpm changeset
```

তিনটা প্রশ্ন আসে: কোন প্যাকেজ (space চেপে বাছুন), কত বড় বদল, আর কী বদলেছে। উত্তরগুলো `.changeset/`-এ
একটা ফাইল হয়; সেটাও commit করুন। ফাইলটা হাতেও লেখা যায়, নাম যা খুশি:

```md
---
'@lipikit/react': minor
'@lipikit/themes': minor
---

A card under the link at the cursor opens, copies, changes or removes it.
```

**কীভাবে লিখবেন** (ইংরেজিতে, কারণ এটা npm ও GitHub-এ যায়):

- যে প্যাকেজ ব্যবহার করে তার চোখে লিখুন: এখন কী করা যায়, বা কোন সমস্যাটা আর নেই।
- ভেতরের কোডের কথা নয়।
- পুরোনো কোড বদলাতে হলে আগের ও পরের কোড দেখান।

| এমন নয়                   | এমন                                                             |
| ------------------------ | --------------------------------------------------------------- |
| `fix dialog mouseup bug` | `Selecting out of a window with the mouse no longer closes it.` |
| `refactor uploads.ts`    | changeset লাগবে না; ব্যবহারকারী কিছু টের পায় না                   |
| `BREAKING: rename prop`  | নিচের নমুনা                                                      |

```md
---
'@lipikit/react': minor
---

**Breaking:** the `menu` prop is now called `moreMenu`.

    - <LipikitEditor menu="find" />
    + <LipikitEditor moreMenu="find" />
```

টেস্ট, ভেতরের গোছগাছ বা শুধু ডকের বদলে changeset লাগে না।

### GitHub Release-এর নমুনা

workflow প্রতিটা প্যাকেজের আলাদা Release বানায়, লেখা আসে `CHANGELOG.md` থেকে। মানুষ সাধারণত শুধু
`lipikit@…`-টাই পড়ে, তাই বড় রিলিজে সেটা **Edit** করে এমন একটা সারাংশ দিন:

```md
## Lipikit 0.2.0

The link card and focus mode.

### New

- A card under the link at the cursor opens, copies, changes or removes it.
- Focus mode shows only the text.

### Fixed

- Selecting out of a window with the mouse no longer closes it.

### Breaking

- `menu` is now called `moreMenu`.

Full notes: [react](https://github.com/almamun2b/lipikit/blob/main/packages/react/CHANGELOG.md) ·
[core](https://github.com/almamun2b/lipikit/blob/main/packages/core/CHANGELOG.md)
```

## ঘ. ভার্সন বাছাই

সব প্যাকেজ একসঙ্গে বাড়ে, আর সবচেয়ে বড় বদলটাই ঠিক করে কতটা।

| বদল                                                  | `1.0`-এর আগে (এখন) | `1.0`-এর পরে |
| ---------------------------------------------------- | ------------------ | ------------ |
| ত্রুটি ঠিক করা, আচরণ একই                               | `patch` → `0.1.1`  | `patch`      |
| নতুন ফিচার বা option                                  | `minor` → `0.2.0`  | `minor`      |
| নাম বদল বা বাদ, default বদল, সেভ করা HTML-এর গঠন বদল | `minor` → `0.2.0`  | `major`      |

> **সাবধান:** এখন একটা changeset-এও `major` লিখলে সবগুলো প্যাকেজ সোজা `1.0.0` হয়ে যায়। `1.0`-এ যেতে চাইলে
> তবেই `major` দিন; তার আগে [FEATURES.md](../FEATURES.md)-এর "Stable API (1.0)" সারিটা দেখুন।

## ঙ. পরীক্ষামূলক (pre-release) ভার্সন

বড় বদল আগে কয়েকজনকে দিয়ে দেখাতে চাইলে:

```sh
git switch -c chore/enter-next
pnpm changeset pre enter next
git add -A && git commit -m "chore: enter pre-release mode"
```

PR করে merge করুন। এরপর Version PR `0.2.0-next.0`-এর মতো ভার্সন বানায়, আর npm-এ যায় `next` নামে; যারা
সাধারণভাবে install করে তারা পুরোনোটাই পায়। পরীক্ষা করতে: `npm install lipikit@next`।

শেষ হলে একইভাবে একটা PR-এ `pnpm changeset pre exit`; পরের Version PR হবে আসল `0.2.0`।

- এই সময়ে `main` থেকে সাধারণ রিলিজ করা যায় না, তাই বেশিদিন চালু রাখবেন না।
- একদম নতুন কোনো প্যাকেজ এই অবস্থায় প্রথম publish করলে সেটা `latest`-ও হয়ে যায়।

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
**নতুন একটা `patch`**।

| সমস্যা                                   | কী করবেন                                                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| রিলিজে ত্রুটি ধরা পড়ল                     | ঠিক করে `patch` রিলিজ। ততক্ষণ সবাইকে আগেরটায় ফেরাতে নিচের "আগের ভার্সনে ফেরানো"                               |
| ভার্সনটা ব্যবহার করা উচিত নয়              | `npm deprecate lipikit@0.1.2 "Use 0.1.3: 0.1.2 loses tables on save."`; install করলে সতর্কতা দেখায়           |
| পুরোপুরি মুছতে চাই                         | ৭২ ঘণ্টার মধ্যে, আর অন্য কোনো প্যাকেজ এর ওপর নির্ভর না করলে: `npm unpublish <নাম>@<ভার্সন>`। পারলে এড়িয়ে চলুন      |
| Workflow মাঝপথে থেমেছে, কিছু প্যাকেজ গেছে | **Actions → Release → Re-run failed jobs**; যা যায়নি শুধু তা-ই পাঠায়                                          |
| `404` বা `ENEEDAUTH` (workflow-তে)      | ওই প্যাকেজে trusted publisher নেই, বানান ভুল, বা ২ দিনে বাতিল হয়েছে: ধাপ ৪। `npx npm@latest trust list <নাম>` |
| `404` বা `403` (হাতে)                   | `npm whoami` ঠিক আছে কি না, আর আপনি `lipikit` organization-এর সদস্য কি না দেখুন                               |
| Version PR আসছে না                      | `RELEASE_ENABLED` ঠিক `true` কি না, Actions-এর PR খোলার অনুমতি আছে কি না, `.changeset/`-এ ফাইল আছে কি না     |
| নতুন প্যাকেজ workflow-তে publish হয় না    | নতুন প্যাকেজ প্রথমবার হাতে publish করতে হয় (ধাপ ৩), তারপর ধাপ ৪                                                |
| "No agent identity in history" লাল      | কোনো commit বা PR-এর বর্ণনায় agent-এর স্বাক্ষর আছে; সরান। squash করলে PR-এর বর্ণনাই commit-এ যায়                |
| token বা পাসওয়ার্ড ভুলে commit হয়েছে      | আগে সেটা বাতিল করুন, পরে ইতিহাস নিয়ে ভাবুন                                                                    |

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
- [ ] `release/0.1.0` ব্রাঞ্চে `pnpm release:version`, PR, merge
- [ ] `pnpm verify`, dry run, `pnpm release:publish`, `git push origin --tags`
- [ ] ১৪টা প্যাকেজে trusted publisher
- [ ] GitHub: PR খোলার অনুমতি, `RELEASE_ENABLED`, Dependency graph, `main`-এর সুরক্ষা, description ও topics
- [ ] ২ দিনের মধ্যে workflow দিয়ে `0.1.1`
- [ ] প্রতিটা প্যাকেজে "disallow tokens"
- [ ] `0.1.0`-এর GitHub Release, Search Console

**প্রতিবার**

- [ ] সব কাজে changeset আছে, লেখা পড়ে বোঝা যায়
- [ ] Version PR-এর ভার্সন ঠিক, check সবুজ
- [ ] merge-এর পর **Release** সবুজ, `npm view lipikit version` ঠিক
- [ ] বড় রিলিজে `lipikit@…`-এর GitHub Release-এ সারাংশ

## সূত্র

[Trusted publishing](https://docs.npmjs.com/trusted-publishers) ·
[npm trust](https://docs.npmjs.com/cli/v11/commands/npm-trust) ·
[Unpublish-এর নিয়ম](https://docs.npmjs.com/policies/unpublish) ·
[pnpm publish](https://pnpm.io/cli/publish) ·
[Changesets](https://github.com/changesets/changesets/tree/main/docs/guide) ·
[changesets/action](https://github.com/changesets/action) ·
[GITHUB_TOKEN-এর নিয়ম](https://docs.github.com/en/actions/concepts/security/github_token)
