(() => {
  function formatUSD(value) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(value);
  }

  function initDonationProgress() {
    const goals = document.querySelectorAll('.donation-goal[data-donation-goal]');
    if (!goals.length) return;

    goals.forEach((goalNode) => {
      const goalValue = Number(goalNode.dataset.donationGoal || 0);
      const raisedValue = Number(goalNode.dataset.donationRaised || 0);
      const safeGoal = Number.isFinite(goalValue) && goalValue > 0 ? goalValue : 0;
      const safeRaised = Number.isFinite(raisedValue) && raisedValue >= 0
        ? Math.min(raisedValue, safeGoal || raisedValue)
        : 0;
      const progress = safeGoal > 0 ? (safeRaised / safeGoal) * 100 : 0;

      const bar = goalNode.querySelector('.donation-bar');
      const fill = goalNode.querySelector('.donation-fill');
      const raisedLabel = goalNode.querySelector('.donation-raised-amount');

      if (raisedLabel) {
        raisedLabel.textContent = formatUSD(safeRaised);
      }

      if (bar) {
        bar.setAttribute('aria-valuenow', String(safeRaised));
      }

      if (!fill) return;
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        fill.style.width = `${progress}%`;
        return;
      }

      requestAnimationFrame(() => {
        fill.style.width = `${progress}%`;
      });
    });
  }

  function formatFileList(files) {
    if (!files || files.length === 0) return 'No file selected';
    if (files.length === 1) return files[0].name;
    return `${files.length} files selected`;
  }

  function bindFileInputDisplay(fileInput, displayNode, options = {}) {
    if (!fileInput || !displayNode) return;
    const emptyText = options.emptyText || 'No file selected';
    displayNode.textContent = emptyText;

    fileInput.addEventListener('change', () => {
      const files = fileInput.files;
      displayNode.textContent = files && files.length ? formatFileList(files) : emptyText;
    });
  }

  function createFileInputDisplay(config = {}) {
    const wrapper = document.createElement('div');
    wrapper.className = 'global-file-input';

    const label = document.createElement('label');
    label.className = 'global-file-label';
    label.textContent = config.label || 'Upload file';

    const input = document.createElement('input');
    input.type = 'file';
    input.className = 'global-file-field';
    if (Array.isArray(config.accept) && config.accept.length) {
      input.accept = config.accept.join(',');
    }
    if (config.multiple) {
      input.multiple = true;
    }

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'global-file-trigger';
    trigger.textContent = config.multiple ? 'Choose files' : 'Choose file';

    const display = document.createElement('div');
    display.className = 'global-file-display';

    wrapper.appendChild(label);
    wrapper.appendChild(input);
    wrapper.appendChild(trigger);
    wrapper.appendChild(display);

    trigger.addEventListener('click', () => {
      input.click();
    });

    bindFileInputDisplay(input, display, { emptyText: config.emptyText || 'No file selected' });

    return { wrapper, input, display };
  }

  window.ToolAtlasUI = {
    formatFileList,
    bindFileInputDisplay,
    createFileInputDisplay,
    initDonationProgress
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDonationProgress, { once: true });
  } else {
    initDonationProgress();
  }
})();
