export const guide: Record<string, [string, ...string[]]> = {
  mini4k: ["按获奖片单、票房榜和评分选片", "迷你4k"],
  rb4k: ["按片名、演员或导演找片"],
  seedhub: ["查看影视和动漫的评分与简介", "sidhub", "seedog"],
  bitba: ["检索电影与电视剧", "比特吧"],
  pomo: ["4K 原盘电影"],
  hdduck: ["蓝光原盘与 3D 电影"],
  butailing: ["进入网址发布页后选择线路", "不太灵"],
  easyoo: ["4K 蓝光、HDR 与杜比视界"],
  trex: ["查找影视网盘资源"],
  animes: ["动画资源聚合与检索", "动漫花园", "动画花园"],
  dtsma: ["浏览 3D 与 4K 蓝光电影"],
  "4kbt": ["浏览 4K 电影与剧集"],
  "4k007": ["高清演唱会与 4K 纪录片"],
  vcb: ["查看动画压制项目与制作计划", "vcbs"],
  acgrip: ["按星期浏览番剧更新"],
  bilibili: ["在线观看番剧", "B站", "哔站", "哔哩", "bilibili"],
  suenen: ["网盘资源论坛的电影版块", "避难所"],
  fx57: ["电影、剧集、综艺与动漫", "枫叶"],
};
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[\s._·-]+/g, "");
export function matches(site: {name: string; id: string; url: string; categories: string[]}, query: string) {
  const key = normalize(query);
  if (!key) return true;
  if (["动画", "动漫", "动画资源", "动漫资源"].includes(key)) return site.categories.includes("动画");
  if (["真人", "真人影视", "真人资源"].includes(key)) return site.categories.includes("真人");
  return [site.name, site.url, ...site.categories, ...(guide[site.id] ?? [])].some(value => normalize(value).includes(key));
}
