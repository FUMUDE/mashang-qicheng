import { commandCategories, commands, platformCategories, platforms, roadmap } from "./data.js";

const STORAGE_KEYS = {
  favorites: "devstart:favorites",
  theme: "devstart:theme",
  roadmap: "devstart:roadmap",
};

const state = {
  platformCategory: "全部",
  platformQuery: "",
  visiblePlatforms: 9,
  commandCategory: "Git",
  commandQuery: "",
  visibleCommands: 8,
  favorites: readStorage(STORAGE_KEYS.favorites, []),
  completedStages: readStorage(STORAGE_KEYS.roadmap, []),
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The page still works in memory if storage is unavailable.
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const ICONS = {
  external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.78 5.63 6.22.9-4.5 4.39 1.06 6.2L12 17.2l-5.56 2.92 1.06-6.2L3 9.53l6.22-.9L12 3Z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M8 10v8M12 10v8M16 10v8M7 7l1 13h8l1-13"/></svg>',
};

/* Global UI */

let toastTimer = null;
function showToast(message) {
  const toast = $("#toast");
  $("#toastText").textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function setStats() {
  $("#platformStat").textContent = String(platforms.length);
  $("#commandStat").textContent = String(commands.length);
  $("#roadmapStat").textContent = String(roadmap.length);
}

function initTheme() {
  const stored = readStorage(STORAGE_KEYS.theme, null);
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const initial = stored === "dark" || stored === "light" ? stored : prefersDark ? "dark" : "light";
  applyTheme(initial);
  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    writeStorage(STORAGE_KEYS.theme, next);
    showToast(next === "dark" ? "已切换到深色主题" : "已切换到浅色主题");
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = $("#themeToggle");
  toggle.setAttribute("aria-label", theme === "light" ? "切换到深色模式" : "切换到浅色模式");
  $('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f7f8fa" : "#0f131a");
}

function initMobileMenu() {
  const button = $("#mobileMenuButton");
  const panel = $("#mobilePanel");
  const close = () => {
    panel.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "打开导航菜单");
    document.body.classList.remove("menu-open");
  };
  button.addEventListener("click", () => {
    const open = !panel.classList.contains("is-open");
    panel.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    document.body.classList.toggle("menu-open", open);
  });
  $$("a, button", panel).forEach((item) => item.addEventListener("click", close));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 880) close();
  });
}

function initScrollEffects() {
  const header = $("#siteHeader");
  const bar = $("#scrollProgressBar");
  const backTop = $("#backTop");
  let scheduled = false;
  const update = () => {
    const top = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    header.classList.toggle("is-scrolled", top > 18);
    bar.style.width = `${Math.min(100, (top / max) * 100)}%`;
    backTop.classList.toggle("is-visible", top > 520);
    scheduled = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!scheduled) {
        scheduled = true;
        window.requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  update();
  backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const navLinks = $$("[data-nav]");
  const sections = navLinks.map((link) => $(`#${link.dataset.nav}`)).filter(Boolean);
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) {
        navLinks.forEach((link) => link.classList.remove("is-active"));
        return;
      }
      navLinks.forEach((link) => link.classList.toggle("is-active", link.dataset.nav === visible.target.id));
    },
    { rootMargin: "-18% 0px -58% 0px", threshold: [0.04, 0.2, 0.45] },
  );
  sections.forEach((section) => observer.observe(section));
}

function initReveal() {
  const items = $$(".reveal");
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 },
  );
  items.forEach((item) => observer.observe(item));
}

/* Platform directory */

function filteredPlatforms() {
  const query = state.platformQuery.trim().toLowerCase();
  return platforms.filter((platform) => {
    const inCategory = state.platformCategory === "全部" || platform.category === state.platformCategory;
    const haystack = [platform.name, platform.abbr, platform.category, platform.description, platform.level, platform.access, ...platform.tags]
      .join(" ")
      .toLowerCase();
    return inCategory && (!query || haystack.includes(query));
  });
}

function renderPlatformFilters() {
  $("#platformFilters").innerHTML = platformCategories
    .map((category) => {
      const count = category === "全部" ? platforms.length : platforms.filter((item) => item.category === category).length;
      return `<button class="filter-chip ${state.platformCategory === category ? "is-active" : ""}" type="button" data-category="${category}" aria-pressed="${state.platformCategory === category}">${category}<span>${count}</span></button>`;
    })
    .join("");
}

