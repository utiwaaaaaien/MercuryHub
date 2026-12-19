import { test } from "node:test";
import assert from "node:assert/strict";
import { titleUrl, searchableCount } from "../lib/title-search.ts";
import sites from "../lib/sites.json" with { type: "json" };

test("only configured sites receive a title; whitespace never creates an external query", () => {
  assert.equal(searchableCount,7);
  assert.equal(sites.filter(s=>titleUrl(s.id,"月球旅行记")).length,searchableCount);
  for (const s of sites) assert.equal(titleUrl(s.id,"   "),null);
  for (const id of ["seedhub","fx57","constructor","unknown"]) assert.equal(titleUrl(id,"示例"),null);
});

test("round trip Chinese, punctuation and spaces as one query value", () => {
  const title="月球旅行记 / A+B & C?#剧场版";
  for(const [id,host,path,key] of [
    ["mini4k","mini4k.io","/search","text"],
    ["rb4k","rb4k.cn","/vod/search.html","wd"],
    ["pomo","pomo.mom","/","keyword"],
    ["easyoo","www.easyoo.cn","/","s"],
    ["bilibili","search.bilibili.com","/all","keyword"],
    ["animes","animes.garden","/resources/1","search"],
  ]) {
    const url=new URL(titleUrl(id," "+title+" "));
    assert.equal(url.origin,"https://"+host);
    assert.equal(url.pathname,path);
    assert.equal(url.searchParams.get(key),title);
    assert.equal(url.hash,"");
    assert.equal(url.searchParams.size,id==="easyoo"?2:1);
    if(id==="easyoo") assert.equal(url.searchParams.get("type"),"post");
  }
});

test("forum URL uses the site's byte escaping; omit unreliable inputs",()=>{
  assert.equal(titleUrl("suenen","月球 A-B_1"),"https://www.suenen.com/search-_E6_9C_88_E7_90_83_20A_2dB_5f1.htm");
  assert.equal(titleUrl("suenen","A&B"),null);
  assert.equal(titleUrl("mini4k","\ud800"),null);
});
