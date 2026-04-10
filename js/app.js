(() => {
  const DATA_DIR = 'data';
  const TOOL_BATCH_SIZE = 12;
  const SUGGESTIONS_KEY = 'toolAtlasSuggestions';
  const SUPPORT_EMAIL = 'all.inn.one.support@gmail.com';

  const state = {
    categories: [],
    categoryById: new Map(),
    categoryCache: new Map(),
    menuGroups: [],
    menuGroupByContainerId: new Map(),
    menuDataCache: new Map(),
    activeCategoryId: null,
    activeTools: [],
    activeFilter: 'all',
    searchQuery: '',
    searchTimer: 0,
    visibleCount: TOOL_BATCH_SIZE,
    selectedToolId: null,
    renderToken: 0,
    theme: 'dark'
  };

  const dom = {};
  let scrollObserver = null;

  const TYPE_RENDERERS = {
    image: renderImageSummary,
    text: renderTextSummary,
    pdf: renderPdfSummary,
    video: renderMediaSummary,
    audio: renderMediaSummary,
    developer: renderDeveloperSummary,
    utility: renderUtilitySummary
  };

  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    cacheDom();
    initializeTheme();
    bindEvents();
    initSuggestCategoryMenu();
    createParticles();
    window.requestAnimationFrame(() => document.body.classList.add('motion-ready'));

    try {
      await loadCategories();
      hydrateFromHash();
      initScrollAnimations();
      renderSuggestions();
      updateOperationCounter();
    } catch (error) {
      setLoadStatus(`Failed to load categories: ${error.message}`);
      renderError('categoryGrid', 'Unable to load category metadata. Check the data files and serve the site over HTTP.');
    }
  }

  function initScrollAnimations() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (scrollObserver) {
      scrollObserver.disconnect();
    }

    scrollObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        scrollObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.16,
      rootMargin: '0px 0px -10% 0px'
    });

    refreshScrollAnimations();
  }

  function refreshScrollAnimations() {
    if (!scrollObserver) return;

    const targets = [
      ...document.querySelectorAll('.category-card'),
      ...document.querySelectorAll('.tool-card'),
      ...document.querySelectorAll('.workflow-card'),
      ...document.querySelectorAll('.value-item'),
      ...document.querySelectorAll('.suggest-shell, .suggest-recent'),
      ...document.querySelectorAll('.bottom-feature-card'),
      ...document.querySelectorAll('.bottom-ribbon'),
      ...document.querySelectorAll('.cta-card'),
      ...document.querySelectorAll('.browser-sidebar, .browser-main, .browser-preview')
    ];

    targets.forEach((node, index) => {
      if (node.dataset.revealReady === '1') return;

      const lane = index % 3;
      const direction = lane === 0 ? 'left' : lane === 2 ? 'right' : 'up';

      node.dataset.revealReady = '1';
      node.dataset.reveal = direction;
      node.style.setProperty('--reveal-delay', `${Math.min(lane * 90, 180)}ms`);
      node.classList.add('scroll-reveal');
      scrollObserver.observe(node);
    });
  }

  function cacheDom() {
    dom.menuToggle = document.getElementById('menuToggle');
    dom.mainNav = document.getElementById('mainNav');
    dom.themeToggle = document.getElementById('themeToggle');
    dom.navImageTools = document.getElementById('nav-image-tools');
    dom.navTextTools = document.getElementById('nav-text-tools');
    dom.navDevTools = document.getElementById('nav-dev-tools');
    dom.navUnitTools = document.getElementById('nav-unit-tools');
    dom.navUtilityTools = document.getElementById('nav-utility-tools');
    dom.navDocumentTools = document.getElementById('nav-document-tools');
    dom.navPdfTools = document.getElementById('nav-pdf-tools');
    dom.navVideoTools = document.getElementById('nav-video-tools');
    dom.navAudioTools = document.getElementById('nav-audio-tools');
    dom.categoryGrid = document.getElementById('categoryGrid');
    dom.categoryList = document.getElementById('categoryList');
    dom.heroPreviewGrid = document.getElementById('heroPreviewGrid');
    dom.heroToolsCountValue = document.getElementById('heroToolsCountValue');
    dom.heroCategoryCountValue = document.getElementById('heroCategoryCountValue');
    dom.operationsCountValue = document.getElementById('operationsCountValue');
    dom.operationsBadge = document.getElementById('operationsBadge');
    dom.toolsBadgeItem = document.getElementById('toolsBadgeItem');
    dom.categoriesBadgeItem = document.getElementById('categoriesBadgeItem');
    dom.categoryCountLabel = document.getElementById('categoryCountLabel');
    dom.categoryCountHint = document.getElementById('categoryCountHint');
    dom.activeCategoryTitle = document.getElementById('activeCategoryTitle');
    dom.activeCategoryDescription = document.getElementById('activeCategoryDescription');
    dom.navToolSearch = document.getElementById('navToolSearch');
    dom.navSearchResults = document.getElementById('navSearchResults');
    dom.toolChips = document.getElementById('toolChips');
    dom.loadStatus = document.getElementById('loadStatus');
    dom.toolGrid = document.getElementById('toolGrid');
    dom.loadMoreBtn = document.getElementById('loadMoreBtn');
    dom.previewPlaceholder = document.getElementById('previewPlaceholder');
    dom.previewContent = document.getElementById('previewContent');
    dom.previewTitle = document.getElementById('previewTitle');
    dom.previewDescription = document.getElementById('previewDescription');
    dom.previewInput = document.getElementById('previewInput');
    dom.previewOutput = document.getElementById('previewOutput');
    dom.previewOpenButton = document.getElementById('previewOpenButton');
    dom.toolModal = document.getElementById('toolModal');
    dom.toolModalClose = document.getElementById('toolModalClose');
    dom.toolModalContainer = document.getElementById('toolModalContainer');
    dom.toolBackLink = document.getElementById('toolBackLink');
    dom.toolModalTitle = document.getElementById('toolModalTitle');
    dom.toolSuggestForm = document.getElementById('toolSuggestForm');
    dom.suggestToolName = document.getElementById('suggestToolName');
    dom.suggestCategory = document.getElementById('suggestCategory');
    dom.suggestCategoryField = document.getElementById('suggestCategoryField');
    dom.suggestCategoryTrigger = document.getElementById('suggestCategoryTrigger');
    dom.suggestCategoryPanel = document.getElementById('suggestCategoryPanel');
    dom.suggestCategoryLabel = document.getElementById('suggestCategoryLabel');
    dom.suggestDescription = document.getElementById('suggestDescription');
    dom.suggestContact = document.getElementById('suggestContact');
    dom.suggestStatus = document.getElementById('suggestStatus');
    dom.suggestMeta = document.getElementById('suggestMeta');
    dom.suggestList = document.getElementById('suggestList');
    dom.emailSuggestionsBtn = document.getElementById('emailSuggestionsBtn');
    dom.downloadSuggestionsBtn = document.getElementById('downloadSuggestionsBtn');
  }

  function bindEvents() {
    dom.menuToggle.addEventListener('click', toggleMobileNav);
    dom.themeToggle.addEventListener('click', toggleTheme);
    dom.categoryGrid.addEventListener('click', onCategoryClick);
    dom.categoryList.addEventListener('click', onCategoryListClick);
    dom.toolChips.addEventListener('click', onChipClick);
    dom.toolGrid.addEventListener('click', onToolGridClick);
    dom.loadMoreBtn.addEventListener('click', () => {
      state.visibleCount += TOOL_BATCH_SIZE;
      renderActiveTools();
    });
    dom.navToolSearch?.addEventListener('input', () => {
      window.clearTimeout(state.searchTimer);
      state.searchTimer = window.setTimeout(() => {
        handleGlobalSearch();
      }, 160);
    });
    dom.navSearchResults?.addEventListener('click', onNavSearchResultClick);
    dom.navToolSearch?.addEventListener('focus', () => {
      if ((dom.navToolSearch?.value || '').trim()) {
        handleGlobalSearch();
      }
    });
    document.addEventListener('click', onNavSearchOutsideClick);
    window.addEventListener('hashchange', hydrateFromHash);
    dom.toolModalClose.addEventListener('click', closeToolModal);
    dom.toolBackLink.addEventListener('click', closeToolModal);
    dom.toolModal.addEventListener('click', (e) => {
      if (e.target === dom.toolModal) closeToolModal();
    });
    dom.previewOpenButton.addEventListener('click', (e) => {
      e.preventDefault();
      if (state.selectedToolId) openToolModal(state.selectedToolId);
    });

    if (dom.toolSuggestForm) {
      dom.toolSuggestForm.addEventListener('submit', handleSuggestionSubmit);
    }

    if (dom.downloadSuggestionsBtn) {
      dom.downloadSuggestionsBtn.addEventListener('click', downloadSuggestions);
    }

    if (dom.emailSuggestionsBtn) {
      dom.emailSuggestionsBtn.addEventListener('click', sendSuggestionByEmail);
    }

    if (dom.suggestCategoryTrigger && dom.suggestCategoryPanel) {
      dom.suggestCategoryTrigger.addEventListener('click', toggleSuggestCategoryMenu);
      dom.suggestCategoryTrigger.addEventListener('keydown', onSuggestCategoryTriggerKeydown);
      dom.suggestCategoryPanel.addEventListener('click', onSuggestCategoryOptionClick);
      dom.suggestCategoryPanel.addEventListener('keydown', onSuggestCategoryPanelKeydown);
      document.addEventListener('click', onSuggestCategoryOutsideClick);
      document.addEventListener('keydown', onSuggestCategoryEscape);
    }

    window.addEventListener('storage', (event) => {
      const counterKey = window.ToolAtlasCounter?.key || 'toolAtlasOperationCount';
      if (event.key === counterKey) {
        updateOperationCounter();
      }
    });

    window.addEventListener('toolAtlasOperationCountChanged', updateOperationCounter);
  }

  function initSuggestCategoryMenu() {
    if (!dom.suggestCategory || !dom.suggestCategoryPanel || !dom.suggestCategoryLabel) return;

    dom.suggestCategoryPanel.innerHTML = '';
    [...dom.suggestCategory.options]
      .filter(option => option.value)
      .forEach(option => {
        const node = document.createElement('button');
        node.type = 'button';
        node.className = 'select-option';
        node.dataset.value = option.value;
        node.setAttribute('role', 'option');
        node.textContent = option.textContent;
        dom.suggestCategoryPanel.appendChild(node);
      });

    syncSuggestCategoryLabel();
  }

  function toggleSuggestCategoryMenu() {
    if (!dom.suggestCategoryField || !dom.suggestCategoryPanel || !dom.suggestCategoryTrigger) return;
    const isOpen = dom.suggestCategoryField.classList.toggle('is-open');
    dom.suggestCategoryPanel.classList.toggle('hidden', !isOpen);
    dom.suggestCategoryTrigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  function closeSuggestCategoryMenu() {
    if (!dom.suggestCategoryField || !dom.suggestCategoryPanel || !dom.suggestCategoryTrigger) return;
    dom.suggestCategoryField.classList.remove('is-open');
    dom.suggestCategoryPanel.classList.add('hidden');
    dom.suggestCategoryTrigger.setAttribute('aria-expanded', 'false');
  }

  function onSuggestCategoryOptionClick(event) {
    const option = event.target.closest('.select-option');
    if (!option || !dom.suggestCategory) return;
    dom.suggestCategory.value = option.dataset.value || '';
    syncSuggestCategoryLabel();
    closeSuggestCategoryMenu();
    dom.suggestCategoryTrigger?.focus();
  }

  function onSuggestCategoryTriggerKeydown(event) {
    if (!dom.suggestCategoryPanel) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleSuggestCategoryMenu();
      const active = dom.suggestCategoryPanel.querySelector('.select-option.active') || dom.suggestCategoryPanel.querySelector('.select-option');
      active?.focus();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!dom.suggestCategoryField?.classList.contains('is-open')) {
        toggleSuggestCategoryMenu();
      }
      const first = dom.suggestCategoryPanel.querySelector('.select-option');
      first?.focus();
    }
  }

  function onSuggestCategoryPanelKeydown(event) {
    const options = [...dom.suggestCategoryPanel.querySelectorAll('.select-option')];
    if (!options.length) return;

    const currentIndex = options.indexOf(document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = options[Math.min(currentIndex + 1, options.length - 1)] || options[0];
      next.focus();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = options[Math.max(currentIndex - 1, 0)] || options[0];
      prev.focus();
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const active = document.activeElement?.closest('.select-option');
      if (!active || !dom.suggestCategory) return;
      dom.suggestCategory.value = active.dataset.value || '';
      syncSuggestCategoryLabel();
      closeSuggestCategoryMenu();
      dom.suggestCategoryTrigger?.focus();
    }
  }

  function onSuggestCategoryOutsideClick(event) {
    if (!dom.suggestCategoryField) return;
    if (!dom.suggestCategoryField.contains(event.target)) {
      closeSuggestCategoryMenu();
    }
  }

  function onSuggestCategoryEscape(event) {
    if (event.key === 'Escape') {
      closeSuggestCategoryMenu();
    }
  }

  function syncSuggestCategoryLabel() {
    if (!dom.suggestCategory || !dom.suggestCategoryLabel || !dom.suggestCategoryPanel) return;
    const selectedValue = dom.suggestCategory.value;
    const selectedOption = [...dom.suggestCategory.options].find(option => option.value === selectedValue);
    dom.suggestCategoryLabel.textContent = selectedOption?.textContent || 'Select category';

    [...dom.suggestCategoryPanel.querySelectorAll('.select-option')].forEach(node => {
      node.classList.toggle('active', node.dataset.value === selectedValue);
      node.setAttribute('aria-selected', node.dataset.value === selectedValue ? 'true' : 'false');
    });
  }

  function initializeTheme() {
    const savedTheme = localStorage.getItem('toolAtlasTheme');
    const preferredTheme = savedTheme || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    applyTheme(preferredTheme);
  }

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('toolAtlasTheme', state.theme);
    if (dom.themeToggle) {
      dom.themeToggle.textContent = state.theme === 'light' ? '☀' : '☾';
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
  }

  function toggleMobileNav() {
    dom.mainNav.classList.toggle('mobile-open');
  }

  function closeMobileNav() {
    dom.mainNav.classList.remove('mobile-open');
  }

  function openToolModal(toolId) {
    const tool = findToolById(toolId);
    if (!tool) return;
    
    dom.toolModalTitle.textContent = tool.name;
    dom.toolModalContainer.innerHTML = '';
    dom.toolModal.classList.remove('hidden');
    
    if (window.ToolAtlasEngine && window.ToolAtlasEngine.mount) {
      window.ToolAtlasEngine.mount(tool, dom.toolModalContainer);
    } else {
      dom.toolModalContainer.textContent = 'Tool engine not ready';
    }
  }

  function closeToolModal() {
    dom.toolModal.classList.add('hidden');
    dom.toolModalContainer.innerHTML = '';
  }

  function findToolById(toolId) {
    // First check active tools (currently loaded category)
    const activeTool = state.activeTools.find(t => t.id === toolId);
    if (activeTool) return activeTool;
    
    // If not found, search through all cached menu data
    for (const [groupId, tools] of state.menuDataCache.entries()) {
      const tool = tools.find(t => t.id === toolId);
      if (tool) return tool;
    }
    
    // If still not found, search through all cached categories
    for (const [categoryId, categoryData] of state.categoryCache.entries()) {
      const tools = Array.isArray(categoryData) ? categoryData : categoryData.tools || [];
      const tool = tools.find(t => t.id === toolId);
      if (tool) return tool;
    }
    
    return null;
  }

  function getMenuContainerById(containerId) {
    return {
      'nav-image-tools': dom.navImageTools,
      'nav-text-tools': dom.navTextTools,
      'nav-dev-tools': dom.navDevTools,
      'nav-unit-tools': dom.navUnitTools,
      'nav-utility-tools': dom.navUtilityTools,
      'nav-document-tools': dom.navDocumentTools,
      'nav-pdf-tools': dom.navPdfTools,
      'nav-video-tools': dom.navVideoTools,
      'nav-audio-tools': dom.navAudioTools
    }[containerId] || null;
  }

  function getToolHref(tool) {
    if (!tool || !tool.id) return 'tools/tool.html';
    const cat = tool.categoryId || '';
    return `tools/tool.html?tool=${encodeURIComponent(tool.id)}&cat=${encodeURIComponent(cat)}`;
  }

  function getToolGlyph(tool) {
    const id = String(tool?.id || '').toLowerCase();
    const name = String(tool?.name || '').toLowerCase();
    const text = `${id} ${name}`;

    if (/pdf/.test(text)) return '📄';
    if (/json/.test(text)) return '{ }';
    if (/ascii/.test(text)) return 'A#';
    if (/xor|rot13|hex/.test(text)) return '0x';
    if (/base64|encode|decode/.test(text)) return '⇄';
    if (/hash|md5|sha/.test(text)) return '#';
    if (/regex/.test(text)) return '.*';
    if (/jwt|token/.test(text)) return '🔐';
    if (/uuid|guid/.test(text)) return 'ID';
    if (/qr/.test(text)) return '▦';
    if (/password/.test(text)) return '🔑';
    if (/random|dice|coin/.test(text)) return '🎲';
    if (/timezone|time|clock/.test(text)) return '🕒';
    if (/image|png|jpg|jpeg|webp|heic|crop|resize/.test(text)) return '🖼️';
    if (/audio|mp3|wave|pitch|loud|silence|sound/.test(text)) return '♪';
    if (/video|subtitle|thumbnail/.test(text)) return '▶';
    if (/calculator|calc/.test(text)) return '∑';
    if (/text|word|case|markdown|lorem/.test(text)) return 'Aa';
    if (/convert|converter|unit|length|weight|temp|area|speed|data/.test(text)) return '↔';

    return typeIcon(tool?.type);
  }

  function renderNavDropdowns() {
    state.menuGroups.forEach(group => {
      const container = getMenuContainerById(group.containerId);
      if (!container) return;

      const list = state.menuDataCache.get(group.id) || [];
      container.innerHTML = '';

      list.slice(0, 18).forEach(tool => {
        const item = document.createElement('button');
        item.className = 'dropdown-item';
        item.dataset.toolId = tool.id;
        item.dataset.categoryId = tool.categoryId;
        item.type = 'button';
        item.innerHTML = `
          <span class="dropdown-item-icon" aria-hidden="true">${escapeHtml(getToolGlyph(tool))}</span>
          <div class="dropdown-item-content">
            <div class="dropdown-item-title">${escapeHtml(tool.name)}</div>
            <div class="dropdown-item-desc">${escapeHtml(tool.description)}</div>
          </div>
        `;
        container.appendChild(item);
      });
    });

    // Use event delegation for menu clicks
    document.addEventListener('click', handleMenuItemClick, false);
  }

  function handleMenuItemClick(event) {
    const button = event.target.closest('.dropdown-item');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const toolId = button.dataset.toolId;
    const categoryId = button.dataset.categoryId;
    if (toolId) {
      const href = `tools/tool.html?tool=${encodeURIComponent(toolId)}&cat=${encodeURIComponent(categoryId || '')}`;
      window.location.href = href;
    }
  }

  async function loadCategories() {
    setLoadStatus('Loading category metadata...');
    const data = await loadJson(`${DATA_DIR}/categories.json`);
    const categories = Array.isArray(data) ? data : data.categories || [];

    state.categories = categories;
    state.categoryById = new Map(categories.map(category => [category.id, category]));

    renderCategoryRail();
    renderHeroPreview();
    await updateCatalogCounts(categories);

    if (!state.activeCategoryId) {
      const defaultCategory = categories.find(category => category.featured) || categories[0];
      if (defaultCategory) {
        await openCategory(defaultCategory.id);
      }
    }

    await loadMenuGroups();
    await preloadMenuGroups();
  }

  async function updateCatalogCounts(categories) {
    const safeCategories = Array.isArray(categories) ? categories : [];
    const fallbackToolCount = safeCategories.reduce((sum, category) => sum + Number(category.count || 0), 0);

    const payloads = await Promise.allSettled(
      safeCategories.map(category => loadJson(category.file))
    );

    const totalTools = payloads.reduce((sum, result, index) => {
      if (result.status !== 'fulfilled') {
        return sum + Number(safeCategories[index]?.count || 0);
      }

      const payload = result.value;
      const tools = Array.isArray(payload) ? payload : payload?.tools || [];
      return sum + tools.length;
    }, 0) || fallbackToolCount;

    const categoryTotal = safeCategories.length;

    if (dom.categoryCountLabel) {
      dom.categoryCountLabel.textContent = `${categoryTotal} categories`;
    }

    if (dom.categoryCountHint) {
      dom.categoryCountHint.textContent = `${formatNumber(totalTools)} tools currently mapped in JSON files.`;
    }

    if (dom.heroToolsCountValue) {
      dom.heroToolsCountValue.textContent = formatNumber(totalTools);
    }

    if (dom.heroCategoryCountValue) {
      dom.heroCategoryCountValue.textContent = formatNumber(categoryTotal);
    }

    if (dom.toolsBadgeItem) {
      dom.toolsBadgeItem.textContent = `${formatNumber(totalTools)} tools in JSON catalog`;
    }

    if (dom.categoriesBadgeItem) {
      dom.categoriesBadgeItem.textContent = `${formatNumber(categoryTotal)} active data categories`;
    }
  }

  async function loadMenuGroups() {
    const payload = await loadJson(`${DATA_DIR}/menu-groups.json`);
    state.menuGroups = Array.isArray(payload) ? payload : payload.groups || [];
    state.menuGroupByContainerId = new Map(state.menuGroups.map(group => [group.containerId, group]));
  }

  async function preloadMenuGroups() {
    const loaders = state.menuGroups.map(group => ensureMenuGroupLoaded(group));
    await Promise.allSettled(loaders);
    renderNavDropdowns();
  }

  async function ensureMenuGroupLoaded(group) {
    if (state.menuDataCache.has(group.id)) return;

    const payload = await loadJson(group.file);
    const tools = Array.isArray(payload) ? payload : payload.tools || [];
    const normalized = tools.map(tool => ({
      ...tool,
      categoryId: payload.categoryId || group.id,
      categoryName: titleCase(payload.categoryId || group.id)
    }));

    state.menuDataCache.set(group.id, normalized);
  }

  async function hydrateFromHash() {
    const hash = window.location.hash.replace('#', '').trim();
    if (hash && state.categoryById.has(hash) && hash !== state.activeCategoryId) {
      await openCategory(hash);
    }
  }

  async function handleGlobalSearch() {
    const query = dom.navToolSearch?.value.trim().toLowerCase() || '';
    state.searchQuery = query;
    state.visibleCount = TOOL_BATCH_SIZE;

    if (!query) {
      renderNavSearchResults([]);
      if (state.activeCategoryId) {
        renderToolChips(state.activeTools);
        renderActiveTools();
        setLoadStatus(`Loaded ${state.activeTools.length} tools from ${state.categoryById.get(state.activeCategoryId)?.name || 'category'}.`);
      }
      return;
    }

    setLoadStatus(`Searching all tools for "${query}"...`);
    const matches = await findToolMatches(query, 8);
    renderNavSearchResults(matches, query);
    const match = matches[0] || null;

    if (!match) {
      dom.toolGrid.innerHTML = `<div class="empty-state">No tools found for "${escapeHtml(query)}".</div>`;
      dom.loadMoreBtn.hidden = true;
      dom.previewPlaceholder.classList.remove('hidden');
      dom.previewContent.classList.add('hidden');
      dom.previewPlaceholder.textContent = `No tools found for "${query}".`;
      setLoadStatus(`No tools found for "${query}".`);
      return;
    }

    if (state.activeCategoryId !== match.category.id) {
      await openCategory(match.category.id);
    } else {
      renderToolChips(state.activeTools);
      renderActiveTools();
    }

    const matchingTool = state.activeTools.find(tool => tool.id === match.tool.id) || match.tool;
    state.selectedToolId = matchingTool.id;
    renderToolPreview(matchingTool);
    setLoadStatus(`Showing matches for "${query}" in ${match.category.name}.`);
  }

  async function findToolMatches(query, limit = 8) {
    const scored = [];

    for (const category of state.categories) {
      let payload = state.categoryCache.get(category.id);

      if (!payload) {
        payload = await loadJson(category.file);
        state.categoryCache.set(category.id, payload);
      }

      const tools = normalizeTools(payload, category);

      tools.forEach(tool => {
        const haystack = `${tool.name} ${tool.description} ${tool.id}`.toLowerCase();
        if (!haystack.includes(query)) return;

        const name = String(tool.name || '').toLowerCase();
        const id = String(tool.id || '').toLowerCase();
        const description = String(tool.description || '').toLowerCase();

        let score = 1;
        if (name === query || id === query) score += 100;
        if (name.startsWith(query) || id.startsWith(query)) score += 40;
        if (name.includes(query)) score += 20;
        if (description.includes(query)) score += 8;

        scored.push({ score, tool, category });
      });
    }

    scored.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name));
    return scored.slice(0, limit);
  }

  function renderNavSearchResults(matches, query = '') {
    if (!dom.navSearchResults) return;

    if (!query) {
      dom.navSearchResults.innerHTML = '';
      dom.navSearchResults.classList.add('hidden');
      return;
    }

    dom.navSearchResults.classList.remove('hidden');

    if (!matches.length) {
      dom.navSearchResults.innerHTML = `<div class="nav-search-empty">No tools found for "${escapeHtml(query)}"</div>`;
      return;
    }

    dom.navSearchResults.innerHTML = matches.map(({ tool, category }) => `
      <button type="button" class="nav-search-result" data-tool-id="${escapeHtml(tool.id)}" data-category-id="${escapeHtml(category.id)}">
        <span class="nav-search-result-title">${escapeHtml(tool.name)}</span>
        <span class="nav-search-result-meta">${escapeHtml(category.name)} • ${escapeHtml(tool.type || 'utility')}</span>
      </button>
    `).join('');
  }

  async function onNavSearchResultClick(event) {
    const item = event.target.closest('.nav-search-result');
    if (!item) return;

    const categoryId = item.dataset.categoryId;
    const toolId = item.dataset.toolId;
    if (!categoryId || !toolId) return;

    await openCategory(categoryId);
    const tool = state.activeTools.find(entry => entry.id === toolId);
    if (tool) {
      state.selectedToolId = tool.id;
      renderToolPreview(tool);
      openToolModal(tool.id);
    }

    dom.navSearchResults?.classList.add('hidden');
  }

  function onNavSearchOutsideClick(event) {
    if (!dom.navSearchResults || !dom.navToolSearch) return;
    const searchShell = dom.navToolSearch.closest('.nav-search');
    if (!searchShell?.contains(event.target)) {
      dom.navSearchResults.classList.add('hidden');
    }
  }

  async function openCategory(categoryId) {
    const category = state.categoryById.get(categoryId);
    if (!category) return;

    state.activeCategoryId = categoryId;
    state.activeFilter = 'all';
    state.searchQuery = dom.navToolSearch?.value.trim().toLowerCase() || '';
    state.visibleCount = TOOL_BATCH_SIZE;
    state.selectedToolId = null;

    updateActiveCategoryState();
    setLoadStatus(`Loading ${category.name}...`);

    const token = ++state.renderToken;
    let payload = state.categoryCache.get(categoryId);

    if (!payload) {
      payload = await loadJson(category.file);
      if (token !== state.renderToken) return;
      state.categoryCache.set(categoryId, payload);
    }

    state.activeTools = normalizeTools(payload, category);

    dom.activeCategoryTitle.textContent = category.name;
    dom.activeCategoryDescription.textContent = category.description;

    renderToolChips(state.activeTools);
    renderActiveTools();
    renderNavDropdowns();
    setLoadStatus(`Loaded ${state.activeTools.length} tools from ${category.name}.`);
    if (window.location.hash.replace('#', '') !== categoryId) {
      window.location.hash = categoryId;
    }
  }

  function normalizeTools(payload, category) {
    const tools = Array.isArray(payload) ? payload : payload.tools || [];
    return tools.map(tool => ({
      categoryId: category.id,
      categoryName: category.name,
      categoryFile: category.file,
      ...tool
    }));
  }

  function renderCategoryRail() {
    const fragment = document.createDocumentFragment();

    dom.categoryGrid.innerHTML = '';
    dom.categoryList.innerHTML = '';

    state.categories.forEach(category => {
      fragment.appendChild(createCategoryCard(category));
      dom.categoryList.appendChild(createCategoryButton(category));
    });

    dom.categoryGrid.appendChild(fragment);
    refreshScrollAnimations();
  }

  function renderHeroPreview() {
    dom.heroPreviewGrid.innerHTML = '';
    const featured = state.categories.filter(category => category.featured).slice(0, 4);
    const cards = featured.length ? featured : state.categories.slice(0, 4);

    cards.forEach(category => {
      const card = document.createElement('article');
      card.className = 'preview-card';
      card.innerHTML = `
        <div class="category-head">
          <div class="category-icon">${escapeHtml(category.icon || '◆')}</div>
          <span class="tool-type">${escapeHtml(category.id)}</span>
        </div>
        <strong>${escapeHtml(category.name)}</strong>
        <p>${escapeHtml(category.description)}</p>
        <span class="count">${formatNumber(category.count || 0)} tools</span>
      `;
      dom.heroPreviewGrid.appendChild(card);
    });

    refreshScrollAnimations();
  }

  function createCategoryCard(category) {
    const card = document.createElement('article');
    card.className = 'category-card';
    card.dataset.categoryId = category.id;
    card.innerHTML = `
      <div class="category-head">
        <div class="category-icon">${escapeHtml(category.icon || '◆')}</div>
        <span class="tool-type">${escapeHtml(category.id)}</span>
      </div>
      <h3>${escapeHtml(category.name)}</h3>
      <p>${escapeHtml(category.description)}</p>
      <div class="category-meta">
        <span class="meta-chip">${formatNumber(category.count || 0)} tools</span>
        ${category.featured ? '<span class="meta-chip">Featured</span>' : ''}
      </div>
      <div class="category-file">${escapeHtml(category.file)}</div>
    `;
    return card;
  }

  function createCategoryButton(category) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.categoryId = category.id;
    button.className = category.id === state.activeCategoryId ? 'active' : '';
    button.innerHTML = `
      ${escapeHtml(category.name)}
      <span>${formatNumber(category.count || 0)} tools</span>
    `;
    return button;
  }

  function updateActiveCategoryState() {
    document.querySelectorAll('[data-category-id]').forEach(node => {
      node.classList.toggle('active', node.dataset.categoryId === state.activeCategoryId);
    });
  }

  function renderToolChips(tools) {
    const counts = tools.reduce((accumulator, tool) => {
      accumulator[tool.type || 'utility'] = (accumulator[tool.type || 'utility'] || 0) + 1;
      return accumulator;
    }, {});

    const types = ['all', ...Object.keys(counts).sort()];
    dom.toolChips.innerHTML = '';

    types.forEach(type => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `tool-chip${state.activeFilter === type ? ' active' : ''}`;
      chip.dataset.type = type;
      chip.textContent = type === 'all' ? `All (${tools.length})` : `${titleCase(type)} (${counts[type]})`;
      dom.toolChips.appendChild(chip);
    });
  }

  function renderActiveTools() {
    if (!state.activeTools.length) {
      dom.toolGrid.innerHTML = '<div class="empty-state">This category has no tools yet.</div>';
      dom.loadMoreBtn.hidden = true;
      return;
    }

    const filtered = state.activeTools.filter(tool => {
      const matchesFilter = state.activeFilter === 'all' || (tool.type || 'utility') === state.activeFilter;
      const searchTarget = `${tool.name} ${tool.description} ${tool.id}`.toLowerCase();
      const matchesSearch = !state.searchQuery || searchTarget.includes(state.searchQuery);
      return matchesFilter && matchesSearch;
    });

    const visible = filtered.slice(0, state.visibleCount);
    dom.toolGrid.innerHTML = '';

    if (!filtered.length) {
      dom.toolGrid.innerHTML = '<div class="empty-state">No tools match the current search or filter.</div>';
      dom.loadMoreBtn.hidden = true;
      setLoadStatus('No matches found.');
      return;
    }

    const fragment = document.createDocumentFragment();
    visible.forEach(tool => fragment.appendChild(createToolCard(tool)));
    dom.toolGrid.appendChild(fragment);
    refreshScrollAnimations();

    dom.loadMoreBtn.hidden = visible.length >= filtered.length;
    if (!dom.loadMoreBtn.hidden) {
      dom.loadMoreBtn.textContent = `Load more tools (${filtered.length - visible.length} remaining)`;
    }

    setLoadStatus(`${formatNumber(visible.length)} of ${formatNumber(filtered.length)} tools shown`);

    if (!state.selectedToolId && visible.length) {
      renderToolPreview(visible[0]);
      state.selectedToolId = visible[0].id;
    } else if (state.selectedToolId) {
      const existing = visible.find(tool => tool.id === state.selectedToolId);
      if (existing) {
        renderToolPreview(existing);
      }
    }
  }

  function createToolCard(tool) {
    const card = document.createElement('article');
    card.className = 'tool-card';
    card.dataset.toolId = tool.id;

    const summary = getTypeSummary(tool);

    card.innerHTML = `
      <div class="tool-card-head">
        <div>
          <div class="tool-type">${escapeHtml(tool.type || 'utility')}</div>
          <h4>${escapeHtml(tool.name)}</h4>
        </div>
        <div class="tool-icon">${escapeHtml(getToolGlyph(tool))}</div>
      </div>
      <p>${escapeHtml(tool.description)}</p>
      <div class="tool-meta">
        ${summary.map(item => `<span class="meta-chip">${escapeHtml(item)}</span>`).join('')}
      </div>
      <div class="tool-actions">
        <button class="mini-button" type="button" data-action="open" data-tool-id="${escapeHtml(tool.id)}">Open Tool</button>
        <button class="mini-button" type="button" data-action="preview" data-tool-id="${escapeHtml(tool.id)}">Preview</button>
        <button class="mini-button" type="button" data-action="copy" data-tool-id="${escapeHtml(tool.id)}">Copy config</button>
      </div>
    `;

    return card;
  }

  function onCategoryClick(event) {
    const card = event.target.closest('[data-category-id]');
    if (!card) return;
    openCategory(card.dataset.categoryId);
  }

  function onCategoryListClick(event) {
    const button = event.target.closest('button[data-category-id]');
    if (!button) return;
    openCategory(button.dataset.categoryId);
  }

  function onChipClick(event) {
    const chip = event.target.closest('button[data-type]');
    if (!chip) return;
    state.activeFilter = chip.dataset.type;
    state.visibleCount = TOOL_BATCH_SIZE;
    renderToolChips(state.activeTools);
    renderActiveTools();
  }

  function onToolGridClick(event) {
    const toolId = event.target.dataset.toolId || event.target.closest('[data-tool-id]')?.dataset.toolId;
    if (!toolId) return;

    const tool = state.activeTools.find(item => item.id === toolId);
    if (!tool) return;

    const action = event.target.dataset.action || '';

    if (action === 'copy') {
      copyToolConfig(tool);
      return;
    }

    if (action === 'open') {
      openToolModal(tool.id);
      return;
    }

    if (action === 'preview') {
      state.selectedToolId = tool.id;
      renderToolPreview(tool);
      return;
    }

    if (!event.target.closest('.mini-button')) {
      window.location.href = getToolHref(tool);
    }
  }

  function renderToolPreview(tool) {
    dom.previewPlaceholder.classList.add('hidden');
    dom.previewContent.classList.remove('hidden');
    dom.previewTitle.textContent = tool.name;
    dom.previewDescription.textContent = tool.description;
    
    const { input, output } = getToolInputOutput(tool);
    dom.previewInput.textContent = input;
    dom.previewOutput.textContent = output;
  }

  function getToolInputOutput(tool) {
    const config = tool.config || {};
    const type = tool.type || 'utility';
    
    let input = 'Text or data';
    let output = 'Processed result';
    
    if (type === 'image' || config.fileInput) {
      input = 'Image or file';
      output = 'Converted file';
      if (config.accept?.includes('.pdf')) input = 'PDF file';
      if (tool.id?.includes('merger')) output = 'Single merged file';
      if (tool.id?.includes('splitter')) output = 'Multiple files';
      if (tool.id?.includes('compressor')) output = 'Compressed file';
    }
    
    if (type === 'text' || type === 'developer') {
      input = 'Text or code';
      output = 'Transformed text';
      if (tool.id?.includes('json')) output = 'Formatted JSON';
      if (tool.id?.includes('base64')) output = 'Base64 encoded';
      if (tool.id?.includes('hash')) output = 'Hash checksum';
      if (tool.id?.includes('jwt')) output = 'Decoded payload';
      if (tool.id?.includes('markdown')) output = 'Rendered HTML';
      if (tool.id?.includes('regex')) output = 'Match results';
      if (tool.id?.includes('password')) output = 'Secure password';
      if (tool.id?.includes('random')) output = 'Random numbers';
      if (tool.id?.includes('percentage')) output = 'Calculation result';
      if (tool.id?.includes('converter')) output = 'Converted value';
      if (tool.id?.includes('gradient')) output = 'CSS code';
      if (tool.id?.includes('qr')) output = 'QR image URL';
      if (tool.id?.includes('timezone')) output = 'Global times';
    }
    
    if (type === 'utility') {
      input = 'Parameters';
      output = 'Result';
      if (tool.id?.includes('generator')) output = 'Generated content';
      if (tool.id?.includes('converter')) output = 'Converted value';
    }
    
    return { input, output };
  }

  function copyToolConfig(tool) {
    const payload = JSON.stringify(tool.config || {}, null, 2);
    navigator.clipboard?.writeText(payload).then(() => {
      setLoadStatus(`Copied ${tool.name} config to clipboard.`);
    }).catch(() => {
      setLoadStatus('Clipboard access is unavailable in this browser context.');
    });
  }

  function getTypeSummary(tool) {
    return (TYPE_RENDERERS[tool.type] || renderUtilitySummary)(tool).slice(0, 3);
  }

  function renderImageSummary(tool) {
    const config = tool.config || {};
    const items = [
      config.action ? `Action: ${config.action}` : 'Image transform',
      config.inputs ? `Input: ${arrayText(config.inputs)}` : 'Client-side',
      config.outputs ? `Output: ${arrayText(config.outputs)}` : 'File aware'
    ];
    items.sampleText = config.sample || `Preview ${tool.name} image workflow.`;
    return items;
  }

  function renderTextSummary(tool) {
    const config = tool.config || {};
    const items = [
      config.operation ? `Operation: ${config.operation}` : 'Text transform',
      config.locale ? `Locale: ${config.locale}` : 'UTF-safe',
      config.example ? `Example: ${config.example}` : 'Reusable rules'
    ];
    items.sampleText = transformTextPreview(config.example || 'The quick brown fox', config.operation);
    return items;
  }

  function renderPdfSummary(tool) {
    const config = tool.config || {};
    const items = [
      config.action ? `Action: ${config.action}` : 'PDF workflow',
      config.pages ? `Pages: ${config.pages}` : 'Document ready',
      config.mode ? `Mode: ${config.mode}` : 'Batched processing'
    ];
    items.sampleText = config.sample || `PDF tools stay isolated until this category is opened.`;
    return items;
  }

  function renderMediaSummary(tool) {
    const config = tool.config || {};
    const items = [
      config.action ? `Action: ${config.action}` : 'Media operation',
      config.format ? `Format: ${config.format}` : 'Asset friendly',
      config.device ? `Target: ${config.device}` : 'Static site safe'
    ];
    items.sampleText = config.sample || `Media tools can be grouped and rendered with the same engine.`;
    return items;
  }

  function renderDeveloperSummary(tool) {
    const config = tool.config || {};
    const items = [
      config.action ? `Action: ${config.action}` : 'Developer tool',
      config.language ? `Language: ${config.language}` : 'Generic output',
      config.format ? `Format: ${config.format}` : 'Config driven'
    ];
    items.sampleText = config.sample || `Developer utilities stay lightweight and reusable.`;
    return items;
  }

  function renderUtilitySummary(tool) {
    const config = tool.config || {};
    const items = [
      config.action ? `Action: ${config.action}` : 'Utility tool',
      config.mode ? `Mode: ${config.mode}` : 'Reusable logic',
      config.note ? `Note: ${config.note}` : 'JSON first'
    ];
    items.sampleText = config.sample || `A generic tool card powered by shared rendering.`;
    return items;
  }

  function transformTextPreview(sample, operation) {
    const value = String(sample);
    switch ((operation || '').toLowerCase()) {
      case 'uppercase': return value.toUpperCase();
      case 'lowercase': return value.toLowerCase();
      case 'slugify': return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      case 'trim': return value.trim();
      default: return value;
    }
  }

  function typeIcon(type) {
    return {
      image: '◧',
      text: 'Aa',
      pdf: 'PDF',
      video: '▶',
      audio: '♪',
      developer: '{ }',
      utility: '◎'
    }[type] || '◎';
  }

  function titleCase(value) {
    return String(value)
      .split(/[-_\s]+/)
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  function arrayText(value) {
    return Array.isArray(value) ? value.join(', ') : String(value);
  }

  function formatNumber(value) {
    return new Intl.NumberFormat('en-US').format(Number(value || 0));
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  async function loadJson(path) {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`.trim());
    }
    return response.json();
  }

  function setLoadStatus(message) {
    dom.loadStatus.textContent = message;
  }

  function readSuggestions() {
    try {
      const raw = localStorage.getItem(SUGGESTIONS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveSuggestions(suggestions) {
    localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(suggestions));
  }

  function handleSuggestionSubmit(event) {
    event.preventDefault();

    const toolName = dom.suggestToolName?.value.trim() || '';
    const category = dom.suggestCategory?.value.trim() || '';
    const description = dom.suggestDescription?.value.trim() || '';
    const contact = dom.suggestContact?.value.trim() || '';

    if (!toolName || !category || !description) {
      setSuggestionStatus('Please fill tool name, category, and description.');
      return;
    }

    const suggestions = readSuggestions();
    suggestions.unshift({
      id: `s-${Date.now()}`,
      toolName,
      category,
      description,
      contact,
      createdAt: new Date().toISOString()
    });

    saveSuggestions(suggestions);
    dom.toolSuggestForm?.reset();
    syncSuggestCategoryLabel();
    setSuggestionStatus('Saved in this browser. Click Download JSON file to export it.');
    renderSuggestions();
  }

  function renderSuggestions() {
    if (!dom.suggestList || !dom.suggestMeta) return;

    const suggestions = readSuggestions();
    dom.suggestMeta.textContent = suggestions.length
      ? `${formatNumber(suggestions.length)} suggestion(s) saved in this browser.`
      : 'No suggestions saved yet.';

    dom.suggestList.innerHTML = '';
    if (!suggestions.length) {
      dom.suggestList.innerHTML = '<div class="suggest-empty">No suggestions yet. Be the first to submit one.</div>';
      return;
    }

    suggestions.slice(0, 6).forEach(item => {
      const node = document.createElement('article');
      const created = new Date(item.createdAt);
      node.className = 'suggest-item';
      node.innerHTML = `
        <strong>${escapeHtml(item.toolName)}</strong>
        <span>${escapeHtml(item.category)}</span>
        <span>${escapeHtml(item.description)}</span>
        <span>${created.toLocaleDateString('en-US')}</span>
      `;
      dom.suggestList.appendChild(node);
    });
  }

  function downloadSuggestions() {
    const suggestions = readSuggestions();
    const payload = JSON.stringify({ suggestions }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    const fallbackName = buildOneForAllFileName('json', 'suggestions');
    link.download = window.ToolAtlasCounter?.buildOneForAllFileName
      ? window.ToolAtlasCounter.buildOneForAllFileName('json', 'suggestions')
      : fallbackName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setSuggestionStatus('Suggestions JSON downloaded.');
  }

  function sendSuggestionByEmail() {
    const toolName = dom.suggestToolName?.value.trim() || '';
    const category = dom.suggestCategory?.value.trim() || '';
    const description = dom.suggestDescription?.value.trim() || '';
    const contact = dom.suggestContact?.value.trim() || '';

    if (!toolName || !category || !description) {
      setSuggestionStatus('Please fill tool name, category, and description, then click Send by Email.');
      return;
    }

    const subject = `Tool Atlas suggestion: ${toolName}`;
    const lines = [
      'Hello Tool Atlas Support,',
      '',
      'I would like to suggest this tool:',
      `Tool name: ${toolName}`,
      `Category: ${category}`,
      `Description: ${description}`
    ];

    if (contact) {
      lines.push(`Contact: ${contact}`);
    }

    lines.push('', 'Sent from Tool Atlas suggestion form.');

    const body = lines.join('\n');
    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    setSuggestionStatus(`Email draft opened for ${SUPPORT_EMAIL}.`);
  }

  function updateOperationCounter() {
    if (!dom.operationsCountValue && !dom.operationsBadge) return;

    const count = window.ToolAtlasCounter?.getCount ? window.ToolAtlasCounter.getCount() : 0;

    if (dom.operationsCountValue) {
      dom.operationsCountValue.textContent = formatNumber(count);
    }

    if (dom.operationsBadge) {
      dom.operationsBadge.textContent = `${formatNumber(count)} operations tracked globally`;
    }
  }

  function buildOneForAllFileName(ext, label = 'file') {
    const safeExt = String(ext || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomStamp = Math.random().toString(36).slice(2, 8);
    const safeLabel = String(label || 'file').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
    return `oneforall-${safeLabel}-${dateStamp}-${randomStamp}.${safeExt}`;
  }

  function setSuggestionStatus(message) {
    if (!dom.suggestStatus) return;
    dom.suggestStatus.textContent = message;
  }

  function renderError(targetId, message) {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.innerHTML = `<div class="empty-state">${escapeHtml(message)}</div>`;
  }

  function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;

    const total = 28;
    for (let index = 0; index < total; index += 1) {
      const particle = document.createElement('span');
      particle.className = 'particle';
      particle.style.left = `${Math.random() * 100}%`;
      particle.style.width = `${2 + Math.random() * 4}px`;
      particle.style.height = particle.style.width;
      particle.style.animationDuration = `${10 + Math.random() * 16}s`;
      particle.style.animationDelay = `${Math.random() * 10}s`;
      container.appendChild(particle);
    }
  }
})();