function renderPlatforms() {
  const grid = $("#platformGrid");
  const list = filteredPlatforms();
  const visible = list.slice(0, state.visiblePlatforms);
  $("#platformCount").innerHTML = `当前显示 <strong>${visible.length}</strong> / ${list.length} 个${state.platformCategory === "全部" ? "" : state.platformCategory + "方向"}平台`;
  $("#platformEmpty").hidden = list.length !== 0;
  grid.hidden = list.length === 0;
  const more = $("#platformMore");
  more.hidden = list.length <= visible.length;
  more.textContent = `展开更多平台（还有 ${Math.max(0, list.length - visible.length)} 个）`;
  grid.innerHTML = visible
    .map(
      (platform, index) => `
        <article class="platform-card" data-id="${platform.id}" data-tone="${platform.tone}" style="animation-delay:${Math.min(index, 8) * 35}ms">
          <div class="platform-card__top">
            <span class="platform-icon" aria-hidden="true">${escapeHtml(platform.abbr)}</span>
            <div class="platform-card__tools">
              <span class="access-badge ${platform.access === "国际站点" ? "is-global" : ""}">${platform.access}</span>
              <button class="card-favorite ${state.favorites.includes(platform.id) ? "is-favorite" : ""}" type="button" data-favorite="${platform.id}" aria-label="${state.favorites.includes(platform.id) ? "取消收藏" : "收藏"}${platform.name}" aria-pressed="${state.favorites.includes(platform.id)}">${ICONS.star}</button>
            </div>
          </div>
          <h3>${platform.name}</h3>
          <p>${platform.description}</p>
          <div class="platform-tags">${platform.tags.map((tag) => `<span>${tag}</span>`).join("")}</div>
          <footer class="platform-card__footer">
            <span class="platform-level"><i></i>${platform.level} · ${platform.category}</span>
            <a class="platform-link" href="${platform.url}" target="_blank" rel="noopener noreferrer" aria-label="访问${platform.name}，将在新窗口打开">访问网站${ICONS.external}</a>
          </footer>
        </article>`,
    )
    .join("");
}

function initPlatforms() {
  renderPlatformFilters();
  renderPlatforms();
  const search = $("#platformSearch");
  const clear = $("#clearPlatformSearch");

  $("#platformFilters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    state.platformCategory = button.dataset.category;
    state.visiblePlatforms = 9;
    renderPlatformFilters();
    renderPlatforms();
  });

  search.addEventListener("input", () => {
    state.platformQuery = search.value;
    state.visiblePlatforms = 9;
    clear.hidden = !search.value;
    renderPlatforms();
  });

  clear.addEventListener("click", () => {
    search.value = "";
    state.platformQuery = "";
    state.visiblePlatforms = 9;
    clear.hidden = true;
    renderPlatforms();
    search.focus();
  });

  $("#platformGrid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-favorite]");
    if (button) toggleFavorite(button.dataset.favorite);
  });

  $("#platformMore").addEventListener("click", () => {
    state.visiblePlatforms += 9;
    renderPlatforms();
  });

  $("#resetPlatformFilters").addEventListener("click", () => {
    state.platformCategory = "全部";
    state.platformQuery = "";
    state.visiblePlatforms = 9;
    search.value = "";
    clear.hidden = true;
    renderPlatformFilters();
    renderPlatforms();
    search.focus();
  });
}

/* Favorites */

function toggleFavorite(id) {
  const platform = platforms.find((item) => item.id === id);
  if (!platform) return;
  const wasFavorite = state.favorites.includes(id);
  state.favorites = wasFavorite ? state.favorites.filter((item) => item !== id) : [...state.favorites, id];
  writeStorage(STORAGE_KEYS.favorites, state.favorites);
  renderPlatforms();
  updateFavoriteCount();
  if (!$("#favoritesLayer").hidden) renderFavorites();
  showToast(wasFavorite ? `已取消收藏「${platform.name}」` : `已收藏「${platform.name}」`);
}

function updateFavoriteCount() {
  $("#favoriteCount").textContent = String(state.favorites.length);
  $("#favoriteEntry").setAttribute("aria-label", `打开我的收藏，当前 ${state.favorites.length} 个`);
}

