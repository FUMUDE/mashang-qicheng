import test from "node:test";
import assert from "node:assert/strict";
import { commandCategories, commands, platformCategories, platforms, roadmap } from "../data.js";

test("platform catalog is complete and unique", () => {
  assert.equal(platforms.length, 25);
  assert.equal(new Set(platforms.map((item) => item.id)).size, platforms.length);
  assert.equal(new Set(platforms.map((item) => item.url)).size, platforms.length);
  assert.deepEqual(platformCategories, ["全部", "综合", "前端", "Python", "C/C++", "Java", "算法", "数据库", "工具"]);
  for (const platform of platforms) {
    assert.ok(platformCategories.includes(platform.category), `${platform.name} has a valid category`);
    assert.match(platform.url, /^https:\/\//, `${platform.name} uses HTTPS`);
    assert.ok(platform.description.length >= 20, `${platform.name} has a useful description`);
    assert.ok(platform.tags.length >= 2, `${platform.name} has tags`);
  }
});

test("every platform direction has learning resources", () => {
  for (const category of platformCategories.slice(1)) {
    assert.ok(platforms.some((item) => item.category === category), `${category} has at least one platform`);
  }
});

test("command cheatsheet contains six categories and unique records", () => {
  assert.equal(commands.length, 46);
  assert.equal(new Set(commands.map((item) => item.id)).size, commands.length);
  assert.deepEqual(commandCategories, ["全部", "Git", "Linux", "Python", "C/C++", "Java", "SQL"]);
  for (const category of commandCategories.slice(1)) {
    assert.ok(commands.filter((item) => item.category === category).length >= 6, `${category} has at least six commands`);
  }
  for (const command of commands) {
    assert.ok(command.command.trim().length > 0);
    assert.ok(command.title.trim().length > 0);
    assert.ok(command.desc.trim().length > 0);
  }
});

test("dangerous commands carry an explicit caution note", () => {
  assert.ok(commands.find((item) => item.id === "linux-rm")?.note);
  assert.ok(commands.find((item) => item.id === "sql-delete")?.note);
});

test("roadmap has four ordered stages with concrete outcomes", () => {
  assert.equal(roadmap.length, 4);
  assert.deepEqual(roadmap.map((item) => item.step), ["01", "02", "03", "04"]);
  for (const stage of roadmap) {
    assert.equal(stage.tasks.length, 3);
    assert.ok(stage.output.length > 5);
    assert.ok(stage.duration.length > 0);
  }
});
