/**
 * VeilNote Frontend Application
 * Clean localStorage persistence with an API_BASE data service layer
 * ready for a future Python + MySQL backend.
 */

const CONFIG = {
  API_BASE: "",
  STORAGE_KEY: "veilnote_problems_v2",
  ALIAS_KEY: "veilnote_alias_v2",
  VOTES_KEY: "veilnote_votes_v2",
  REPORT_THRESHOLD: 2
};

/* ---------- 1. ANONYMOUS ALIAS IDENTITY ---------- */
const ADJECTIVES = [
  "Quiet", "Calm", "Steady", "Silver", "Misty", "Gentle", "Clear",
  "Amber", "Breezy", "Still", "Humble", "Kind", "Warm", "Lucid", "Deep"
];

const NOUNS = [
  "River", "Pine", "Harbor", "Cedar", "Horizon", "Lantern", "Meadow",
  "Brook", "Pebble", "Compass", "Summit", "Canyon", "Breeze", "Willow", "Cloud"
];

function createRandomAlias() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${adj}${noun}_${num}`;
}

function getCurrentAlias() {
  let alias = localStorage.getItem(CONFIG.ALIAS_KEY);
  if (!alias) {
    alias = "QuietRiver_42";
    localStorage.setItem(CONFIG.ALIAS_KEY, alias);
  }
  return alias;
}

function rotateAlias() {
  const next = createRandomAlias();
  localStorage.setItem(CONFIG.ALIAS_KEY, next);
  return next;
}

/* ---------- 2. CONTENT SAFETY & LEETSPEAK NORMALIZATION ---------- */
const RESTRICTED_TERMS = [
  "fuck", "shit", "bitch", "asshole", "bastard", "dick", "cunt",
  "slut", "whore", "faggot", "nigger", "retard", "kys", "kill yourself"
];

function normalizeTextForFilter(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1|!/g, "i")
    .replace(/3/g, "e")
    .replace(/4|@/g, "a")
    .replace(/5|\$/g, "s")
    .replace(/7/g, "t")
    .replace(/8/g, "b")
    .replace(/[^a-z\s]/g, "");
}

function validateCleanContent(text) {
  const normalized = normalizeTextForFilter(text);
  const compact = normalized.replace(/\s+/g, "");

  for (const term of RESTRICTED_TERMS) {
    const compactTerm = term.replace(/\s+/g, "");
    const pattern = new RegExp(`\\b${term}\\b`, "i");
    if (pattern.test(normalized) || compact.includes(compactTerm)) {
      return {
        ok: false,
        message: "Please keep posts and guidance respectful and free of abusive or restricted language."
      };
    }
  }

  return { ok: true };
}

/* ---------- 3. SEED PROBLEMS & DATA SERVICE ---------- */
const STARTER_PROBLEMS = [
  {
    id: "p_101",
    alias: "SilverPine_18",
    category: "Career & Studies",
    title: "Stable analyst role vs. regret over turning down a smaller AI team",
    story:
      "I am three months into a predictable enterprise analyst role. The hours and pay are steady, yet most days go toward maintaining old spreadsheets. I passed on a smaller product team out of fear of instability. How do you know if this is normal early-career adjustment or a real mismatch?",
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
    helpful: 18,
    reports: 0,
    replies: [
      {
        id: "r_201",
        alias: "SteadyHarbor_64",
        text:
          "Set a clear six-to-nine-month window and use your steady hours to build small automation scripts or side prototypes. That turns routine tasks into concrete proof when you explore product teams later.",
        createdAt: Date.now() - 1000 * 60 * 60 * 8,
        helpful: 12,
        reports: 0
      }
    ]
  },
  {
    id: "p_102",
    alias: "MistyBrook_73",
    category: "Stress & Overthinking",
    title: "Replaying ordinary conversations at night and assuming people are annoyed",
    story:
      "After group calls or casual dinners, my mind replays sentences I said and looks for flaws—even when the mood seemed completely fine. It cuts into my sleep. What practical habits help quiet this loop?",
    createdAt: Date.now() - 1000 * 60 * 60 * 26,
    helpful: 29,
    reports: 0,
    replies: [
      {
        id: "r_202",
        alias: "CalmLantern_09",
        text:
          "Notice how rarely you remember awkward phrasing from other people—most folks are focused on their own day. Park lingering thoughts on paper next to your bed so you don't have to hold them in working memory at night.",
        createdAt: Date.now() - 1000 * 60 * 60 * 18,
        helpful: 21,
        reports: 0
      }
    ]
  },
  {
    id: "p_103",
    alias: "AmberCompass_55",
    category: "Life Decisions",
    title: "Relocating to a new city alone without an existing social circle",
    story:
      "I have a strong reason to move to a new city for better opportunities and lower living costs, but starting friendships from scratch when everyone seems settled makes me hesitate.",
    createdAt: Date.now() - 1000 * 60 * 60 * 44,
    helpful: 22,
    reports: 0,
    replies: []
  },
  {
    id: "p_104",
    alias: "GentleCedar_31",
    category: "Confidence & Growth",
    title: "Speaking up calmly in technical reviews without getting tense or over-explaining",
    story:
      "When I spot a risk or edge case in a discussion and someone pushes back fast, my chest tightens and I either go quiet or ramble. How can I state my point cleanly under pressure?",
    createdAt: Date.now() - 1000 * 60 * 60 * 68,
    helpful: 16,
    reports: 0,
    replies: []
  },
  {
    id: "p_105",
    alias: "ClearMeadow_84",
    category: "Relationships",
    title: "Friend only checks in during personal crises and disappears once things settle",
    story:
      "We have been friends for years, and I am happy to show up when they are stressed. Still, going weeks with no reply once their crisis passes makes the friendship feel one-sided.",
    createdAt: Date.now() - 1000 * 60 * 60 * 90,
    helpful: 26,
    reports: 0,
    replies: []
  }
];

function cloneSeed() {
  return JSON.parse(JSON.stringify(STARTER_PROBLEMS));
}

function readLocalProblems() {
  const stored = localStorage.getItem(CONFIG.STORAGE_KEY);
  if (!stored) {
    const initial = cloneSeed();
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  try {
    return JSON.parse(stored);
  } catch {
    const fallback = cloneSeed();
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(fallback));
    return fallback;
  }
}

const DataService = {
  async fetchProblems() {
    if (CONFIG.API_BASE) {
      const response = await fetch(`${CONFIG.API_BASE}/problems`);
      if (!response.ok) throw new Error("Failed to load problems from API.");
      const data = await response.json();
      const list = Array.isArray(data) ? data : (data.problems || []);

      return list.map((p) => {
        const rawReplies = Array.isArray(p.guidance)
          ? p.guidance
          : (Array.isArray(p.replies) ? p.replies : []);

        return {
          ...p,
          story: p.story ?? p.description ?? "",
          createdAt: p.createdAt ?? (p.created_at ? new Date(p.created_at).getTime() : Date.now()),
          helpful: p.helpful ?? p.helpful_count ?? 0,
          reports: p.reports ?? p.report_count ?? 0,
          replies: rawReplies.map((r) => ({
            ...r,
            text: r.text ?? r.content ?? "",
            createdAt: r.createdAt ?? (r.created_at ? new Date(r.created_at).getTime() : Date.now()),
            helpful: r.helpful ?? r.helpful_count ?? 0,
            reports: r.reports ?? r.report_count ?? 0
          }))
        };
      });
    }

    return readLocalProblems();
  },

  async persistProblems(problems) {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(problems));
  },

  async createProblem(payload) {
    if (CONFIG.API_BASE) {
      const response = await fetch(`${CONFIG.API_BASE}/problems`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alias: payload.alias,
          category: payload.category,
          title: payload.title,
          description: payload.story
        })
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to publish problem.");
      }
      return response.json();
    }

    const problems = readLocalProblems();
    const record = {
      id: `p_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      alias: payload.alias,
      category: payload.category,
      title: payload.title,
      story: payload.story,
      createdAt: Date.now(),
      helpful: 0,
      reports: 0,
      replies: []
    };
    problems.unshift(record);
    await this.persistProblems(problems);
    return record;
  },

  async createReply(problemId, payload) {
    if (CONFIG.API_BASE) {
      const response = await fetch(`${CONFIG.API_BASE}/problems/${problemId}/guidance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alias: payload.alias,
          content: payload.text
        })
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to publish guidance.");
      }
      return response.json();
    }

    const problems = readLocalProblems();
    const problem = problems.find((item) => String(item.id) === String(problemId));
    if (!problem) throw new Error("Problem not found.");

    const reply = {
      id: `r_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      alias: payload.alias,
      text: payload.text,
      createdAt: Date.now(),
      helpful: 0,
      reports: 0
    };

    problem.replies.push(reply);
    await this.persistProblems(problems);
    return reply;
  },

  async resetDemoData() {
    const fresh = cloneSeed();
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(fresh));
    localStorage.removeItem(CONFIG.VOTES_KEY);
    return fresh;
  }
};