function renderFavorites() {
  const list = $("#favoritesList");
  const items = state.favorites.map((id) => platforms.find((item) => item.id === id)).filter(Boolean);
  if (items.length === 0) {
    list.innerHTML = `
      <div class="drawer-empty">
        <span>${ICONS.star}</span>
        <strong>收藏夹还是空的</strong>
        <p>在学习平台卡片右上角点一下星标，常用的网站就会出现在这里。</p>
      </div>`;
    return;
  }
  list.innerHTML = items
    .map(
      (platform) => `
        <article class="favorite-item" data-tone="${platform.tone}">
          <span class="platform-icon" aria-hidden="true">${escapeHtml(platform.abbr)}</span>
          <div class="favorite-item__copy">
            <strong>${platform.name}</strong>
            <small>${platform.category} · ${platform.level}</small>
          </div>
          <a class="favorite-item__link" href="${platform.url}" target="_blank" rel="noopener noreferrer" aria-label="访问${platform.name}">${ICONS.external}</a>
          <button class="favorite-item__remove" type="button" data-remove-favorite="${platform.id}" aria-label="取消收藏${platform.name}">${ICONS.trash}</button>
        </article>`,
    )
    .join("");
}

function initFavorites() {
  updateFavoriteCount();
  const layer = $("#favoritesLayer");
  let previousFocus = null;
  const open = () => {
    previousFocus = document.activeElement;
    renderFavorites();
    layer.hidden = false;
    document.body.classList.add("drawer-open");
    window.setTimeout(() => $("#favoritesClose").focus(), 0);
  };
  const close = () => {
    if (layer.hidden) return;
    layer.hidden = true;
    document.body.classList.remove("drawer-open");
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  };
  $("#favoriteEntry").addEventListener("click", open);
  $("#mobileFavorites").addEventListener("click", () => {
    $("#mobileMenuButton").click();
    open();
  });
  $("#footerFavorites").addEventListener("click", open);
  $("#favoritesClose").addEventListener("click", close);
  $("#favoritesBackdrop").addEventListener("click", close);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  $("#favoritesList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-favorite]");
    if (button) toggleFavorite(button.dataset.removeFavorite);
  });
}

/* Command cheatsheet */

function filteredCommands() {
  const query = state.commandQuery.trim().toLowerCase();
  return commands.filter((item) => {
    const inCategory = state.commandCategory === "全部" || item.category === state.commandCategory;
    const haystack = `${item.category} ${item.command} ${item.title} ${item.desc}`.toLowerCase();
    return inCategory && (!query || haystack.includes(query));
  });
}

function renderCommandCategories() {
  $("#commandCategories").innerHTML = commandCategories
    .map((category) => {
      const count = category === "全部" ? commands.length : commands.filter((item) => item.category === category).length;
      return `<button class="command-tab ${state.commandCategory === category ? "is-active" : ""}" type="button" role="tab" aria-selected="${state.commandCategory === category}" data-command-category="${category}"><span style="order:2">${count}</span>${category}</button>`;
    })
    .join("");
}

function renderCommands() {
  const list = filteredCommands();
  const visible = list.slice(0, state.visibleCommands);
  const container = $("#commandList");
  $("#commandCount").innerHTML = `当前显示 <strong>${visible.length}</strong> / ${list.length} 条命令`;
  $("#commandEmpty").hidden = list.length !== 0;
  container.hidden = list.length === 0;
  $("#commandMore").hidden = list.length <= visible.length;
  $("#commandMore").textContent = `展开更多命令（还有 ${Math.max(0, list.length - visible.length)} 条）`;
  container.innerHTML = visible
    .map(
      (item, index) => `
        <article class="command-card" data-command-id="${item.id}" style="animation-delay:${Math.min(index, 6) * 25}ms">
          <div>
            <div class="command-card__head">
              <span class="command-card__category">${item.category}</span>
              <h3>${item.title}</h3>
              ${item.hot ? '<span class="hot-badge">高频</span>' : ""}
            </div>
            <pre class="command-code">${escapeHtml(item.command)}</pre>
            <p class="command-desc">${item.desc}${item.note ? `<span class="command-note">${item.note}</span>` : ""}</p>
          </div>
          <button class="copy-command" type="button" data-copy="${item.id}" aria-label="复制命令：${escapeHtml(item.command)}">${ICONS.copy}<span>复制</span></button>
        </article>`,
    )
    .join("");
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the selection-based fallback.
    }
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand("copy");
  } catch {
    success = false;
  }
  textarea.remove();
  return success;
}

