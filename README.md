# MercuryHub 影视资源导航

[打开导航](https://utiwaaaaaien.github.io/MercuryHub/) · [English](#english) · [反馈问题](https://github.com/utiwaaaaaien/MercuryHub/issues) · [MIT 许可证](LICENSE)

## 使用导航

MercuryHub 收录 18 个影视资源站点，按星级排列。输入一次片名，选择支持搜索的站点即可在新标签页打开结果。切换到「找站点」可按站名、别名、网址或分类搜索，也可以筛选真人影视、动画资源和最近一次检测的状态。展开卡片中的「检测详情」可查看检测时间、响应和跳转地址。

站点使用 Umami 统计访问量、入口点击和筛选操作。可在页底「隐私与统计设置」中关闭统计，选择仅对当前浏览器生效。

发现失效链接或分类错误时，请在 [Issues](https://github.com/utiwaaaaaien/MercuryHub/issues) 提供站点名和网址。

## 发布与检测

GitHub Pages 提供网页和 `checks.json`。`.github/workflows/pages.yml` 每周二北京时间 10:00 定时检测并发布，推送 `main` 和手动运行也会触发。定时和手动运行会在发布成功后把检测记录提交到仓库。部署前会确认发布包可下载，首次检查失败时等待一分钟再试。GitHub 的定时任务可能延迟或漏跑。页面显示实际检测时间，超过 8 天会提示结果可能过期。

网页从同一 GitHub Pages 站点读取 `checks.json`，并定期检查更新。遇到读取失败或记录缺失时，可以在页面重试。检测时间统一使用北京时间。状态反映 GitHub Actions 服务器当时的访问结果，实际访问和下载情况请在原站确认。跨域跳转、登录、验证码和访问受限需要手动确认。

在 [站点清单](lib/sites.json) 修改数据并推送到 `main` 后，工作流会重新检测并发布。片库容量（`capacity`）和星级（`rating`）取自收录时的原始清单。

## 本地验证

需要 Node.js 22.13 以上和 pnpm 11.19：

```sh
pnpm install --frozen-lockfile
pnpm build:pages
node --experimental-strip-types scripts/generate-checks.mjs pages-dist/checks.json
pnpm exec vite preview --config pages.vite.config.ts
```

打开命令输出的本地网址。运行 `pnpm exec tsc --noEmit` 检查类型，运行 `node --experimental-strip-types --test tests/*.test.mjs` 验证片名跳转、站点检索、链接检测和检测记录读取。

## 许可

本项目的原创代码采用 [MIT 许可证](LICENSE)。站点清单、第三方网站内容和商标不在授权范围内。第三方组件保留各自的许可，见 [shadcn](vendor/shadcn-tailwind-4.13.0.LICENSE.md) 和 [Sites Vite 插件](build/sites-vite-plugin.LICENSE)。

## English

MercuryHub is a directory of film and TV resource sites. [Open MercuryHub](https://utiwaaaaaien.github.io/MercuryHub/) to enter a title and open search results on a supported site. Switch to **找站点** to search by site name, alias, URL, or category. You can also filter by the latest check result. To turn off Umami analytics in this browser, open **隐私与统计设置** at the bottom of the page. Report a broken link or an incorrect listing in [Issues](https://github.com/utiwaaaaaien/MercuryHub/issues) with the site name and URL.

GitHub Actions is scheduled to check and publish the links every Tuesday at 10:00 China Standard Time. Scheduled runs can start late or be skipped. A push to `main` or a manual run also triggers a check and deployment. The site shows the actual check time and flags results older than eight days. Results reflect the runner’s network access at the time. A successful request confirms a server response. Content availability depends on the site and your network or sign-in status.

Edit `lib/sites.json` to maintain the directory. For a local build, use Node.js 22.13 or later and pnpm 11.19, then follow the commands under [本地验证](#本地验证).

Original code is licensed under the [MIT License](LICENSE). The site directory data, third-party website content, and trademarks are excluded. Third-party components retain their own licenses.
