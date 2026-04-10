(() => {
  const DATA_DIR = '../data';
  let lastToolId = null;
  
  document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('popstate', () => location.reload(true));
  
  // Initialize theme from parent page
  function initTheme() {
    // Get saved theme preference from localStorage - use same key as main page
    const savedTheme = localStorage.getItem('toolAtlasTheme');
    
    if (savedTheme) {
      // Apply immediately if we have a saved preference
      applyTheme(savedTheme);
    } else {
      // Check system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(prefersDark ? 'dark' : 'light');
    }

    // Listen for storage changes (theme toggled in parent page)
    window.addEventListener('storage', (e) => {
      if (e.key === 'toolAtlasTheme' && e.newValue) {
        applyTheme(e.newValue);
      }
    });
  }

  function applyTheme(theme) {
    const validTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', validTheme);
    document.body.setAttribute('data-theme', validTheme);
    localStorage.setItem('toolAtlasTheme', validTheme);
  }

  // Monitor URL changes for same-document navigation
  setInterval(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const toolId = urlParams.get('tool');
    if (toolId && toolId !== lastToolId) {
      initToolAndEngine();
    }
  }, 100);

  async function init() {
    initTheme();
    await initToolAndEngine();
  }

  async function initToolAndEngine() {
    const urlParams = new URLSearchParams(window.location.search);
    const toolId = urlParams.get('tool');
    const categoryId = urlParams.get('cat');

    if (!toolId || !categoryId) {
      showError('Missing tool or category information');
      return;
    }

    // Prevent re-initialization if URL hasn't changed
    if (toolId === lastToolId) return;
    lastToolId = toolId;

    try {
      // Load the category data
      const categoryFile = `${DATA_DIR}/${categoryId}.json`;
      const response = await fetch(categoryFile + '?v=' + Date.now()); // Cache bust
      if (!response.ok) throw new Error(`Failed to load ${categoryFile}`);
      
      const payload = await response.json();
      const tools = Array.isArray(payload) ? payload : payload.tools || [];
      
      const tool = tools.find(t => t.id === toolId);
      if (!tool) {
        showError(`Tool "${toolId}" not found in category "${categoryId}"`);
        return;
      }

      // Populate metadata
      document.getElementById('toolCategory').textContent = categoryId.toUpperCase();
      document.getElementById('toolName').textContent = tool.name;
      document.getElementById('toolDescription').textContent = tool.description;
      updateToolSeo(tool, categoryId);
      
      // Populate input/output info
      const { input, output } = getToolInputOutput(tool);
      document.getElementById('toolInput').textContent = input;
      document.getElementById('toolOutput').textContent = output;

      // Clear and mount the tool engine
      const workspace = document.getElementById('toolWorkspace');
      workspace.innerHTML = ''; // Clear previous tool
      
      if (window.ToolAtlasEngine && window.ToolAtlasEngine.mount) {
        window.ToolAtlasEngine.mount(tool, workspace, { fileInputHost: document.getElementById('fileInputHost') });
      } else {
        showError('Tool engine not loaded');
      }

      renderSimilarTools(tool, tools, categoryId);

    } catch (error) {
      showError(`Error: ${error.message}`);
    }
  }

  function renderSimilarTools(currentTool, allCategoryTools, categoryId) {
    const container = document.getElementById('similarTools');
    if (!container) return;

    const list = Array.isArray(allCategoryTools) ? allCategoryTools : [];
    const sameType = list.filter(item => item.id !== currentTool.id && item.type === currentTool.type);
    const sameCategory = list.filter(item => item.id !== currentTool.id);
    const candidates = (sameType.length ? sameType : sameCategory).slice(0, 8);

    if (!candidates.length) {
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }

    container.classList.remove('hidden');
    container.innerHTML = `
      <div class="similar-tools-head">
        <h2>Similar tools</h2>
        <p>Jump to related tools from the ${escapeHtml(String(categoryId || '').toUpperCase())} catalog.</p>
      </div>
      <div class="similar-tools-grid">
        ${candidates.map(tool => `
          <a class="similar-tool-link" href="tool.html?tool=${encodeURIComponent(tool.id)}&cat=${encodeURIComponent(categoryId)}" title="Open ${escapeHtml(tool.name)}">
            <span class="similar-tool-type">${escapeHtml(tool.type || 'utility')}</span>
            <strong>${escapeHtml(tool.name)}</strong>
            <span>${escapeHtml(tool.description || 'Open related tool')}</span>
          </a>
        `).join('')}
      </div>
    `;
  }

  function showError(message) {
    document.getElementById('toolWorkspace').innerHTML = `<div style="color: #ef4444; padding: 20px; border: 1px solid #ef4444; border-radius: 8px;">${escapeHtml(message)}</div>`;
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
    } else if (type === 'audio') {
      input = 'Audio file';
      output = 'Analyzed or adjusted audio';
    } else if (type === 'video') {
      input = 'Video file';
      output = 'Analyzed or captured video data';
    } else if (type === 'pdf') {
      input = 'PDF file(s)';
      output = 'Processed PDF';
    } else if (type === 'text' || type === 'developer') {
      input = 'Text input';
      output = 'Text output';
    }

    return { input, output };
  }

  function updateToolSeo(tool, categoryId) {
    const name = String(tool?.name || tool?.id || 'Tool').trim();
    const description = String(tool?.description || `Use ${name} on Tool Atlas.`).trim();
    const title = `${name} - Tool Atlas`;
    const category = String(categoryId || '').trim();
    const keywords = [
      name,
      String(tool?.id || '').replace(/-/g, ' '),
      String(tool?.type || ''),
      category,
      'Tool Atlas',
      'online tool',
      'free tool'
    ]
      .map(value => value.trim())
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(', ');

    document.title = title;

    const setMeta = (id, value) => {
      const node = document.getElementById(id);
      if (node && value) node.setAttribute('content', value);
    };

    setMeta('metaDescription', description);
    setMeta('metaKeywords', keywords);
    setMeta('metaOgTitle', title);
    setMeta('metaOgDescription', description);
    setMeta('metaTwitterTitle', title);
    setMeta('metaTwitterDescription', description);

    const canonicalNode = document.getElementById('metaCanonical');
    if (canonicalNode) {
      const toolId = encodeURIComponent(String(tool?.id || ''));
      const catId = encodeURIComponent(category);
      canonicalNode.setAttribute('href', `/tools/tool.html?tool=${toolId}&cat=${catId}`);
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
})();