function initCommands() {
  renderCommandCategories();
  renderCommands();
  const search = $("#commandSearch");
  const clear = $("#clearCommandSearch");
  const more = $("#commandMore");

  $("#commandCategories").addEventListener("click", (event) => {
    const button = event.target.closest("[data-command-category]");
    if (!button) return;
    state.commandCategory = button.dataset.commandCategory;
    state.visibleCommands = 8;
    renderCommandCategories();
    renderCommands();
  });

  search.addEventListener("input", () => {
    state.commandQuery = search.value;
    state.visibleCommands = 8;
    clear.hidden = !search.value;
    renderCommands();
  });

  clear.addEventListener("click", () => {
    search.value = "";
    state.commandQuery = "";
    state.visibleCommands = 8;
    clear.hidden = true;
    renderCommands();
    search.focus();
  });

  more.addEventListener("click", () => {
    state.visibleCommands += 8;
    renderCommands();
  });

  $("#resetCommandFilters").addEventListener("click", () => {
    state.commandCategory = "全部";
    state.commandQuery = "";
    state.visibleCommands = 8;
    search.value = "";
    clear.hidden = true;
    renderCommandCategories();
    renderCommands();
    search.focus();
  });

  $("#commandList").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    const item = commands.find((entry) => entry.id === button.dataset.copy);
    if (!item) return;
    const success = await copyText(item.command);
    if (success) {
      button.classList.add("is-copied");
      button.innerHTML = `${ICONS.check}<span>已复制</span>`;
      showToast(`已复制：${item.title}`);
      window.setTimeout(() => {
        if (!button.isConnected) return;
        button.classList.remove("is-copied");
        button.innerHTML = `${ICONS.copy}<span>复制</span>`;
      }, 1500);
    } else {
      showToast("浏览器阻止了自动复制，请手动选择命令");
    }
  });
}

/* Roadmap */

function renderRoadmap() {
  $("#roadmapList").innerHTML = roadmap
    .map((stage) => {
      const complete = state.completedStages.includes(stage.id);
      return `
        <article class="roadmap-card ${complete ? "is-complete" : ""}" data-stage="${stage.id}" data-tone="${stage.tone}">
          <div class="roadmap-card__top">
            <span class="roadmap-step">${stage.step}</span>
            <span class="roadmap-duration">${stage.duration}</span>
          </div>
          <h3>${stage.title}</h3>
          <p class="roadmap-card__summary">${stage.summary}</p>
          <ul class="roadmap-tasks">${stage.tasks.map((task) => `<li>${task}</li>`).join("")}</ul>
          <div class="roadmap-output"><span>阶段小作品</span><strong>${stage.output}</strong></div>
          <button class="roadmap-toggle" type="button" data-roadmap-toggle="${stage.id}" aria-pressed="${complete}">
            <span>${complete ? "✓" : ""}</span>${complete ? "已完成，继续保持" : "标记这一阶段已完成"}
          </button>
        </article>`;
    })
    .join("");
  updateRoadmapProgress();
}

function updateRoadmapProgress() {
  const completed = roadmap.filter((stage) => state.completedStages.includes(stage.id)).length;
  const percent = Math.round((completed / roadmap.length) * 100);
  $("#roadmapProgressText").textContent = `${completed} / ${roadmap.length} 阶段已完成`;
  $("#roadmapProgressPercent").textContent = `${percent}%`;
  $("#roadmapProgressBar").style.width = `${percent}%`;
  $(".roadmap-progress__bar").setAttribute("aria-valuenow", String(completed));
}

function initRoadmap() {
  renderRoadmap();
  $("#roadmapList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-roadmap-toggle]");
    if (!button) return;
    const id = button.dataset.roadmapToggle;
    const wasComplete = state.completedStages.includes(id);
    state.completedStages = wasComplete
      ? state.completedStages.filter((item) => item !== id)
      : [...state.completedStages, id];
    writeStorage(STORAGE_KEYS.roadmap, state.completedStages);
    renderRoadmap();
    const allDone = roadmap.every((stage) => state.completedStages.includes(stage.id));
    showToast(allDone ? "四个阶段全部点亮，去做出你的作品吧" : wasComplete ? "已恢复为未完成" : "阶段已点亮，进度已保存");
  });
}

/* Global search */

