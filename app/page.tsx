"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Check, ChevronDown, CircleHelp, Clapperboard, Clock3, Film, Globe2, Search, ShieldAlert, Sparkles, Star, X } from "lucide-react";
import sites from "@/lib/sites.json";
import { useCheckSnapshot } from "./use-check-snapshot";

const STALE_DAYS = 8;
const STALE_MS = STALE_DAYS * 24 * 60 * 60_000;
const labels: Record<string, string> = { reachable: "请求成功", restricted: "自动检测受限", failed: "本次连接失败", error: "本次响应异常", review: "需人工确认", unchecked: "未检测" };
const categories = [{ id: "all", label: "全部站点", icon: Globe2 }, { id: "真人", label: "真人影视", icon: Film }, { id: "动画", label: "动画资源", icon: Sparkles }];
const rankedSites = [...sites].sort((a, b) => b.rating - a.rating).map(site => ({
  ...site,
  domain: new URL(site.url).hostname.replace(/^www\./, ""),
  searchText: `${site.name} ${site.url} ${site.categories.join(" ")} ${categories.filter(item => site.categories.includes(item.id)).map(item => item.label).join(" ")}`.toLowerCase(),
}));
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
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [showHelp, setShowHelp] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const { snapshot, loading, error, now, retry } = useCheckSnapshot();
  const results = snapshot?.results;
  const missingCount = snapshot?.missingCount ?? sites.length;
  const initialLoading = loading && !snapshot;

  function clearSearch() {
    setQuery("");
    searchInput.current?.focus();
  }

  const searchTerm = query.trim().toLowerCase();
  const visible = useMemo(() => rankedSites.filter(site => {
    const textMatch = site.searchText.includes(searchTerm);
    const categoryMatch = category === "all" || site.categories.includes(category);
    const state = results?.[site.id]?.state;
    const statusMatch = status === "all" || (status === "unchecked" ? !state : status === "issues" ? !!state && state !== "reachable" : state === status);
    return textMatch && categoryMatch && statusMatch;
  }), [searchTerm, category, status, results]);
  const goodCount = Object.values(results ?? {}).filter(r => r.state === "reachable").length;
  const issueCount = sites.length - missingCount - goodCount;
  const snapshotStale = !!snapshot && now - Date.parse(snapshot.generatedAt) > STALE_MS;
  return <div className="app-shell">
    <header className="topbar"><a href="./" className="brand" aria-label="MercuryHub 首页"><span className="brand-icon"><Clapperboard size={20} /></span><span>MercuryHub</span></a><span className="brand-subtitle">影视资源导航</span><button className={`help-toggle ${showHelp ? "selected" : ""}`} onClick={() => setShowHelp(v => !v)} aria-expanded={showHelp} aria-controls="check-help"><CircleHelp size={17} /><span>检测说明</span></button></header>
    <main className="main-wrap">
      <section className="intro"><h1>好资源，直接抵达。</h1><p>按星级浏览 {sites.length} 个影视资源站点，选择入口即可打开。</p></section>
      <section id="check-help" className="help-panel" hidden={!showHelp}><h2>检测结果应该怎么看？</h2><p>GitHub Actions 每周二北京时间 10:00 开始检测。任务可能延迟，页面中的检测时间均为北京时间。</p><p>检测结果反映 GitHub 服务器当时的网络访问情况。“请求成功”表示入口返回成功响应，资源是否可用请在原站确认。遇到访问受限、超时或跨域跳转时，可以直接打开站点核实。</p></section>
      <section className="workspace" aria-label="站点导航与检测">
        <div className="action-row">
          <div className="search-wrap">
            <Search size={20} aria-hidden="true" />
            <input ref={searchInput} aria-label="搜索站点名称、网址或分类" placeholder="搜索站点名称、网址或分类…" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Escape" && query && !event.nativeEvent.isComposing) clearSearch(); }} />
            {query && <button type="button" onClick={clearSearch} aria-label="清空搜索"><X size={17} aria-hidden="true" /></button>}
          </div>
          <p className="check-policy" role="status">{snapshot ? <>最近检测 · <time dateTime={snapshot.generatedAt}>{timeLabel(snapshot.generatedAt)}</time></> : loading ? "正在读取检测结果…" : "暂无检测结果"}</p>
        </div>
        <div className="filter-row">
          <fieldset className="category-tabs">
            <legend className="sr-only">资源分类</legend>
            <div className="category-list">
              {categories.map(item => <label key={item.id}>
                <input className="sr-only" type="radio" name="resource-category" value={item.id} checked={category === item.id} onChange={() => { setCategory(item.id); trackAnalytics(categoryEvents[item.id]); }} />
                <span className="category-tab"><item.icon size={17} aria-hidden="true" /><span>{item.label}</span><span className="tab-count">{item.id === "all" ? sites.length : sites.filter(site => site.categories.includes(item.id)).length}</span></span>
              </label>)}
            </div>
          </fieldset>
          <div className="status-filter">
            <select className="status-select" aria-label="筛选检测状态" value={status} disabled={initialLoading} onChange={event => { setStatus(event.target.value); trackAnalytics(statusEvents[event.target.value]); }}>
              <option value="all">全部状态</option>
              <option value="reachable">请求成功</option>
              <option value="issues">需要关注</option>
              <option value="unchecked">尚未检测</option>
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </div>
        </div>
        {snapshot && <div className="monitor-strip"><span className="network-label"><Globe2 size={16} aria-hidden="true" />GitHub 定时检测</span><div className="status-summary"><span><i className="dot reachable" />成功 <b>{goodCount}</b></span><span><i className="dot restricted" />需关注 <b>{issueCount}</b></span><span><i className="dot unchecked" />未检测 <b>{missingCount}</b></span></div><span className="monitor-note">结果以检测时间为准</span></div>}
        {(error || (snapshot && missingCount > 0)) && <div className="snapshot-notice">
          <p role="status">{loading ? "正在重新读取检测结果…" : error ? snapshot ? "暂时无法更新检测结果，当前显示上次读取的记录。" : "暂时无法读取检测结果，站点链接仍可打开。" : `当前有 ${missingCount} 个站点缺少检测记录。`}</p>
          <button type="button" aria-disabled={loading} onClick={() => retry.current?.()}>重试</button>
        </div>}
        {snapshotStale && <p className="storage-notice" role="status">最近一次检测已超过 {STALE_DAYS} 天，结果可能过期，请手动打开网站核实。</p>}
        <div className="list-heading"><h2>{category === "all" ? "全部资源网站" : category === "真人" ? "真人影视" : "动画资源"}<span aria-hidden="true">{visible.length}</span></h2><span>按星级从高到低 · 新标签页打开</span></div>
        <p className="sr-only" role="status">显示 {visible.length} 个站点</p>
        <div className="site-grid">{visible.map(site => {
          const result = results?.[site.id];
          const stale = !!result && now - Date.parse(result.checkedAt) > STALE_MS;
          const state = result?.state ?? "unchecked";
          return <article key={site.id} className="site-card" data-site-id={site.id}>
            <div className="card-head"><div className="site-title"><h3><a href={site.url} onClick={() => trackAnalytics(`打开资源 · ${site.name}`)} onAuxClick={event => { if (event.button === 1) trackAnalytics(`打开资源 · ${site.name}`); }} target="_blank" rel="noopener noreferrer">{site.name}<span className="sr-only">（在新标签页打开）</span></a></h3><span>{site.domain}</span></div></div>
            <div className="rating" aria-label={`站点星级 ${site.rating} 星，满分 5 星`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} strokeWidth={1.8} fill={index < site.rating ? "currentColor" : "none"} className={index < site.rating ? "star-filled" : "star-empty"} />)}<span>{site.rating} 星</span></div>
            <div className="site-tags">{site.categories.map(tag => <span key={tag}>{tag}</span>)}</div>
            <div className="site-capacity">片库容量 <strong>{site.capacity.toLocaleString("zh-CN")} 部</strong></div>
            <div className="card-actions"><a className="open-button" href={site.url} onClick={() => trackAnalytics(`打开资源 · ${site.name}`)} onAuxClick={event => { if (event.button === 1) trackAnalytics(`打开资源 · ${site.name}`); }} target="_blank" rel="noopener noreferrer">打开网站<span className="sr-only">{`：${site.name}（在新标签页打开）`}</span><ArrowUpRight size={18} aria-hidden="true" /></a></div>
            <div className="check-area"><div className={`check-state ${state}`}>{state === "reachable" ? <Check size={15} /> : result ? <ShieldAlert size={15} /> : <Clock3 size={15} />}<span>{initialLoading ? "正在读取检测结果" : labels[state]}</span>{result?.statusCode && <span className="response-code">HTTP {result.statusCode}</span>}</div>{result && <p className="check-time">{stale && "历史 · "}<time dateTime={result.checkedAt}>{timeLabel(result.checkedAt)}</time></p>}</div>
            {state === "restricted" && <p className="check-time" style={{ marginTop: 6 }}>浏览器可能仍可打开，请手动确认。</p>}
            {result && <details className="result-details"><summary>检测详情</summary><p>{result.reason}</p><dl><div><dt>检测网络</dt><dd>{result.location}</dd></div><div><dt>请求耗时</dt><dd>{(result.durationMs / 1000).toFixed(2)} 秒</dd></div><div><dt>检查地址</dt><dd>{result.finalUrl}</dd></div></dl></details>}
          </article>;
        })}</div>
        {visible.length === 0 && <div className="empty-state"><Search size={28} aria-hidden="true" /><h3>没有找到匹配的站点</h3><p>换个关键词，或清除筛选再试。</p><button type="button" onClick={() => { clearSearch(); setCategory("all"); setStatus("all"); }}>清除全部筛选</button></div>}
      </section>
      <footer><span>MercuryHub</span><p>星级与容量为收录时记录。连接检测不代表资源可下载。</p></footer>
      <details className="help-panel">
        <summary style={{ cursor: "pointer", fontSize: 13 }}>隐私与统计设置</summary>
        <p>本站使用 Umami 统计访问量、资源入口点击与筛选操作，帮助改进导航。不记录搜索内容、账号信息或网址参数，不使用追踪 Cookie，不启用会话录像或跨站追踪。来源只保留网站域名。</p>
        <p>统计请求会发送至 Umami 云端服务（服务器位于美国及欧盟）。服务会处理连接 IP 等信息以生成统计；本站后台不显示完整 IP 或个人身份。统计数据仅供站点维护者查看。</p>
        <p>浏览器启用“不追踪”或全局隐私控制时，本站自动停止统计。您也可以在此关闭；选择仅保存在当前浏览器，供以后访问时使用。</p>
        <p role="status">{analyticsPreference === "private" ? "当前浏览器已要求停止追踪，统计已关闭。" : analyticsPreference === "disabled" ? "您已关闭此浏览器的统计。" : analyticsPreference === "enabled" ? "统计已开启。" : "正在读取统计设置。"}{analyticsPreferenceMessage && ` ${analyticsPreferenceMessage}`}</p>
        <button type="button" className="help-toggle" disabled={analyticsPreference === "private" || analyticsPreference === "unknown"} onClick={toggleAnalytics} style={{ marginLeft: 0, background: "#fff" }}>{analyticsPreference === "disabled" ? "开启统计" : "关闭统计"}</button>
      </details>
    </main>
  </div>;
}
