// ── REWATCH QUEUE PAGE MODULE ────────────────────────────────────

import {
  esc,
  safeUrl,
  registerActions,
  getEpisodesWatched,
  getEpisodesTotal,
} from "../utils/helpers.js";

const REWATCH_ICON_SVG = `<svg class="rewatch-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"></path><path d="M3 11v-1a4 4 0 0 1 4-4h14"></path><path d="M7 22l-4-4 4-4"></path><path d="M21 13v1a4 4 0 0 1-4 4H3"></path></svg>`;

function formatShortDate(iso) {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStatusDotClass(status) {
  switch (status) {
    case "Plan to Watch":
      return "dot-ptw";
    case "Watching":
      return "dot-watch";
    case "Completed":
      return "dot-done";
    case "On Hold":
      return "dot-hold";
    case "Dropped":
      return "dot-drop";
    default:
      return "";
  }
}

export const renderRewatch = (window.renderRewatch = () => {
  const grid = document.getElementById("rewatchGrid");
  const sub = document.getElementById("rewatchSubtitle");
  const searchInput = document.getElementById("rewatchSearchInput");
  const clearBtn = document.getElementById("clearRewatchSearchBtn");
  const sortSelect = document.getElementById("rewatchSortBy");
  if (!grid) return;

  const qs = (searchInput ? searchInput.value : "").trim().toLowerCase();
  if (clearBtn) clearBtn.style.display = qs.length > 0 ? "flex" : "none";

  const allLib = window.library || [];
  const allMarked = allLib.filter((e) => Boolean(e.markedForRewatch));
  const totalLoggedRewatches = allLib.reduce(
    (sum, e) => sum + Math.max(0, parseInt(e.rewatchCount, 10) || 0),
    0,
  );

  let items = allMarked.filter((e) => {
    if (!qs) return true;
    const inTitle = (e.title || "").toLowerCase().includes(qs);
    const inType = (e.type || "").toLowerCase().includes(qs);
    const inStatus = (e.status || "").toLowerCase().includes(qs);
    const inGenres =
      Array.isArray(e.genres) &&
      e.genres.some((g) => String(g || "").toLowerCase().includes(qs));
    return inTitle || inType || inStatus || inGenres;
  });

  const sortBy = sortSelect?.value || "titleAZ";
  if (sortBy === "titleAZ") {
    items.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  } else if (sortBy === "tier") {
    const p = { S: 7, A: 6, B: 5, C: 4, D: 3, E: 2, F: 1, "": 0 };
    items.sort((a, b) => (p[b.tier || ""] ?? 0) - (p[a.tier || ""] ?? 0));
  } else if (sortBy === "rewatchCount") {
    items.sort(
      (a, b) =>
        (parseInt(b.rewatchCount, 10) || 0) -
          (parseInt(a.rewatchCount, 10) || 0) ||
        (a.title || "").localeCompare(b.title || ""),
    );
  } else if (sortBy === "year") {
    items.sort((a, b) => (b.year || 0) - (a.year || 0));
  } else {
    items.sort(
      (a, b) => new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0),
    );
  }

  if (sub) {
    const queuedText =
      allMarked.length === 1
        ? "1 title queued for rewatch"
        : `${allMarked.length} titles queued for rewatch`;
    const showingText =
      qs && items.length !== allMarked.length
        ? `Showing ${items.length} of ${allMarked.length}`
        : queuedText;
    const historySuffix =
      totalLoggedRewatches > 0
        ? ` · ${totalLoggedRewatches} ${totalLoggedRewatches === 1 ? "rewatch" : "rewatches"} logged across your Codex`
        : "";
    sub.textContent = `${showingText}${historySuffix}`;
  }

  if (allMarked.length === 0) {
    grid.classList.add("rewatch-grid-empty");
    grid.innerHTML = `
      <div class="rewatch-empty-state">
        <div class="rewatch-empty-orb" aria-hidden="true">${REWATCH_ICON_SVG}</div>
        <h3>Your rewatch queue is empty</h3>
        <button type="button" class="btn btn-primary" data-act="nav" data-page="library">Browse Library</button>
      </div>
    `;
    return;
  }

  if (items.length === 0) {
    grid.classList.add("rewatch-grid-empty");
    grid.innerHTML = `
      <div class="rewatch-empty-state">
        <div class="rewatch-empty-orb rewatch-empty-orb-muted" aria-hidden="true">🔍</div>
        <h3>No matching titles</h3>
        <p>None of your ${allMarked.length} queued rewatch ${allMarked.length === 1 ? "title matches" : "titles match"} "${esc(searchInput?.value || "")}".</p>
        <button type="button" class="btn btn-ghost" data-act="clearRewatchSearch">Clear Search</button>
      </div>
    `;
    return;
  }

  grid.classList.remove("rewatch-grid-empty");
  grid.innerHTML = items
    .map((e) => {
      const poster = safeUrl(e.poster);
      const safeId = esc(String(e.id || ""));
      const safeTitle = esc(e.title || "Untitled");
      const safeType = esc(e.type || "Anime");
      const safeStatus = esc(e.status || "Plan to Watch");
      const safeTier = esc(e.tier || "");
      const dotClass = getStatusDotClass(e.status);
      const watched = getEpisodesWatched(e);
      const total = getEpisodesTotal(e);
      const epText =
        e.type !== "Movie" && (watched > 0 || total > 0)
          ? `Ep ${watched}${total > 0 ? "/" + total : ""}`
          : "";
      const rewatchCount = Math.max(0, parseInt(e.rewatchCount, 10) || 0);
      const lastDate = formatShortDate(e.lastRewatchedAt);

      return `
        <article class="rewatch-card" tabindex="0" role="button" data-act="openDetail" data-id="${safeId}">
          <div class="rewatch-card-main">
            <div class="rewatch-card-poster">
              ${
                poster
                  ? `<img src="${esc(poster)}" alt="${safeTitle} poster" referrerpolicy="no-referrer" data-fallback="emoji" />`
                  : `<span aria-hidden="true">🎬</span>`
              }
            </div>
            <div class="rewatch-card-body">
              <div class="rewatch-card-header">
                <h3 class="rewatch-card-title" title="${safeTitle}">${safeTitle}</h3>
                ${e.tier ? `<span class="badge tier-${safeTier} rewatch-card-tier">${safeTier}</span>` : ""}
              </div>
              <div class="rewatch-card-meta">
                <span class="badge badge-type">${safeType}</span>
                <span class="rewatch-status-chip">
                  ${dotClass ? `<span class="status-dot ${dotClass}"></span>` : ""}
                  <span>${safeStatus}</span>
                </span>
                ${e.year ? `<span class="rewatch-meta-subtle">${esc(e.year)}</span>` : ""}
                ${epText ? `<span class="rewatch-meta-subtle">${esc(epText)}</span>` : ""}
              </div>
              ${
                rewatchCount > 0
                  ? `<div class="rewatch-history-line">
                      ${REWATCH_ICON_SVG}
                      <span>Rewatched ${rewatchCount}×${lastDate ? ` · Last ${esc(lastDate)}` : ""}</span>
                    </div>`
                  : `<div class="rewatch-history-line rewatch-history-fresh">First queued rewatch</div>`
              }
            </div>
          </div>
          <div class="rewatch-card-actions">
            <button
              type="button"
              class="btn btn-rewatch-done btn-sm"
              data-act="markRewatched"
              data-id="${safeId}"
              data-stop="1"
              title="Log rewatch count & date and clear from queue"
            >
              ✓ Rewatched
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              data-act="toggleRewatch"
              data-id="${safeId}"
              data-stop="1"
              title="Remove from rewatch list"
            >
              Remove
            </button>
          </div>
        </article>
      `;
    })
    .join("");
});

export const onRewatchSearchInput = (window.onRewatchSearchInput = () => {
  renderRewatch();
});

export const clearRewatchSearch = (window.clearRewatchSearch = () => {
  const input = document.getElementById("rewatchSearchInput");
  if (input) {
    input.value = "";
    input.focus();
  }
  renderRewatch();
});

registerActions({
  clearRewatchSearch: () => clearRewatchSearch(),
});
