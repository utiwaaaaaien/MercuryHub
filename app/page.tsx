"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Check, CircleHelp, Clapperboard, Clock3, Film, Globe2, Search, ShieldAlert, Sparkles, Star, X } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import sites from "@/lib/sites.json";
import { guide, matches } from "@/lib/directory";
import { searchableCount, titleUrl } from "@/lib/title-search";
import type { CheckResult } from "@/lib/check-types";

import { useCheckSnapshot } from "./use-check-snapshot";

const STALE_DAYS = 8;
const STALE_MS = STALE_DAYS * 24 * 60 * 60_000;
const labels: Record<string, string> = { reachable: "服务器访问成功", restricted: "自动检测受限", failed: "本次连接失败", error: "本次响应异常", review: "需人工确认", unchecked: "未检测" };
const categories = [{ id: "all", label: "全部站点", icon: Globe2 }, { id: "真人", label: "真人影视", icon: Film }, { id: "动画", label: "动画资源", icon: Sparkles }];
const rankedSites = [...sites].sort((a, b) => b.rating - a.rating);
const emptyResults: Record<string, CheckResult> = {};
const isIssue = (r?: CheckResult) => !!r && r.state !== "reachable";
const timeFormatter = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const timeLabel = (value: string) => timeFormatter.format(new Date(value));

// Only the GitHub Pages deployment sends analytics. Event names are a fixed allowlist.
const ANALYTICS_HOST = "utiwaaaaaien.github.io";
const ANALYTICS_WEBSITE = "9922916c-ac5b-49bc-84fe-58e9569ae938";
const ANALYTICS_OPT_OUT = "mercuryhub.analytics.disabled";
const ANALYTICS_PREFERENCE_CHANGED = "mercuryhub:analytics-preference";
const categoryEvents: Record<string, string> = { all: "分类 · 全部站点", 真人: "分类 · 真人影视", 动画: "分类 · 动画资源" };
const statusEvents: Record<string, string> = { all: "状态 · 全部状态", reachable: "状态 · 请求成功", issues: "状态 · 需要关注", unchecked: "状态 · 尚未检测" };
const allowedEvents = new Set([...sites.map(site => `打开资源 · ${site.name}`), ...Object.values(categoryEvents), ...Object.values(statusEvents)]);
type AnalyticsWindow = Window & {
  umami?: { track: (name?: string) => Promise<unknown> };
  mercuryHubBeforeSend?: (type: string, payload: Record<string, unknown>) => Record<string, unknown> | false;
};
let sessionAnalyticsOptOut: boolean | undefined;

function browserDeclinesAnalytics() {
  return navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}
function readAnalyticsOptOut() {
  if (sessionAnalyticsOptOut !== undefined) return sessionAnalyticsOptOut;
  try { return localStorage.getItem(ANALYTICS_OPT_OUT) === "true"; } catch { return true; }
}
function getAnalyticsPreference() {
  if (browserDeclinesAnalytics()) return "private";
  return readAnalyticsOptOut() ? "disabled" : "enabled";
}
const getServerAnalyticsPreference = () => "unknown" as const;
function subscribeToAnalyticsPreference(onChange: () => void) {
  function syncPreference(event: StorageEvent) {
    if (event.key !== ANALYTICS_OPT_OUT && event.key !== null) return;
    sessionAnalyticsOptOut = undefined;
    onChange();
  }
  window.addEventListener("storage", syncPreference);
  window.addEventListener(ANALYTICS_PREFERENCE_CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", syncPreference);
    window.removeEventListener(ANALYTICS_PREFERENCE_CHANGED, onChange);
  };
}
function canSendAnalytics() {
  return window.location.hostname === ANALYTICS_HOST && window.location.pathname.startsWith("/MercuryHub/") && getAnalyticsPreference() === "enabled";
}
function trackAnalytics(name?: string) {
  if (!canSendAnalytics() || (name !== undefined && !allowedEvents.has(name))) return;
  try { void (window as AnalyticsWindow).umami?.track(name)?.catch(() => {}); } catch { /* Analytics must never interrupt navigation. */ }
}
function startAnalytics() {
  if (!canSendAnalytics() || document.getElementById("mercuryhub-analytics")) return;
  const analyticsWindow = window as AnalyticsWindow;
  analyticsWindow.mercuryHubBeforeSend = (type, payload) => {
    if (type !== "event" || !canSendAnalytics() || (payload.name !== undefined && !allowedEvents.has(String(payload.name)))) return false;
    let referrer = "";
    try {
      // Keep only an external origin; discard paths, queries, fragments and credentials.
      const source = new URL(document.referrer);
      if (["https:", "http:"].includes(source.protocol) && source.hostname !== ANALYTICS_HOST) referrer = source.origin;
    } catch { /* Direct visits have no referrer. */ }
    return {
      website: ANALYTICS_WEBSITE,
      hostname: ANALYTICS_HOST,
      url: "/MercuryHub/",
      title: "MercuryHub · 影视资源导航",
      referrer,
      ...(payload.name !== undefined ? { name: String(payload.name) } : {}),
    };
  };
  const script = document.createElement("script");
  script.id = "mercuryhub-analytics";
  script.src = "https://cloud.umami.is/script.js";
  script.defer = true;
  script.referrerPolicy = "no-referrer";
  script.dataset.websiteId = ANALYTICS_WEBSITE;
  script.dataset.domains = ANALYTICS_HOST;
  script.dataset.autoTrack = "false";
  script.dataset.doNotTrack = "true";
  script.dataset.excludeSearch = "true";
  script.dataset.excludeHash = "true";
  script.dataset.beforeSend = "mercuryHubBeforeSend";
  script.onload = () => trackAnalytics();
  // A blocked or unavailable statistics service does not affect the website.
  script.onerror = () => {};
  document.head.appendChild(script);
}

