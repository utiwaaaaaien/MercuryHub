# MercuryHub 影视资源导航

[English](#english)

## 使用导航

打开 [MercuryHub](https://utiwaaaaaien.github.io/MercuryHub/)，浏览影视资源链接和各站点的最近检测时间。遇到失效链接或资源分类问题，可以在 [Issues](https://github.com/utiwaaaaaien/MercuryHub/issues) 附上站点名和链接。

18 条初始链接保存在 `lib/sites.json`，来源为原始 Excel 清单。

## 发布与检测

GitHub Pages 提供网页和 `checks.json`。`.github/workflows/pages.yml` 每周二北京时间 10:00 定时检测并发布，推送 `main` 和手动运行也会触发。定时和手动运行会在发布成功后把检测记录提交到仓库。部署前会确认发布包可下载，首次检查失败时等待一分钟再试。GitHub 的定时任务可能延迟或漏跑。页面显示实际检测时间，超过 8 天会提示结果可能过期。

网页从同一 GitHub Pages 站点读取 `checks.json`，并定期检查更新。遇到读取失败或记录缺失时，可以在页面重试。检测时间统一使用北京时间。状态反映 GitHub Actions 服务器当时的访问结果，实际访问和下载情况请在原站确认。跨域跳转、登录、验证码和访问受限需要手动确认。

在 `lib/sites.json` 修改站点数据后推送 `main`，工作流会重新检测并发布。`capacity` 和 `rating` 沿用原表，不是自动抓取或实时统计。原 Excel 未修改。

## 本地验证

需要 Node.js 22.13 以上和 pnpm 11.19：

```sh
pnpm install --frozen-lockfile
pnpm build:pages
node --experimental-strip-types scripts/generate-checks.mjs pages-dist/checks.json
pnpm exec vite preview --config pages.vite.config.ts
```

打开命令输出的本地网址。运行 `pnpm exec tsc --noEmit` 检查类型，运行 `node --experimental-strip-types --test tests/*.test.mjs` 验证链接检测和检测记录读取。

## English

MercuryHub is a directory of film and TV resource sites. [Open MercuryHub](https://utiwaaaaaien.github.io/MercuryHub/) to browse links and see when they were last checked. Report a broken link or an incorrect listing in [Issues](https://github.com/utiwaaaaaien/MercuryHub/issues) with the site name and URL.

GitHub Actions checks and publishes the links every Tuesday at 10:00 China Standard Time, on pushes to `main`, and on manual runs. The site shows the actual check time and flags results older than eight days. Results reflect the runner’s network access at the time. A successful request confirms a server response. Content availability depends on the site and your network or sign-in status.

Edit `lib/sites.json` to maintain the directory. For a local build, use Node.js 22.13 or later and pnpm 11.19, then follow the commands under [本地验证](#本地验证).
