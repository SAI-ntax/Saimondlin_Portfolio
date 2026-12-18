// Portfolio Renderer & Interactive Engine — Saimond James M. Lin
(function () {
  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  // Safely URL-encode every path segment (preserves trailing spaces like "Chairperson CS - Egames .jpg")
  function encodeAssetPath(rawPath) {
    if (!rawPath) return "";
    return rawPath
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Build unified lookup registry of all inspectable items (Projects + Leadership + Activities + Industry)
  const ALL_ITEMS = [];
  const ITEM_BY_ID = new Map();

  function registerItem(item) {
    ALL_ITEMS.push(item);
    ITEM_BY_ID.set(item.id, item);
    if (item.certId) ITEM_BY_ID.set(item.certId, item);
  }

  DATA.featuredProjects.forEach((p) => {
    registerItem({
      ...p,
      _kind: "project",
      displayId: p.certId ? `${p.id} / ${p.certId}` : p.id,
      displayOrg: p.organization,
      displayRole: p.narrativeRole || p.printedRole
    });
  });

  DATA.leadershipCertificates.forEach((c) => {
    registerItem({
      ...c,
      _kind: "leadership",
      displayId: c.id,
      displayOrg: c.eventOrOrg,
      displayRole: c.title
    });
  });

  DATA.activityCertificates.forEach((c) => {
    registerItem({
      ...c,
      _kind: "activity",
      displayId: c.id,
      displayOrg: c.eventOrOrg,
      displayRole: c.title
    });
  });

  DATA.industryCertificates.forEach((c) => {
    registerItem({
      ...c,
      _kind: "industry",
      displayId: c.id,
      displayOrg: `${c.issuer} · ${c.date}`,
      displayRole: c.title,
      academicYear: c.date,
      issueDate: c.date,
      verification: "Verified Credential",
      certificateType: c.category,
      whatIDid: [
        {
          heading: "Credential Overview",
          detail: c.summary
        }
      ],
      tags: [c.category, c.issuer],
      signatories: []
    });
  });

  // Archive Filter State
  const state = {
    year: "All",
    role: "All Roles",
    qrOnly: false,
    query: "",
    view: "grid",
    activeModalList: [],
    activeModalIndex: -1
  };

  // -------------------- RENDER HELPERS --------------------
  function verificationBadgeHtml(verification, verificationId) {
    const isQr = verification === "QR Code";
    if (isQr) {
      return `
        <span class="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 border border-emerald-700/30 bg-emerald-50 text-emerald-800">
          <span class="w-1.5 h-1.5 bg-emerald-600 inline-block"></span>
          QR Verified${verificationId ? ` · ${escapeHtml(verificationId)}` : ""}
        </span>`;
    }
    return `
      <span class="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 border border-neutral-300 bg-neutral-100 text-neutral-700">
        ${escapeHtml(verification || "Institutional Signatures")}
      </span>`;
  }

  // -------------------- 1. HERO METRICS & OVERVIEW --------------------
  function renderHeroAndOverview() {
    const heroMetrics = document.getElementById("hero-metrics");
    if (heroMetrics) {
      heroMetrics.innerHTML = DATA.metrics
        .map(
          (m) => `
          <div>
            <p class="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">${escapeHtml(m.value)}</p>
            <p class="font-mono text-[10px] uppercase tracking-widest text-neutral-500 mt-1">${escapeHtml(m.label)}</p>
            <p class="text-[11px] text-neutral-400 mt-0.5">${escapeHtml(m.detail)}</p>
          </div>`
        )
        .join("");
    }

    const snapGrid = document.getElementById("snapshot-grid");
    if (snapGrid) {
      snapGrid.innerHTML = DATA.snapshotGrid
        .map(
          (card) => `
          <div class="bg-white border border-neutral-200 hover:border-neutral-950 transition-colors p-6 ${
            card.span === 2 ? "md:col-span-2" : ""
          }">
            <p class="font-mono text-[10px] uppercase tracking-widest text-neutral-400 mb-2">${escapeHtml(card.eyebrow)}</p>
            <h3 class="font-display text-lg font-bold text-neutral-950 mb-2">${escapeHtml(card.title)}</h3>
            <p class="text-sm text-neutral-600 font-light leading-relaxed">${escapeHtml(card.body)}</p>
          </div>`
        )
        .join("");
    }

    const aboutSum = document.getElementById("about-summary");
    const aboutPos = document.getElementById("about-positioning");
    if (aboutSum) aboutSum.textContent = DATA.profile.summary;
    if (aboutPos) aboutPos.textContent = DATA.profile.pmPositioning;

    const principles = document.getElementById("delivery-principles");
    if (principles) {
      principles.innerHTML = DATA.deliveryPrinciples
        .map(
          (p) => `
          <div class="bg-white border border-neutral-200 p-5">
            <span class="font-mono text-xs text-neutral-400">${escapeHtml(p.index)}</span>
            <h4 class="font-display text-base font-bold text-neutral-950 mt-1.5 mb-2">${escapeHtml(p.title)}</h4>
            <p class="text-sm text-neutral-600 font-light leading-relaxed">${escapeHtml(p.text)}</p>
          </div>`
        )
        .join("");
    }

    const matrix = document.getElementById("capability-matrix");
    if (matrix) {
      matrix.innerHTML = DATA.capabilityMatrix
        .map(
          (cat) => `
          <div class="bg-white border border-neutral-200 hover:border-neutral-950 transition-colors p-6 flex flex-col">
            <div class="flex items-center justify-between mb-3">
              <span class="font-mono text-[10px] uppercase tracking-widest text-neutral-400">${escapeHtml(cat.code)}</span>
              <span class="w-4 h-px bg-neutral-300"></span>
            </div>
            <h4 class="font-display text-lg font-bold text-neutral-950 mb-4">${escapeHtml(cat.category)}</h4>
            <div class="flex flex-wrap gap-1.5 mt-auto">
              ${cat.items
                .map(
                  (tag) =>
                    `<span class="font-mono text-[10px] uppercase tracking-wide bg-neutral-100 text-neutral-800 border border-neutral-200/80 px-2.5 py-1">${escapeHtml(
                      tag
                    )}</span>`
                )
                .join("")}
            </div>
          </div>`
        )
        .join("");
    }
  }

  // -------------------- 2. FEATURED PROJECTS (PART III + COSMOS) --------------------
  function renderFeaturedProjects() {
    const container = document.getElementById("featured-projects-list");
    if (!container) return;

    container.innerHTML = DATA.featuredProjects
      .map((proj) => {
        const imgSrc = encodeAssetPath(proj.image);
        const hasLocalVideo = Boolean(proj.localVideo);
        const hasExternalVideo = Boolean(proj.externalVideoUrl);

        return `
        <article class="group bg-white border border-neutral-200 hover:border-neutral-950 transition-all duration-300 shadow-sm hover:shadow-md grid grid-cols-1 lg:grid-cols-12">
          <!-- Left Archival Uncropped Visual Plate -->
          <div class="lg:col-span-5 bg-neutral-100 border-b lg:border-b-0 lg:border-r border-neutral-200 p-4 sm:p-6 flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                ${escapeHtml(proj.certId ? `${proj.id} · ${proj.certId}` : proj.id)}
              </span>
              ${verificationBadgeHtml(proj.verification, proj.verificationId)}
            </div>

            <button
              type="button"
              onclick="openDetailById('${escapeHtml(proj.id)}')"
              class="block w-full aspect-[4/3] bg-white border border-neutral-200 p-2 overflow-hidden text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
              aria-label="Inspect ${escapeHtml(proj.title)}"
            >
              <img
                src="${imgSrc}"
                alt="${escapeHtml(proj.title)}"
                loading="lazy"
                class="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </button>

            <div class="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-neutral-400">
              <span>${proj.isSoftwarePreview ? "FULL UI PREVIEW" : "UNCROPPED CERTIFICATE + QR"}</span>
              <span>CLICK TO INSPECT</span>
            </div>
          </div>

          <!-- Right Case Study Details -->
          <div class="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span class="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                  ${escapeHtml(proj.category)} // ${escapeHtml(proj.subCategory)}
                </span>
                <span class="font-mono text-[10px] uppercase tracking-widest bg-neutral-950 text-white px-2.5 py-1">
                  ${escapeHtml(proj.impactBadge)}
                </span>
              </div>

              <h3 class="font-display text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 group-hover:text-black leading-snug mb-2">
                ${escapeHtml(proj.title)}
              </h3>

              <p class="font-mono text-xs text-neutral-600 mb-4">
                <span class="text-neutral-400">ROLE:</span> ${escapeHtml(proj.narrativeRole)}
                ${
                  proj.printedRole && proj.printedRole !== proj.narrativeRole
                    ? `<span class="block text-[11px] text-neutral-400 mt-0.5">PRINTED CERT ROLE: ${escapeHtml(proj.printedRole)}</span>`
                    : ""
                }
              </p>

              <p class="text-sm sm:text-base text-neutral-600 font-light leading-relaxed mb-5">
                ${escapeHtml(proj.summary)}
              </p>

              <!-- Scope bullets -->
              <ul class="space-y-2 mb-5 text-xs sm:text-sm text-neutral-600 border-l-2 border-neutral-200 pl-4">
                ${proj.scopeDetails.map((line) => `<li class="leading-relaxed">${escapeHtml(line)}</li>`).join("")}
              </ul>

              <!-- Tags -->
              <div class="flex flex-wrap gap-1.5 mb-6">
                ${proj.tags
                  .map(
                    (t) =>
                      `<span class="font-mono text-[10px] uppercase tracking-wide bg-neutral-100 text-neutral-700 px-2.5 py-1">${escapeHtml(
                        t
                      )}</span>`
                  )
                  .join("")}
              </div>
            </div>

            <!-- Action Row -->
            <div class="border-t border-neutral-100 pt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onclick="openDetailById('${escapeHtml(proj.id)}')"
                class="font-display text-xs sm:text-sm font-medium tracking-wide border border-neutral-950 bg-white text-neutral-950 px-5 py-2.5 group-hover:bg-neutral-950 group-hover:text-white transition-colors rounded-none inline-flex items-center gap-2"
              >
                View Full Case Study
                <span class="transition-transform group-hover:translate-x-1">&rarr;</span>
              </button>

              ${
                hasLocalVideo
                  ? `<button
                      type="button"
                      onclick="openProjectVideo('${escapeHtml(proj.id)}')"
                      class="font-mono text-[11px] uppercase tracking-wider bg-neutral-950 text-white border border-neutral-950 px-4 py-2.5 hover:bg-neutral-800 transition-colors rounded-none"
                    >
                      &#9654; Play 4K Teaser
                    </button>`
                  : ""
              }

              ${
                hasExternalVideo
                  ? `<a
                      href="${escapeHtml(proj.externalVideoUrl)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="font-mono text-[11px] uppercase tracking-wider bg-neutral-100 text-neutral-900 border border-neutral-300 px-4 py-2.5 hover:border-neutral-950 hover:bg-neutral-200 transition-colors rounded-none"
                    >
                      ${escapeHtml(proj.externalVideoLabel || "Watch Output Video")} &nearr;
                    </a>`
                  : ""
              }
            </div>
          </div>
        </article>`;
      })
      .join("");
  }

  // -------------------- 3. FLAGSHIP PROGRAM CLUSTERS --------------------
  function renderProgramClusters() {
    const grid = document.getElementById("program-clusters-grid");
    if (!grid) return;

    grid.innerHTML = DATA.programClusters
      .map(
        (cluster) => `
        <div class="bg-white border border-neutral-200 hover:border-neutral-950 transition-colors p-6 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="font-mono text-[10px] uppercase tracking-widest text-neutral-400">${escapeHtml(cluster.code)}</span>
              <span class="font-mono text-[10px] uppercase tracking-widest bg-neutral-950 text-white px-2 py-0.5">${escapeHtml(cluster.certCount)}</span>
            </div>
            <h3 class="font-display text-xl font-bold text-neutral-950 mb-1">${escapeHtml(cluster.title)}</h3>
            <p class="font-mono text-[11px] text-neutral-500 mb-3">${escapeHtml(cluster.subtitle)}</p>
            <p class="text-sm text-neutral-600 font-light leading-relaxed mb-5">${escapeHtml(cluster.description)}</p>
          </div>

          <div class="border-t border-neutral-100 pt-4 space-y-2">
            <p class="font-mono text-[10px] uppercase tracking-widest text-neutral-400">LINKED CERTIFICATES</p>
            <div class="flex flex-wrap gap-1.5">
              ${cluster.steps
                .map(
                  (step) => `
                  <button
                    type="button"
                    onclick="openDetailById('${escapeHtml(step.certId)}')"
                    class="text-left border border-neutral-200 bg-neutral-50 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors px-2.5 py-1.5 rounded-none group"
                  >
                    <span class="block font-mono text-[10px] font-semibold">${escapeHtml(step.certId)} · ${escapeHtml(step.label)}</span>
                    <span class="block font-sans text-[10px] text-neutral-500 group-hover:text-neutral-300">${escapeHtml(step.sub)}</span>
                  </button>`
                )
                .join("")}
            </div>
          </div>
        </div>`
      )
      .join("");
  }

  // -------------------- 4. LEADERSHIP TIMELINE (PART I — 6 CERTS) --------------------
  function renderLeadershipTimeline() {
    const container = document.getElementById("leadership-timeline");
    if (!container) return;

    const groups = [
      {
        year: "A.Y. 2025–2026",
        label: "CONCURRENT EXECUTIVE LEADERSHIP (3 ORGANIZATIONS)",
        certs: DATA.leadershipCertificates.filter((c) => c.academicYear === "A.Y. 2025–2026")
      },
      {
        year: "A.Y. 2024–2025",
        label: "REPRESENTATION, GOVERNANCE & DIGITAL COMMUNICATIONS",
        certs: DATA.leadershipCertificates.filter((c) => c.academicYear === "A.Y. 2024–2025")
      }
    ];

    container.innerHTML = groups
      .map(
        (group) => `
        <div class="relative border-l-2 border-neutral-200 pl-6 md:pl-10">
          <!-- Hollow Swiss Timeline Node -->
          <span class="absolute -left-[9px] top-1 w-4 h-4 bg-white border-2 border-neutral-950 rounded-full" aria-hidden="true"></span>

          <div class="flex flex-wrap items-baseline justify-between gap-2 mb-6">
            <div>
              <span class="font-mono text-xs uppercase tracking-widest bg-neutral-950 text-white px-2.5 py-1">${escapeHtml(group.year)}</span>
              <h3 class="font-display text-lg sm:text-xl font-bold uppercase tracking-tight text-neutral-950 mt-2.5">
                ${escapeHtml(group.label)}
              </h3>
            </div>
            <span class="font-mono text-[11px] uppercase tracking-widest text-neutral-400">${group.certs.length} CERTIFICATES</span>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            ${group.certs
              .map(
                (cert) => `
                <article
                  onclick="openDetailById('${escapeHtml(cert.id)}', 'leadership')"
                  class="group bg-white border border-neutral-200 hover:border-neutral-950 transition-all duration-300 shadow-sm hover:shadow-md flex flex-col cursor-pointer"
                >
                  <!-- Uncropped Framed Plate -->
                  <div class="bg-neutral-100 border-b border-neutral-200 p-3">
                    <div class="aspect-[4/3] bg-white border border-neutral-200/80 p-1.5 overflow-hidden">
                      <img
                        src="${encodeAssetPath(cert.image)}"
                        alt="${escapeHtml(cert.title)} certificate"
                        loading="lazy"
                        class="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                  </div>

                  <div class="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <span class="font-mono text-[10px] uppercase tracking-widest text-neutral-400">${escapeHtml(cert.id)} · ${escapeHtml(cert.shortOrg)}</span>
                        ${verificationBadgeHtml(cert.verification)}
                      </div>

                      <h4 class="font-display text-lg font-bold text-neutral-950 leading-snug mb-1">
                        ${escapeHtml(cert.title)}
                      </h4>
                      <p class="font-mono text-[11px] text-neutral-500 mb-3">
                        ${escapeHtml(cert.eventOrOrg)} · ${escapeHtml(cert.academicYear)}
                      </p>

                      <p class="text-sm text-neutral-600 font-light leading-relaxed mb-4">
                        ${escapeHtml(cert.cardCopy)}
                      </p>
                    </div>

                    <div>
                      <div class="flex flex-wrap gap-1 mb-4">
                        ${cert.tags
                          .slice(0, 3)
                          .map(
                            (t) =>
                              `<span class="font-mono text-[10px] bg-neutral-100 text-neutral-700 px-2 py-0.5">${escapeHtml(
                                t
                              )}</span>`
                          )
                          .join("")}
                      </div>

                      <div class="border-t border-neutral-100 pt-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-neutral-950">
                        <span>${escapeHtml(cert.certificateType)}</span>
                        <span class="group-hover:translate-x-1 transition-transform">Inspect &rarr;</span>
                      </div>
                    </div>
                  </div>
                </article>`
              )
              .join("")}
          </div>
        </div>`
      )
      .join("");
  }

  // -------------------- 5. ACTIVITIES & COMMITTEES ARCHIVE (PART II — 17 CERTS) --------------------
  const YEARS = ["All", "A.Y. 2025–2026", "A.Y. 2024–2025", "A.Y. 2023–2024"];
  const ROLES = [
    "All Roles",
    "Event Chairperson",
    "Technical Lead / Committee",
    "Finance / Risk / Media"
  ];

  function getFilteredActivities() {
    return DATA.activityCertificates.filter((item) => {
      if (state.year !== "All" && item.academicYear !== state.year) return false;
      if (state.role !== "All Roles" && item.roleFilter !== state.role) return false;
      if (state.qrOnly && item.verification !== "QR Code") return false;
      if (state.query.trim()) {
        const q = state.query.trim().toLowerCase();
        const hay = [
          item.id,
          item.title,
          item.eventOrOrg,
          item.shortOrg,
          item.academicYear,
          item.cardCopy,
          item.cluster || "",
          ...item.tags
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderFilterChips() {
    const yearGroup = document.getElementById("filter-year-group");
    const roleGroup = document.getElementById("filter-role-group");

    if (yearGroup) {
      yearGroup.innerHTML = YEARS.map((yr) => {
        const active = state.year === yr;
        const count =
          yr === "All"
            ? DATA.activityCertificates.length
            : DATA.activityCertificates.filter((c) => c.academicYear === yr).length;
        return `
          <button
            type="button"
            onclick="setYearFilter('${escapeHtml(yr)}')"
            class="font-mono text-[11px] uppercase tracking-wider px-3 py-1.5 border transition-colors rounded-none ${
              active
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-950 hover:text-neutral-950"
            }"
          >
            ${escapeHtml(yr === "All" ? "All Years" : yr)} <span class="${active ? "text-neutral-400" : "text-neutral-400"}">(${count})</span>
          </button>`;
      }).join("");
    }

    if (roleGroup) {
      roleGroup.innerHTML = ROLES.map((role) => {
        const active = state.role === role;
        return `
          <button
            type="button"
            onclick="setRoleFilter('${escapeHtml(role)}')"
            class="font-mono text-[11px] uppercase tracking-wider px-3 py-1.5 border transition-colors rounded-none ${
              active
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-950 hover:text-neutral-950"
            }"
          >
            ${escapeHtml(role)}
          </button>`;
      }).join("");
    }
  }

  function renderArchive() {
    renderFilterChips();
    const list = getFilteredActivities();
    const container = document.getElementById("archive-container");
    const countEl = document.getElementById("archive-count");
    const resetBtn = document.getElementById("reset-filters-btn");

    const isFiltered =
      state.year !== "All" || state.role !== "All Roles" || state.qrOnly || state.query.trim() !== "";
    if (countEl) {
      countEl.textContent = `SHOWING ${list.length} OF ${DATA.activityCertificates.length} CERTIFICATES`;
    }
    if (resetBtn) {
      resetBtn.classList.toggle("hidden", !isFiltered);
    }

    if (!container) return;

    if (list.length === 0) {
      container.innerHTML = `
        <div class="bg-white border border-neutral-200 p-12 text-center">
          <p class="font-mono text-xs uppercase tracking-widest text-neutral-400 mb-2">NO MATCHING CREDENTIALS</p>
          <p class="text-sm text-neutral-600 mb-5">Adjust your Academic Year, PM Role Type, or search query to view certificates.</p>
          <button type="button" onclick="resetArchiveFilters()" class="font-display text-xs uppercase tracking-wider bg-neutral-950 text-white px-5 py-2.5 rounded-none">
            Reset All Filters
          </button>
        </div>`;
      return;
    }

    if (state.view === "table") {
      container.innerHTML = `
        <div class="bg-white border border-neutral-200 overflow-x-auto archive-enter">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-neutral-200 bg-neutral-50 font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                <th class="py-3.5 px-4">ID</th>
                <th class="py-3.5 px-4">Role &amp; Event</th>
                <th class="py-3.5 px-4">Term</th>
                <th class="py-3.5 px-4">Role Type</th>
                <th class="py-3.5 px-4">Verification</th>
                <th class="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-100 text-sm">
              ${list
                .map(
                  (c, idx) => `
                  <tr
                    onclick="openDetailById('${escapeHtml(c.id)}', 'filteredActivity')"
                    style="--enter-delay:${Math.min(idx * 25, 280)}ms"
                    class="archive-enter hover:bg-neutral-50 transition-colors cursor-pointer group"
                  >
                    <td class="py-3.5 px-4 font-mono text-xs font-semibold text-neutral-950 whitespace-nowrap">${escapeHtml(c.id)}</td>
                    <td class="py-3.5 px-4">
                      <p class="font-display font-semibold text-neutral-950 group-hover:underline">${escapeHtml(c.title)}</p>
                      <p class="text-xs text-neutral-500 mt-0.5">${escapeHtml(c.eventOrOrg)}</p>
                    </td>
                    <td class="py-3.5 px-4 font-mono text-xs text-neutral-600 whitespace-nowrap">${escapeHtml(c.academicYear)}</td>
                    <td class="py-3.5 px-4 font-mono text-[11px] text-neutral-600 whitespace-nowrap">${escapeHtml(c.roleFilter)}</td>
                    <td class="py-3.5 px-4 whitespace-nowrap">${verificationBadgeHtml(c.verification)}</td>
                    <td class="py-3.5 px-4 text-right font-mono text-xs text-neutral-950 whitespace-nowrap">Inspect &rarr;</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    // Default: Swiss Archival Grid View (uncropped object-contain certificate plates)
    container.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${list
          .map(
            (c, idx) => `
            <article
              onclick="openDetailById('${escapeHtml(c.id)}', 'filteredActivity')"
              style="--enter-delay:${Math.min(idx * 38, 340)}ms"
              class="archive-enter group bg-white border border-neutral-200 hover:border-neutral-950 transition-all duration-300 shadow-sm hover:shadow-md flex flex-col cursor-pointer"
            >
              <!-- Uncropped Certificate Plate -->
              <div class="bg-neutral-100 border-b border-neutral-200 p-3 relative">
                <div class="aspect-[4/3] bg-white border border-neutral-200/80 p-1.5 overflow-hidden">
                  <img
                    src="${encodeAssetPath(c.image)}"
                    alt="${escapeHtml(c.title)}"
                    loading="lazy"
                    class="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                ${
                  c.cluster
                    ? `<span class="absolute top-5 left-5 font-mono text-[9px] uppercase tracking-widest bg-neutral-950 text-white px-2 py-0.5">${escapeHtml(
                        c.cluster
                      )}</span>`
                    : ""
                }
              </div>

              <div class="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <span class="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                      ${escapeHtml(c.id)} · ${escapeHtml(c.academicYear)}
                    </span>
                    ${verificationBadgeHtml(c.verification)}
                  </div>

                  <h3 class="font-display text-base sm:text-lg font-bold text-neutral-950 leading-snug mb-1 group-hover:text-black">
                    ${escapeHtml(c.title)}
                  </h3>
                  <p class="font-mono text-[11px] text-neutral-500 mb-3">
                    ${escapeHtml(c.eventOrOrg)}
                  </p>
                  <p class="text-sm text-neutral-600 font-light leading-relaxed mb-4">
                    ${escapeHtml(c.cardCopy)}
                  </p>
                </div>

                <div>
                  <div class="flex flex-wrap gap-1 mb-4">
                    ${c.tags
                      .slice(0, 3)
                      .map(
                        (t) =>
                          `<span class="font-mono text-[10px] bg-neutral-100 text-neutral-700 px-2 py-0.5">${escapeHtml(
                            t
                          )}</span>`
                      )
                      .join("")}
                  </div>

                  <div class="border-t border-neutral-100 pt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                    <span>${escapeHtml(c.roleFilter)}</span>
                    <span class="text-neutral-950 font-semibold group-hover:translate-x-1 transition-transform">View Scan &rarr;</span>
                  </div>
                </div>
              </div>
            </article>`
          )
          .join("")}
      </div>`;
  }

  // -------------------- 6. INDUSTRY CERTS & DIGITAL BADGES --------------------
  function renderIndustryAndBadges() {
    const badgesGrid = document.getElementById("badges-grid");
    if (badgesGrid) {
      badgesGrid.innerHTML = DATA.digitalBadges
        .map(
          (b) => `
          <button
            type="button"
            onclick="openDetailById('${escapeHtml(b.linkedCertId)}', 'industry')"
            class="bg-white border border-neutral-200 hover:border-neutral-950 transition-all p-4 flex flex-col items-center text-center group rounded-none"
          >
            <div class="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center mb-3">
              <img
                src="${encodeAssetPath(b.image)}"
                alt="${escapeHtml(b.title)} badge"
                loading="lazy"
                class="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <p class="font-display text-xs sm:text-sm font-bold text-neutral-950 leading-tight">${escapeHtml(b.title)}</p>
            <p class="font-mono text-[10px] uppercase tracking-wider text-neutral-400 mt-1">${escapeHtml(b.issuer)}</p>
          </button>`
        )
        .join("");
    }

    const certsGrid = document.getElementById("industry-certs-grid");
    if (certsGrid) {
      certsGrid.innerHTML = DATA.industryCertificates
        .map(
          (c) => `
          <article
            onclick="openDetailById('${escapeHtml(c.id)}', 'industry')"
            class="group bg-white border border-neutral-200 hover:border-neutral-950 transition-all duration-300 shadow-sm hover:shadow-md flex flex-col cursor-pointer"
          >
            <div class="bg-neutral-100 border-b border-neutral-200 p-3">
              <div class="aspect-[4/3] bg-white border border-neutral-200/80 p-1.5 overflow-hidden">
                <img
                  src="${encodeAssetPath(c.image)}"
                  alt="${escapeHtml(c.title)}"
                  loading="lazy"
                  class="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
            </div>

            <div class="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="font-mono text-[10px] uppercase tracking-widest text-neutral-400">${escapeHtml(c.id)} · ${escapeHtml(c.issuer)}</span>
                  <span class="font-mono text-[10px] uppercase tracking-wider bg-neutral-100 text-neutral-700 px-2 py-0.5">${escapeHtml(c.date)}</span>
                </div>
                <h3 class="font-display text-base sm:text-lg font-bold text-neutral-950 leading-snug mb-2">
                  ${escapeHtml(c.title)}
                </h3>
                <p class="text-sm text-neutral-600 font-light leading-relaxed mb-4">
                  ${escapeHtml(c.summary)}
                </p>
              </div>
              <div class="border-t border-neutral-100 pt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                <span>${escapeHtml(c.category)}</span>
                <span class="text-neutral-950 font-semibold group-hover:translate-x-1 transition-transform">Inspect &rarr;</span>
              </div>
            </div>
          </article>`
        )
        .join("");
    }

    const honorsGrid = document.getElementById("honors-grid");
    if (honorsGrid) {
      honorsGrid.innerHTML = DATA.honorsAndTraining
        .map(
          (h) => `
          <div class="p-6">
            <div class="flex items-center justify-between mb-2">
              <span class="font-mono text-[10px] uppercase tracking-widest bg-neutral-950 text-white px-2 py-0.5">${escapeHtml(h.type)}</span>
              <span class="font-mono text-[10px] text-neutral-400">${escapeHtml(h.date)}</span>
            </div>
            <h4 class="font-display text-base font-bold text-neutral-950 mb-1">${escapeHtml(h.title)}</h4>
            <p class="text-xs text-neutral-500">${escapeHtml(h.org)}</p>
          </div>`
        )
        .join("");
    }
  }

  // -------------------- 7. FILTER CONTROLS --------------------
  window.setYearFilter = function (yr) {
    state.year = yr;
    renderArchive();
  };

  window.setRoleFilter = function (role) {
    state.role = role;
    renderArchive();
  };

  window.resetArchiveFilters = function () {
    state.year = "All";
    state.role = "All Roles";
    state.qrOnly = false;
    state.query = "";
    const searchEl = document.getElementById("archive-search");
    const qrEl = document.getElementById("qr-only-toggle");
    if (searchEl) searchEl.value = "";
    if (qrEl) qrEl.checked = false;
    renderArchive();
  };

  window.setArchiveView = function (viewMode) {
    state.view = viewMode;
    const gridBtn = document.getElementById("view-grid-btn");
    const tableBtn = document.getElementById("view-table-btn");
    if (gridBtn && tableBtn) {
      if (viewMode === "grid") {
        gridBtn.className =
          "font-mono text-[11px] uppercase tracking-widest px-3.5 py-2 border border-neutral-950 bg-neutral-950 text-white transition-colors rounded-none";
        tableBtn.className =
          "font-mono text-[11px] uppercase tracking-widest px-3.5 py-2 border border-neutral-300 bg-white text-neutral-600 hover:border-neutral-950 hover:text-neutral-950 transition-colors rounded-none";
      } else {
        tableBtn.className =
          "font-mono text-[11px] uppercase tracking-widest px-3.5 py-2 border border-neutral-950 bg-neutral-950 text-white transition-colors rounded-none";
        gridBtn.className =
          "font-mono text-[11px] uppercase tracking-widest px-3.5 py-2 border border-neutral-300 bg-white text-neutral-600 hover:border-neutral-950 hover:text-neutral-950 transition-colors rounded-none";
      }
    }
    renderArchive();
  };

  // -------------------- 8. DETAIL MODAL LOGIC --------------------
  function populateDetailModal(item) {
    if (!item) return;

    document.getElementById("modal-id-badge").textContent = item.displayId || item.id;
    document.getElementById("modal-category-label").textContent =
      item.category || item.certificateType || "Credential";

    const imgEl = document.getElementById("modal-image");
    imgEl.src = encodeAssetPath(item.image);
    imgEl.alt = item.title;

    document.getElementById("modal-verification-pill").innerHTML = verificationBadgeHtml(
      item.verification,
      item.verificationId
    );

    document.getElementById("modal-title").textContent = item.title;
    document.getElementById("modal-org").textContent = item.displayOrg || "";

    // Action buttons (local video / published output link)
    const actionsEl = document.getElementById("modal-actions");
    const actionBtns = [];
    if (item.localVideo) {
      actionBtns.push(
        `<button type="button" onclick="openProjectVideo('${escapeHtml(item.id)}')" class="font-mono text-[11px] uppercase tracking-wider bg-neutral-950 text-white px-4 py-2 hover:bg-neutral-800 transition-colors rounded-none">&#9654; Play 4K Teaser</button>`
      );
    }
    if (item.externalVideoUrl) {
      actionBtns.push(
        `<a href="${escapeHtml(
          item.externalVideoUrl
        )}" target="_blank" rel="noopener noreferrer" class="font-mono text-[11px] uppercase tracking-wider border border-neutral-950 bg-white text-neutral-950 px-4 py-2 hover:bg-neutral-950 hover:text-white transition-colors rounded-none">${escapeHtml(
          item.externalVideoLabel || "Watch Output Video"
        )} &nearr;</a>`
      );
    }
    if (actionBtns.length > 0) {
      actionsEl.innerHTML = actionBtns.join("");
      actionsEl.classList.remove("hidden");
      actionsEl.classList.add("flex");
    } else {
      actionsEl.innerHTML = "";
      actionsEl.classList.add("hidden");
      actionsEl.classList.remove("flex");
    }

    // Metadata key-value grid
    const metaRows = [];
    if (item.academicYear) metaRows.push(["Academic Year / Date", item.academicYear]);
    if (item.eventDates && item.eventDates !== item.academicYear)
      metaRows.push(["Event Window", item.eventDates]);
    if (item.eventDate && item.eventDate !== item.academicYear)
      metaRows.push(["Project / Event Date", item.eventDate]);
    if (item.issueDate) metaRows.push(["Date Issued", item.issueDate]);
    if (item.printedRole) metaRows.push(["Printed Cert Role", item.printedRole]);
    if (item.namePrinted) metaRows.push(["Name Printed", item.namePrinted]);
    if (item.certificateType) metaRows.push(["Credential Type", item.certificateType]);
    if (item.venue) metaRows.push(["Venue", item.venue]);

    document.getElementById("modal-meta-grid").innerHTML = metaRows
      .map(
        ([k, v]) => `
        <div>
          <span class="block font-mono text-[9px] uppercase tracking-widest text-neutral-400">${escapeHtml(k)}</span>
          <span class="block text-neutral-900 font-medium mt-0.5 leading-snug">${escapeHtml(v)}</span>
        </div>`
      )
      .join("");

    // Scope details (for featured projects)
    const scopeBlock = document.getElementById("modal-scope-block");
    const scopeList = document.getElementById("modal-scope-list");
    if (item.scopeDetails && item.scopeDetails.length > 0) {
      scopeList.innerHTML = item.scopeDetails
        .map((s) => `<li class="border-l-2 border-neutral-300 pl-3">${escapeHtml(s)}</li>`)
        .join("");
      scopeBlock.classList.remove("hidden");
    } else {
      scopeBlock.classList.add("hidden");
    }

    // What I Did (PM Breakdown)
    const breakdownList = document.getElementById("modal-breakdown-list");
    if (item.whatIDid && item.whatIDid.length > 0) {
      breakdownList.innerHTML = item.whatIDid
        .map(
          (b, idx) => `
          <div class="border-l-2 border-neutral-950 pl-3.5">
            <p class="font-display text-sm font-bold text-neutral-950">
              <span class="font-mono text-[10px] text-neutral-400 mr-1.5">0${idx + 1}</span>${escapeHtml(b.heading)}
            </p>
            <p class="text-xs sm:text-sm text-neutral-600 font-light leading-relaxed mt-1">${escapeHtml(b.detail)}</p>
          </div>`
        )
        .join("");
    }

    // Signatories
    const sigBlock = document.getElementById("modal-signatories-block");
    const sigList = document.getElementById("modal-signatories-list");
    if (item.signatories && item.signatories.length > 0) {
      sigList.innerHTML = item.signatories.map((s) => `<li>&bull; ${escapeHtml(s)}</li>`).join("");
      sigBlock.classList.remove("hidden");
    } else {
      sigBlock.classList.add("hidden");
    }

    // Tags
    const tagsBlock = document.getElementById("modal-tags-block");
    const tagsList = document.getElementById("modal-tags-list");
    if (item.tags && item.tags.length > 0) {
      tagsList.innerHTML = item.tags
        .map(
          (t) =>
            `<span class="font-mono text-[10px] uppercase tracking-wide bg-neutral-100 text-neutral-800 border border-neutral-200 px-2 py-0.5">${escapeHtml(
              t
            )}</span>`
        )
        .join("");
      tagsBlock.classList.remove("hidden");
    } else {
      tagsBlock.classList.add("hidden");
    }

    // Verification / Prompt Note
    const noteBlock = document.getElementById("modal-note-block");
    if (item.note) {
      noteBlock.textContent = `Note: ${item.note}`;
      noteBlock.classList.remove("hidden");
    } else {
      noteBlock.classList.add("hidden");
    }
  }

  // Smooth Swiss Modal Transition Helpers
  function openSwissModal(el) {
    if (!el) return;
    el.classList.remove("hidden");
    el.classList.add("flex");
    void el.offsetWidth;
    requestAnimationFrame(() => el.classList.add("is-open"));
  }

  function closeSwissModal(el, onClosed) {
    if (!el) return;
    el.classList.remove("is-open");
    setTimeout(() => {
      if (!el.classList.contains("is-open")) {
        el.classList.add("hidden");
        el.classList.remove("flex");
        if (typeof onClosed === "function") onClosed();
      }
    }, 260);
  }

  window.openDetailById = function (id, contextListType) {
    const item = ITEM_BY_ID.get(id);
    if (!item) return;

    if (contextListType === "leadership") {
      state.activeModalList = DATA.leadershipCertificates.map((c) => ITEM_BY_ID.get(c.id));
    } else if (contextListType === "filteredActivity") {
      state.activeModalList = getFilteredActivities().map((c) => ITEM_BY_ID.get(c.id));
    } else if (contextListType === "industry") {
      state.activeModalList = DATA.industryCertificates.map((c) => ITEM_BY_ID.get(c.id));
    } else {
      state.activeModalList = ALL_ITEMS;
    }

    state.activeModalIndex = state.activeModalList.findIndex((x) => x && x.id === item.id);
    populateDetailModal(item);

    const modal = document.getElementById("detail-modal");
    openSwissModal(modal);
    document.body.style.overflow = "hidden";
    if (window.PortfolioAudio) window.PortfolioAudio.modalOpen();
  };

  window.navigateDetailModal = function (delta) {
    if (!state.activeModalList.length) return;
    state.activeModalIndex =
      (state.activeModalIndex + delta + state.activeModalList.length) % state.activeModalList.length;
    populateDetailModal(state.activeModalList[state.activeModalIndex]);

    const bodyEl = document.getElementById("detail-modal-body");
    if (bodyEl) {
      const cls = delta >= 0 ? "modal-swap-next" : "modal-swap-prev";
      bodyEl.classList.remove("modal-swap-next", "modal-swap-prev");
      void bodyEl.offsetWidth;
      bodyEl.classList.add(cls);
    }
  };

  window.closeDetailModal = function () {
    const modal = document.getElementById("detail-modal");
    closeSwissModal(modal, () => {
      document.body.style.overflow = "";
    });
    if (window.PortfolioAudio) window.PortfolioAudio.modalClose();
  };

  // -------------------- 9. FULLSCREEN ZOOM, VIDEO & CV MODALS --------------------
  window.openFullscreenImage = function (src, caption) {
    const lb = document.getElementById("fullscreen-lightbox");
    document.getElementById("fullscreen-img").src = src;
    document.getElementById("fullscreen-caption").textContent = caption || "";
    openSwissModal(lb);
  };

  window.closeFullscreenImage = function () {
    const lb = document.getElementById("fullscreen-lightbox");
    closeSwissModal(lb);
  };

  window.openProjectVideo = function (projId) {
    const item = ITEM_BY_ID.get(projId);
    if (!item || !item.localVideo) return;
    window.openVideoModal(
      item.localVideo,
      `${item.title} — Virtual Museum Teaser (4K)`,
      item.externalVideoUrl || ""
    );
  };

  window.openVideoModal = function (videoPath, title, externalUrl) {
    const modal = document.getElementById("video-modal");
    const player = document.getElementById("video-player");
    const titleEl = document.getElementById("video-modal-title");
    const extEl = document.getElementById("video-external-link");

    titleEl.textContent = title || "Project Video Deliverable";
    player.src = encodeAssetPath(videoPath);
    if (externalUrl && extEl) {
      extEl.href = externalUrl;
      extEl.classList.remove("hidden");
    } else if (extEl) {
      extEl.classList.add("hidden");
    }

    openSwissModal(modal);
    document.body.style.overflow = "hidden";
    if (window.PortfolioAudio) {
      if (typeof window.PortfolioAudio.pauseLofi === "function") {
        window.PortfolioAudio.pauseLofi();
      }
      window.PortfolioAudio.modalOpen();
    }
  };

  window.closeVideoModal = function () {
    const modal = document.getElementById("video-modal");
    const player = document.getElementById("video-player");
    player.pause();
    closeSwissModal(modal, () => {
      player.removeAttribute("src");
      player.load();
      if (document.getElementById("detail-modal").classList.contains("hidden")) {
        document.body.style.overflow = "";
      }
    });
    if (window.PortfolioAudio) window.PortfolioAudio.modalClose();
  };

  window.openCvModal = function () {
    const modal = document.getElementById("cv-modal");
    const iframe = document.getElementById("cv-iframe");
    if (!iframe.src) {
      const ver = DATA.profile.cvVersion ? `?v=${encodeURIComponent(DATA.profile.cvVersion)}` : "";
      iframe.src = encodeAssetPath(DATA.profile.cvPath) + ver;
    }
    openSwissModal(modal);
    document.body.style.overflow = "hidden";
    if (window.PortfolioAudio) window.PortfolioAudio.modalOpen();
  };

  window.closeCvModal = function () {
    const modal = document.getElementById("cv-modal");
    closeSwissModal(modal, () => {
      document.body.style.overflow = "";
    });
    if (window.PortfolioAudio) window.PortfolioAudio.modalClose();
  };

  // -------------------- 10. CONTACT & UTILITIES --------------------
  window.copyEmail = function () {
    const btn = document.getElementById("copy-email-btn");
    if (navigator.clipboard) {
      navigator.clipboard.writeText(DATA.profile.email).then(() => {
        if (btn) {
          btn.textContent = "COPIED";
          setTimeout(() => {
            btn.textContent = "COPY";
          }, 1800);
        }
      });
    }
  };

  window.handleContactSubmit = function (event) {
    event.preventDefault();
    const name = document.getElementById("c-name").value.trim();
    const email = document.getElementById("c-email").value.trim();
    const subject = document.getElementById("c-subject").value.trim();
    const message = document.getElementById("c-message").value.trim();
    const feedback = document.getElementById("contact-feedback");

    const body = `From: ${name} (${email})\n\n${message}`;
    const mailtoUrl = `mailto:${encodeURIComponent(DATA.profile.email)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoUrl;

    if (feedback) {
      feedback.textContent =
        "Opening your default email client with the pre-filled inquiry to saimondlin8@gmail.com...";
      feedback.classList.remove("hidden");
    }
  };

  // -------------------- 11. NAVIGATION, SCROLL & KEYBOARD --------------------
  function initInteractions() {
    // Search & QR toggle listeners
    const searchEl = document.getElementById("archive-search");
    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        state.query = e.target.value;
        renderArchive();
      });
    }

    const qrEl = document.getElementById("qr-only-toggle");
    if (qrEl) {
      qrEl.addEventListener("change", (e) => {
        state.qrOnly = e.target.checked;
        renderArchive();
      });
    }

    // Header scroll elevation
    const header = document.getElementById("site-header");
    window.addEventListener(
      "scroll",
      () => {
        if (!header) return;
        if (window.scrollY > 24) {
          header.classList.add("py-4", "border-neutral-200", "shadow-sm");
          header.classList.remove("py-6", "border-transparent");
        } else {
          header.classList.remove("py-4", "border-neutral-200", "shadow-sm");
          header.classList.add("py-6", "border-transparent");
        }
      },
      { passive: true }
    );

    // Mobile drawer toggle
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    const iconHam = document.getElementById("icon-hamburger");
    const iconClose = document.getElementById("icon-close");
    let drawerOpen = false;

    function setDrawer(open) {
      drawerOpen = open;
      menuBtn.setAttribute("aria-expanded", String(open));
      iconHam.classList.toggle("hidden", open);
      iconClose.classList.toggle("hidden", !open);
      if (open) {
        drawer.classList.remove("hidden");
        drawer.classList.add("flex");
        requestAnimationFrame(() => drawer.classList.remove("opacity-0"));
        document.body.style.overflow = "hidden";
      } else {
        drawer.classList.add("opacity-0");
        setTimeout(() => {
          drawer.classList.add("hidden");
          drawer.classList.remove("flex");
        }, 200);
        document.body.style.overflow = "";
      }
    }

    if (menuBtn) {
      menuBtn.addEventListener("click", () => setDrawer(!drawerOpen));
    }

    document.querySelectorAll(".mobile-nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        if (drawerOpen) setDrawer(false);
      });
    });

    // Scroll reveal observer
    const revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.06 }
      );
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("in-view"));
    }

    // Active nav highlight on scroll
    const navLinks = document.querySelectorAll(".nav-link");
    const sections = ["overview", "projects", "leadership", "archive", "certifications", "attachments", "contact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              navLinks.forEach((l) => {
                const isActive = l.dataset.nav === id;
                l.classList.toggle("is-active", isActive);
                l.classList.toggle("text-neutral-950", isActive);
                l.classList.toggle("text-neutral-500", !isActive);
              });
            }
          });
        },
        { rootMargin: "-30% 0px -60% 0px" }
      );
      sections.forEach((s) => navObserver.observe(s));
    }

    // Keyboard shortcuts (Escape / ArrowLeft / ArrowRight)
    document.addEventListener("keydown", (e) => {
      const fsLb = document.getElementById("fullscreen-lightbox");
      const videoModal = document.getElementById("video-modal");
      const cvModal = document.getElementById("cv-modal");
      const detailModal = document.getElementById("detail-modal");

      if (e.key === "Escape") {
        if (!fsLb.classList.contains("hidden")) {
          closeFullscreenImage();
        } else if (!videoModal.classList.contains("hidden")) {
          closeVideoModal();
        } else if (!cvModal.classList.contains("hidden")) {
          closeCvModal();
        } else if (!detailModal.classList.contains("hidden")) {
          closeDetailModal();
        }
      } else if (!detailModal.classList.contains("hidden") && fsLb.classList.contains("hidden")) {
        if (e.key === "ArrowLeft") navigateDetailModal(-1);
        if (e.key === "ArrowRight") navigateDetailModal(1);
      }
    });
  }

  // -------------------- BOOTSTRAP --------------------
  renderHeroAndOverview();
  renderFeaturedProjects();
  renderProgramClusters();
  renderLeadershipTimeline();
  renderArchive();
  renderIndustryAndBadges();
  initInteractions();
})();