export default function Home() {
  const analyticsPreference = useSyncExternalStore(subscribeToAnalyticsPreference, getAnalyticsPreference, getServerAnalyticsPreference);
  const [analyticsPreferenceMessage, setAnalyticsPreferenceMessage] = useState("");
  useEffect(() => {
    if (analyticsPreference === "enabled") startAnalytics();
  }, [analyticsPreference]);
  function toggleAnalytics() {
    const optOut = analyticsPreference === "enabled";
    try {
      localStorage.setItem(ANALYTICS_OPT_OUT, String(optOut));
      sessionAnalyticsOptOut = undefined;
      setAnalyticsPreferenceMessage("");
    } catch {
      sessionAnalyticsOptOut = optOut;
      setAnalyticsPreferenceMessage("浏览器无法保存设置，本次选择仅在当前页面有效。");
    }
    window.dispatchEvent(new Event(ANALYTICS_PREFERENCE_CHANGED));
  }
  const searchRef = useRef<HTMLInputElement>(null);
  const [byTitle, setByTitle] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [showHelp, setShowHelp] = useState(false);
  const { snapshot, loading: loadingSnapshot, error: snapshotError, now, retry } = useCheckSnapshot();
  const results = snapshot?.results ?? emptyResults;
  const snapshotAt = snapshot?.generatedAt;
  const title = byTitle ? query.trim() : "";
  const eligible = useMemo(() => rankedSites.filter(site =>
    title ? !!titleUrl(site.id, title) : matches(site, query)
  ), [query, title]);
  const visible = useMemo(() => eligible.filter(site => {
    const categoryMatch = category === "all" || site.categories.includes(category);
    const result = Object.hasOwn(results, site.id) ? results[site.id] : undefined;
    const statusMatch = status === "all" || (status === "unchecked" ? !result : status === "issues" ? isIssue(result) : result?.state === status);
    return categoryMatch && statusMatch;
  }), [eligible, category, status, results]);
  const goodCount = Object.values(results).filter(r => r.state === "reachable").length;
  const issueCount = Object.values(results).filter(isIssue).length;
  const snapshotStale = !!snapshotAt && now - Date.parse(snapshotAt) > STALE_MS;
  const missing = sites.length - Object.keys(results).length;
  const filtered = !!query.trim() || status !== "all" || category !== "all";
  function switchMode(useTitle: boolean) {
    setByTitle(useTitle);
    searchRef.current?.focus();
  }
  function clearFilters() { setStatus("all"); setCategory("all"); }
  function clearSearch(all = false) {
    setQuery("");
    if (all) clearFilters();
    searchRef.current?.focus();
  }
  const alertMessage = snapshotError
    ? snapshotAt ? "更新失败，当前显示上次读取的检测结果。" : "暂时无法读取检测结果，仍可打开站点。"
    : snapshotAt && missing ? `本次缺少 ${missing} 个站点的检测结果，其余结果已显示。`
    : "";
  const notice = alertMessage + (snapshotStale ? `检测结果已超过 ${STALE_DAYS} 天，请打开站点核实。` : "");
  return <div className="app-shell">
    <header className="topbar">
      <a href="./" className="brand" aria-label="MercuryHub 首页"><span className="brand-icon"><Clapperboard size={20} /></span><span>MercuryHub</span></a>
      <span className="brand-subtitle">影视资源导航</span>
      <button className={`help-toggle ${showHelp ? "selected" : ""}`} onClick={() => setShowHelp(v => !v)} aria-expanded={showHelp} aria-controls="check-help"><CircleHelp size={17} /><span>检测说明</span></button>
    </header>
    <main className="main-wrap">
      <section className="intro">
        <h1><span>好资源，直接抵达。</span><span className="short-title">影视资源导航</span></h1>
        <p>收录 {sites.length} 个影视站点，{searchableCount} 个支持片名搜索。</p>
      </section>
      {showHelp && <section id="check-help" className="help-panel"><h2>检测结果应该怎么看？</h2><p>检测由 GitHub Actions 定时执行。页面显示最近一次发布的结果，实际检测时间可在各站点的详情中查看。</p><p>检测网络与您当前的网络、代理和登录状态可能不同。“服务器访问成功”只表示入口返回成功响应，不保证资源可下载。“自动检测受限”表示检测请求被拒绝、需要安全验证或登录，浏览器可能仍可打开；它不等于网站不可用。超时和跨域跳转也请手动打开确认。</p></section>}
      <section className="workspace" aria-label="站点导航与检测">
        <div className="action-row">
          <div className="search-wrap">
            <div className="search-mode" role="group" aria-label="搜索方式">
              <button aria-pressed={byTitle} onClick={() => switchMode(true)}>搜片名</button>
              <button aria-pressed={!byTitle} onClick={() => switchMode(false)}>找站点</button>
            </div>
            <Search className="search-icon" size={19} aria-hidden />
            <input ref={searchRef} aria-label={byTitle ? "输入片名，选择站点搜索" : "搜索站点名称、网址或分类"}
              placeholder={byTitle ? "输入片名，选择站点搜索" : "搜索站名、网址或分类"}
              autoComplete="off" spellCheck={false} enterKeyHint="next" value={query}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") clearSearch();
                if (event.key === "Enter" && query.trim()) {
                  event.preventDefault();
                  document.querySelector<HTMLElement>(".open-button, .empty-state button")?.focus();
                }
              }} />
            {query && <button className="clear-button" onClick={() => clearSearch()} aria-label="清空搜索"><X size={17} /></button>}
          </div>
          <Select value={status} onValueChange={value => { setStatus(value); if (value !== status) trackAnalytics(statusEvents[value]); }}>
            <SelectTrigger className="status-select" aria-label="筛选检测状态"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">全部状态</SelectItem><SelectItem value="reachable">服务器访问成功</SelectItem><SelectItem value="issues">需要关注</SelectItem><SelectItem value="unchecked">尚未检测</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="filter-row">
          <Tabs value={category} onValueChange={value => { setCategory(value); if (value !== category) trackAnalytics(categoryEvents[value]); }} className="category-tabs">
            <TabsList aria-label="资源分类" className="category-list">
              {categories.map(item => <TabsTrigger key={item.id} value={item.id} className="category-tab" aria-controls="directory-results">
                <item.icon size={17} /><span>{item.label}</span><span className="tab-count">{item.id === "all" ? eligible.length : eligible.filter(site => site.categories.includes(item.id)).length}</span>
              </TabsTrigger>)}
            </TabsList>
          </Tabs>
          <div className="monitor-strip">
            <span className="network-label"><Clock3 size={15} />{snapshotAt ? `全站检测 · ${timeLabel(snapshotAt)}` : loadingSnapshot ? "读取检测结果中…" : "暂无检测结果"}</span>
            {snapshotAt && <div className="status-summary">
              <span><i className="dot reachable" />可达 {goodCount}</span><span><i className="dot restricted" />需关注 {issueCount}</span>
              {missing > 0 && <span>未检测 {missing}</span>}
            </div>}
          </div>
        </div>
        {notice && <div className="storage-notice" role="status">{notice}
          <button disabled={loadingSnapshot} onClick={() => retry.current?.()}>{loadingSnapshot ? "读取中…" : "重试"}</button>
        </div>}
        <div id="directory-results" role="tabpanel" aria-label={categories.find(c => c.id === category)?.label}>
          <div className="list-heading">
            <h2 aria-live="polite" aria-atomic="true">{title ? "选择搜索站点" : filtered ? "筛选结果" : "全部资源网站"}<span>{visible.length} 个</span></h2>
            {title ? <span>片名仅发送至所选站点</span> : <span>按星级从高到低<span className="new-tab"> · 新标签页打开</span></span>}
          </div>
          <div className="site-grid">{visible.map(site => {
            const result = Object.hasOwn(results, site.id) ? results[site.id] : undefined;
            const stale = !!result && now - Date.parse(result.checkedAt) > STALE_MS;
            const state = result?.state ?? "unchecked";
            const open = () => trackAnalytics(`打开资源 · ${site.name}`);
            const destination = title ? titleUrl(site.id, title) : site.url;
            if (!destination) return null;
            const link = {href: destination, onClick: open, onAuxClick: (event: React.MouseEvent) => { if (event.button === 1) open(); }, target: "_blank", rel: "noopener noreferrer"};
            return <article key={site.id} className="site-card" data-site-id={site.id}>
              <div className="card-head">
                <div className="site-title"><h3><a {...link}>{site.name}</a></h3><span>{new URL(site.url).hostname.replace(/^www\./, "")}</span></div>
                <div className="rating" role="img" aria-label={`站点星级 ${site.rating} 星，满分 5 星`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} strokeWidth={1.8} fill={index < site.rating ? "currentColor" : "none"} className={index < site.rating ? "star-filled" : "star-empty"} />)}</div>
              </div>
              <p className="site-description">{guide[site.id]?.[0] ?? site.categories.join("、")}</p>
              <div className="site-meta">
                <div className="site-tags">{site.categories.map(tag => <span key={tag}>{tag}</span>)}</div>
                <div className="site-capacity">收录时 <strong>{site.capacity.toLocaleString("zh-CN")} 部</strong></div>
              </div>
              <div className="card-actions"><a className="open-button" aria-label={title ? `在 ${site.name} 搜索《${title}》（新标签页）` : `打开 ${site.name}（新标签页）`} {...link}>{title ? "在此搜索" : "打开网站"}<ArrowUpRight size={16} /></a></div>
              <div className="check-area">
                <div className={`check-state ${state}`}>{state === "reachable" ? <Check size={15} /> : !result ? <Clock3 size={15} /> : <ShieldAlert size={15} />}
                  <span>{stale ? "历史 · " : ""}{!result && loadingSnapshot ? "正在读取" : labels[state]}</span>
                </div>
                {result && <details className="result-details">
                  <summary aria-label={`${site.name} 检测详情`}>检测详情</summary>
                  <p>{result.reason}</p>
                  <dl>
                    <div><dt>检测时间</dt><dd>{timeLabel(result.checkedAt)}</dd></div>
                    <div><dt>检测网络</dt><dd>{result.location}</dd></div>
                    {result.statusCode !== undefined && <div><dt>响应状态</dt><dd>HTTP {result.statusCode}</dd></div>}
                    <div><dt>请求耗时</dt><dd>{(result.durationMs / 1000).toFixed(2)} 秒</dd></div>
                    <div><dt>检查地址</dt><dd>{result.finalUrl}</dd></div>
                  </dl>
                </details>}
              </div>
            </article>;
          })}</div>
          {visible.length === 0 && <div className="empty-state"><Search size={28} />
            <h3>{title ? "当前筛选下没有支持片名直达的站点" : "没有找到匹配的站点"}</h3>
            {eligible.length ? <>
              <p>清除分类和检测状态后，可以选择其他站点。</p>
              <button onClick={clearFilters}>清除筛选</button>
            </> : <>
              <p>如果输入的是片名，可以直接切换到片名搜索。</p>
              <button onClick={() => { clearFilters(); switchMode(true); }}>按片名搜索</button>
              <button onClick={() => clearSearch(true)}>清除全部筛选</button>
            </>}
          </div>}
        </div>
      </section>
      <footer><span>MercuryHub</span><p>星级与容量为收录时记录。连接检测不代表资源可下载。</p></footer>
      <details className="help-panel">
        <summary style={{ cursor: "pointer", fontSize: 13 }}>隐私与统计设置</summary>
        <p>输入的片名只在当前页面中处理。打开搜索结果时，片名会随网址传给所选站点，并可能保留在浏览器历史记录中。</p>
        <p>本站使用 Umami 统计访问量、资源入口点击与筛选操作，帮助改进导航。不记录搜索内容、账号信息或网址参数，不使用追踪 Cookie，不启用会话录像或跨站追踪。来源只保留网站域名。</p>
        <p>统计请求会发送至 Umami 云端服务（服务器位于美国及欧盟）。服务会处理连接 IP 等信息以生成统计；本站后台不显示完整 IP 或个人身份。统计数据仅供站点维护者查看。</p>
        <p>浏览器启用“不追踪”或全局隐私控制时，本站自动停止统计。您也可以在此关闭；选择仅保存在当前浏览器，供以后访问时使用。</p>
        <p role="status">{analyticsPreference === "private" ? "当前浏览器已要求停止追踪，统计已关闭。" : analyticsPreference === "disabled" ? "您已关闭此浏览器的统计。" : analyticsPreference === "enabled" ? "统计已开启。" : "正在读取统计设置。"}{analyticsPreferenceMessage && ` ${analyticsPreferenceMessage}`}</p>
        <button type="button" className="help-toggle" disabled={analyticsPreference === "private" || analyticsPreference === "unknown"} onClick={toggleAnalytics} style={{ marginLeft: 0, background: "#fff" }}>{analyticsPreference === "disabled" ? "开启统计" : "关闭统计"}</button>
      </details>
    </main>
  </div>;
}
