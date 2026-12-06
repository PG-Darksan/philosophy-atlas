/* ==========================================================================
   哲学アトラス (PHILOSOPHY ATLAS)
   Interactive Controller (Branches, Timeline, Encyclopedia, Lineage SVG,
   Thought Experiments Lab, Glossary & Dichotomies, Quiz, Modal)
   ========================================================================== */

(function () {
  "use strict";

  const PHILOSOPHERS = window.PHILOSOPHERS || [];
  const DAILY_QUESTIONS = window.DAILY_QUESTIONS || [];
  const BRANCHES = window.PHILOSOPHY_BRANCHES || [];
  const ERAS = window.PHILOSOPHY_ERAS || [];
  const LINEAGE_GRAPHS = window.LINEAGE_GRAPHS || [];
  const THOUGHTS = window.THOUGHT_EXPERIMENTS || [];
  const GLOSSARY = window.PHILOSOPHY_GLOSSARY || [];
  const DICHOTOMIES = window.PHILOSOPHY_DICHOTOMIES || [];
  const QUIZ_QUESTIONS = window.QUIZ_QUESTIONS || [];

  const PHILOSOPHER_MAP = new Map(PHILOSOPHERS.map((p) => [p.id, p]));

  const TRADITION_LABELS = {
    western: { text: "西洋哲学", cls: "tag-western" },
    eastern: { text: "東洋・イスラム", cls: "tag-eastern" },
    japanese: { text: "日本哲学", cls: "tag-japanese" }
  };

  const ERA_LABELS = {
    ancient: "古代",
    medieval: "中世",
    "early-modern": "近世・啓蒙",
    "19th": "19世紀",
    modern: "20世紀〜現代"
  };

  const BRANCH_LABELS = {
    metaphysics: "存在論・形而上学",
    epistemology: "認識論",
    ethics: "倫理学",
    logic: "論理学・言語哲学",
    political: "社会・政治哲学",
    existential: "実存・東洋思想"
  };

  const STANCE_LABELS = {
    utilitarian: {
      name: "功利主義・帰結重視タイプ",
      desc: "行為や制度が生み出す具体的な結果・幸福の総量・実用性を冷静に比較衡量するバランス感覚が際立っています。"
    },
    deontology: {
      name: "義務論・原則尊重タイプ",
      desc: "結果の損得に流されず、人間の尊厳・普遍的なルール・公正さの原則を大切にする一貫した倫理観を持っています。"
    },
    virtue: {
      name: "徳倫理・文脈実践タイプ",
      desc: "単純な二択に収まらない現実の複雑さを見据え、当事者の関係性・身体性・実践的知恵を重んじる成熟した視点です。"
    },
    skeptic: {
      name: "懐疑論・構造批判タイプ",
      desc: "「当たり前」の前提や言葉の枠組みそのものを問い直し、背後にある構造や関係性を鋭く見抜く探究心にあふれています。"
    }
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ------------------------------------------------------------------------
     1. Header Navigation & Mobile Drawer
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      function setOpen(open) {
        drawer.classList.toggle("is-open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
      }
      menuBtn.addEventListener("click", () => {
        setOpen(!drawer.classList.contains("is-open"));
      });
      drawer.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => setOpen(false));
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && drawer.classList.contains("is-open")) {
          setOpen(false);
        }
      });
    }

    const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));
    const sectionIds = navLinks
      .map((a) => a.getAttribute("href"))
      .filter((h) => h && h.startsWith("#"))
      .map((h) => h.slice(1));

    if ("IntersectionObserver" in window && sectionIds.length) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              navLinks.forEach((link) => {
                link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
              });
            }
          });
        },
        { rootMargin: "-28% 0px -60% 0px", threshold: 0 }
      );
      sectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) obs.observe(el);
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Hero Daily Inquiry Card
     ------------------------------------------------------------------------ */
  function initDailyInquiry() {
    const qEl = document.getElementById("daily-inquiry-q");
    const hintEl = document.getElementById("daily-inquiry-hint");
    const linkBtn = document.getElementById("daily-inquiry-link");
    const nextBtn = document.getElementById("daily-inquiry-next");
    if (!qEl || !DAILY_QUESTIONS.length) return;

    const today = new Date();
    let idx = (today.getFullYear() + today.getMonth() * 31 + today.getDate()) % DAILY_QUESTIONS.length;

    function render() {
      const item = DAILY_QUESTIONS[idx];
      qEl.textContent = item.question;
      if (hintEl) hintEl.textContent = item.hint;
      if (linkBtn) {
        linkBtn.textContent = `${item.actionLabel} →`;
        linkBtn.dataset.actionType = item.actionType;
        linkBtn.dataset.targetId = item.targetId;
      }
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        idx = (idx + 1) % DAILY_QUESTIONS.length;
        render();
      });
    }

    if (linkBtn) {
      linkBtn.addEventListener("click", () => {
        const type = linkBtn.dataset.actionType;
        const targetId = linkBtn.dataset.targetId;
        if (type === "philosopher" && targetId) {
          openPhilosopherModal(targetId);
        } else if (type === "thought" && targetId) {
          selectThoughtExperiment(targetId);
          const sec = document.getElementById("thought-experiments");
          if (sec) sec.scrollIntoView({ behavior: "smooth" });
        }
      });
    }

    render();
  }

  /* ------------------------------------------------------------------------
     3. Section I: Six Branches of Philosophy
     ------------------------------------------------------------------------ */
  function initBranches() {
    const tabsWrap = document.getElementById("branch-tabs");
    const panelEl = document.getElementById("branch-panel");
    if (!tabsWrap || !panelEl || !BRANCHES.length) return;

    let activeId = BRANCHES[0].id;

    function renderTabs() {
      tabsWrap.innerHTML = BRANCHES.map(
        (b) => `
        <button
          type="button"
          class="branch-tab${b.id === activeId ? " is-active" : ""}"
          role="tab"
          aria-selected="${b.id === activeId}"
          data-branch-id="${esc(b.id)}"
        >
          <span class="branch-tab-en">${esc(b.en)}</span>
          <span class="branch-tab-name">${esc(b.name)}</span>
          <span class="branch-tab-q">${esc(b.shortQuestion)}</span>
        </button>
      `
      ).join("");

      tabsWrap.querySelectorAll(".branch-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeId = btn.dataset.branchId;
          renderTabs();
          renderPanel();
        });
      });
    }

    function renderPanel() {
      const b = BRANCHES.find((item) => item.id === activeId) || BRANCHES[0];
      const thinkerButtons = b.thinkers
        .map((tid) => PHILOSOPHER_MAP.get(tid))
        .filter(Boolean)
        .map(
          (p) =>
            `<button type="button" class="thinker-chip" data-open-philosopher="${esc(p.id)}">${esc(p.name)}</button>`
        )
        .join("");

      panelEl.innerHTML = `
        <div class="branch-panel-top">
          <h3 class="branch-panel-title">${esc(b.name)}</h3>
          <span class="branch-panel-en">${esc(b.en)}</span>
        </div>
        <p class="branch-core-question">${esc(b.coreQuestion)}</p>
        <p class="branch-summary">${esc(b.summary)}</p>
        <div class="branch-detail-grid">
          <div class="branch-box">
            <h4>中心となる対立軸・論点</h4>
            <p>${esc(b.centralDebate)}</p>
          </div>
          <div class="branch-box">
            <h4>現代社会との接点</h4>
            <p>${esc(b.modernRelevance)}</p>
          </div>
        </div>
        <div style="margin-bottom: 18px;">
          <ul class="branch-terms" aria-label="主要キーワード">
            ${b.terms.map((t) => `<li class="term-pill">${esc(t)}</li>`).join("")}
          </ul>
        </div>
        <div class="thinker-chip-row">
          <span class="thinker-chip-label">代表的な哲学者：</span>
          ${thinkerButtons}
        </div>
      `;

      bindPhilosopherOpeners(panelEl);
    }

    renderTabs();
    renderPanel();
  }

  /* ------------------------------------------------------------------------
     4. Section II: Interactive 2,600-Year Timeline
     ------------------------------------------------------------------------ */
  function initTimeline() {
    const selector = document.getElementById("era-selector");
    const stage = document.getElementById("timeline-stage");
    if (!selector || !stage || !ERAS.length) return;

    let activeEraId = ERAS[0].id;

    function renderSelector() {
      selector.innerHTML = ERAS.map(
        (era) => `
        <button
          type="button"
          class="era-btn${era.id === activeEraId ? " is-active" : ""}"
          aria-pressed="${era.id === activeEraId}"
          data-era-id="${esc(era.id)}"
        >
          <span class="era-btn-span">${esc(era.span)}</span>
          <span class="era-btn-name">${esc(era.name)}</span>
        </button>
      `
      ).join("");

      selector.querySelectorAll(".era-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeEraId = btn.dataset.eraId;
          renderSelector();
          renderStage();
        });
      });
    }

    function renderStage() {
      const era = ERAS.find((e) => e.id === activeEraId) || ERAS[0];
      const itemsHtml = era.milestones
        .map((m) => {
          const tInfo = TRADITION_LABELS[m.region] || TRADITION_LABELS.western;
          const thinker = PHILOSOPHER_MAP.get(m.thinkerId);
          return `
            <article class="timeline-item${m.region !== "western" ? " is-eastern" : ""}">
              <div class="timeline-year">${esc(m.year)}</div>
              <div class="timeline-body">
                <h4>
                  ${esc(m.title)}
                  <span class="timeline-region-tag ${tInfo.cls}">${esc(tInfo.text)}</span>
                </h4>
                <p>${esc(m.desc)}</p>
              </div>
              <div>
                ${
                  thinker
                    ? `<button type="button" class="btn btn-secondary btn-sm" data-open-philosopher="${esc(
                        thinker.id
                      )}">${esc(thinker.name)}を見る</button>`
                    : ""
                }
              </div>
            </article>
          `;
        })
        .join("");

      stage.innerHTML = `
        <div class="timeline-era-head">
          <div>
            <h3 class="timeline-era-title">${esc(era.title)}</h3>
            <p class="timeline-era-summary">${esc(era.summary)}</p>
          </div>
          <div class="timeline-era-meta">
            <div class="era-meta-item">
              <strong>時代を貫く問い</strong>
              <span>${esc(era.coreQuestion)}</span>
            </div>
            <div class="era-meta-item">
              <strong>西洋と東洋の同時代性</strong>
              <span>${esc(era.eastWest)}</span>
            </div>
          </div>
        </div>
        <div class="timeline-list">${itemsHtml}</div>
      `;

      bindPhilosopherOpeners(stage);
    }

    renderSelector();
    renderStage();
  }

  /* ------------------------------------------------------------------------
     5. Section III: Philosophers Encyclopedia + Filter & Search
     ------------------------------------------------------------------------ */
  function initPhilosophers() {
    const grid = document.getElementById("philosopher-grid");
    const searchInput = document.getElementById("philosopher-search");
    const eraSelect = document.getElementById("era-filter");
    const branchSelect = document.getElementById("branch-filter");
    const sortSelect = document.getElementById("sort-filter");
    const countEl = document.getElementById("philosopher-count");
    const pillBtns = Array.from(document.querySelectorAll("[data-tradition-filter]"));
    if (!grid) return;

    const state = {
      query: "",
      tradition: "all",
      era: "all",
      branch: "all",
      sort: "chronological"
    };

    function getFiltered() {
      const q = state.query.trim().toLowerCase();
      return PHILOSOPHERS.filter((p) => {
        if (state.tradition !== "all" && p.tradition !== state.tradition) return false;
        if (state.era !== "all" && p.era !== state.era) return false;
        if (state.branch !== "all" && p.branch !== state.branch) return false;
        if (!q) return true;
        const haystack = [
          p.name,
          p.reading,
          p.latinName,
          p.region,
          p.school,
          p.tagline,
          p.quote,
          p.summary,
          ...p.concepts.map((c) => `${c.term} ${c.desc}`),
          ...p.works
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      }).sort((a, b) => {
        if (state.sort === "name") {
          return a.reading.localeCompare(b.reading, "ja");
        }
        return a.sortYear - b.sortYear;
      });
    }

    function render() {
      const list = getFiltered();
      if (countEl) {
        countEl.textContent = `${list.length} / ${PHILOSOPHERS.length} 人を表示中`;
      }
      if (!list.length) {
        grid.innerHTML = `
          <div class="empty-state">
            <p>条件に一致する哲学者が見つかりませんでした。検索語やフィルター条件を変更してみてください。</p>
            <button type="button" class="btn btn-secondary btn-sm" id="reset-philosopher-filters">フィルターをリセット</button>
          </div>
        `;
        const resetBtn = document.getElementById("reset-philosopher-filters");
        if (resetBtn) {
          resetBtn.addEventListener("click", () => {
            state.query = "";
            state.tradition = "all";
            state.era = "all";
            state.branch = "all";
            if (searchInput) searchInput.value = "";
            if (eraSelect) eraSelect.value = "all";
            if (branchSelect) branchSelect.value = "all";
            pillBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.traditionFilter === "all"));
            render();
          });
        }
        return;
      }

      grid.innerHTML = list
        .map((p) => {
          const tInfo = TRADITION_LABELS[p.tradition] || TRADITION_LABELS.western;
          const bLabel = BRANCH_LABELS[p.branch] || "";
          return `
            <button type="button" class="philosopher-card" data-open-philosopher="${esc(p.id)}">
              <div>
                <div class="p-card-top">
                  <span class="timeline-region-tag ${tInfo.cls}" style="margin-left:0;">${esc(tInfo.text)}</span>
                  <span class="p-card-years">${esc(p.years)}</span>
                </div>
                <h3 class="p-card-name">${esc(p.name)}</h3>
                <p class="p-card-latin">${esc(p.latinName)} · ${esc(p.school)}</p>
                <p class="p-card-tagline">${esc(p.tagline)}</p>
                <p class="p-card-quote">「${esc(p.quote)}」</p>
              </div>
              <div class="p-card-footer">
                <span>${esc(ERA_LABELS[p.era] || "")} / ${esc(bLabel)}</span>
                <span class="p-card-more">詳しく読む →</span>
              </div>
            </button>
          `;
        })
        .join("");

      bindPhilosopherOpeners(grid);
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.query = searchInput.value;
        render();
      });
    }
    if (eraSelect) {
      eraSelect.addEventListener("change", () => {
        state.era = eraSelect.value;
        render();
      });
    }
    if (branchSelect) {
      branchSelect.addEventListener("change", () => {
        state.branch = branchSelect.value;
        render();
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        state.sort = sortSelect.value;
        render();
      });
    }
    pillBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tradition = btn.dataset.traditionFilter;
        pillBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        render();
      });
    });

    render();
  }

  /* ------------------------------------------------------------------------
     6. Philosopher Detail Modal
     ------------------------------------------------------------------------ */
  let lastFocusedEl = null;

  function openPhilosopherModal(id) {
    const p = PHILOSOPHER_MAP.get(id);
    const backdrop = document.getElementById("philosopher-modal");
    const content = document.getElementById("modal-dynamic-content");
    const titleEl = document.getElementById("modal-philosopher-name");
    const subEl = document.getElementById("modal-philosopher-meta");
    if (!p || !backdrop || !content) return;

    if (backdrop.hidden) {
      lastFocusedEl = document.activeElement;
    }

    const tInfo = TRADITION_LABELS[p.tradition] || TRADITION_LABELS.western;
    if (titleEl) titleEl.textContent = p.name;
    if (subEl) {
      subEl.innerHTML = `
        <span class="timeline-region-tag ${tInfo.cls}" style="margin-left:0;">${esc(tInfo.text)}</span>
        <span style="margin-left:8px;">${esc(p.latinName)}（${esc(p.years)}） · ${esc(p.region)}</span>
      `;
    }

    const prevChips = (p.influencedBy || [])
      .map((fid) => PHILOSOPHER_MAP.get(fid))
      .filter(Boolean)
      .map((fp) => `<button type="button" class="thinker-chip" data-open-philosopher="${esc(fp.id)}">${esc(fp.name)}</button>`)
      .join("");

    const nextChips = (p.influenced || [])
      .map((fid) => PHILOSOPHER_MAP.get(fid))
      .filter(Boolean)
      .map((fp) => `<button type="button" class="thinker-chip" data-open-philosopher="${esc(fp.id)}">${esc(fp.name)}</button>`)
      .join("");

    content.innerHTML = `
      <blockquote class="modal-quote">
        <p>「${esc(p.quote)}」</p>
        <cite>— ${esc(p.quoteSource)}</cite>
      </blockquote>

      <div class="modal-section">
        <h4>思想の概要と歴史的意義</h4>
        <p style="margin:0;color:var(--ink-2);">${esc(p.summary)}</p>
      </div>

      <div class="modal-section">
        <h4>核心となる主要概念</h4>
        <div class="modal-concepts">
          ${p.concepts
            .map(
              (c) => `
            <div class="modal-concept-item">
              <strong>${esc(c.term)}</strong>
              <p>${esc(c.desc)}</p>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="modal-section">
        <h4>現代とのつながり</h4>
        <p style="margin:0;color:var(--ink-2);">${esc(p.modernLink)}</p>
      </div>

      <div class="modal-section">
        <h4>代表著作</h4>
        <ul class="modal-works">
          ${p.works.map((w) => `<li>${esc(w)}</li>`).join("")}
        </ul>
      </div>

      <div class="modal-links-grid">
        <div class="modal-section">
          <h4>影響を受けた思想家</h4>
          <div class="thinker-chip-row">
            ${prevChips || '<span style="font-size:0.84rem;color:var(--ink-3);">源流・独立した出発点</span>'}
          </div>
        </div>
        <div class="modal-section">
          <h4>影響を与えた思想家</h4>
          <div class="thinker-chip-row">
            ${nextChips || '<span style="font-size:0.84rem;color:var(--ink-3);">現代思想・社会理論へ広く波及</span>'}
          </div>
        </div>
      </div>
    `;

    bindPhilosopherOpeners(content);
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";

    const closeBtn = document.getElementById("modal-close-btn");
    if (closeBtn) closeBtn.focus();
  }

  function closePhilosopherModal() {
    const backdrop = document.getElementById("philosopher-modal");
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function initModal() {
    const backdrop = document.getElementById("philosopher-modal");
    const closeBtn = document.getElementById("modal-close-btn");
    if (!backdrop) return;
    if (closeBtn) {
      closeBtn.addEventListener("click", closePhilosopherModal);
    }
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closePhilosopherModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.hidden) {
        closePhilosopherModal();
      }
    });
  }

  function bindPhilosopherOpeners(root) {
    (root || document).querySelectorAll("[data-open-philosopher]").forEach((el) => {
      if (el.dataset.boundModal === "1") return;
      el.dataset.boundModal = "1";
      el.addEventListener("click", () => {
        openPhilosopherModal(el.dataset.openPhilosopher);
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Section IV: Interactive SVG Lineage Network Map
     ------------------------------------------------------------------------ */
  function initLineageMap() {
    const tabsEl = document.getElementById("lineage-tabs");
    const descEl = document.getElementById("lineage-desc");
    const svgEl = document.getElementById("lineage-svg");
    const inspectorEl = document.getElementById("lineage-inspector");
    if (!tabsEl || !svgEl || !LINEAGE_GRAPHS.length) return;

    let activeGraphId = LINEAGE_GRAPHS[0].id;
    let selectedNodeId = null;

    function renderTabs() {
      tabsEl.innerHTML = LINEAGE_GRAPHS.map(
        (g) => `
        <button
          type="button"
          class="filter-pill${g.id === activeGraphId ? " is-active" : ""}"
          data-lineage-id="${esc(g.id)}"
        >${esc(g.label)}</button>
      `
      ).join("");

      tabsEl.querySelectorAll("[data-lineage-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeGraphId = btn.dataset.lineageId;
          selectedNodeId = null;
          renderTabs();
          renderGraph();
        });
      });
    }

    function updateInspector(graph, nodeId) {
      if (!inspectorEl) return;
      if (!nodeId) {
        inspectorEl.innerHTML = `
          <div class="lineage-inspector-text">
            <h4>ノードをクリックまたは選択して影響関係を確認</h4>
            <p>${esc(graph.description)}</p>
          </div>
        `;
        return;
      }

      const p = PHILOSOPHER_MAP.get(nodeId);
      const relatedEdges = graph.edges.filter((e) => e.from === nodeId || e.to === nodeId);
      const notesHtml = relatedEdges
        .map((e) => {
          const fromP = PHILOSOPHER_MAP.get(e.from);
          const toP = PHILOSOPHER_MAP.get(e.to);
          const arrow = e.type === "critique" ? "⚡批判的展開→" : "→継承→";
          return `<strong>${esc(fromP ? fromP.name : e.from)} ${arrow} ${esc(toP ? toP.name : e.to)}</strong>：${esc(
            e.note
          )}`;
        })
        .join("<br />");

      inspectorEl.innerHTML = `
        <div class="lineage-inspector-text">
          <h4>${esc(p ? `${p.name}（${p.years}）` : nodeId)} — ${esc(p ? p.school : "")}</h4>
          <p>${notesHtml || esc(p ? p.tagline : "")}</p>
        </div>
        ${
          p
            ? `<button type="button" class="btn btn-primary btn-sm" data-open-philosopher="${esc(
                p.id
              )}">詳細プロフィールを開く</button>`
            : ""
        }
      `;
      bindPhilosopherOpeners(inspectorEl);
    }

    function applyHighlight(graph, focusId) {
      const connected = new Set();
      if (focusId) {
        connected.add(focusId);
        graph.edges.forEach((e) => {
          if (e.from === focusId || e.to === focusId) {
            connected.add(e.from);
            connected.add(e.to);
          }
        });
      }

      svgEl.querySelectorAll(".lineage-node").forEach((nEl) => {
        const nid = nEl.getAttribute("data-node-id");
        nEl.classList.toggle("is-selected", nid === focusId);
        nEl.classList.toggle("is-dim", Boolean(focusId) && !connected.has(nid));
      });

      svgEl.querySelectorAll(".lineage-edge").forEach((eEl) => {
        const from = eEl.getAttribute("data-from");
        const to = eEl.getAttribute("data-to");
        const active = Boolean(focusId) && (from === focusId || to === focusId);
        eEl.classList.toggle("is-highlight", active);
        eEl.classList.toggle("is-dim", Boolean(focusId) && !active);
      });
    }

    function renderGraph() {
      const graph = LINEAGE_GRAPHS.find((g) => g.id === activeGraphId) || LINEAGE_GRAPHS[0];
      if (descEl) descEl.textContent = graph.description;

      const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
      const nodeW = 166;
      const nodeH = 54;

      const edgesSvg = graph.edges
        .map((e) => {
          const a = nodeMap.get(e.from);
          const b = nodeMap.get(e.to);
          if (!a || !b) return "";
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const padStart = 50;
          const padEnd = 58;
          const sx = a.x + (dx / dist) * padStart;
          const sy = a.y + (dy / dist) * (padStart * 0.52);
          const ex = b.x - (dx / dist) * padEnd;
          const ey = b.y - (dy / dist) * (padEnd * 0.52);
          const mx = (sx + ex) / 2;
          const my = (sy + ey) / 2 - (Math.abs(dy) < 25 ? 24 : 0);
          const marker = e.type === "critique" ? "url(#arrow-critique)" : "url(#arrow-influence)";
          return `
            <path
              class="lineage-edge${e.type === "critique" ? " is-critique" : ""}"
              data-from="${esc(e.from)}"
              data-to="${esc(e.to)}"
              d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}"
              marker-end="${marker}"
            />
          `;
        })
        .join("");

      const nodesSvg = graph.nodes
        .map(
          (n) => `
          <g class="lineage-node" data-node-id="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(
            n.label
          )}の影響関係を表示">
            <rect
              class="lineage-node-rect"
              x="${n.x - nodeW / 2}"
              y="${n.y - nodeH / 2}"
              width="${nodeW}"
              height="${nodeH}"
              rx="10"
            />
            <text class="lineage-node-title" x="${n.x}" y="${n.y - 4}" text-anchor="middle">${esc(n.label)}</text>
            <text class="lineage-node-sub" x="${n.x}" y="${n.y + 14}" text-anchor="middle">${esc(n.sub)}</text>
          </g>
        `
        )
        .join("");

      svgEl.innerHTML = `
        <defs>
          <marker id="arrow-influence" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#264653" />
          </marker>
          <marker id="arrow-critique" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#9b3b2b" />
          </marker>
        </defs>
        <g>${edgesSvg}</g>
        <g>${nodesSvg}</g>
      `;

      svgEl.querySelectorAll(".lineage-node").forEach((nEl) => {
        const nid = nEl.getAttribute("data-node-id");
        const select = () => {
          selectedNodeId = selectedNodeId === nid ? null : nid;
          applyHighlight(graph, selectedNodeId);
          updateInspector(graph, selectedNodeId);
        };
        nEl.addEventListener("click", select);
        nEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            select();
          }
        });
      });

      updateInspector(graph, selectedNodeId);
    }

    renderTabs();
    renderGraph();
  }

  /* ------------------------------------------------------------------------
     8. Section V: Thought Experiments Interactive Lab
     ------------------------------------------------------------------------ */
  let selectThoughtExperiment = function () {};

  function initThoughtExperiments() {
    const tabsEl = document.getElementById("thought-tabs");
    const stageEl = document.getElementById("thought-stage");
    const profileEl = document.getElementById("thought-profile-bar");
    if (!tabsEl || !stageEl || !THOUGHTS.length) return;

    let activeId = THOUGHTS[0].id;
    const answers = new Map(); // experimentId -> choiceKey

    function renderProfile() {
      if (!profileEl) return;
      const doneCount = answers.size;
      if (doneCount === 0) {
        profileEl.innerHTML = `
          <div>思考実験の回答進捗：<strong>0 / ${THOUGHTS.length} 完了</strong>（選択すると、あなたの哲学的思考傾向が表示されます）</div>
        `;
        return;
      }

      const tally = {};
      answers.forEach((choiceKey, expId) => {
        const exp = THOUGHTS.find((t) => t.id === expId);
        const ch = exp && exp.choices.find((c) => c.key === choiceKey);
        if (ch && ch.stanceTag) {
          tally[ch.stanceTag] = (tally[ch.stanceTag] || 0) + 1;
        }
      });

      const topTag = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0] || "virtue";
      const profile = STANCE_LABELS[topTag] || STANCE_LABELS.virtue;

      profileEl.innerHTML = `
        <div>
          回答済み <strong>${doneCount} / ${THOUGHTS.length}</strong> · あなたの現在傾向：<strong>${esc(profile.name)}</strong>
          <div style="font-size:0.82rem;color:var(--ink-on-dark-muted);margin-top:3px;">${esc(profile.desc)}</div>
        </div>
        <button type="button" class="daily-inquiry-next" id="reset-thought-answers">回答をリセット</button>
      `;

      const resetBtn = document.getElementById("reset-thought-answers");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          answers.clear();
          renderTabs();
          renderStage();
          renderProfile();
        });
      }
    }

    function renderTabs() {
      tabsEl.innerHTML = THOUGHTS.map((t) => {
        const isDone = answers.has(t.id);
        return `
          <button
            type="button"
            class="thought-tab${t.id === activeId ? " is-active" : ""}${isDone ? " is-done" : ""}"
            data-thought-id="${esc(t.id)}"
          >
            <div>
              <span class="thought-tab-title">${esc(t.title)}</span>
              <span class="thought-tab-sub">${esc(t.theme)}</span>
            </div>
            <span class="thought-check" aria-hidden="true">${isDone ? "✓" : "○"}</span>
          </button>
        `;
      }).join("");

      tabsEl.querySelectorAll("[data-thought-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeId = btn.dataset.thoughtId;
          renderTabs();
          renderStage();
        });
      });
    }

    function renderStage() {
      const exp = THOUGHTS.find((t) => t.id === activeId) || THOUGHTS[0];
      const pickedKey = answers.get(exp.id) || null;
      const pickedChoice = exp.choices.find((c) => c.key === pickedKey);

      const choicesHtml = exp.choices
        .map(
          (c) => `
          <button type="button" class="choice-btn${pickedKey === c.key ? " is-picked" : ""}" data-choice-key="${esc(
            c.key
          )}">
            <span class="choice-key">${esc(c.key)}</span>
            <span>
              <span class="choice-title">${esc(c.title)}</span>
              <span class="choice-sub">${esc(c.sub)}</span>
            </span>
          </button>
        `
        )
        .join("");

      const analysisHtml = pickedChoice
        ? `
          <div class="thought-analysis">
            <div class="your-stance-box">
              <h4>あなたの選択に近い立場：${esc(pickedChoice.stanceName)}</h4>
              <p>${esc(pickedChoice.feedback)}</p>
              <p style="margin-top:10px;font-weight:600;color:var(--ink);">${esc(pickedChoice.counter)}</p>
            </div>
            <div class="perspectives-grid">
              ${exp.perspectives
                .map(
                  (per) => `
                <div class="perspective-card">
                  <h5>${esc(per.school)}</h5>
                  <p>${esc(per.desc)}</p>
                </div>
              `
                )
                .join("")}
            </div>
            <div class="thinker-chip-row">
              <span class="thinker-chip-label">関連する哲学者：</span>
              ${exp.thinkers
                .map((tid) => PHILOSOPHER_MAP.get(tid))
                .filter(Boolean)
                .map(
                  (p) =>
                    `<button type="button" class="thinker-chip" data-open-philosopher="${esc(p.id)}">${esc(
                      p.name
                    )}</button>`
                )
                .join("")}
            </div>
          </div>
        `
        : `<p style="margin:0;font-size:0.86rem;color:var(--ink-3);">上の選択肢から直感に近いものを1つ選ぶと、対応する哲学立場・反論の問い・各学派の比較解説が表示されます。</p>`;

      stageEl.innerHTML = `
        <div class="thought-meta-row">
          <span class="thought-theme-badge">${esc(exp.theme)}</span>
          <span class="thought-origin">出典・提唱：${esc(exp.origin)}</span>
        </div>
        <h3 class="thought-title">${esc(exp.title)} <span style="font-size:0.86rem;color:var(--ink-3);font-weight:400;">(${esc(
        exp.en
      )})</span></h3>
        <div class="thought-scenario">${esc(exp.scenario)}</div>
        <div class="thought-choices">${choicesHtml}</div>
        ${analysisHtml}
      `;

      stageEl.querySelectorAll("[data-choice-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          answers.set(exp.id, btn.dataset.choiceKey);
          renderTabs();
          renderStage();
          renderProfile();
        });
      });

      bindPhilosopherOpeners(stageEl);
    }

    selectThoughtExperiment = function (id) {
      if (THOUGHTS.some((t) => t.id === id)) {
        activeId = id;
        renderTabs();
        renderStage();
      }
    };

    renderTabs();
    renderStage();
    renderProfile();
  }

  /* ------------------------------------------------------------------------
     9. Section VI: Glossary & Dichotomies
     ------------------------------------------------------------------------ */
  function initGlossaryAndDichotomies() {
    const tabGlossaryBtn = document.getElementById("subtab-glossary");
    const tabDichotomyBtn = document.getElementById("subtab-dichotomy");
    const glossaryPane = document.getElementById("glossary-pane");
    const dichotomyPane = document.getElementById("dichotomy-pane");
    const glossaryGrid = document.getElementById("glossary-grid");
    const dichotomyGrid = document.getElementById("dichotomy-grid");
    const searchInput = document.getElementById("glossary-search");
    const catWrap = document.getElementById("glossary-categories");
    if (!glossaryGrid || !dichotomyGrid) return;

    let activeCat = "すべて";
    let query = "";

    const categories = ["すべて", ...Array.from(new Set(GLOSSARY.map((g) => g.category)))];

    function renderCategories() {
      if (!catWrap) return;
      catWrap.innerHTML = categories
        .map(
          (cat) => `
          <button type="button" class="filter-pill${cat === activeCat ? " is-active" : ""}" data-gcat="${esc(
            cat
          )}">${esc(cat)}</button>
        `
        )
        .join("");

      catWrap.querySelectorAll("[data-gcat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCat = btn.dataset.gcat;
          renderCategories();
          renderGlossary();
        });
      });
    }

    function renderGlossary() {
      const q = query.trim().toLowerCase();
      const filtered = GLOSSARY.filter((item) => {
        if (activeCat !== "すべて" && item.category !== activeCat) return false;
        if (!q) return true;
        return `${item.term} ${item.orig} ${item.category} ${item.def} ${item.example}`.toLowerCase().includes(q);
      });

      if (!filtered.length) {
        glossaryGrid.innerHTML = `<div class="empty-state">該当する用語がありません。</div>`;
        return;
      }

      glossaryGrid.innerHTML = filtered
        .map((g) => {
          const thinker = PHILOSOPHER_MAP.get(g.thinkerId);
          return `
            <article class="glossary-card">
              <div class="glossary-head">
                <h3 class="glossary-term">${esc(g.term)}</h3>
                <span class="glossary-orig">${esc(g.orig)}</span>
              </div>
              <span class="glossary-cat">${esc(g.category)}</span>
              <p class="glossary-def">${esc(g.def)}</p>
              <p class="glossary-example">例：${esc(g.example)}</p>
              ${
                thinker
                  ? `<div style="margin-top:auto;padding-top:6px;">
                      <button type="button" class="thinker-chip" data-open-philosopher="${esc(
                        thinker.id
                      )}" style="font-size:0.78rem;padding:4px 10px;">関連：${esc(thinker.name)}</button>
                     </div>`
                  : ""
              }
            </article>
          `;
        })
        .join("");

      bindPhilosopherOpeners(glossaryGrid);
    }

    function renderDichotomies() {
      dichotomyGrid.innerHTML = DICHOTOMIES.map(
        (d) => `
        <article class="dichotomy-card">
          <h3 class="dichotomy-title">${esc(d.title)}</h3>
          <p class="dichotomy-question">問い：${esc(d.question)}</p>
          <div class="dichotomy-sides">
            <div class="dichotomy-side">
              <h4>${esc(d.left.name)}</h4>
              <p>${esc(d.left.desc)}</p>
              <div class="dichotomy-thinkers">代表：${esc(d.left.thinkers)}</div>
            </div>
            <div class="dichotomy-side">
              <h4>${esc(d.right.name)}</h4>
              <p>${esc(d.right.desc)}</p>
              <div class="dichotomy-thinkers">代表：${esc(d.right.thinkers)}</div>
            </div>
          </div>
        </article>
      `
      ).join("");
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        query = searchInput.value;
        renderGlossary();
      });
    }

    if (tabGlossaryBtn && tabDichotomyBtn && glossaryPane && dichotomyPane) {
      tabGlossaryBtn.addEventListener("click", () => {
        tabGlossaryBtn.classList.add("is-active");
        tabDichotomyBtn.classList.remove("is-active");
        tabGlossaryBtn.setAttribute("aria-selected", "true");
        tabDichotomyBtn.setAttribute("aria-selected", "false");
        glossaryPane.hidden = false;
        dichotomyPane.hidden = true;
      });
      tabDichotomyBtn.addEventListener("click", () => {
        tabDichotomyBtn.classList.add("is-active");
        tabGlossaryBtn.classList.remove("is-active");
        tabDichotomyBtn.setAttribute("aria-selected", "true");
        tabGlossaryBtn.setAttribute("aria-selected", "false");
        dichotomyPane.hidden = false;
        glossaryPane.hidden = true;
      });
    }

    renderCategories();
    renderGlossary();
    renderDichotomies();
  }

  /* ------------------------------------------------------------------------
     10. Section VII: Philosophy Quiz
     ------------------------------------------------------------------------ */
  function initQuiz() {
    const modeBtns = Array.from(document.querySelectorAll("[data-quiz-mode]"));
    const bodyEl = document.getElementById("quiz-body");
    if (!bodyEl || !QUIZ_QUESTIONS.length) return;

    let mode = "all";
    let pool = [];
    let currentIndex = 0;
    let score = 0;
    let answered = false;

    function shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function startQuiz(selectedMode) {
      mode = selectedMode;
      modeBtns.forEach((b) => {
        const active = b.dataset.quizMode === mode;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      if (mode === "all") {
        pool = shuffle(QUIZ_QUESTIONS).slice(0, 10);
      } else {
        pool = shuffle(QUIZ_QUESTIONS.filter((q) => q.mode === mode)).slice(0, 8);
      }
      currentIndex = 0;
      score = 0;
      answered = false;
      renderQuestion();
    }

    function renderQuestion() {
      if (currentIndex >= pool.length) {
        renderResult();
        return;
      }

      const item = pool[currentIndex];
      const pct = Math.round((currentIndex / pool.length) * 100);
      const keys = ["A", "B", "C", "D"];

      bodyEl.innerHTML = `
        <div class="quiz-progress-wrap">
          <div class="quiz-progress-bar">
            <div class="quiz-progress-fill" style="width:${pct}%;"></div>
          </div>
          <span class="quiz-counter-text" id="quiz-counter-text">Q${currentIndex + 1} / ${pool.length} · 正解 ${score}</span>
        </div>
        <h3 class="quiz-q-text">${esc(item.q)}</h3>
        <div class="quiz-options">
          ${item.options
            .map(
              (opt, idx) => `
            <button type="button" class="quiz-opt" data-opt-idx="${idx}">
              <span class="choice-key">${keys[idx] || idx + 1}</span>
              <span>${esc(opt)}</span>
            </button>
          `
            )
            .join("")}
        </div>
        <div id="quiz-feedback-slot"></div>
      `;

      bodyEl.querySelectorAll(".quiz-opt").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const chosen = Number(btn.dataset.optIdx);
          const isCorrect = chosen === item.answer;
          if (isCorrect) score += 1;

          const counterText = document.getElementById("quiz-counter-text");
          if (counterText) {
            counterText.textContent = `Q${currentIndex + 1} / ${pool.length} · 正解 ${score}`;
          }

          bodyEl.querySelectorAll(".quiz-opt").forEach((b) => {
            b.disabled = true;
            const i = Number(b.dataset.optIdx);
            if (i === item.answer) b.classList.add("is-correct");
            else if (i === chosen) b.classList.add("is-wrong");
          });

          const slot = document.getElementById("quiz-feedback-slot");
          if (slot) {
            slot.innerHTML = `
              <div class="quiz-feedback">
                <h4 style="color:${isCorrect ? "var(--moss)" : "var(--accent)"};">
                  ${isCorrect ? "正解！" : `惜しい！ 正解は「${esc(item.options[item.answer])}」`}
                </h4>
                <p>${esc(item.explanation)}</p>
              </div>
              <button type="button" class="btn btn-primary" id="quiz-next-btn">
                ${currentIndex + 1 < pool.length ? "次の問題へ →" : "結果を見る →"}
              </button>
            `;
            const nextBtn = document.getElementById("quiz-next-btn");
            if (nextBtn) {
              nextBtn.addEventListener("click", () => {
                currentIndex += 1;
                answered = false;
                renderQuestion();
              });
            }
          }
        });
      });
    }

    function renderResult() {
      const rate = score / pool.length;
      let rank = "アゴラの旅人";
      let msg = "哲学の扉が開きました。哲学者事典や思考実験ラボを巡りながら、気になる問いを深めてみましょう。";
      if (rate >= 0.9) {
        rank = "知を愛する達人（フィロソフォス）";
        msg = "圧巻の理解度です！ 東西の思想史と核心概念を自在に見渡せる深い教養をお持ちです。";
      } else if (rate >= 0.7) {
        rank = "アカデメイアの賢者";
        msg = "素晴らしい成績です！ 哲学史の流れと重要な概念がしっかり結びついています。";
      } else if (rate >= 0.5) {
        rank = "対話の探究者";
        msg = "着実に哲学の地図が見えてきています。用語辞典や思想系統図を見直すとさらに盤石になります。";
      }

      bodyEl.innerHTML = `
        <div class="quiz-result">
          <div class="quiz-rank-badge">${esc(rank)}</div>
          <p class="quiz-score-big">${score} / ${pool.length}</p>
          <p style="max-width:56ch;margin:0 auto 22px;color:var(--ink-2);">${esc(msg)}</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="quiz-retry-btn">もう一度挑戦する</button>
            <a class="btn btn-secondary" href="#philosophers">哲学者事典で復習する</a>
          </div>
        </div>
      `;

      const retryBtn = document.getElementById("quiz-retry-btn");
      if (retryBtn) {
        retryBtn.addEventListener("click", () => startQuiz(mode));
      }
    }

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => startQuiz(btn.dataset.quizMode));
    });

    startQuiz("all");
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initDailyInquiry();
    initBranches();
    initTimeline();
    initPhilosophers();
    initModal();
    initLineageMap();
    initThoughtExperiments();
    initGlossaryAndDichotomies();
    initQuiz();

    if (typeof window.initPhilosophyVisitorCounter === "function") {
      window.initPhilosophyVisitorCounter();
    }
  });
})();
