import {test} from "node:test";
import assert from "node:assert/strict";
import {guide, matches} from "../lib/directory.ts";
import sites from "../lib/sites.json" with {type:"json"};

test("all listed sites have a description and match their own name and URL",()=>{
  for(const site of sites) {
    assert.ok(guide[site.id][0]);
    assert.ok(matches(site,site.name));
    assert.ok(matches(site,site.url));
  }
});
test("category names, common aliases and input variants",()=>{
  const ids = term => sites.filter(s=>matches(s,term)).map(s=>s.id);
  assert.deepEqual(ids("　Ｂ站 "),["bilibili"]);
  assert.deepEqual(ids("AnimeGarden"),["animes"]);
  assert.deepEqual(ids("VCB studio"),["vcb"]);
  assert.deepEqual(ids("星际穿越"),[]);
  for(const [value, category] of [["动画资源","动画"],["动漫","动画"],["真人影视","真人"]])
    assert.deepEqual(ids(value),sites.filter(s=>s.categories.includes(category)).map(s=>s.id));
});