/* ---------- 5. APPLICATION STATE & HELPERS ---------- */
const appState = {
  problems: [],
  category: "All",
  query: "",
  activeProblemId: null,
  expandedIds: new Set()
};

function loadVotes() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.VOTES_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveVotes(votes) {
  localStorage.setItem(CONFIG.VOTES_KEY, JSON.stringify(votes));
}

function formatRelativeTime(ms) {
  const minutes = Math.max(1, Math.floor((Date.now() - ms) / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function escapeText(value) {
  const span = document.createElement("span");
  span.textContent = String(value ?? "");
  return span.innerHTML;
}

function syncAliasLabels() {
  const alias = getCurrentAlias();
  const display = document.getElementById("aliasDisplay");
  const problemAlias = document.getElementById("problemModalAlias");
  const replyAlias = document.getElementById("replyModalAlias");
  if (display) display.textContent = alias;
  if (problemAlias) problemAlias.textContent = alias;
  if (replyAlias) replyAlias.textContent = alias;
}

function setFormError(elementId, message) {
  const box = document.getElementById(elementId);
  if (!box) return;
  if (!message) {
    box.textContent = "";
    box.classList.remove("is-visible");
  } else {
    box.textContent = message;
    box.classList.add("is-visible");
  }
}

function openDialog(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  if (typeof modal.showModal === "function" && !modal.open) {
    modal.showModal();
  }
  modal.classList.add("is-open");
}

function closeDialog(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove("is-open");
  if (typeof modal.close === "function" && modal.open) {
    modal.close();
  }
  if (id === "detailModal") appState.activeProblemId = null;
}

function closeAllDialogs() {
  document.querySelectorAll("dialog.modal, .modal-overlay").forEach((el) => {
    el.classList.remove("is-open");
    if (typeof el.close === "function" && el.open) {
      el.close();
    }
  });
  appState.activeProblemId = null;
}

/* ---------- 6. RENDERING ---------- */
function getVisibleProblems() {
  const q = appState.query.trim().toLowerCase();
  return appState.problems.filter((item) => {
    const matchCategory = appState.category === "All" || item.category === appState.category;
    const matchQuery =
      !q ||
      String(item.title || "").toLowerCase().includes(q) ||
      String(item.story || "").toLowerCase().includes(q) ||
      String(item.category || "").toLowerCase().includes(q);
    return matchCategory && matchQuery;
  });
}

function renderProblemFeed() {
  const grid = document.getElementById("problemFeed");
  const summary = document.getElementById("feedSummary");
  if (!grid || !summary) return;

  const items = getVisibleProblems();
  summary.textContent = `Showing ${items.length} ${items.length === 1 ? "problem" : "problems"}`;

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="empty-box">
        <p><strong>No problems match your current filter.</strong></p>
        <p>Try another category or keyword, or share a new anonymous problem.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = items
    .map((problem) => {
      const collapsed =
        problem.reports >= CONFIG.REPORT_THRESHOLD && !appState.expandedIds.has(problem.id);

      if (collapsed) {
        return `
          <article class="problem-card">
            <div class="collapsed-card">
              <span>Collapsed after safety reports.</span>
              <button type="button" class="btn btn-ghost btn-sm" data-expand-problem="${escapeText(problem.id)}">
                Show post
              </button>
            </div>
          </article>
        `;
      }

      return `
        <article class="problem-card">
          <div>
            <div class="card-top">
              <span class="category-badge">${escapeText(problem.category)}</span>
              <span class="timestamp">${escapeText(formatRelativeTime(problem.createdAt))}</span>
            </div>
            <h3 class="card-title" data-open-problem="${escapeText(problem.id)}">
              ${escapeText(problem.title)}
            </h3>
            <p class="card-excerpt">${escapeText(problem.story)}</p>
          </div>

          <div class="card-bottom">
            <span>by <strong>${escapeText(problem.alias)}</strong></span>
            <div class="card-metrics">
              <span>▲ ${Number(problem.helpful || 0)}</span>
              <span>💬 ${problem.replies.length}</span>
              <button type="button" class="btn btn-soft btn-sm" data-open-problem="${escapeText(problem.id)}">
                Open
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderDetailView(problemId) {
  const problem = appState.problems.find((p) => String(p.id) === String(problemId));
  if (!problem) return;

  appState.activeProblemId = problem.id;
  syncAliasLabels();

  const votes = loadVotes();
  const problemVoted = Boolean(votes[problem.id]);

  document.getElementById("detailBadge").textContent = problem.category;
  document.getElementById("detailMeta").textContent =
    `Posted by ${problem.alias} · ${formatRelativeTime(problem.createdAt)}`;

  document.getElementById("detailProblemBox").innerHTML = `
    <h2 id="detailHeading" class="detail-title">${escapeText(problem.title)}</h2>
    <p class="detail-story">${escapeText(problem.story)}</p>
    <div class="detail-actions">
      <button type="button" id="toggleProblemHelpfulBtn" class="btn btn-soft btn-sm ${problemVoted ? "is-active" : ""}">
        ▲ Helpful (${Number(problem.helpful || 0)})
      </button>
      <button type="button" id="reportProblemBtn" class="btn btn-danger-soft btn-sm">
        ⚑ Report (${Number(problem.reports || 0)})
      </button>
    </div>
  `;

  document.getElementById("repliesTitle").textContent = `Mentor guidance (${problem.replies.length})`;

  const repliesContainer = document.getElementById("repliesContainer");
  if (problem.replies.length === 0) {
    repliesContainer.innerHTML = `<p class="muted-small">No guidance replies yet. Add the first helpful perspective below.</p>`;
  } else {
    repliesContainer.innerHTML = problem.replies
      .map((reply) => {
        const replyCollapsed =
          reply.reports >= CONFIG.REPORT_THRESHOLD && !appState.expandedIds.has(reply.id);

        if (replyCollapsed) {
          return `
            <div class="collapsed-card">
              <span>Reply collapsed after safety reports.</span>
              <button type="button" class="btn btn-ghost btn-sm" data-expand-reply="${escapeText(reply.id)}">
                Show reply
              </button>
            </div>
          `;
        }

        const replyVoted = Boolean(votes[reply.id]);

        return `
          <div class="reply-item">
            <div class="reply-top">
              <span class="reply-alias">${escapeText(reply.alias)}</span>
              <span class="timestamp">${escapeText(formatRelativeTime(reply.createdAt))}</span>
            </div>
            <p class="reply-text">${escapeText(reply.text)}</p>
            <div class="reply-foot">
              <button
                type="button"
                class="btn btn-soft btn-sm ${replyVoted ? "is-active" : ""}"
                data-reply-helpful="${escapeText(reply.id)}"
              >
                ▲ Helpful (${Number(reply.helpful || 0)})
              </button>
              <button
                type="button"
                class="btn btn-danger-soft btn-sm"
                data-reply-report="${escapeText(reply.id)}"
              >
                ⚑ Report
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  openDialog("detailModal");
}

/* ---------- 7. EVENT LISTENERS ---------- */
function bindUIEvents() {
  document.getElementById("refreshAliasBtn")?.addEventListener("click", () => {
    rotateAlias();
    syncAliasLabels();
  });

  document.getElementById("categoryTabs")?.addEventListener("click", (event) => {
    const tab = event.target.closest(".pill-btn");
    if (!tab) return;

    document.querySelectorAll("#categoryTabs .pill-btn").forEach((btn) => {
      const isSelected = btn === tab;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });

    appState.category = tab.dataset.category || "All";
    renderProblemFeed();
  });

  document.getElementById("searchInput")?.addEventListener("input", (event) => {
    appState.query = event.target.value;
    renderProblemFeed();
  });

  document.getElementById("resetDemoBtn")?.addEventListener("click", async () => {
    appState.expandedIds.clear();
    appState.problems = await DataService.resetDemoData();
    renderProblemFeed();
  });

  document.getElementById("openProblemModalBtn")?.addEventListener("click", () => {
    syncAliasLabels();
    document.getElementById("problemForm")?.reset();
    const titleCount = document.getElementById("problemTitleCount");
    const storyCount = document.getElementById("problemStoryCount");
    if (titleCount) titleCount.textContent = "0 / 120";
    if (storyCount) storyCount.textContent = "0 / 1500";
    setFormError("problemError", "");
    openDialog("problemModal");
  });

  document.getElementById("problemTitle")?.addEventListener("input", (event) => {
    const counter = document.getElementById("problemTitleCount");
    if (counter) counter.textContent = `${event.target.value.length} / 120`;
  });

  document.getElementById("problemStory")?.addEventListener("input", (event) => {
    const counter = document.getElementById("problemStoryCount");
    if (counter) counter.textContent = `${event.target.value.length} / 1500`;
  });

  document.getElementById("replyText")?.addEventListener("input", (event) => {
    const counter = document.getElementById("replyTextCount");
    if (counter) counter.textContent = `${event.target.value.length} / 1200`;
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeDialog(btn.dataset.closeModal));
  });

  document.querySelectorAll("dialog.modal, .modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closeDialog(overlay.id);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAllDialogs();
  });

  document.getElementById("problemForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const category = document.getElementById("problemCategory").value;
    const title = document.getElementById("problemTitle").value.trim();
    const story = document.getElementById("problemStory").value.trim();

    if (title.length < 12) {
      setFormError("problemError", "Please enter a title of at least 12 characters.");
      return;
    }

    if (story.length < 30) {
      setFormError("problemError", "Please share at least 30 characters of context.");
      return;
    }

    const titleCheck = validateCleanContent(title);
    if (!titleCheck.ok) {
      setFormError("problemError", titleCheck.message);
      return;
    }

    const storyCheck = validateCleanContent(story);
    if (!storyCheck.ok) {
      setFormError("problemError", storyCheck.message);
      return;
    }

    setFormError("problemError", "");
    try {
      await DataService.createProblem({
        alias: getCurrentAlias(),
        category,
        title,
        story
      });

      appState.problems = await DataService.fetchProblems();
      renderProblemFeed();
      closeDialog("problemModal");
    } catch (err) {
      setFormError("problemError", err.message || "Could not publish problem.");
    }
  });

  document.getElementById("problemFeed")?.addEventListener("click", (event) => {
    const openBtn = event.target.closest("[data-open-problem]");
    if (openBtn) {
      setFormError("replyError", "");
      document.getElementById("replyForm")?.reset();
      const replyCount = document.getElementById("replyTextCount");
      if (replyCount) replyCount.textContent = "0 / 1200";
      renderDetailView(openBtn.dataset.openProblem);
      return;
    }

    const expandBtn = event.target.closest("[data-expand-problem]");
    if (expandBtn) {
      appState.expandedIds.add(expandBtn.dataset.expandProblem);
      renderProblemFeed();
    }
  });

  document.getElementById("detailProblemBox")?.addEventListener("click", async (event) => {
    const problem = appState.problems.find((item) => String(item.id) === String(appState.activeProblemId));
    if (!problem) return;

    if (event.target.closest("#toggleProblemHelpfulBtn")) {
      const votes = loadVotes();
      if (votes[problem.id]) {
        problem.helpful = Math.max(0, Number(problem.helpful || 0) - 1);
        delete votes[problem.id];
      } else {
        problem.helpful = Number(problem.helpful || 0) + 1;
        votes[problem.id] = true;
      }
      saveVotes(votes);
      await DataService.persistProblems(appState.problems);
      renderDetailView(problem.id);
      renderProblemFeed();
      return;
    }

    if (event.target.closest("#reportProblemBtn")) {
      problem.reports = Number(problem.reports || 0) + 1;
      await DataService.persistProblems(appState.problems);
      renderProblemFeed();
      closeDialog("detailModal");
    }
  });

  document.getElementById("repliesContainer")?.addEventListener("click", async (event) => {
    const problem = appState.problems.find((item) => String(item.id) === String(appState.activeProblemId));
    if (!problem) return;

    const helpfulBtn = event.target.closest("[data-reply-helpful]");
    if (helpfulBtn) {
      const reply = problem.replies.find((item) => String(item.id) === String(helpfulBtn.dataset.replyHelpful));
      if (!reply) return;

      const votes = loadVotes();
      if (votes[reply.id]) {
        reply.helpful = Math.max(0, Number(reply.helpful || 0) - 1);
        delete votes[reply.id];
      } else {
        reply.helpful = Number(reply.helpful || 0) + 1;
        votes[reply.id] = true;
      }
      saveVotes(votes);
      await DataService.persistProblems(appState.problems);
      renderDetailView(problem.id);
      return;
    }

    const reportBtn = event.target.closest("[data-reply-report]");
    if (reportBtn) {
      const reply = problem.replies.find((item) => String(item.id) === String(reportBtn.dataset.replyReport));
      if (!reply) return;

      reply.reports = Number(reply.reports || 0) + 1;
      await DataService.persistProblems(appState.problems);
      renderDetailView(problem.id);
      return;
    }

    const expandBtn = event.target.closest("[data-expand-reply]");
    if (expandBtn) {
      appState.expandedIds.add(expandBtn.dataset.expandReply);
      renderDetailView(problem.id);
    }
  });

  document.getElementById("replyForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!appState.activeProblemId) return;

    const text = document.getElementById("replyText").value.trim();

    if (text.length < 15) {
      setFormError("replyError", "Please write at least 15 characters of constructive guidance.");
      return;
    }

    const cleanResult = validateCleanContent(text);
    if (!cleanResult.ok) {
      setFormError("replyError", cleanResult.message);
      return;
    }

    setFormError("replyError", "");
    try {
      await DataService.createReply(appState.activeProblemId, {
        alias: getCurrentAlias(),
        text
      });

      appState.problems = await DataService.fetchProblems();
      document.getElementById("replyForm")?.reset();
      const counter = document.getElementById("replyTextCount");
      if (counter) counter.textContent = "0 / 1200";
      renderDetailView(appState.activeProblemId);
      renderProblemFeed();
    } catch (err) {
      setFormError("replyError", err.message || "Could not post guidance.");
    }
  });
}

async function startApp() {
  closeAllDialogs();
  syncAliasLabels();
  bindUIEvents();

  try {
    appState.problems = await DataService.fetchProblems();
  } catch (err) {
    console.warn("API fetch failed, falling back to local storage:", err);
    appState.problems = readLocalProblems();
  }

  renderProblemFeed();
}

document.addEventListener("DOMContentLoaded", () => {
  startApp().catch((err) => {
    console.error("VeilNote initialization error:", err);
  });
});