function buildSearchResults(rawQuery) {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];
  const platformResults = platforms
    .filter((platform) =>
      [platform.name, platform.category, platform.description, platform.level, ...platform.tags].join(" ").toLowerCase().includes(query),
    )
    .slice(0, 3)
    .map((platform) => ({
      type: "platform",
      id: platform.id,
      badge: platform.abbr,
      title: platform.name,
      subtitle: `${platform.category} · ${platform.description}`,
      label: "学习平台",
    }));
  const commandResults = commands
    .filter((item) => `${item.category} ${item.command} ${item.title} ${item.desc}`.toLowerCase().includes(query))
    .slice(0, 4)
    .map((item) => ({
      type: "command",
      id: item.id,
      badge: item.category,
      title: item.title,
      subtitle: item.command,
      label: "常用命令",
    }));
  return [...platformResults, ...commandResults];
}

function initGlobalSearch() {
  const input = $("#globalSearch");
  const results = $("#searchResults");
  let currentResults = [];
  let activeIndex = -1;

  const close = () => {
    results.hidden = true;
    input.setAttribute("aria-expanded", "false");
    activeIndex = -1;
  };

  const setActive = (index) => {
    const buttons = $$(".search-result", results);
    if (buttons.length === 0) return;
    activeIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((button, buttonIndex) => {
      button.classList.toggle("is-active", buttonIndex === activeIndex);
      button.setAttribute("aria-selected", String(buttonIndex === activeIndex));
    });
    buttons[activeIndex].scrollIntoView({ block: "nearest" });
  };

  const render = () => {
    currentResults = buildSearchResults(input.value);
    input.setAttribute("aria-expanded", "true");
    results.hidden = false;
    activeIndex = -1;
    if (currentResults.length === 0) {
      results.innerHTML = '<p class="search-result-empty">没有找到匹配项，试试“Python”“Git”或“提交”。</p>';
      return;
    }
    results.innerHTML = currentResults
      .map(
        (item, index) => `
          <button class="search-result" type="button" role="option" aria-selected="false" data-result-index="${index}">
            <span class="search-result__badge ${item.type === "command" ? "search-result__badge--cmd" : ""}">${escapeHtml(item.badge)}</span>
            <span class="search-result__copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.subtitle)}</small></span>
            <span class="search-result__type">${item.label}</span>
          </button>`,
      )
      .join("");
  };

  const activate = (item) => {
    close();
    if (item.type === "platform") {
      state.platformCategory = "全部";
      state.platformQuery = "";
      state.visiblePlatforms = platforms.length;
      $("#platformSearch").value = "";
      $("#clearPlatformSearch").hidden = true;
      renderPlatformFilters();
      renderPlatforms();
      const card = $(`.platform-card[data-id="${item.id}"]`);
      card?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => card?.classList.add("is-flash"), 450);
    } else {
      const command = commands.find((entry) => entry.id === item.id);
      if (!command) return;
      state.commandCategory = command.category;
      state.commandQuery = "";
      state.visibleCommands = 10;
      $("#commandSearch").value = "";
      $("#clearCommandSearch").hidden = true;
      renderCommandCategories();
      renderCommands();
      const row = $(`.command-card[data-command-id="${item.id}"]`);
      row?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => row?.classList.add("is-flash"), 450);
    }
  };

  input.addEventListener("input", render);
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.hidden) render();
      setActive(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(activeIndex - 1);
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      activate(currentResults[activeIndex]);
    } else if (event.key === "Escape") {
      close();
    }
  });
  results.addEventListener("click", (event) => {
    const button = event.target.closest("[data-result-index]");
    if (button) activate(currentResults[Number(button.dataset.resultIndex)]);
  });
  $$("[data-search]").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = button.dataset.search;
      render();
      input.focus();
    });
  });
  document.addEventListener("click", (event) => {
    if (!$("#globalSearchWrap").contains(event.target)) close();
  });
  document.addEventListener("keydown", (event) => {
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "") || document.activeElement?.isContentEditable;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      input.focus();
      input.select();
      if (input.value.trim()) render();
    } else if (event.key === "/" && !typing) {
      event.preventDefault();
      $("#commandSearch").focus();
    }
  });
}

/* Boot */

function init() {
  setStats();
  initTheme();
  initMobileMenu();
  initScrollEffects();
  initReveal();
  initPlatforms();
  initFavorites();
  initCommands();
  initRoadmap();
  initGlobalSearch();
}

init();
