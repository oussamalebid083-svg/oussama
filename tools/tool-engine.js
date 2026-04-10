(() => {
  const IMAGE_IDS = new Set([
    'jpg-to-png', 'png-to-jpg', 'webp-to-jpg', 'webp-to-png', 'jpg-to-webp', 'png-to-webp',
    'image-resizer', 'image-resize', 'image-rotate', 'image-crop', 'png-compressor',
    'image-compress', 'image-flip', 'image-to-pdf'
  ]);

  const PDF_IDS = new Set([
    'pdf-merger',
    'pdf-splitter',
    'pdf-compressor'
  ]);

  const AUDIO_IDS = new Set([
    'audio-format-detect',
    'audio-loudness-detect',
    'audio-metadata',
    'audio-peak-detect',
    'audio-pitch',
    'audio-silence-detect',
    'audio-spectrum',
    'audio-speed',
    'audio-visualizer',
    'audio-waveform',
    'audio-converter',
    'audio-trimmer',
    'audio-joiner',
    'volume-booster',
    'voice-recorder',
    'speech-to-text',
    'voice-cleaner',
    'audio-stems-splitter',
    'loudness-normalizer'
  ]);

  const VIDEO_IDS = new Set([
    'video-format-detect',
    'video-histogram',
    'video-metadata-viewer',
    'video-overlay-text',
    'video-screenshot',
    'video-subtitle-convert',
    'video-thumbnail',
    'video-watermark-add',
    'subtitle-editor'
  ]);

  const UTILITY_IDS = new Set([
    'qr-generator',
    'password-generator',
    'random-number',
    'spinning-wheel',
    'gradient-generator',
    'timezone-converter',
    'percentage-calculator',
    'coin-flipper',
    'dice-roller',
    'binary-to-decimal',
    'age-calculator',
    'bmi-calculator',
    'color-converter',
    'color-picker',
    'countdown-timer',
    'stopwatch',
    'time-converter',
    'unix-timestamp',
    'uuid-generator',
    'word-counter-doc'
  ]);

  const UNIT_TOOL_IDS = new Set([
    'length-converter',
    'weight-converter',
    'temperature-converter',
    'area-converter',
    'speed-converter',
    'data-size-converter',
    'energy-converter',
    'pressure-converter',
    'volume-converter'
  ]);

  const OPERATION_COUNT_KEY = 'toolAtlasOperationCount';

  let sharedAudioContext = null;

  function createCustomSelectField({ label, options, value, onChange, placeholder }) {
    const field = document.createElement('label');
    field.className = 'select-field modern-select';

    const labelNode = document.createElement('span');
    labelNode.textContent = label;

    const control = document.createElement('div');
    control.className = 'select-control';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const triggerLabel = document.createElement('span');
    const panel = document.createElement('div');
    panel.className = 'select-panel hidden';
    panel.setAttribute('role', 'listbox');

    const items = [];
    let currentValue = value ?? options[0]?.value ?? '';

    function syncDisplay() {
      const activeOption = options.find(option => String(option.value) === String(currentValue));
      triggerLabel.textContent = activeOption?.label || placeholder || 'Select';
      items.forEach(item => {
        const isActive = String(item.dataset.value) === String(currentValue);
        item.classList.toggle('active', isActive);
        item.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
    }

    function close() {
      field.classList.remove('is-open');
      panel.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
    }

    function open() {
      field.classList.add('is-open');
      panel.classList.remove('hidden');
      trigger.setAttribute('aria-expanded', 'true');
    }

    function setValue(nextValue) {
      currentValue = nextValue;
      syncDisplay();
      if (typeof onChange === 'function') {
        onChange(nextValue);
      }
    }

    trigger.appendChild(triggerLabel);
    control.appendChild(trigger);
    control.appendChild(panel);
    field.appendChild(labelNode);
    field.appendChild(control);

    options.forEach(option => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'select-option';
      item.dataset.value = option.value;
      item.setAttribute('role', 'option');
      item.textContent = option.label;
      item.addEventListener('click', () => {
        setValue(option.value);
        close();
        trigger.focus();
      });
      panel.appendChild(item);
      items.push(item);
    });

    trigger.addEventListener('click', () => {
      const isOpen = field.classList.contains('is-open');
      if (isOpen) {
        close();
      } else {
        open();
      }
    });

    trigger.addEventListener('keydown', (event) => {
      const itemButtons = [...panel.querySelectorAll('.select-option')];
      if (!itemButtons.length) return;

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const isOpen = field.classList.contains('is-open');
        if (!isOpen) {
          open();
          (itemButtons.find(item => item.classList.contains('active')) || itemButtons[0])?.focus();
        } else {
          const activeItem = document.activeElement?.closest('.select-option');
          if (activeItem) activeItem.click();
        }
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!field.classList.contains('is-open')) open();
        (itemButtons.find(item => item.classList.contains('active')) || itemButtons[0])?.focus();
      }
    });

    panel.addEventListener('keydown', (event) => {
      const itemButtons = [...panel.querySelectorAll('.select-option')];
      const currentIndex = itemButtons.indexOf(document.activeElement);

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const next = itemButtons[Math.min(currentIndex + 1, itemButtons.length - 1)] || itemButtons[0];
        next?.focus();
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = itemButtons[Math.max(currentIndex - 1, 0)] || itemButtons[0];
        prev?.focus();
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const active = document.activeElement?.closest('.select-option');
        if (active) active.click();
      }

      if (event.key === 'Escape') {
        close();
        trigger.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (!field.contains(event.target)) {
        close();
      }
    });

    syncDisplay();

    return {
      field,
      setValue,
      getValue: () => currentValue
    };
  }

  async function mount(tool, mountNode, options = {}) {
    if (!mountNode) return;
    mountNode.innerHTML = '';

    if (tool.type === 'audio' || AUDIO_IDS.has(tool.id)) {
      mountAudioTool(tool, mountNode, options);
      return;
    }

    if (tool.type === 'video' || VIDEO_IDS.has(tool.id)) {
      mountVideoTool(tool, mountNode, options);
      return;
    }

    if (tool.config?.fileInput || IMAGE_IDS.has(tool.id) || PDF_IDS.has(tool.id) || tool.type === 'image' || tool.type === 'pdf') {
      mountImageOrFileTool(tool, mountNode, options);
      return;
    }

    if (tool.type === 'document') {
      mountDocumentTool(tool, mountNode, options);
      return;
    }

    if (tool.config?.mode === 'units' || UNIT_TOOL_IDS.has(tool.id)) {
      mountUnitTool(tool, mountNode);
      return;
    }

    if (tool.type === 'utility' || UTILITY_IDS.has(tool.id)) {
      mountUtilityTool(tool, mountNode);
      return;
    }

    if (tool.type === 'text' || tool.type === 'developer' || tool.type === 'utility') {
      mountTextTool(tool, mountNode);
      return;
    }

    mountFallback(tool, mountNode);
  }

  function mountAudioTool(tool, mountNode, options = {}) {
    const needsFileInput = !new Set(['voice-recorder', 'speech-to-text']).has(tool.id);
    const allowsMultiFile = tool.id === 'audio-joiner';

    const card = document.createElement('div');
    card.className = 'workspace-card audio-workspace';

    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar audio-toolbar';

    const result = document.createElement('div');
    result.className = 'workspace-result';
    result.textContent = needsFileInput ? 'Choose an audio file to inspect.' : 'Use the controls to start.';

    const preview = document.createElement('div');
    preview.className = 'preview-stage audio-preview-stage';

    const canvas = document.createElement('canvas');
    canvas.className = 'audio-canvas';
    canvas.width = 960;
    canvas.height = 240;
    preview.appendChild(canvas);

    const player = document.createElement('audio');
    player.className = 'audio-player';
    player.controls = true;
    player.preload = 'metadata';
    preview.appendChild(player);

    const outputDownloads = document.createElement('div');
    outputDownloads.className = 'workspace-toolbar';
    preview.appendChild(outputDownloads);

    const transcriptBox = document.createElement('textarea');
    transcriptBox.className = 'workspace-textarea';
    transcriptBox.readOnly = true;
    transcriptBox.placeholder = 'Speech transcript appears here...';
    transcriptBox.style.minHeight = '130px';
    if (tool.id === 'speech-to-text') {
      preview.appendChild(transcriptBox);
    }

    const fileInputHost = options?.fileInputHost || mountNode;
    const ui = needsFileInput && window.ToolAtlasUI?.createFileInputDisplay
      ? window.ToolAtlasUI.createFileInputDisplay({
          label: allowsMultiFile ? 'Choose audio files' : 'Choose audio file',
          accept: ['audio/*', '.wav', '.mp3', '.m4a', '.aac', '.ogg', '.flac', '.webm'],
          multiple: allowsMultiFile,
          emptyText: 'No audio selected'
        })
      : null;

    const state = {
      file: null,
      files: [],
      fileUrl: null,
      buffer: null,
      bufferPromise: null,
      source: null,
      analyser: null,
      rafId: null,
      recorder: null,
      recorderStream: null,
      recorderChunks: [],
      recognition: null,
      isListening: false
    };

    function clearDownloads() {
      outputDownloads.innerHTML = '';
    }

    function clearLiveVisualization() {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    }

    function cleanupFileUrl() {
      if (state.fileUrl) {
        URL.revokeObjectURL(state.fileUrl);
        state.fileUrl = null;
      }
    }

    function resetCanvas(message) {
      const context = canvas.getContext('2d');
      if (!context) return;
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, 'rgba(111, 180, 255, 0.18)');
      gradient.addColorStop(1, 'rgba(124, 240, 212, 0.08)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = 'rgba(111, 180, 255, 0.36)';
      context.lineWidth = 1;
      context.strokeRect(0.5, 0.5, width - 1, height - 1);
      context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text') || '#f2f7f6';
      context.font = '600 18px var(--font-body)';
      context.textAlign = 'center';
      context.fillText(message, width / 2, height / 2);
    }

    function addSliderControl(label, datasetKey, min, max, step, value, formatter = v => String(v)) {
      const wrap = document.createElement('label');
      wrap.className = 'param-field';
      const labelNode = document.createElement('span');
      labelNode.textContent = label;
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(value);
      input.setAttribute(`data-${datasetKey}`, 'true');
      const valueNode = document.createElement('strong');
      valueNode.className = 'param-value';
      valueNode.textContent = formatter(Number(input.value));
      input.addEventListener('input', () => {
        valueNode.textContent = formatter(Number(input.value));
      });
      wrap.appendChild(labelNode);
      wrap.appendChild(input);
      wrap.appendChild(valueNode);
      toolbar.appendChild(wrap);
    }

    function addNumberControl(label, datasetKey, min, max, step, value) {
      const wrap = document.createElement('label');
      wrap.className = 'param-field';
      const labelNode = document.createElement('span');
      labelNode.textContent = label;
      const input = document.createElement('input');
      input.type = 'number';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(value);
      input.setAttribute(`data-${datasetKey}`, 'true');
      wrap.appendChild(labelNode);
      wrap.appendChild(input);
      toolbar.appendChild(wrap);
    }

    function getNumericParam(datasetKey, fallback) {
      const node = card.querySelector(`[data-${datasetKey}]`);
      const value = Number(node?.value);
      return Number.isFinite(value) ? value : fallback;
    }

    function getPlaybackRate() {
      return getNumericParam('audio-rate', 1);
    }

    function getActionLabel() {
      const labels = {
        'audio-waveform': 'Draw waveform',
        'audio-spectrum': 'Start spectrum view',
        'audio-visualizer': 'Start visualizer',
        'audio-speed': 'Apply speed',
        'audio-converter': 'Convert to WAV',
        'audio-trimmer': 'Trim audio',
        'audio-joiner': 'Join files',
        'volume-booster': 'Boost volume',
        'voice-recorder': 'Start recording',
        'speech-to-text': 'Start listening',
        'voice-cleaner': 'Clean voice',
        'audio-stems-splitter': 'Split stems',
        'loudness-normalizer': 'Normalize loudness'
      };
      return labels[tool.id] || 'Analyze audio';
    }

    function ensureBuffer() {
      if (!state.file) return Promise.reject(new Error('Choose an audio file first.'));
      if (state.buffer) return Promise.resolve(state.buffer);
      if (state.bufferPromise) return state.bufferPromise;
      state.bufferPromise = decodeAudioFile(state.file)
        .then(buffer => {
          state.buffer = buffer;
          return buffer;
        })
        .finally(() => {
          state.bufferPromise = null;
        });
      return state.bufferPromise;
    }

    function setPreviewAudioFromBlob(blob, fileName) {
      clearDownloads();
      const url = URL.createObjectURL(blob);
      player.src = url;
      const link = document.createElement('a');
      link.className = 'workspace-btn secondary';
      link.href = url;
      const ext = (fileName.split('.').pop() || 'wav').toLowerCase();
      link.download = buildOneForAllFileName(ext, 'audio');
      link.textContent = `Download ${link.download}`;
      outputDownloads.appendChild(link);
    }

    async function handleAudioSelection(files) {
      const file = files[0];
      if (!file) return;

      clearLiveVisualization();
      clearDownloads();
      cleanupFileUrl();
      state.files = files;
      state.file = file;
      state.buffer = null;
      state.bufferPromise = null;
      state.fileUrl = URL.createObjectURL(file);
      player.src = state.fileUrl;
      player.playbackRate = tool.id === 'audio-speed' ? getPlaybackRate() : 1;
      result.textContent = allowsMultiFile
        ? `${files.length} files loaded. Ready to process.`
        : `${file.name} loaded. Ready to analyze.`;
      resetCanvas('Loading audio preview...');

      if (tool.id === 'audio-waveform' || tool.id === 'audio-spectrum' || tool.id === 'audio-visualizer') {
        try {
          const buffer = await ensureBuffer();
          drawWaveform(canvas, buffer);
          result.textContent = `${file.name} decoded successfully. Use the controls below to inspect it.`;
        } catch (error) {
          result.textContent = `Decoded file loaded, but analysis failed: ${error.message}`;
        }
      }
    }

    async function toggleRecorder(actionBtn) {
      if (state.recorder && state.recorder.state === 'recording') {
        state.recorder.stop();
        actionBtn.textContent = 'Start recording';
        result.textContent = 'Stopping recorder...';
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        result.textContent = 'Recorder is not supported in this browser.';
        return;
      }

      try {
        state.recorderStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        state.recorderChunks = [];
        const recorder = new MediaRecorder(state.recorderStream);
        state.recorder = recorder;

        recorder.ondataavailable = event => {
          if (event.data?.size) state.recorderChunks.push(event.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(state.recorderChunks, { type: recorder.mimeType || 'audio/webm' });
          setPreviewAudioFromBlob(blob, `voice-recording-${Date.now()}.webm`);
          incrementOperationCount();
          result.textContent = `Recording complete (${formatBytes(blob.size)}).`;
          state.recorderStream?.getTracks().forEach(track => track.stop());
          state.recorderStream = null;
        };

        recorder.start();
        actionBtn.textContent = 'Stop recording';
        result.textContent = 'Recording... click again to stop.';
      } catch (error) {
        result.textContent = `Recorder error: ${error.message}`;
      }
    }

    function toggleSpeechRecognition(actionBtn) {
      const SpeechCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechCtor) {
        result.textContent = 'Speech recognition is not supported in this browser.';
        return;
      }

      if (state.recognition && state.isListening) {
        state.recognition.stop();
        return;
      }

      const recognition = new SpeechCtor();
      const lang = card.querySelector('[data-audio-lang]')?.value || 'en-US';
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        state.isListening = true;
        incrementOperationCount();
        actionBtn.textContent = 'Stop listening';
        result.textContent = 'Listening... speak now.';
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          transcript += event.results[index][0].transcript;
        }
        transcriptBox.value += transcript;
      };

      recognition.onend = () => {
        state.isListening = false;
        actionBtn.textContent = 'Start listening';
        result.textContent = 'Speech recognition stopped.';
      };

      recognition.onerror = (event) => {
        result.textContent = `Speech recognition error: ${event.error}`;
      };

      state.recognition = recognition;
      recognition.start();
    }

    async function runAudioAction(actionBtn) {
      if (tool.id === 'voice-recorder') {
        await toggleRecorder(actionBtn);
        return;
      }

      if (tool.id === 'speech-to-text') {
        toggleSpeechRecognition(actionBtn);
        return;
      }

      const file = state.file;
      if (!file) {
        result.textContent = 'Please choose an audio file first.';
        return;
      }

      try {
        incrementOperationCount();

        if (tool.id === 'audio-speed') {
          const rate = getPlaybackRate();
          player.playbackRate = rate;
          result.textContent = `Playback speed set to ${rate.toFixed(2)}x. Press play to preview it.`;
          return;
        }

        const bytes = await file.arrayBuffer();
        const buffer = await ensureBuffer();

        if (tool.id === 'audio-format-detect') {
          result.textContent = JSON.stringify(detectAudioFormat(file, bytes, buffer), null, 2);
          return;
        }

        if (tool.id === 'audio-metadata') {
          result.textContent = JSON.stringify(extractAudioMetadata(file, bytes, buffer), null, 2);
          return;
        }

        if (tool.id === 'audio-converter') {
          const outBytes = audioBufferToWavBytes(buffer);
          const outBlob = new Blob([outBytes], { type: 'audio/wav' });
          setPreviewAudioFromBlob(outBlob, `${stripExt(file.name)}-converted.wav`);
          drawWaveform(canvas, buffer);
          result.textContent = `Converted ${file.name} to WAV.`;
          return;
        }

        if (tool.id === 'audio-trimmer') {
          const start = Math.max(0, getNumericParam('trim-start', 0));
          const end = getNumericParam('trim-end', buffer.duration);
          if (end <= start) {
            result.textContent = 'End time must be greater than start time.';
            return;
          }
          const trimmed = sliceAudioBuffer(buffer, start, end);
          const outBlob = new Blob([audioBufferToWavBytes(trimmed)], { type: 'audio/wav' });
          setPreviewAudioFromBlob(outBlob, `${stripExt(file.name)}-trimmed.wav`);
          drawWaveform(canvas, trimmed);
          result.textContent = `Trimmed ${file.name} (${formatSeconds(start)} - ${formatSeconds(end)}).`;
          return;
        }

        if (tool.id === 'audio-joiner') {
          if (!state.files.length || state.files.length < 2) {
            result.textContent = 'Choose at least 2 audio files to join.';
            return;
          }
          const buffers = await Promise.all(state.files.map(selected => decodeAudioFile(selected)));
          const joined = concatAudioBuffers(buffers);
          const outBlob = new Blob([audioBufferToWavBytes(joined)], { type: 'audio/wav' });
          setPreviewAudioFromBlob(outBlob, `joined-${Date.now()}.wav`);
          drawWaveform(canvas, joined);
          result.textContent = `Joined ${state.files.length} files into one WAV.`;
          return;
        }

        if (tool.id === 'volume-booster') {
          const gain = getNumericParam('audio-gain', 1.5);
          const boosted = applyGainToBuffer(buffer, gain, true);
          const outBlob = new Blob([audioBufferToWavBytes(boosted)], { type: 'audio/wav' });
          setPreviewAudioFromBlob(outBlob, `${stripExt(file.name)}-boosted.wav`);
          drawWaveform(canvas, boosted);
          result.textContent = `Applied ${gain.toFixed(2)}x gain.`;
          return;
        }

        if (tool.id === 'loudness-normalizer') {
          const targetDb = getNumericParam('target-loudness', -14);
          const normalized = normalizeAudioBuffer(buffer, targetDb);
          const outBlob = new Blob([audioBufferToWavBytes(normalized.buffer)], { type: 'audio/wav' });
          setPreviewAudioFromBlob(outBlob, `${stripExt(file.name)}-normalized.wav`);
          drawWaveform(canvas, normalized.buffer);
          result.textContent = `Normalized loudness from ${normalized.before.toFixed(2)} dBFS to ${normalized.after.toFixed(2)} dBFS.`;
          return;
        }

        if (tool.id === 'voice-cleaner') {
          const strength = getNumericParam('clean-strength', 0.6);
          const cleaned = cleanVoiceBuffer(buffer, strength);
          const outBlob = new Blob([audioBufferToWavBytes(cleaned)], { type: 'audio/wav' });
          setPreviewAudioFromBlob(outBlob, `${stripExt(file.name)}-cleaned.wav`);
          drawWaveform(canvas, cleaned);
          result.textContent = `Applied voice cleanup (strength ${(strength * 100).toFixed(0)}%).`;
          return;
        }

        if (tool.id === 'audio-stems-splitter') {
          const stems = splitStereoStems(buffer);
          clearDownloads();
          preview.appendChild(outputDownloads);
          outputDownloads.appendChild(makeDownloadButton(audioBufferToWavBytes(stems.vocal), `${stripExt(file.name)}-vocal.wav`, 'audio/wav'));
          outputDownloads.appendChild(makeDownloadButton(audioBufferToWavBytes(stems.instrumental), `${stripExt(file.name)}-instrumental.wav`, 'audio/wav'));
          drawWaveform(canvas, stems.vocal);
          result.textContent = 'Generated rough vocal and instrumental stems.';
          return;
        }

        const analysis = analyzeAudioBuffer(buffer);

        if (tool.id === 'audio-loudness-detect') {
          result.textContent = JSON.stringify({
            tool: 'loudness',
            file: file.name,
            duration: formatSeconds(buffer.duration),
            rmsDbfs: roundNumber(analysis.rmsDbfs, 2),
            peakDbfs: roundNumber(analysis.peakDbfs, 2),
            estimatedHeadroomDb: roundNumber(analysis.headroomDb, 2),
            clippingSamples: analysis.clippingSamples,
            channelCount: buffer.numberOfChannels,
            sampleRate: buffer.sampleRate
          }, null, 2);
          drawWaveform(canvas, buffer);
          return;
        }

        if (tool.id === 'audio-peak-detect') {
          result.textContent = JSON.stringify({
            tool: 'peak-detect',
            file: file.name,
            duration: formatSeconds(buffer.duration),
            peakDbfs: roundNumber(analysis.peakDbfs, 2),
            peakSample: roundNumber(analysis.peakSample, 4),
            clippingSamples: analysis.clippingSamples,
            clippingRatio: `${roundNumber(analysis.clippingRatio * 100, 2)}%`
          }, null, 2);
          drawWaveform(canvas, buffer);
          return;
        }

        if (tool.id === 'audio-pitch') {
          const pitch = estimatePitch(buffer);
          result.textContent = JSON.stringify({
            tool: 'pitch-analysis',
            file: file.name,
            duration: formatSeconds(buffer.duration),
            estimatedFrequencyHz: pitch.frequency ? roundNumber(pitch.frequency, 2) : null,
            note: pitch.note || 'Unknown',
            confidence: pitch.confidence ? `${roundNumber(pitch.confidence * 100, 1)}%` : 'Low'
          }, null, 2);
          drawWaveform(canvas, buffer);
          return;
        }

        if (tool.id === 'audio-silence-detect') {
          const silence = findSilenceSegments(buffer);
          result.textContent = JSON.stringify({
            tool: 'silence-detect',
            file: file.name,
            duration: formatSeconds(buffer.duration),
            silenceThresholdDbfs: -45,
            segments: silence.segments.map(segment => ({
              start: formatSeconds(segment.start),
              end: formatSeconds(segment.end),
              length: formatSeconds(segment.end - segment.start)
            })),
            silentSeconds: formatSeconds(silence.totalSilentSeconds)
          }, null, 2);
          drawWaveform(canvas, buffer);
          return;
        }

        if (tool.id === 'audio-spectrum') {
          await startLiveAudioVisualization({ canvas, player, mode: 'spectrum', state });
          result.textContent = `Spectrum view ready for ${file.name}. Press play to animate it.`;
          return;
        }

        if (tool.id === 'audio-visualizer') {
          await startLiveAudioVisualization({ canvas, player, mode: 'visualizer', state });
          result.textContent = `Visualizer ready for ${file.name}. Press play to animate it.`;
          return;
        }

        if (tool.id === 'audio-waveform') {
          drawWaveform(canvas, buffer);
          result.textContent = JSON.stringify({
            tool: 'waveform',
            file: file.name,
            duration: formatSeconds(buffer.duration),
            sampleRate: buffer.sampleRate,
            channels: buffer.numberOfChannels,
            samples: buffer.length
          }, null, 2);
          return;
        }

        result.textContent = `No audio handler mapped for ${tool.id}.`;
      } catch (error) {
        result.textContent = `Error: ${error.message}`;
        resetCanvas('Analysis failed');
      }
    }

    if (ui) {
      fileInputHost.appendChild(ui.wrapper);
      ui.input.addEventListener('change', async () => {
        const files = [...(ui.input.files || [])];
        if (!files.length) return;
        await handleAudioSelection(files);
      });
    }

    const actionBtn = document.createElement('button');
    actionBtn.className = 'workspace-btn primary';
    actionBtn.textContent = getActionLabel();
    actionBtn.addEventListener('click', async () => {
      await runAudioAction(actionBtn);
    });

    const playBtn = document.createElement('button');
    playBtn.className = 'workspace-btn';
    playBtn.textContent = 'Play';
    playBtn.addEventListener('click', async () => {
      if (!state.fileUrl && !player.src) {
        result.textContent = 'Choose an audio file first.';
        return;
      }

      try {
        if (tool.id === 'audio-speed') {
          player.playbackRate = getPlaybackRate();
        }

        await player.play();
        if (tool.id === 'audio-spectrum' || tool.id === 'audio-visualizer') {
          await startLiveAudioVisualization({ canvas, player, mode: tool.id === 'audio-spectrum' ? 'spectrum' : 'visualizer', state });
        }
      } catch (error) {
        result.textContent = `Playback error: ${error.message}`;
      }
    });

    const stopBtn = document.createElement('button');
    stopBtn.className = 'workspace-btn secondary';
    stopBtn.textContent = 'Stop';
    stopBtn.addEventListener('click', () => {
      player.pause();
      player.currentTime = 0;
      clearLiveVisualization();
      if (state.buffer) {
        drawWaveform(canvas, state.buffer);
      } else {
        resetCanvas('Playback stopped');
      }
    });

    toolbar.appendChild(actionBtn);

    if (needsFileInput) {
      toolbar.appendChild(playBtn);
      toolbar.appendChild(stopBtn);
    }

    if (tool.id === 'audio-speed') {
      addSliderControl('Speed', 'audio-rate', 0.5, 2.0, 0.05, 1, v => `${v.toFixed(2)}x`);
    }

    if (tool.id === 'volume-booster') {
      addSliderControl('Gain', 'audio-gain', 1.0, 4.0, 0.1, 1.5, v => `${v.toFixed(1)}x`);
    }

    if (tool.id === 'audio-trimmer') {
      addNumberControl('Start (sec)', 'trim-start', 0, 36000, 0.1, 0);
      addNumberControl('End (sec)', 'trim-end', 0, 36000, 0.1, 30);
    }

    if (tool.id === 'loudness-normalizer') {
      addNumberControl('Target dBFS', 'target-loudness', -30, -3, 0.5, -14);
    }

    if (tool.id === 'voice-cleaner') {
      addSliderControl('Clean strength', 'clean-strength', 0.1, 1.0, 0.05, 0.6, v => `${Math.round(v * 100)}%`);
    }

    if (tool.id === 'speech-to-text') {
      const languageSelect = createCustomSelectField({
        label: 'Language',
        options: [
          { code: 'en-US', label: 'English (US)' },
          { code: 'en-GB', label: 'English (UK)' },
          { code: 'es-ES', label: 'Spanish' },
          { code: 'fr-FR', label: 'French' },
          { code: 'de-DE', label: 'German' },
          { code: 'ar-SA', label: 'Arabic' },
          { code: 'hi-IN', label: 'Hindi' }
        ].map(item => ({ value: item.code, label: item.label })),
        value: 'en-US',
        placeholder: 'Select language'
      });
      toolbar.appendChild(languageSelect.field);
    }

    card.appendChild(toolbar);
    card.appendChild(preview);
    card.appendChild(result);
    mountNode.appendChild(card);

    if (tool.id === 'speech-to-text') {
      resetCanvas('Speech recognition ready');
      player.classList.add('hidden');
    } else if (tool.id === 'voice-recorder') {
      resetCanvas('Recorder ready');
      player.classList.remove('hidden');
    } else {
      resetCanvas('Choose an audio file to begin');
    }
  }

  function mountVideoTool(tool, mountNode, options = {}) {
    const card = document.createElement('div');
    card.className = 'workspace-card video-workspace';

    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar video-toolbar';

    const result = document.createElement('div');
    result.className = 'workspace-result';
    result.textContent = 'Choose a video file to inspect.';

    const preview = document.createElement('div');
    preview.className = 'preview-stage video-preview-stage';

    const canvas = document.createElement('canvas');
    canvas.className = 'video-canvas';
    canvas.width = 960;
    canvas.height = 540;
    preview.appendChild(canvas);

    const player = document.createElement('video');
    player.className = 'video-player';
    player.controls = true;
    player.preload = 'metadata';
    player.playsInline = true;
    preview.appendChild(player);

    const fileInputHost = options?.fileInputHost || mountNode;
    const needsVideoFileInput = !new Set(['video-subtitle-convert', 'subtitle-editor']).has(tool.id);
    const ui = needsVideoFileInput && window.ToolAtlasUI?.createFileInputDisplay
      ? window.ToolAtlasUI.createFileInputDisplay({
          label: 'Choose video file',
          accept: ['video/*', '.mp4', '.webm', '.mov', '.m4v', '.ogv'],
          emptyText: 'No video selected'
        })
      : null;

    const state = {
      file: null,
      fileUrl: null,
      metadataReady: false,
      rafId: null,
      screenshotUrl: null
    };

    function cleanupFrameLoop() {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    }

    function cleanupUrls() {
      if (state.fileUrl) {
        URL.revokeObjectURL(state.fileUrl);
        state.fileUrl = null;
      }
      if (state.screenshotUrl) {
        URL.revokeObjectURL(state.screenshotUrl);
        state.screenshotUrl = null;
      }
    }

    function resetCanvas(message) {
      const context = canvas.getContext('2d');
      if (!context) return;
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, 'rgba(111, 180, 255, 0.18)');
      gradient.addColorStop(1, 'rgba(124, 240, 212, 0.08)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = 'rgba(111, 180, 255, 0.36)';
      context.lineWidth = 1;
      context.strokeRect(0.5, 0.5, width - 1, height - 1);
      context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text') || '#f2f7f6';
      context.font = '600 18px var(--font-body)';
      context.textAlign = 'center';
      context.fillText(message, width / 2, height / 2);
    }

    function getActionLabel() {
      switch (tool.id) {
        case 'video-histogram': return 'Draw histogram';
        case 'video-thumbnail': return 'Generate thumbnail';
        case 'video-screenshot': return 'Capture screenshot';
        case 'video-overlay-text': return 'Apply text overlay';
        case 'video-watermark-add': return 'Apply watermark';
        case 'video-format-detect': return 'Detect format';
        case 'video-metadata-viewer': return 'Read metadata';
        default: return 'Analyze video';
      }
    }

    function drawFrame() {
      const context = canvas.getContext('2d');
      if (!context || !player.videoWidth || !player.videoHeight) return;

      const width = canvas.width;
      const height = canvas.height;
      context.clearRect(0, 0, width, height);

      const sourceW = player.videoWidth;
      const sourceH = player.videoHeight;
      const scale = Math.min(width / sourceW, height / sourceH);
      const drawW = sourceW * scale;
      const drawH = sourceH * scale;
      const offsetX = (width - drawW) / 2;
      const offsetY = (height - drawH) / 2;

      context.fillStyle = '#000';
      context.fillRect(0, 0, width, height);
      context.drawImage(player, offsetX, offsetY, drawW, drawH);
      context.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      context.strokeRect(offsetX + 0.5, offsetY + 0.5, drawW - 1, drawH - 1);
    }

    function renderHistogram() {
      const context = canvas.getContext('2d');
      if (!context || !player.videoWidth || !player.videoHeight) {
        resetCanvas('Load a frame first');
        return;
      }

      const sampleW = Math.max(1, Math.min(320, player.videoWidth));
      const sampleH = Math.max(1, Math.min(180, player.videoHeight));
      const sample = document.createElement('canvas');
      sample.width = sampleW;
      sample.height = sampleH;
      const sampleContext = sample.getContext('2d');
      sampleContext.drawImage(player, 0, 0, sampleW, sampleH);
      const { data } = sampleContext.getImageData(0, 0, sampleW, sampleH);

      const red = new Uint32Array(256);
      const green = new Uint32Array(256);
      const blue = new Uint32Array(256);
      for (let index = 0; index < data.length; index += 4) {
        red[data[index]] += 1;
        green[data[index + 1]] += 1;
        blue[data[index + 2]] += 1;
      }

      const width = canvas.width;
      const height = canvas.height;
      context.clearRect(0, 0, width, height);
      const background = context.createLinearGradient(0, 0, width, height);
      background.addColorStop(0, 'rgba(111, 180, 255, 0.18)');
      background.addColorStop(1, 'rgba(124, 240, 212, 0.1)');
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);

      const maxCount = Math.max(...red, ...green, ...blue, 1);
      const barWidth = width / 256;
      const drawChannel = (channel, fillStyle, offsetY) => {
        context.fillStyle = fillStyle;
        for (let value = 0; value < 256; value += 1) {
          const barHeight = (channel[value] / maxCount) * (height * 0.72);
          context.fillRect(value * barWidth, height - barHeight - offsetY, Math.max(1, barWidth - 0.5), barHeight);
        }
      };

      drawChannel(red, 'rgba(239, 68, 68, 0.72)', 0);
      drawChannel(green, 'rgba(34, 197, 94, 0.52)', 10);
      drawChannel(blue, 'rgba(59, 130, 246, 0.52)', 20);
    }

    async function captureStill(type = 'image/png') {
      const context = canvas.getContext('2d');
      if (!context || !player.videoWidth || !player.videoHeight) {
        result.textContent = 'Load and play a frame first.';
        return;
      }

      drawFrame();
      const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.92));
      if (!blob) throw new Error('Unable to capture frame.');

      if (state.screenshotUrl) {
        URL.revokeObjectURL(state.screenshotUrl);
      }
      state.screenshotUrl = URL.createObjectURL(blob);

      preview.innerHTML = '';
      const img = document.createElement('img');
      img.className = 'image-preview';
      img.src = state.screenshotUrl;
      preview.appendChild(img);

      const link = document.createElement('a');
      link.className = 'workspace-btn secondary';
      link.href = state.screenshotUrl;
      const ext = type === 'image/jpeg' ? 'jpg' : 'png';
      link.download = buildOneForAllFileName(ext, 'video-frame');
      link.textContent = `Download ${link.download}`;
      preview.appendChild(link);

      result.textContent = `Captured a still from ${state.file.name}.`;
    }

    async function handleVideoSelection(files) {
      const file = files[0];
      if (!file) return;

      cleanupFrameLoop();
      cleanupUrls();
      state.file = file;
      state.metadataReady = false;
      state.fileUrl = URL.createObjectURL(file);
      player.src = state.fileUrl;
      preview.innerHTML = '';
      preview.appendChild(canvas);
      preview.appendChild(player);
      result.textContent = `${file.name} loaded. Open metadata or capture a frame.`;
      resetCanvas('Loading video preview...');

      await new Promise((resolve) => {
        const onLoaded = () => {
          player.removeEventListener('loadedmetadata', onLoaded);
          resolve();
        };
        player.addEventListener('loadedmetadata', onLoaded, { once: true });
      });

      state.metadataReady = true;
      drawFrame();
    }

    function describeVideo(file) {
      const duration = Number.isFinite(player.duration) ? player.duration : null;
      const bitrate = file.size && duration ? Math.round((file.size * 8) / Math.max(duration, 0.001)) : null;
      return {
        fileName: file.name,
        detectedFormat: detectVideoFormat(file),
        mimeType: file.type || 'unknown',
        fileSize: formatBytes(file.size),
        duration: duration != null ? formatSeconds(duration) : 'Unknown',
        width: player.videoWidth || 'Unknown',
        height: player.videoHeight || 'Unknown',
        aspectRatio: player.videoWidth && player.videoHeight ? roundNumber(player.videoWidth / player.videoHeight, 3) : 'Unknown',
        frameRate: 'Unknown',
        bitrate: bitrate ? `${Math.round(bitrate / 1000)} kbps` : 'Unknown'
      };
    }

    function detectVideoFormat(file) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const extensionMap = {
        mp4: 'MP4',
        m4v: 'M4V',
        mov: 'MOV',
        webm: 'WebM',
        ogv: 'OGV',
        mkv: 'Matroska/MKV',
        avi: 'AVI',
        flv: 'FLV',
        mpg: 'MPEG',
        mpeg: 'MPEG',
        gif: 'GIF'
      };

      if (extensionMap[ext]) return extensionMap[ext];
      if (file.type) return file.type;
      return 'Unknown';
    }

    function normalizeSubtitleText(text) {
      return String(text || '')
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .trim();
    }

    function detectSubtitleFormat(text, fileName = '') {
      const normalized = normalizeSubtitleText(text);
      if (/WEBVTT/i.test(normalized) || fileName.toLowerCase().endsWith('.vtt')) return 'vtt';
      if (/\d+\s*\n\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(normalized) || fileName.toLowerCase().endsWith('.srt')) return 'srt';
      return 'txt';
    }

    function parseSubtitleBlocks(text) {
      const normalized = normalizeSubtitleText(text);
      const chunks = normalized.split(/\n\s*\n/).map(chunk => chunk.trim()).filter(Boolean);

      return chunks.map((chunk, index) => {
        const lines = chunk.split('\n');
        let cursor = 0;
        let sequence = index + 1;

        if (/^\d+$/.test(lines[cursor]?.trim() || '')) {
          sequence = Number(lines[cursor].trim());
          cursor += 1;
        }

        let timing = lines[cursor] || '';
        if (/^WEBVTT$/i.test(timing.trim())) {
          cursor += 1;
          timing = lines[cursor] || '';
        }

        const textLines = lines.slice(cursor + 1).join('\n').trim();
        const match = timing.match(/(\d{2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,.]\d{3})/);

        return {
          sequence,
          start: match?.[1] || '00:00:00.000',
          end: match?.[2] || '00:00:02.000',
          text: textLines || lines.slice(cursor + 1).join('\n') || ''
        };
      }).filter(entry => entry.text);
    }

    function formatSubtitleBlocks(blocks, format) {
      const items = Array.isArray(blocks) ? blocks : [];
      if (format === 'vtt') {
        return [
          'WEBVTT',
          '',
          ...items.map(block => `${block.start.replace(',', '.')} --> ${block.end.replace(',', '.')}`.trim() + `\n${block.text.trim()}`)
        ].join('\n\n');
      }

      return items.map((block, index) => [
        String(block.sequence || index + 1),
        `${block.start.replace('.', ',')} --> ${block.end.replace('.', ',')}`,
        block.text.trim()
      ].join('\n')).join('\n\n');
    }

    function createSubtitleEditor(toolId) {
      const wrap = document.createElement('div');
      wrap.className = 'workspace-card';

      const toolbar = document.createElement('div');
      toolbar.className = 'workspace-toolbar';

      const status = document.createElement('div');
      status.className = 'workspace-result';
      status.textContent = toolId === 'video-subtitle-convert'
        ? 'Load an SRT/VTT file or paste subtitle text to convert it.'
        : 'Load subtitles or edit them directly in the browser.';

      const filePicker = document.createElement('input');
      filePicker.type = 'file';
      filePicker.accept = '.srt,.vtt,.txt,text/vtt,text/plain';

      const loadBtn = document.createElement('button');
      loadBtn.className = 'workspace-btn secondary';
      loadBtn.type = 'button';
      loadBtn.textContent = 'Load subtitle file';

      const sourceFormat = document.createElement('span');
      sourceFormat.className = 'file-pill';
      sourceFormat.textContent = 'Source: auto';

      const targetFormat = document.createElement('button');
      targetFormat.className = 'workspace-btn';
      targetFormat.type = 'button';
      targetFormat.textContent = toolId === 'video-subtitle-convert' ? 'Convert to VTT' : 'Download SRT';

      const editor = document.createElement('textarea');
      editor.className = 'workspace-textarea';
      editor.placeholder = 'Paste subtitles here...';
      editor.style.minHeight = '240px';

      const preview = document.createElement('div');
      preview.className = 'workspace-result';
      preview.textContent = 'No subtitle file loaded yet.';

      let currentName = 'subtitles.srt';
      let currentFormat = 'srt';

      function refreshPreview() {
        const blocks = parseSubtitleBlocks(editor.value);
        preview.textContent = blocks.length
          ? `${blocks.length} subtitle cue${blocks.length === 1 ? '' : 's'} ready.`
          : 'No subtitle cues detected yet.';
      }

      loadBtn.addEventListener('click', () => filePicker.click());
      filePicker.addEventListener('change', async () => {
        const file = filePicker.files?.[0];
        if (!file) return;

        const text = normalizeSubtitleText(await file.text());
        currentName = file.name || currentName;
        currentFormat = detectSubtitleFormat(text, file.name);
        sourceFormat.textContent = `Source: ${currentFormat.toUpperCase()}`;
        editor.value = text;
        status.textContent = `${file.name} loaded. You can edit and export it now.`;
        refreshPreview();
      });

      editor.addEventListener('input', refreshPreview);

      targetFormat.addEventListener('click', async () => {
        const blocks = parseSubtitleBlocks(editor.value);
        if (!blocks.length) {
          status.textContent = 'Add subtitle cues before exporting.';
          return;
        }

        const nextFormat = toolId === 'video-subtitle-convert'
          ? (currentFormat === 'vtt' ? 'srt' : 'vtt')
          : 'srt';

        const outputText = formatSubtitleBlocks(blocks, nextFormat);
        const blob = new Blob([outputText], { type: nextFormat === 'vtt' ? 'text/vtt' : 'application/x-subrip' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.className = 'workspace-btn secondary';
        link.href = url;
        link.download = buildOneForAllFileName(nextFormat, 'subtitles');
        link.textContent = `Download ${link.download}`;

        preview.innerHTML = '';
        preview.appendChild(link);
        status.textContent = toolId === 'video-subtitle-convert'
          ? `Converted ${blocks.length} cue${blocks.length === 1 ? '' : 's'} to ${nextFormat.toUpperCase()}.`
          : `Prepared edited subtitles as ${nextFormat.toUpperCase()}.`;
      });

      toolbar.appendChild(loadBtn);
      toolbar.appendChild(targetFormat);
      toolbar.appendChild(sourceFormat);
      wrap.appendChild(toolbar);
      wrap.appendChild(editor);
      wrap.appendChild(preview);
      wrap.appendChild(status);

      return wrap;
    }

    if (ui) {
      fileInputHost.appendChild(ui.wrapper);
      ui.input.addEventListener('change', async () => {
        const files = [...(ui.input.files || [])];
        if (!files.length) return;
        await handleVideoSelection(files);
      });
    }

    const actionBtn = document.createElement('button');
    actionBtn.className = 'workspace-btn primary';
    actionBtn.textContent = getActionLabel();

    if (tool.id === 'video-overlay-text') {
      const textField = document.createElement('label');
      textField.className = 'param-field';
      const textLabel = document.createElement('span');
      textLabel.textContent = 'Overlay text';
      const textInput = document.createElement('input');
      textInput.type = 'text';
      textInput.placeholder = 'Enter overlay text';
      textInput.setAttribute('data-video-overlay-text', 'true');
      textField.appendChild(textLabel);
      textField.appendChild(textInput);
      toolbar.appendChild(textField);

      const sizeField = document.createElement('label');
      sizeField.className = 'param-field';
      const sizeLabel = document.createElement('span');
      sizeLabel.textContent = 'Font size';
      const sizeInput = document.createElement('input');
      sizeInput.type = 'number';
      sizeInput.value = '42';
      sizeInput.min = '14';
      sizeInput.max = '140';
      sizeInput.step = '1';
      sizeInput.setAttribute('data-video-overlay-size', 'true');
      sizeField.appendChild(sizeLabel);
      sizeField.appendChild(sizeInput);
      toolbar.appendChild(sizeField);
    }

    if (tool.id === 'video-watermark-add') {
      const watermarkField = document.createElement('label');
      watermarkField.className = 'param-field';
      const watermarkLabel = document.createElement('span');
      watermarkLabel.textContent = 'Watermark image';
      const watermarkInput = document.createElement('input');
      watermarkInput.type = 'file';
      watermarkInput.accept = 'image/*';
      watermarkInput.setAttribute('data-video-watermark-file', 'true');
      watermarkField.appendChild(watermarkLabel);
      watermarkField.appendChild(watermarkInput);
      toolbar.appendChild(watermarkField);

      const opacityField = document.createElement('label');
      opacityField.className = 'param-field';
      const opacityLabel = document.createElement('span');
      opacityLabel.textContent = 'Opacity';
      const opacityInput = document.createElement('input');
      opacityInput.type = 'range';
      opacityInput.min = '0.1';
      opacityInput.max = '1';
      opacityInput.step = '0.05';
      opacityInput.value = '0.6';
      opacityInput.setAttribute('data-video-watermark-opacity', 'true');
      opacityField.appendChild(opacityLabel);
      opacityField.appendChild(opacityInput);
      toolbar.appendChild(opacityField);
    }

    actionBtn.addEventListener('click', async () => {
      if (!state.file) {
        result.textContent = 'Please choose a video file first.';
        return;
      }

      incrementOperationCount();

      if (tool.id === 'video-format-detect') {
        result.textContent = JSON.stringify(describeVideo(state.file), null, 2);
        drawFrame();
        return;
      }

      if (tool.id === 'video-metadata-viewer') {
        result.textContent = JSON.stringify(describeVideo(state.file), null, 2);
        drawFrame();
        return;
      }

      if (tool.id === 'video-histogram') {
        renderHistogram();
        result.textContent = `Histogram drawn for ${state.file.name}.`;
        return;
      }

      if (tool.id === 'video-screenshot' || tool.id === 'video-thumbnail') {
        await captureStill(tool.id === 'video-thumbnail' ? 'image/jpeg' : 'image/png');
        return;
      }

      if (tool.id === 'video-overlay-text') {
        const text = card.querySelector('[data-video-overlay-text]')?.value?.trim() || '';
        if (!text) {
          result.textContent = 'Enter overlay text first.';
          return;
        }

        drawFrame();
        const size = Math.max(14, Number(card.querySelector('[data-video-overlay-size]')?.value || 42));
        const context = canvas.getContext('2d');
        context.save();
        context.font = `700 ${size}px var(--font-display)`;
        context.textAlign = 'center';
        context.textBaseline = 'bottom';
        context.lineWidth = Math.max(2, Math.round(size * 0.08));
        context.strokeStyle = 'rgba(0, 0, 0, 0.82)';
        context.fillStyle = 'rgba(255, 255, 255, 0.96)';
        context.strokeText(text, canvas.width / 2, canvas.height - 24);
        context.fillText(text, canvas.width / 2, canvas.height - 24);
        context.restore();

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png', 0.92));
        if (!blob) {
          result.textContent = 'Failed to render overlay output.';
          return;
        }
        const url = URL.createObjectURL(blob);
        preview.innerHTML = '';
        const img = document.createElement('img');
        img.className = 'image-preview';
        img.src = url;
        preview.appendChild(img);
        const link = document.createElement('a');
        link.className = 'workspace-btn secondary';
        link.href = url;
        link.download = buildOneForAllFileName('png', 'video-overlay');
        link.textContent = `Download ${link.download}`;
        preview.appendChild(link);
        return;
      }

      if (tool.id === 'video-watermark-add') {
        const watermarkFile = card.querySelector('[data-video-watermark-file]')?.files?.[0];
        if (!watermarkFile) {
          result.textContent = 'Choose a watermark image first.';
          return;
        }

        const opacity = Number(card.querySelector('[data-video-watermark-opacity]')?.value || 0.6);
        const watermarkBitmap = await createImageBitmap(watermarkFile);
        drawFrame();

        const context = canvas.getContext('2d');
        const maxWidth = canvas.width * 0.22;
        const scale = Math.min(1, maxWidth / Math.max(1, watermarkBitmap.width));
        const drawW = watermarkBitmap.width * scale;
        const drawH = watermarkBitmap.height * scale;
        const margin = 18;
        const x = canvas.width - drawW - margin;
        const y = canvas.height - drawH - margin;

        context.save();
        context.globalAlpha = Math.max(0.1, Math.min(1, opacity));
        context.drawImage(watermarkBitmap, x, y, drawW, drawH);
        context.restore();

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png', 0.92));
        if (!blob) {
          result.textContent = 'Failed to render watermark output.';
          return;
        }
        const url = URL.createObjectURL(blob);
        preview.innerHTML = '';
        const img = document.createElement('img');
        img.className = 'image-preview';
        img.src = url;
        preview.appendChild(img);
        const link = document.createElement('a');
        link.className = 'workspace-btn secondary';
        link.href = url;
        link.download = buildOneForAllFileName('png', 'video-watermark');
        link.textContent = `Download ${link.download}`;
        preview.appendChild(link);
        result.textContent = 'Watermark applied to current frame.';
        return;
      }

      if (tool.id === 'video-subtitle-convert' || tool.id === 'subtitle-editor') {
        const editor = createSubtitleEditor(tool.id);
        preview.innerHTML = '';
        preview.appendChild(editor);
        result.textContent = tool.id === 'video-subtitle-convert'
          ? 'Subtitle converter ready.'
          : 'Subtitle editor ready.';
        return;
      }

      result.textContent = `No video handler mapped for ${tool.id}.`;
    });

    const playBtn = document.createElement('button');
    playBtn.className = 'workspace-btn';
    playBtn.textContent = 'Play';
    playBtn.addEventListener('click', async () => {
      if (!state.fileUrl) {
        result.textContent = 'Choose a video file first.';
        return;
      }

      try {
        await player.play();
        cleanupFrameLoop();

        const animate = () => {
          if (player.paused || player.ended) {
            state.rafId = null;
            return;
          }
          drawFrame();
          state.rafId = requestAnimationFrame(animate);
        };

        state.rafId = requestAnimationFrame(animate);
      } catch (error) {
        result.textContent = `Playback error: ${error.message}`;
      }
    });

    const stopBtn = document.createElement('button');
    stopBtn.className = 'workspace-btn secondary';
    stopBtn.textContent = 'Stop';
    stopBtn.addEventListener('click', () => {
      player.pause();
      player.currentTime = 0;
      cleanupFrameLoop();
      drawFrame();
    });

    toolbar.appendChild(actionBtn);
    toolbar.appendChild(playBtn);
    toolbar.appendChild(stopBtn);
    card.appendChild(toolbar);
    card.appendChild(preview);
    card.appendChild(result);
    mountNode.appendChild(card);

    resetCanvas('Choose a video file to begin');
  }

  function mountImageOrFileTool(tool, mountNode, options) {
    const card = document.createElement('div');
    card.className = 'workspace-card';

    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';

    const result = document.createElement('div');
    result.className = 'workspace-result';
    result.textContent = 'Choose a file to preview and process.';

    const preview = document.createElement('div');
    preview.className = 'preview-stage';

    const fileInputHost = options?.fileInputHost || mountNode;

    const ui = window.ToolAtlasUI?.createFileInputDisplay
      ? window.ToolAtlasUI.createFileInputDisplay({
          label: tool.config?.action === 'merge' ? 'Choose files' : 'Choose file',
          accept: tool.config?.accept || ['.png', '.jpg', '.jpeg', '.webp', '.pdf'],
          multiple: tool.config?.action === 'merge',
          emptyText: 'No file selected'
        })
      : null;

    if (ui) {
      fileInputHost.appendChild(ui.wrapper);

      ui.input.addEventListener('change', async () => {
        const files = [...(ui.input.files || [])];
        if (!files.length) return;

        const file = files[0];

        if (files.length > 1) {
          preview.innerHTML = files
            .map(selected => `<div class="file-pill">${escapeHtml(selected.name)} (${formatBytes(selected.size)})</div>`)
            .join('');
          result.textContent = `${files.length} files loaded. Ready to process.`;
          return;
        }

        if (file.type.startsWith('image/')) {
          const img = document.createElement('img');
          img.className = 'image-preview';
          img.src = URL.createObjectURL(file);
          preview.innerHTML = '';
          preview.appendChild(img);
          result.textContent = `${file.name} loaded. Ready to process.`;
        } else {
          preview.innerHTML = `<div class="file-pill">${escapeHtml(file.name)} (${formatBytes(file.size)})</div>`;
          result.textContent = 'File loaded. Processing support depends on tool type.';
        }
      });
    }

    const paramsSection = createParametersSection(tool);
    if (paramsSection) {
      toolbar.appendChild(paramsSection);
    }

    const actionBtn = document.createElement('button');
    actionBtn.className = 'workspace-btn';
    actionBtn.textContent = 'Run Tool';

    actionBtn.addEventListener('click', async () => {
      const files = [...(ui?.input.files || [])];
      if (!files.length) {
        result.textContent = 'Please choose a file first.';
        return;
      }

      try {
        if (IMAGE_IDS.has(tool.id) || tool.type === 'image') {
          await runImageTool(tool, files[0], preview, result);
          incrementOperationCount();
        } else if (PDF_IDS.has(tool.id) || tool.type === 'pdf') {
          await runPdfTool(tool, files, preview, result);
          incrementOperationCount();
        } else {
          result.textContent = 'This file tool is loaded. Interactive processing will be added in the same engine.';
        }
      } catch (error) {
        result.textContent = `Error: ${error.message}`;
      }
    });

    toolbar.appendChild(actionBtn);
    card.appendChild(toolbar);
    card.appendChild(preview);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  async function runPdfTool(tool, files, previewNode, statusNode) {
    const { PDFDocument } = await getPdfLib();

    if (tool.id === 'pdf-merger') {
      if (files.length < 2) {
        statusNode.textContent = 'Choose at least 2 PDF files to merge.';
        return;
      }

      const merged = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const src = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(src, src.getPageIndices());
        pages.forEach(page => merged.addPage(page));
      }

      const outBytes = await merged.save({ useObjectStreams: true });
      const outName = `merged-${Date.now()}.pdf`;
      mountDownload(previewNode, outBytes, outName, 'application/pdf');
      statusNode.textContent = `Merged ${files.length} files successfully.`;
      return;
    }

    if (tool.id === 'pdf-splitter') {
      const file = files[0];
      const bytes = await file.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const indices = src.getPageIndices();

      previewNode.innerHTML = '';
      for (const pageIndex of indices) {
        const single = await PDFDocument.create();
        const [page] = await single.copyPages(src, [pageIndex]);
        single.addPage(page);
        const outBytes = await single.save({ useObjectStreams: true });
        const pageName = `${stripExt(file.name)}-page-${pageIndex + 1}.pdf`;
        previewNode.appendChild(makeDownloadButton(outBytes, pageName, 'application/pdf'));
      }

      statusNode.textContent = `Split complete: ${indices.length} page files ready.`;
      return;
    }

    if (tool.id === 'pdf-compressor') {
      const file = files[0];
      const srcBytes = await file.arrayBuffer();
      const src = await PDFDocument.load(srcBytes);
      const outBytes = await src.save({ useObjectStreams: true });
      const outName = `${stripExt(file.name)}-compressed.pdf`;

      mountDownload(previewNode, outBytes, outName, 'application/pdf');

      const before = srcBytes.byteLength;
      const after = outBytes.byteLength;
      const delta = before > 0 ? Math.round(((before - after) / before) * 100) : 0;
      statusNode.textContent = `Rebuilt PDF complete. Size change: ${delta}% (${formatBytes(before)} -> ${formatBytes(after)}).`;
      return;
    }

    const unsupported = new Set(['word-to-pdf', 'excel-to-pdf', 'powerpoint-to-pdf']);
    if (unsupported.has(tool.id)) {
      statusNode.textContent = 'This conversion needs an Office parser/converter library. It is not implemented yet in this static build.';
      return;
    }

    statusNode.textContent = `No PDF handler mapped for ${tool.id}.`;
  }

  function mountDocumentTool(tool, mountNode, options = {}) {
    const card = document.createElement('div');
    card.className = 'workspace-card';

    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';

    const result = document.createElement('div');
    result.className = 'workspace-result';
    result.textContent = 'Choose a document file to process.';

    const preview = document.createElement('div');
    preview.className = 'preview-stage';

    const fileInputHost = options?.fileInputHost || mountNode;
    let currentDocument = null;

    const acceptedFormats = tool.id === 'excel-to-csv'
      ? ['.xls', '.xlsx', '.csv']
      : ['.csv', '.txt', '.json'];

    const ui = window.ToolAtlasUI?.createFileInputDisplay
      ? window.ToolAtlasUI.createFileInputDisplay({
          label: tool.id === 'excel-to-csv' ? 'Choose spreadsheet file' : 'Choose document file',
          accept: acceptedFormats,
          emptyText: 'No document selected'
        })
      : null;

    function csvEscape(value) {
      const text = String(value ?? '');
      return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    }

    function parseCsv(text) {
      const rows = [];
      let row = [];
      let cell = '';
      let inQuotes = false;
      const input = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

      for (let index = 0; index < input.length; index += 1) {
        const char = input[index];
        const next = input[index + 1];

        if (inQuotes) {
          if (char === '"' && next === '"') {
            cell += '"';
            index += 1;
          } else if (char === '"') {
            inQuotes = false;
          } else {
            cell += char;
          }
          continue;
        }

        if (char === '"') {
          inQuotes = true;
          continue;
        }

        if (char === ',') {
          row.push(cell);
          cell = '';
          continue;
        }

        if (char === '\n') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
          continue;
        }

        cell += char;
      }

      row.push(cell);
      if (row.length > 1 || row[0] !== '') {
        rows.push(row);
      }

      return rows.filter(currentRow => currentRow.some(value => String(value).trim() !== ''));
    }

    function rowsToObjects(rows) {
      if (!rows.length) return [];
      const headers = rows[0].map((header, index) => String(header || `column_${index + 1}`).trim() || `column_${index + 1}`);
      return rows.slice(1).map(row => headers.reduce((record, header, index) => {
        record[header] = row[index] ?? '';
        return record;
      }, {}));
    }

    async function loadWorkbookCsv(file) {
      if (!window.XLSX) {
        throw new Error('Spreadsheet library not loaded.');
      }

      const workbook = window.XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) throw new Error('Workbook has no sheets.');
      const sheet = workbook.Sheets[sheetName];
      return window.XLSX.utils.sheet_to_csv(sheet);
    }

    async function loadDocumentText(file) {
      if (tool.id === 'excel-to-csv') {
        if (/\.csv$/i.test(file.name) || file.type === 'text/csv') {
          return file.text();
        }
        return loadWorkbookCsv(file);
      }

      return file.text();
    }

    if (ui) {
      card.appendChild(toolbar);
      card.appendChild(preview);
      card.appendChild(result);
      ui.input.addEventListener('change', async () => {
        const files = [...(ui.input.files || [])];
        if (!files.length) return;

        const file = files[0];
        const text = await loadDocumentText(file);
        const rows = parseCsv(text);
        currentDocument = { file, text, rows };
        preview.innerHTML = '';

        if (tool.id === 'excel-to-csv') {
          preview.innerHTML = `<div class="file-pill">${escapeHtml(file.name)} loaded from sheet data.</div>`;
          result.textContent = `${file.name} loaded. Press convert to export CSV.`;
          return;
        }

        if (tool.id === 'csv-to-json') {
          preview.innerHTML = `<div class="file-pill">${escapeHtml(file.name)} loaded. ${rows.length} row(s) detected.</div>`;
          result.textContent = `${file.name} loaded. Press convert to export JSON.`;
          return;
        }

        if (tool.id === 'csv-to-pdf') {
          preview.innerHTML = `<div class="file-pill">${escapeHtml(file.name)} loaded. ${rows.length} row(s) detected.</div>`;
          result.textContent = `${file.name} loaded. Press convert to export PDF.`;
          return;
        }
      });
      fileInputHost?.appendChild(ui.wrapper);
    }

    if (tool.id === 'csv-to-json' || tool.id === 'csv-to-pdf' || tool.id === 'excel-to-csv') {
      const convertBtn = document.createElement('button');
      convertBtn.className = 'workspace-btn primary';
      convertBtn.type = 'button';
      convertBtn.textContent = tool.id === 'csv-to-json' ? 'Convert to JSON' : tool.id === 'csv-to-pdf' ? 'Convert to PDF' : 'Convert to CSV';

      convertBtn.addEventListener('click', async () => {
        const file = currentDocument?.file;
        const rows = currentDocument?.rows || [];

        if (!file || !rows.length) {
          result.textContent = 'Choose a file first.';
          return;
        }

        try {
          if (tool.id === 'csv-to-json') {
            const objects = rowsToObjects(rows);
            const json = JSON.stringify(objects, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            preview.innerHTML = '';
            const link = document.createElement('a');
            link.className = 'workspace-btn secondary';
            link.href = url;
            link.download = buildOneForAllFileName('json', 'csv-to-json');
            link.textContent = `Download ${link.download}`;
            preview.appendChild(link);
            result.textContent = `Converted ${rows.length - 1} data row${rows.length - 1 === 1 ? '' : 's'} to JSON.`;
            incrementOperationCount();
            return;
          }

          if (tool.id === 'csv-to-pdf') {
            const { PDFDocument, StandardFonts, rgb } = await getPdfLib();
            const pdf = await PDFDocument.create();
            const font = await pdf.embedFont(StandardFonts.Helvetica);
            const fontSize = 10;
            const lineHeight = 14;
            let page = pdf.addPage([612, 792]);
            let y = 760;
            const writeLine = (textLine, color = rgb(0.12, 0.15, 0.2)) => {
              if (y < 50) {
                page = pdf.addPage([612, 792]);
                y = 760;
              }
              page.drawText(textLine.slice(0, 110), { x: 36, y, size: fontSize, font, color });
              y -= lineHeight;
            };

            writeLine(`CSV export from ${file.name}`, rgb(0.16, 0.36, 0.72));
            writeLine('');
            rows.forEach(row => writeLine(row.map(csvEscape).join(' | ')));

            const bytes = await pdf.save({ useObjectStreams: true });
            mountDownload(preview, bytes, buildOneForAllFileName('pdf', 'csv-to-pdf'), 'application/pdf');
            result.textContent = `Converted ${rows.length} row${rows.length === 1 ? '' : 's'} to PDF.`;
            incrementOperationCount();
            return;
          }

          if (tool.id === 'excel-to-csv') {
            const fileName = file.name.toLowerCase();
            if (!/\.xls[x]?$/.test(fileName) && file.type !== 'text/csv') {
              result.textContent = 'Choose an XLS or XLSX file to convert.';
              return;
            }

            let csvText = currentDocument?.text || '';
            if (/\.xls[x]?$/.test(fileName)) {
              csvText = await loadWorkbookCsv(file);
            }

            const blob = new Blob([csvText], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            preview.innerHTML = '';
            const link = document.createElement('a');
            link.className = 'workspace-btn secondary';
            link.href = url;
            link.download = buildOneForAllFileName('csv', 'excel-to-csv');
            link.textContent = `Download ${link.download}`;
            preview.appendChild(link);
            result.textContent = `Converted ${file.name} to CSV.`;
            incrementOperationCount();
          }
        } catch (error) {
          result.textContent = `Error: ${error.message}`;
        }
      });

      toolbar.appendChild(convertBtn);
    }

    card.appendChild(toolbar);
    card.appendChild(preview);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  async function runImageTool(tool, file, previewNode, statusNode) {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    let targetW = bitmap.width;
    let targetH = bitmap.height;
    let angle = 90;

    if (tool.id === 'image-resizer' || tool.id === 'image-resize') {
      const scale = window.__toolParams?.resizeScale ?? 70;
      targetW = Math.max(1, Math.round(bitmap.width * (scale / 100)));
      targetH = Math.max(1, Math.round(bitmap.height * (scale / 100)));
    }

    if (tool.id === 'image-crop') {
      const cropW = window.__toolParams?.cropWidth ?? Math.min(bitmap.width, bitmap.height);
      const cropH = window.__toolParams?.cropHeight ?? Math.min(bitmap.width, bitmap.height);
      const offsetX = Math.max(0, window.__toolParams?.cropOffsetX ?? (bitmap.width - cropW) / 2);
      const offsetY = Math.max(0, window.__toolParams?.cropOffsetY ?? (bitmap.height - cropH) / 2);
      canvas.width = cropW;
      canvas.height = cropH;
      context.drawImage(bitmap, offsetX, offsetY, cropW, cropH, 0, 0, cropW, cropH);
    } else if (tool.id === 'image-rotate') {
      angle = window.__toolParams?.rotateAngle ?? 90;
      const rad = (angle % 360) * (Math.PI / 180);
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const w = Math.abs(bitmap.width * cos) + Math.abs(bitmap.height * sin);
      const h = Math.abs(bitmap.width * sin) + Math.abs(bitmap.height * cos);
      canvas.width = w;
      canvas.height = h;
      context.translate(w / 2, h / 2);
      context.rotate(rad);
      context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    } else if (tool.id === 'image-flip') {
      const flipAxis = window.__toolParams?.flipAxis || 'horizontal';
      canvas.width = targetW;
      canvas.height = targetH;
      context.save();
      if (flipAxis === 'vertical') {
        context.translate(0, targetH);
        context.scale(1, -1);
      } else {
        context.translate(targetW, 0);
        context.scale(-1, 1);
      }
      context.drawImage(bitmap, 0, 0, targetW, targetH);
      context.restore();
    } else {
      canvas.width = targetW;
      canvas.height = targetH;
      context.drawImage(bitmap, 0, 0, targetW, targetH);
    }

    if (tool.id === 'image-to-pdf') {
      const { PDFDocument } = await getPdfLib();
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([targetW, targetH]);
      const mimeForEmbed = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const imageBytes = await new Promise(resolve => canvas.toBlob(resolve, mimeForEmbed, 0.92));
      if (!imageBytes) throw new Error('Unable to prepare image for PDF.');
      const embedded = mimeForEmbed === 'image/png'
        ? await pdf.embedPng(await imageBytes.arrayBuffer())
        : await pdf.embedJpg(await imageBytes.arrayBuffer());
      page.drawImage(embedded, { x: 0, y: 0, width: targetW, height: targetH });
      const outBytes = await pdf.save({ useObjectStreams: true });
      previewNode.innerHTML = '';
      previewNode.appendChild(makeDownloadButton(outBytes, buildOneForAllFileName('pdf', 'image-to-pdf'), 'application/pdf'));
      statusNode.textContent = `Done: ${file.name} converted to PDF.`;
      return;
    }

    const outputFormat = window.__toolParams?.outputFormat;
    const mime = inferOutputMime(tool.id, file.type, outputFormat);
    const quality = tool.id === 'image-compress'
      ? (mime === 'image/jpeg' || mime === 'image/webp' ? 0.7 : undefined)
      : (mime === 'image/jpeg' || mime === 'image/webp' ? 0.9 : undefined);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, quality));

    if (!blob) throw new Error('Unable to process image output.');

    const url = URL.createObjectURL(blob);
    const img = document.createElement('img');
    img.className = 'image-preview';
    img.src = url;

    const download = document.createElement('a');
    download.className = 'workspace-btn secondary';
    download.href = url;
    download.download = buildOutputName(file.name, mime);
    download.textContent = `Download ${download.download.split('.').pop().toUpperCase()}`;

    previewNode.innerHTML = '';
    previewNode.appendChild(img);
    previewNode.appendChild(download);

    statusNode.textContent = `Done: ${file.name} processed (${mime}).`;
  }

  function mountTextTool(tool, mountNode) {
    const card = document.createElement('div');
    card.className = 'workspace-card text-workspace';

    const input = document.createElement('textarea');
    input.className = 'workspace-textarea';
    input.placeholder = getInputPlaceholder(tool);

    const output = document.createElement('textarea');
    output.className = 'workspace-textarea';
    output.placeholder = 'Output appears here...';
    output.readOnly = true;

    const row = document.createElement('div');
    row.className = 'workspace-toolbar';

    const runBtn = document.createElement('button');
    runBtn.className = 'workspace-btn';
    runBtn.textContent = 'Run Tool';

    const copyBtn = document.createElement('button');
    copyBtn.className = 'workspace-btn secondary';
    copyBtn.textContent = 'Copy Output';

    runBtn.addEventListener('click', async () => {
      output.value = await processText(tool, input.value);
      incrementOperationCount();
    });

    copyBtn.addEventListener('click', async () => {
      if (!output.value) return;
      await navigator.clipboard.writeText(output.value);
      copyBtn.textContent = 'Copied';
      setTimeout(() => {
        copyBtn.textContent = 'Copy Output';
      }, 1000);
    });

    row.appendChild(runBtn);
    row.appendChild(copyBtn);
    card.appendChild(row);
    card.appendChild(input);
    card.appendChild(output);
    mountNode.appendChild(card);
  }

  function mountUnitTool(tool, mountNode) {
    const card = document.createElement('div');
    card.className = 'workspace-card';

    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';

    const fieldGroup = document.createElement('div');
    fieldGroup.className = 'tool-parameters';

    const amountLabel = document.createElement('label');
    amountLabel.className = 'param-field';
    const amountText = document.createElement('span');
    amountText.textContent = 'Value';
    const amountInput = document.createElement('input');
    amountInput.type = 'number';
    amountInput.placeholder = 'Enter number';
    amountInput.step = 'any';
    amountLabel.appendChild(amountText);
    amountLabel.appendChild(amountInput);
    fieldGroup.appendChild(amountLabel);

    const units = getUnitOptions(tool.id);
    const fromSelect = createCustomSelectField({
      label: 'From',
      options: units,
      value: units[0]?.value,
      placeholder: 'Select unit'
    });
    fieldGroup.appendChild(fromSelect.field);

    const toSelect = createCustomSelectField({
      label: 'To',
      options: units,
      value: units[1]?.value || units[0]?.value,
      placeholder: 'Select unit'
    });
    fieldGroup.appendChild(toSelect.field);

    const swapBtn = document.createElement('button');
    swapBtn.type = 'button';
    swapBtn.className = 'workspace-btn secondary';
    swapBtn.textContent = 'Swap units';
    swapBtn.addEventListener('click', () => {
      const currentFrom = fromSelect.getValue();
      fromSelect.setValue(toSelect.getValue());
      toSelect.setValue(currentFrom);
    });

    toolbar.appendChild(fieldGroup);
    toolbar.appendChild(swapBtn);

    const result = document.createElement('div');
    result.className = 'workspace-result';
    result.textContent = 'Enter a value and choose units to convert.';

    const actionBtn = document.createElement('button');
    actionBtn.className = 'workspace-btn';
    actionBtn.textContent = 'Convert';

    actionBtn.addEventListener('click', () => {
      const amount = Number(amountInput.value);
      if (Number.isNaN(amount)) {
        result.textContent = 'Enter a valid number first.';
        return;
      }
      const from = fromSelect.getValue();
      const to = toSelect.getValue();
      const output = convertUnitValue(tool.id, amount, from, to);
      result.textContent = output;
      incrementOperationCount();
    });

    toolbar.appendChild(actionBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountUtilityTool(tool, mountNode) {
    const card = document.createElement('div');
    card.className = 'workspace-card';

    if (tool.id === 'qr-generator') return mountQrGenerator(mountNode, card);
    if (tool.id === 'password-generator') return mountPasswordGenerator(mountNode, card);
    if (tool.id === 'random-number') return mountRandomNumberGenerator(mountNode, card);
    if (tool.id === 'gradient-generator') return mountGradientGenerator(mountNode, card);
    if (tool.id === 'spinning-wheel') return mountSpinningWheel(mountNode, card);
    if (tool.id === 'timezone-converter') return mountTimezoneConverter(mountNode, card);
    if (tool.id === 'percentage-calculator') return mountPercentageCalculator(mountNode, card);
    if (tool.id === 'dice-roller') return mountDiceRoller(mountNode, card);
    if (tool.id === 'coin-flipper') return mountCoinFlipper(mountNode, card);
    if (tool.id === 'binary-to-decimal') return mountBaseConverter(mountNode, card);
    if (tool.id === 'age-calculator') return mountAgeCalculator(mountNode, card);
    if (tool.id === 'bmi-calculator') return mountBmiCalculator(mountNode, card);
    if (tool.id === 'color-converter') return mountColorConverter(mountNode, card);
    if (tool.id === 'color-picker') return mountColorPicker(mountNode, card);
    if (tool.id === 'countdown-timer') return mountCountdownTimer(mountNode, card);
    if (tool.id === 'stopwatch') return mountStopwatch(mountNode, card);
    if (tool.id === 'time-converter') return mountTimeConverter(mountNode, card);
    if (tool.id === 'unix-timestamp') return mountUnixTimestampConverter(mountNode, card);
    if (tool.id === 'uuid-generator') return mountUuidGenerator(mountNode, card);
    if (tool.id === 'word-counter-doc') return mountWordCounterDocument(mountNode, card);

    mountTextTool(tool, mountNode);
  }

  function createParamInput(label, config = {}) {
    const field = document.createElement('label');
    field.className = 'param-field';
    const text = document.createElement('span');
    text.textContent = label;
    const input = document.createElement('input');
    input.type = config.type || 'text';
    if (config.value != null) input.value = config.value;
    if (config.min != null) input.min = String(config.min);
    if (config.max != null) input.max = String(config.max);
    if (config.step != null) input.step = String(config.step);
    if (config.placeholder) input.placeholder = config.placeholder;
    field.appendChild(text);
    field.appendChild(input);
    return { field, input };
  }

  function createParamTextarea(label, config = {}) {
    const field = document.createElement('label');
    field.className = 'param-field';
    const text = document.createElement('span');
    text.textContent = label;
    const textarea = document.createElement('textarea');
    textarea.className = 'workspace-textarea';
    textarea.rows = config.rows || 5;
    if (config.placeholder) textarea.placeholder = config.placeholder;
    if (config.value != null) textarea.value = config.value;
    field.appendChild(text);
    field.appendChild(textarea);
    return { field, textarea };
  }

  function createCheckboxField(label, checked = false) {
    const field = document.createElement('label');
    field.className = 'param-field';
    field.style.display = 'flex';
    field.style.flexDirection = 'row';
    field.style.alignItems = 'center';
    field.style.gap = '0.7rem';
    field.style.minWidth = 'auto';
    field.style.cursor = 'pointer';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.className = 'checkbox-input';
    const text = document.createElement('span');
    text.textContent = label;
    field.appendChild(input);
    field.appendChild(text);
    return { field, input };
  }

  function createResultBox(message) {
    const result = document.createElement('div');
    result.className = 'workspace-result';
    result.textContent = message;
    return result;
  }

  function createOutputField(labelText = 'Output') {
    const field = document.createElement('label');
    field.className = 'param-field';
    const label = document.createElement('span');
    label.textContent = labelText;
    const output = document.createElement('textarea');
    output.className = 'workspace-textarea';
    output.rows = 4;
    output.readOnly = true;
    output.placeholder = 'Generated output appears here...';
    field.appendChild(label);
    field.appendChild(output);
    return { field, output };
  }

  function copyText(value, button) {
    if (!value) return;
    navigator.clipboard?.writeText(value).then(() => {
      const original = button.textContent;
      button.textContent = 'Copied';
      setTimeout(() => {
        button.textContent = original;
      }, 900);
    }).catch(() => {});
  }

  function mountQrGenerator(mountNode, card) {
    const inputField = createParamTextarea('Text or URL', {
      rows: 4,
      placeholder: 'Enter text, URL, or contact info for your QR code'
    });
    inputField.field.style.width = '100%';

    const actions = document.createElement('div');
    actions.className = 'workspace-toolbar';

    const generateBtn = document.createElement('button');
    generateBtn.className = 'workspace-btn';
    generateBtn.textContent = 'Generate QR';

    const copyBtn = document.createElement('button');
    copyBtn.className = 'workspace-btn secondary';
    copyBtn.textContent = 'Copy Link';

    const result = createResultBox('Generate a QR code to preview and download it.');
    const preview = document.createElement('div');
    preview.className = 'preview-stage';

    let qrUrl = '';

    generateBtn.addEventListener('click', () => {
      const value = inputField.textarea.value.trim();
      if (!value) {
        result.textContent = 'Enter some text or a URL first.';
        preview.innerHTML = '';
        return;
      }

      qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(value)}`;
      preview.innerHTML = '';

      const img = document.createElement('img');
      img.className = 'image-preview';
      img.alt = 'Generated QR code';
      img.src = qrUrl;

      const link = document.createElement('a');
      link.className = 'workspace-btn secondary';
      link.href = qrUrl;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = 'Open QR Image';

      preview.appendChild(img);
      preview.appendChild(link);
      result.textContent = 'QR code generated successfully.';
      incrementOperationCount();
    });

    copyBtn.addEventListener('click', () => copyText(qrUrl, copyBtn));

    actions.appendChild(generateBtn);
    actions.appendChild(copyBtn);
    card.appendChild(inputField.field);
    card.appendChild(actions);
    card.appendChild(result);
    card.appendChild(preview);
    mountNode.appendChild(card);
  }

  function mountPasswordGenerator(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';

    const lengthField = createParamInput('Length', { type: 'number', value: 16, min: 4, max: 64, step: 1 });
    const includeNumbers = createCheckboxField('Include numbers', true);
    const includeSymbols = createCheckboxField('Include symbols', true);
    const includeUpper = createCheckboxField('Uppercase letters', true);
    const includeLower = createCheckboxField('Lowercase letters', true);

    fields.appendChild(lengthField.field);
    fields.appendChild(includeNumbers.field);
    fields.appendChild(includeSymbols.field);
    fields.appendChild(includeUpper.field);
    fields.appendChild(includeLower.field);

    const generateBtn = document.createElement('button');
    generateBtn.className = 'workspace-btn';
    generateBtn.textContent = 'Generate Password';

    const copyBtn = document.createElement('button');
    copyBtn.className = 'workspace-btn secondary';
    copyBtn.textContent = 'Copy Password';

    const outputField = createOutputField('Password');
    const result = createResultBox('Choose your password rules and generate a secure value.');

    generateBtn.addEventListener('click', () => {
      const length = Math.max(4, Math.min(64, Number(lengthField.input.value) || 16));
      const groups = [
        includeLower.input.checked ? 'abcdefghijkmnopqrstuvwxyz' : '',
        includeUpper.input.checked ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : '',
        includeNumbers.input.checked ? '23456789' : '',
        includeSymbols.input.checked ? '!@#$%^&*()_+-=[]{}?' : ''
      ].filter(Boolean);

      if (!groups.length) {
        result.textContent = 'Select at least one character set.';
        outputField.output.value = '';
        return;
      }

      if (length < groups.length) {
        result.textContent = `Use a length of at least ${groups.length} for the selected options.`;
        outputField.output.value = '';
        return;
      }

      outputField.output.value = generatePassword(length, groups);
      result.textContent = `Generated a ${length}-character password with the selected character types.`;
      incrementOperationCount();
    });

    copyBtn.addEventListener('click', () => copyText(outputField.output.value, copyBtn));

    toolbar.appendChild(fields);
    toolbar.appendChild(generateBtn);
    toolbar.appendChild(copyBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    card.appendChild(outputField.field);
    mountNode.appendChild(card);
  }

  function mountRandomNumberGenerator(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';

    const minField = createParamInput('Minimum', { type: 'number', value: 1, step: 1 });
    const maxField = createParamInput('Maximum', { type: 'number', value: 100, step: 1 });
    const countField = createParamInput('How many', { type: 'number', value: 1, min: 1, max: 100, step: 1 });

    fields.appendChild(minField.field);
    fields.appendChild(maxField.field);
    fields.appendChild(countField.field);

    const generateBtn = document.createElement('button');
    generateBtn.className = 'workspace-btn';
    generateBtn.textContent = 'Generate';

    const outputField = createOutputField('Numbers');
    const result = createResultBox('Set your range and generate random numbers.');

    generateBtn.addEventListener('click', () => {
      const min = Number(minField.input.value);
      const max = Number(maxField.input.value);
      const count = Math.max(1, Math.min(100, Number(countField.input.value) || 1));

      if (Number.isNaN(min) || Number.isNaN(max) || min > max) {
        result.textContent = 'Enter a valid min/max range.';
        return;
      }

      outputField.output.value = Array.from({ length: count }, () => String(randomInt(min, max))).join('\n');
      result.textContent = `Generated ${count} random number${count === 1 ? '' : 's'}.`;
      incrementOperationCount();
    });

    toolbar.appendChild(fields);
    toolbar.appendChild(generateBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    card.appendChild(outputField.field);
    mountNode.appendChild(card);
  }

  function mountGradientGenerator(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';

    const colorA = createParamInput('Color A', { type: 'color', value: '#0ea5e9' });
    const colorB = createParamInput('Color B', { type: 'color', value: '#22c55e' });
    const angle = createParamInput('Angle', { type: 'number', value: 135, min: 0, max: 360, step: 1 });

    fields.appendChild(colorA.field);
    fields.appendChild(colorB.field);
    fields.appendChild(angle.field);

    const generateBtn = document.createElement('button');
    generateBtn.className = 'workspace-btn';
    generateBtn.textContent = 'Build Gradient';

    const copyBtn = document.createElement('button');
    copyBtn.className = 'workspace-btn secondary';
    copyBtn.textContent = 'Copy CSS';

    const preview = document.createElement('div');
    preview.className = 'preview-stage';
    preview.style.minHeight = '180px';

    const outputField = createOutputField('CSS');
    const result = createResultBox('Choose colors and angle to generate reusable CSS.');

    generateBtn.addEventListener('click', () => {
      const css = `linear-gradient(${Number(angle.input.value) || 135}deg, ${colorA.input.value}, ${colorB.input.value})`;
      preview.style.background = css;
      outputField.output.value = `background: ${css};`;
      result.textContent = 'Gradient updated.';
      incrementOperationCount();
    });

    copyBtn.addEventListener('click', () => copyText(outputField.output.value, copyBtn));

    toolbar.appendChild(fields);
    toolbar.appendChild(generateBtn);
    toolbar.appendChild(copyBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    card.appendChild(preview);
    card.appendChild(outputField.field);
    mountNode.appendChild(card);
  }

  function mountSpinningWheel(mountNode, card) {
    const layout = document.createElement('div');
    layout.style.display = 'grid';
    layout.style.gridTemplateColumns = 'minmax(260px, 360px) minmax(260px, 1fr)';
    layout.style.gap = '1.2rem';
    layout.style.alignItems = 'start';

    const left = document.createElement('div');
    left.style.display = 'grid';
    left.style.gap = '1rem';
    left.style.alignSelf = 'start';

    const right = document.createElement('div');
    right.style.display = 'grid';
    right.style.gap = '1rem';
    right.style.alignSelf = 'start';
    right.style.position = 'sticky';
    right.style.top = '1rem';

    const entriesField = createParamTextarea('Names or options', {
      rows: 10,
      placeholder: 'Enter one name per line'
    });

    const actions = document.createElement('div');
    actions.className = 'workspace-toolbar';

    const spinBtn = document.createElement('button');
    spinBtn.className = 'workspace-btn';
    spinBtn.textContent = 'Spin Wheel';

    const shuffleBtn = document.createElement('button');
    shuffleBtn.className = 'workspace-btn secondary';
    shuffleBtn.textContent = 'Shuffle Names';

    const sampleBtn = document.createElement('button');
    sampleBtn.className = 'workspace-btn secondary';
    sampleBtn.textContent = 'Load Sample';

    actions.appendChild(spinBtn);
    actions.appendChild(shuffleBtn);
    actions.appendChild(sampleBtn);

    const result = createResultBox('Add at least 2 names or options, then spin to pick a winner.');

    const listBox = document.createElement('div');
    listBox.className = 'workspace-result';
    listBox.innerHTML = 'Current entries will appear here.';
    listBox.style.maxHeight = '240px';
    listBox.style.overflowY = 'auto';

    const stage = document.createElement('div');
    stage.style.display = 'grid';
    stage.style.justifyItems = 'center';
    stage.style.gap = '0.75rem';

    const pointer = document.createElement('div');
    pointer.textContent = '▼';
    pointer.style.fontSize = '1.8rem';
    pointer.style.lineHeight = '1';
    pointer.style.color = 'var(--accent)';

    const wheelWrap = document.createElement('div');
    wheelWrap.style.width = '100%';
    wheelWrap.style.display = 'grid';
    wheelWrap.style.justifyItems = 'center';

    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 360;
    canvas.style.width = 'min(100%, 360px)';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '50%';
    canvas.style.background = 'rgba(255,255,255,0.03)';
    canvas.style.boxShadow = '0 18px 50px rgba(0,0,0,0.25)';

    const winnerBox = document.createElement('div');
    winnerBox.className = 'workspace-result';
    winnerBox.textContent = 'Winner will appear here.';

    wheelWrap.appendChild(canvas);
    stage.appendChild(pointer);
    stage.appendChild(wheelWrap);
    stage.appendChild(winnerBox);

    left.appendChild(entriesField.field);
    left.appendChild(actions);
    left.appendChild(result);
    left.appendChild(listBox);

    right.appendChild(stage);

    layout.appendChild(left);
    layout.appendChild(right);
    card.appendChild(layout);
    mountNode.appendChild(card);

    const ctx = canvas.getContext('2d');
    let rotation = 0;
    let spinning = false;

    const palette = ['#0ea5e9', '#22c55e', '#f97316', '#ef4444', '#8b5cf6', '#f59e0b', '#14b8a6', '#ec4899'];

    const getEntries = () => entriesField.textarea.value
      .split(/\r?\n/)
      .map(item => item.trim())
      .filter(Boolean);

    const syncList = (entries) => {
      if (!entries.length) {
        listBox.innerHTML = 'No entries yet.';
        return;
      }
      listBox.innerHTML = entries.map((entry, index) => `${index + 1}. ${escapeHtml(entry)}`).join('<br>');
    };

    const drawWheel = (entries, angle = rotation) => {
      const size = canvas.width;
      const radius = size / 2;
      ctx.clearRect(0, 0, size, size);

      if (!entries.length) {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(radius, radius, radius - 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 20px DM Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Add entries', radius, radius);
        return;
      }

      const step = (Math.PI * 2) / entries.length;

      entries.forEach((entry, index) => {
        const start = angle + (index * step) - (Math.PI / 2);
        const end = start + step;

        ctx.beginPath();
        ctx.moveTo(radius, radius);
        ctx.arc(radius, radius, radius - 6, start, end);
        ctx.closePath();
        ctx.fillStyle = palette[index % palette.length];
        ctx.fill();

        ctx.save();
        ctx.translate(radius, radius);
        ctx.rotate(start + step / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 15px DM Sans, sans-serif';
        const label = entry.length > 16 ? `${entry.slice(0, 13)}...` : entry;
        ctx.fillText(label, radius - 18, 6);
        ctx.restore();
      });

      ctx.beginPath();
      ctx.arc(radius, radius, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    };

    const updateView = () => {
      const entries = getEntries();
      syncList(entries);
      drawWheel(entries);
      return entries;
    };

    const pickWinner = (entries, angle) => {
      const step = (Math.PI * 2) / entries.length;
      const normalized = ((-angle % (Math.PI * 2)) + (Math.PI * 2)) % (Math.PI * 2);
      const index = Math.floor(normalized / step) % entries.length;
      return entries[index];
    };

    entriesField.textarea.addEventListener('input', () => {
      if (!spinning) {
        winnerBox.textContent = 'Winner will appear here.';
        updateView();
      }
    });

    sampleBtn.addEventListener('click', () => {
      entriesField.textarea.value = 'John\nSarah\nMike\nGrace\nDavid\nAmara';
      winnerBox.textContent = 'Winner will appear here.';
      updateView();
    });

    shuffleBtn.addEventListener('click', () => {
      const entries = getEntries();
      for (let i = entries.length - 1; i > 0; i -= 1) {
        const j = randomInt(0, i);
        [entries[i], entries[j]] = [entries[j], entries[i]];
      }
      entriesField.textarea.value = entries.join('\n');
      winnerBox.textContent = 'Names shuffled.';
      updateView();
    });

    spinBtn.addEventListener('click', () => {
      const entries = getEntries();
      if (spinning) return;
      if (entries.length < 2) {
        result.textContent = 'Add at least 2 names or options before spinning.';
        return;
      }

      spinning = true;
      spinBtn.disabled = true;
      result.textContent = `Spinning between ${entries.length} entries...`;
      winnerBox.textContent = 'Spinning...';

      const startRotation = rotation;
      const extraTurns = (Math.PI * 2) * (4 + Math.random() * 3);
      const targetRotation = startRotation + extraTurns + (Math.random() * Math.PI * 2);
      const duration = 4200;
      const startTime = performance.now();

      const animate = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        rotation = startRotation + ((targetRotation - startRotation) * eased);
        drawWheel(entries, rotation);

        if (progress < 1) {
          requestAnimationFrame(animate);
          return;
        }

        spinning = false;
        spinBtn.disabled = false;
        const winner = pickWinner(entries, rotation);
        winnerBox.innerHTML = `Winner: <strong>${escapeHtml(winner)}</strong>`;
        result.textContent = `${winner} was selected randomly.`;
        incrementOperationCount();
      };

      requestAnimationFrame(animate);
    });

    updateView();
  }

  function mountTimezoneConverter(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';

    const dateField = createParamInput('Date and time', { type: 'datetime-local' });
    const convertBtn = document.createElement('button');
    convertBtn.className = 'workspace-btn';
    convertBtn.textContent = 'Convert Time';

    const outputField = createOutputField('Time zones');
    const result = createResultBox('Convert one date-time across several major time zones.');

    convertBtn.addEventListener('click', () => {
      const source = dateField.input.value ? new Date(dateField.input.value) : new Date();
      if (Number.isNaN(source.getTime())) {
        result.textContent = 'Enter a valid date and time.';
        return;
      }

      const zones = ['UTC', 'Africa/Lagos', 'Europe/London', 'America/New_York', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo'];
      outputField.output.value = zones
        .map(zone => `${zone}: ${new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'long', timeZone: zone }).format(source)}`)
        .join('\n');
      result.textContent = 'Time zone conversion complete.';
      incrementOperationCount();
    });

    toolbar.appendChild(dateField.field);
    toolbar.appendChild(convertBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    card.appendChild(outputField.field);
    mountNode.appendChild(card);
  }

  function mountPercentageCalculator(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';

    let mode = 'part-of-total';
    const modeSelect = createCustomSelectField({
      label: 'Calculation',
      value: mode,
      placeholder: 'Select calculation',
      options: [
        { value: 'part-of-total', label: 'What percent is X of Y?' },
        { value: 'find-part', label: 'X% of Y' },
        { value: 'increase', label: 'Increase by X%' },
        { value: 'decrease', label: 'Decrease by X%' }
      ],
      onChange(value) {
        mode = value;
      }
    });

    const firstField = createParamInput('Value A', { type: 'number', step: 'any' });
    const secondField = createParamInput('Value B', { type: 'number', step: 'any' });
    fields.appendChild(modeSelect.field);
    fields.appendChild(firstField.field);
    fields.appendChild(secondField.field);

    const calcBtn = document.createElement('button');
    calcBtn.className = 'workspace-btn';
    calcBtn.textContent = 'Calculate';

    const result = createResultBox('Choose a percentage calculation and enter your values.');

    calcBtn.addEventListener('click', () => {
      const a = Number(firstField.input.value);
      const b = Number(secondField.input.value);

      if (Number.isNaN(a) || Number.isNaN(b)) {
        result.textContent = 'Enter valid numbers first.';
        return;
      }

      if (mode === 'part-of-total') {
        if (b === 0) {
          result.textContent = 'Total cannot be zero.';
          return;
        }
        result.textContent = `${a} is ${((a / b) * 100).toFixed(2)}% of ${b}.`;
      } else if (mode === 'find-part') {
        result.textContent = `${a}% of ${b} is ${((a / 100) * b).toFixed(2)}.`;
      } else if (mode === 'increase') {
        result.textContent = `${a} increased by ${b}% is ${(a * (1 + b / 100)).toFixed(2)}.`;
      } else {
        result.textContent = `${a} decreased by ${b}% is ${(a * (1 - b / 100)).toFixed(2)}.`;
      }

      incrementOperationCount();
    });

    toolbar.appendChild(fields);
    toolbar.appendChild(calcBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountDiceRoller(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';

    const countField = createParamInput('Number of dice', { type: 'number', value: 1, min: 1, max: 100, step: 1 });
    const sidesSelect = createCustomSelectField({
      label: 'Sides',
      options: [
        { value: '4', label: 'D4' },
        { value: '6', label: 'D6' },
        { value: '8', label: 'D8' },
        { value: '10', label: 'D10' },
        { value: '12', label: 'D12' },
        { value: '20', label: 'D20' },
        { value: '100', label: 'D100' }
      ],
      value: '6',
      placeholder: 'Select dice'
    });

    fields.appendChild(countField.field);
    fields.appendChild(sidesSelect.field);

    const rollBtn = document.createElement('button');
    rollBtn.className = 'workspace-btn';
    rollBtn.textContent = 'Roll Dice';

    const result = createResultBox('Click Roll Dice to start.');

    rollBtn.addEventListener('click', () => {
      const count = Math.max(1, Math.min(100, Number(countField.input.value) || 1));
      const sides = Number(sidesSelect.getValue());
      const rolls = Array.from({ length: count }, () => randomInt(1, sides));
      const total = rolls.reduce((sum, value) => sum + value, 0);
      result.innerHTML = `${count}d${sides}: <strong>${rolls.join(', ')}</strong><br>Total: <strong>${total}</strong>`;
      incrementOperationCount();
    });

    toolbar.appendChild(fields);
    toolbar.appendChild(rollBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountCoinFlipper(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';

    const countField = createParamInput('Number of flips', { type: 'number', value: 1, min: 1, max: 1000, step: 1 });
    const flipBtn = document.createElement('button');
    flipBtn.className = 'workspace-btn';
    flipBtn.textContent = 'Flip Coin';

    const result = createResultBox('Click Flip Coin to start.');

    flipBtn.addEventListener('click', () => {
      const count = Math.max(1, Math.min(1000, Number(countField.input.value) || 1));
      let heads = 0;
      let tails = 0;
      const values = Array.from({ length: count }, () => {
        const flip = Math.random() < 0.5 ? 'Heads' : 'Tails';
        if (flip === 'Heads') heads += 1;
        else tails += 1;
        return flip;
      });
      const list = count > 20 ? `${values.slice(0, 20).join(', ')}...` : values.join(', ');
      result.innerHTML = `${list}<br>Heads: <strong>${heads}</strong> | Tails: <strong>${tails}</strong>`;
      incrementOperationCount();
    });

    toolbar.appendChild(countField.field);
    toolbar.appendChild(flipBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountBaseConverter(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    let mode = 'bin-to-dec';
    const modeSelect = createCustomSelectField({
      label: 'Direction',
      value: mode,
      placeholder: 'Select conversion',
      options: [
        { value: 'bin-to-dec', label: 'Binary to Decimal' },
        { value: 'dec-to-bin', label: 'Decimal to Binary' }
      ],
      onChange(value) {
        mode = value;
      }
    });
    const valueField = createParamInput('Value', { placeholder: '101010 or 42' });
    const convertBtn = document.createElement('button');
    convertBtn.className = 'workspace-btn';
    convertBtn.textContent = 'Convert';
    const result = createResultBox('Convert between binary and decimal values.');

    convertBtn.addEventListener('click', () => {
      const raw = valueField.input.value.trim();
      if (!raw) {
        result.textContent = 'Enter a value first.';
        return;
      }
      if (mode === 'bin-to-dec') {
        if (!/^[01]+$/.test(raw)) return void (result.textContent = 'Binary values can contain only 0 and 1.');
        result.textContent = `${raw} (base 2) = ${parseInt(raw, 2)} (base 10)`;
      } else {
        const value = Number(raw);
        if (!Number.isInteger(value) || value < 0) return void (result.textContent = 'Enter a non-negative whole number.');
        result.textContent = `${value} (base 10) = ${value.toString(2)} (base 2)`;
      }
      incrementOperationCount();
    });

    toolbar.appendChild(modeSelect.field);
    toolbar.appendChild(valueField.field);
    toolbar.appendChild(convertBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountAgeCalculator(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const birthField = createParamInput('Birth date', { type: 'date' });
    const calcBtn = document.createElement('button');
    calcBtn.className = 'workspace-btn';
    calcBtn.textContent = 'Calculate Age';
    const result = createResultBox('Pick a birth date to calculate the exact age.');

    calcBtn.addEventListener('click', () => {
      if (!birthField.input.value) return void (result.textContent = 'Choose a birth date first.');
      const birthDate = new Date(`${birthField.input.value}T00:00:00`);
      const today = new Date();
      let years = today.getFullYear() - birthDate.getFullYear();
      let months = today.getMonth() - birthDate.getMonth();
      let days = today.getDate() - birthDate.getDate();
      if (days < 0) {
        months -= 1;
        days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }
      result.textContent = `${years} year(s), ${months} month(s), and ${days} day(s).`;
      incrementOperationCount();
    });

    toolbar.appendChild(birthField.field);
    toolbar.appendChild(calcBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountBmiCalculator(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';
    const weightField = createParamInput('Weight (kg)', { type: 'number', step: 'any' });
    const heightField = createParamInput('Height (cm)', { type: 'number', step: 'any' });
    fields.appendChild(weightField.field);
    fields.appendChild(heightField.field);
    const calcBtn = document.createElement('button');
    calcBtn.className = 'workspace-btn';
    calcBtn.textContent = 'Calculate BMI';
    const result = createResultBox('Enter height and weight to calculate BMI.');

    calcBtn.addEventListener('click', () => {
      const weight = Number(weightField.input.value);
      const heightCm = Number(heightField.input.value);
      const heightM = heightCm / 100;
      if (Number.isNaN(weight) || Number.isNaN(heightCm) || weight <= 0 || heightCm <= 0) return void (result.textContent = 'Enter valid height and weight values.');
      const bmi = weight / (heightM * heightM);
      const label = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obesity';
      result.textContent = `BMI: ${bmi.toFixed(2)} (${label})`;
      incrementOperationCount();
    });

    toolbar.appendChild(fields);
    toolbar.appendChild(calcBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountColorConverter(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const colorField = createParamInput('Choose color', { type: 'color', value: '#22c55e' });
    const outputField = createOutputField('Color formats');
    const result = createResultBox('Pick a color to view HEX, RGB, and HSL values.');

    const update = () => {
      const hex = colorField.input.value;
      const rgb = hexToRgb(hex);
      const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;
      outputField.output.value = [
        `HEX: ${hex.toUpperCase()}`,
        rgb ? `RGB: rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : 'RGB: Invalid',
        hsl ? `HSL: hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` : 'HSL: Invalid'
      ].join('\n');
      result.textContent = 'Color values updated.';
    };

    colorField.input.addEventListener('input', update);
    update();
    toolbar.appendChild(colorField.field);
    card.appendChild(toolbar);
    card.appendChild(result);
    card.appendChild(outputField.field);
    mountNode.appendChild(card);
  }

  function mountColorPicker(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const colorField = createParamInput('Pick a color', { type: 'color', value: '#0f172a' });
    const copyBtn = document.createElement('button');
    copyBtn.className = 'workspace-btn secondary';
    copyBtn.textContent = 'Copy HEX';
    const swatch = document.createElement('div');
    swatch.className = 'preview-stage';
    swatch.style.minHeight = '140px';
    const outputField = createOutputField('Selected value');
    const update = () => {
      swatch.style.background = colorField.input.value;
      outputField.output.value = colorField.input.value.toUpperCase();
    };
    colorField.input.addEventListener('input', update);
    copyBtn.addEventListener('click', () => copyText(outputField.output.value, copyBtn));
    update();
    toolbar.appendChild(colorField.field);
    toolbar.appendChild(copyBtn);
    card.appendChild(toolbar);
    card.appendChild(swatch);
    card.appendChild(outputField.field);
    mountNode.appendChild(card);
  }

  function mountCountdownTimer(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';
    const minutesField = createParamInput('Minutes', { type: 'number', value: 1, min: 0, step: 1 });
    const secondsField = createParamInput('Seconds', { type: 'number', value: 0, min: 0, max: 59, step: 1 });
    fields.appendChild(minutesField.field);
    fields.appendChild(secondsField.field);
    const startBtn = document.createElement('button');
    startBtn.className = 'workspace-btn';
    startBtn.textContent = 'Start Timer';
    const resetBtn = document.createElement('button');
    resetBtn.className = 'workspace-btn secondary';
    resetBtn.textContent = 'Reset';
    const result = createResultBox('Set a duration and start the countdown.');
    let remaining = 0;
    let timerId = null;
    const paint = () => {
      result.textContent = remaining <= 0 ? 'Time is up.' : `Time left: ${formatDurationClock(remaining)}`;
    };
    startBtn.addEventListener('click', () => {
      const total = (Math.max(0, Number(minutesField.input.value) || 0) * 60) + Math.max(0, Number(secondsField.input.value) || 0);
      if (total <= 0) return void (result.textContent = 'Enter a duration greater than zero.');
      remaining = total;
      if (timerId) clearInterval(timerId);
      paint();
      incrementOperationCount();
      timerId = setInterval(() => {
        remaining -= 1;
        paint();
        if (remaining <= 0) {
          clearInterval(timerId);
          timerId = null;
        }
      }, 1000);
    });
    resetBtn.addEventListener('click', () => {
      if (timerId) clearInterval(timerId);
      timerId = null;
      remaining = 0;
      result.textContent = 'Set a duration and start the countdown.';
    });
    toolbar.appendChild(fields);
    toolbar.appendChild(startBtn);
    toolbar.appendChild(resetBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountStopwatch(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const startBtn = document.createElement('button');
    startBtn.className = 'workspace-btn';
    startBtn.textContent = 'Start';
    const stopBtn = document.createElement('button');
    stopBtn.className = 'workspace-btn secondary';
    stopBtn.textContent = 'Stop';
    const resetBtn = document.createElement('button');
    resetBtn.className = 'workspace-btn secondary';
    resetBtn.textContent = 'Reset';
    const result = createResultBox('00:00:00');
    let elapsed = 0;
    let startTime = 0;
    let timerId = null;
    const paint = () => {
      const total = elapsed + (timerId ? Date.now() - startTime : 0);
      result.textContent = formatStopwatch(total);
    };
    startBtn.addEventListener('click', () => {
      if (timerId) return;
      startTime = Date.now();
      timerId = setInterval(paint, 100);
      incrementOperationCount();
    });
    stopBtn.addEventListener('click', () => {
      if (!timerId) return;
      elapsed += Date.now() - startTime;
      clearInterval(timerId);
      timerId = null;
      paint();
    });
    resetBtn.addEventListener('click', () => {
      elapsed = 0;
      startTime = 0;
      if (timerId) clearInterval(timerId);
      timerId = null;
      result.textContent = '00:00:00';
    });
    toolbar.appendChild(startBtn);
    toolbar.appendChild(stopBtn);
    toolbar.appendChild(resetBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountTimeConverter(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';
    const valueField = createParamInput('Value', { type: 'number', step: 'any' });
    const options = [
      { value: 'seconds', label: 'Seconds' },
      { value: 'minutes', label: 'Minutes' },
      { value: 'hours', label: 'Hours' },
      { value: 'days', label: 'Days' }
    ];
    const fromSelect = createCustomSelectField({ label: 'From', options, value: 'minutes', placeholder: 'From unit' });
    const toSelect = createCustomSelectField({ label: 'To', options, value: 'hours', placeholder: 'To unit' });
    fields.appendChild(valueField.field);
    fields.appendChild(fromSelect.field);
    fields.appendChild(toSelect.field);
    const convertBtn = document.createElement('button');
    convertBtn.className = 'workspace-btn';
    convertBtn.textContent = 'Convert';
    const result = createResultBox('Convert between common time units.');
    convertBtn.addEventListener('click', () => {
      const value = Number(valueField.input.value);
      if (Number.isNaN(value)) return void (result.textContent = 'Enter a valid numeric value.');
      const secondsByUnit = { seconds: 1, minutes: 60, hours: 3600, days: 86400 };
      const output = (value * secondsByUnit[fromSelect.getValue()]) / secondsByUnit[toSelect.getValue()];
      result.textContent = `${value} ${fromSelect.getValue()} = ${output.toFixed(6)} ${toSelect.getValue()}`;
      incrementOperationCount();
    });
    toolbar.appendChild(fields);
    toolbar.appendChild(convertBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountUnixTimestampConverter(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const fields = document.createElement('div');
    fields.className = 'tool-parameters';
    const dateField = createParamInput('Date and time', { type: 'datetime-local' });
    const tsField = createParamInput('Unix timestamp', { type: 'number', step: 1, placeholder: 'Seconds since epoch' });
    fields.appendChild(dateField.field);
    fields.appendChild(tsField.field);
    const fromDateBtn = document.createElement('button');
    fromDateBtn.className = 'workspace-btn';
    fromDateBtn.textContent = 'From Date';
    const fromTsBtn = document.createElement('button');
    fromTsBtn.className = 'workspace-btn secondary';
    fromTsBtn.textContent = 'From Timestamp';
    const result = createResultBox('Convert date-time values to and from Unix timestamps.');

    fromDateBtn.addEventListener('click', () => {
      if (!dateField.input.value) return void (result.textContent = 'Choose a date-time value first.');
      tsField.input.value = String(Math.floor(new Date(dateField.input.value).getTime() / 1000));
      result.textContent = 'Unix timestamp generated from the selected date.';
      incrementOperationCount();
    });

    fromTsBtn.addEventListener('click', () => {
      const value = Number(tsField.input.value);
      if (!Number.isFinite(value)) return void (result.textContent = 'Enter a valid Unix timestamp.');
      const date = new Date(value * 1000);
      dateField.input.value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
      result.textContent = date.toString();
      incrementOperationCount();
    });

    toolbar.appendChild(fields);
    toolbar.appendChild(fromDateBtn);
    toolbar.appendChild(fromTsBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function mountUuidGenerator(mountNode, card) {
    const toolbar = document.createElement('div');
    toolbar.className = 'workspace-toolbar';
    const countField = createParamInput('How many UUIDs', { type: 'number', value: 1, min: 1, max: 50, step: 1 });
    const generateBtn = document.createElement('button');
    generateBtn.className = 'workspace-btn';
    generateBtn.textContent = 'Generate UUID';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'workspace-btn secondary';
    copyBtn.textContent = 'Copy UUIDs';
    const outputField = createOutputField('UUID output');
    const result = createResultBox('Generate UUID v4 values in the browser.');

    generateBtn.addEventListener('click', () => {
      const count = Math.max(1, Math.min(50, Number(countField.input.value) || 1));
      outputField.output.value = Array.from({ length: count }, () => crypto.randomUUID()).join('\n');
      result.textContent = `Generated ${count} UUID${count === 1 ? '' : 's'}.`;
      incrementOperationCount();
    });

    copyBtn.addEventListener('click', () => copyText(outputField.output.value, copyBtn));
    toolbar.appendChild(countField.field);
    toolbar.appendChild(generateBtn);
    toolbar.appendChild(copyBtn);
    card.appendChild(toolbar);
    card.appendChild(result);
    card.appendChild(outputField.field);
    mountNode.appendChild(card);
  }

  function mountWordCounterDocument(mountNode, card) {
    const inputField = createParamTextarea('Document text', {
      rows: 8,
      placeholder: 'Paste or type text here to count words, characters, and lines.'
    });
    const countBtn = document.createElement('button');
    countBtn.className = 'workspace-btn';
    countBtn.textContent = 'Count Text';
    const result = createResultBox('Word, character, and line counts will appear here.');

    countBtn.addEventListener('click', () => {
      const value = inputField.textarea.value;
      const words = value.trim() ? value.trim().split(/\s+/).length : 0;
      const chars = value.length;
      const charsNoSpaces = value.replace(/\s/g, '').length;
      const lines = value ? value.split(/\r?\n/).length : 0;
      result.innerHTML = `Words: <strong>${words}</strong> | Characters: <strong>${chars}</strong> | No spaces: <strong>${charsNoSpaces}</strong> | Lines: <strong>${lines}</strong>`;
      incrementOperationCount();
    });

    card.appendChild(inputField.field);
    card.appendChild(countBtn);
    card.appendChild(result);
    mountNode.appendChild(card);
  }

  function hexToRgb(hex) {
    const normalized = String(hex).replace('#', '');
    if (normalized.length !== 6) return null;
    return {
      r: parseInt(normalized.slice(0, 2), 16),
      g: parseInt(normalized.slice(2, 4), 16),
      b: parseInt(normalized.slice(4, 6), 16)
    };
  }

  function rgbToHsl(r, g, b) {
    const rr = r / 255;
    const gg = g / 255;
    const bb = b / 255;
    const max = Math.max(rr, gg, bb);
    const min = Math.min(rr, gg, bb);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    const d = max - min;

    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rr: h = ((gg - bb) / d + (gg < bb ? 6 : 0)); break;
        case gg: h = ((bb - rr) / d + 2); break;
        default: h = ((rr - gg) / d + 4); break;
      }
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  function formatDurationClock(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function formatStopwatch(totalMs) {
    const totalSeconds = Math.floor(totalMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function getUnitOptions(toolId) {
    const unitsByTool = {
      'length-converter': [
        { value: 'mm', label: 'Millimeters (mm)' },
        { value: 'cm', label: 'Centimeters (cm)' },
        { value: 'm', label: 'Meters (m)' },
        { value: 'km', label: 'Kilometers (km)' },
        { value: 'in', label: 'Inches (in)' },
        { value: 'ft', label: 'Feet (ft)' },
        { value: 'yd', label: 'Yards (yd)' },
        { value: 'mi', label: 'Miles (mi)' }
      ],
      'weight-converter': [
        { value: 'mg', label: 'Milligrams (mg)' },
        { value: 'g', label: 'Grams (g)' },
        { value: 'kg', label: 'Kilograms (kg)' },
        { value: 'oz', label: 'Ounces (oz)' },
        { value: 'lb', label: 'Pounds (lb)' }
      ],
      'temperature-converter': [
        { value: 'c', label: 'Celsius (C)' },
        { value: 'f', label: 'Fahrenheit (F)' },
        { value: 'k', label: 'Kelvin (K)' }
      ],
      'area-converter': [
        { value: 'mm2', label: 'Square millimeters (mm²)' },
        { value: 'cm2', label: 'Square centimeters (cm²)' },
        { value: 'm2', label: 'Square meters (m²)' },
        { value: 'km2', label: 'Square kilometers (km²)' },
        { value: 'ft2', label: 'Square feet (ft²)' },
        { value: 'yd2', label: 'Square yards (yd²)' },
        { value: 'acre', label: 'Acres' },
        { value: 'hectare', label: 'Hectares' }
      ],
      'speed-converter': [
        { value: 'ms', label: 'Meters per second (m/s)' },
        { value: 'kmh', label: 'Kilometers per hour (km/h)' },
        { value: 'mph', label: 'Miles per hour (mph)' },
        { value: 'knot', label: 'Knots' }
      ],
      'data-size-converter': [
        { value: 'b', label: 'Bytes (B)' },
        { value: 'kb', label: 'Kilobytes (KB)' },
        { value: 'mb', label: 'Megabytes (MB)' },
        { value: 'gb', label: 'Gigabytes (GB)' },
        { value: 'tb', label: 'Terabytes (TB)' }
      ],
      'energy-converter': [
        { value: 'j', label: 'Joules (J)' },
        { value: 'kj', label: 'Kilojoules (kJ)' },
        { value: 'cal', label: 'Calories (cal)' },
        { value: 'wh', label: 'Watt-hours (Wh)' },
        { value: 'kwh', label: 'Kilowatt-hours (kWh)' }
      ],
      'pressure-converter': [
        { value: 'pa', label: 'Pascals (Pa)' },
        { value: 'bar', label: 'Bar' },
        { value: 'psi', label: 'PSI' },
        { value: 'atm', label: 'Atmospheres (atm)' }
      ],
      'volume-converter': [
        { value: 'ml', label: 'Milliliters (mL)' },
        { value: 'l', label: 'Liters (L)' },
        { value: 'm3', label: 'Cubic meters (m³)' },
        { value: 'cup', label: 'Cups' },
        { value: 'gal', label: 'Gallons (gal)' },
        { value: 'ft3', label: 'Cubic feet (ft³)' }
      ]
    };

    return unitsByTool[toolId] || [];
  }

  function convertUnitValue(toolId, amount, from, to) {
    const converters = {
      'length-converter': createLinearConverter({ mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 }),
      'weight-converter': createLinearConverter({ mg: 0.000001, g: 0.001, kg: 1, oz: 0.028349523125, lb: 0.45359237 }),
      'area-converter': createLinearConverter({ mm2: 0.000001, cm2: 0.0001, m2: 1, km2: 1000000, ft2: 0.09290304, yd2: 0.83612736, acre: 4046.8564224, hectare: 10000 }),
      'speed-converter': createLinearConverter({ ms: 1, kmh: 0.2777777778, mph: 0.44704, knot: 0.514444 }),
      'data-size-converter': createLinearConverter({ b: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 }),
      'energy-converter': createLinearConverter({ j: 1, kj: 1000, cal: 4.184, wh: 3600, kwh: 3600000 }),
      'pressure-converter': createLinearConverter({ pa: 1, bar: 100000, psi: 6894.75729, atm: 101325 }),
      'volume-converter': createLinearConverter({ ml: 0.001, l: 1, m3: 1000, cup: 0.2365882365, gal: 3.785411784, ft3: 28.316846592 })
    };

    if (toolId === 'temperature-converter') {
      const result = convertTemperature(amount, from, to);
      if (result == null) return 'Supported units: Celsius, Fahrenheit, Kelvin';
      return `${amount} ${from.toUpperCase()} = ${result.toFixed(4)} ${to.toUpperCase()}`;
    }

    const fn = converters[toolId];
    if (!fn) return 'Converter is not available.';
    const result = fn(amount, from, to);
    if (result == null) return 'Unit not supported for this converter.';
    return `${amount} ${from} = ${result.toFixed(6)} ${to}`;
  }

  async function processText(tool, value) {
    switch (tool.id) {
      case 'case-converter':
      case 'case-translator': return renderCaseVariants(value);
      case 'html-entities':
        return `Encoded:\n${encodeHtmlEntities(value)}\n\nDecoded:\n${decodeHtmlEntities(value)}`;
      case 'lorem-generator':
      case 'lorem-ipsum':
        return generateLoremText(value);
      case 'text-diff':
        return createSimpleDiff(value);
      case 'xml-formatter':
        return formatXml(value);
      case 'ascii-to-text':
        return decodeAsciiSequence(value);
      case 'xor-rot13-hex':
        return transformXorRot13Hex(value);
      case 'css-minify':
        return minifyCss(value);
      case 'js-minify':
        return minifyJs(value);
      case 'slug-generator': return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      case 'text-reverser': return value.split('').reverse().join('');
      case 'remove-duplicates': return [...new Set(value.split(/\r?\n/))].join('\n');
      case 'sort-lines': return value.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n');
      case 'markdown-cleaner':
        return value
          .split(/\r?\n/)
          .map(line => line.trimEnd())
          .join('\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      case 'regex-sanitizer':
        return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      case 'markdown-preview':
        return renderSimpleMarkdown(value);
      case 'text-to-speech': {
        if (!value.trim()) return 'Enter text first.';
        if (!('speechSynthesis' in window)) return 'Speech Synthesis is not available in this browser.';
        const utterance = new SpeechSynthesisUtterance(value);
        utterance.lang = tool.config?.locale || 'en-US';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
        return 'Speaking started. Keep this tab active.';
      }
      case 'word-counter': {
        const words = value.trim() ? value.trim().split(/\s+/).length : 0;
        const chars = value.length;
        const lines = value ? value.split(/\r?\n/).length : 0;
        return JSON.stringify({ words, chars, lines }, null, 2);
      }
      case 'base64-tool': return btoa(unescape(encodeURIComponent(value)));
      case 'base64-encode': return btoa(unescape(encodeURIComponent(value)));
      case 'base64-decode':
        try { return decodeURIComponent(escape(atob(value))); }
        catch { return 'Invalid Base64 input'; }
      case 'url-encode': return encodeURIComponent(value);
      case 'url-decode':
        try { return decodeURIComponent(value); }
        catch { return 'Invalid URL encoded input'; }
      case 'json-formatter':
        try { return JSON.stringify(JSON.parse(value), null, 2); }
        catch { return 'Invalid JSON input'; }
      case 'json-minify':
        try { return JSON.stringify(JSON.parse(value)); }
        catch { return 'Invalid JSON input'; }
      case 'json-to-csv': {
        try {
          const parsed = JSON.parse(value);
          const rows = Array.isArray(parsed) ? parsed : [parsed];
          if (!rows.length) return '';

          const headers = Array.from(new Set(rows.flatMap(row => Object.keys(row || {}))));
          const csvRows = [headers.join(',')];
          rows.forEach(row => {
            csvRows.push(headers.map(header => {
              const cell = row?.[header] ?? '';
              const text = String(cell);
              return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
            }).join(','));
          });
          return csvRows.join('\n');
        } catch {
          return 'Invalid JSON input';
        }
      }
      case 'hash-generator': {
        const bytes = new TextEncoder().encode(value);
        const hash = await crypto.subtle.digest('SHA-256', bytes);
        return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
      }
      case 'jwt-decoder': {
        const parts = value.split('.');
        if (parts.length < 2) return 'Invalid JWT';
        try {
          const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
          return JSON.stringify(JSON.parse(payload), null, 2);
        } catch {
          return 'Invalid JWT payload';
        }
      }
      case 'regex-tester': {
        const [patternLine = '', ...textLines] = value.split(/\r?\n/);
        const patternMatch = patternLine.match(/^\/(.*)\/([gimsuy]*)$/);
        const text = textLines.join('\n');
        if (!patternMatch) return 'First line must be regex like /pattern/gi then test text below.';
        try {
          const regex = new RegExp(patternMatch[1], patternMatch[2]);
          const matches = [...text.matchAll(regex)].map(match => ({
            value: match[0],
            index: match.index
          }));
          return JSON.stringify({ total: matches.length, matches }, null, 2);
        } catch {
          return 'Invalid regex pattern.';
        }
      }
      case 'password-generator':
        return generatePassword(16);
      case 'random-number': {
        const [minRaw, maxRaw, countRaw] = value.split(/[\s,]+/).filter(Boolean);
        const min = Number(minRaw ?? 1);
        const max = Number(maxRaw ?? 100);
        const count = Math.min(100, Math.max(1, Number(countRaw ?? 1)));
        if (Number.isNaN(min) || Number.isNaN(max) || min > max) return 'Input format: min max [count], e.g. 1 100 5';
        return Array.from({ length: count }, () => String(randomInt(min, max))).join('\n');
      }
      case 'percentage-calculator': {
        const [partRaw, totalRaw] = value.split(/[\s,]+/).filter(Boolean);
        const part = Number(partRaw);
        const total = Number(totalRaw);
        if (Number.isNaN(part) || Number.isNaN(total) || total === 0) return 'Input format: part total, e.g. 35 140';
        const percent = (part / total) * 100;
        return `${part} is ${percent.toFixed(2)}% of ${total}`;
      }
      case 'timezone-converter': {
        const source = value.trim() ? new Date(value.trim()) : new Date();
        if (Number.isNaN(source.getTime())) return 'Use a valid date-time, e.g. 2026-04-09T14:30:00';
        const zones = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo'];
        const out = zones.map(zone => `${zone}: ${new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'long', timeZone: zone }).format(source)}`);
        return out.join('\n');
      }
      case 'gradient-generator': {
        const [c1 = '#0ea5e9', c2 = '#22c55e'] = value.split(/[\s,]+/).filter(Boolean);
        return `background: linear-gradient(135deg, ${c1}, ${c2});`;
      }
      case 'qr-generator': {
        const input = value.trim();
        if (!input) return 'Enter text or URL to generate QR.';
        const qr = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(input)}`;
        return `QR image URL:\n${qr}`;
      }
      case 'length-converter':
      case 'weight-converter':
      case 'temperature-converter':
      case 'area-converter':
      case 'speed-converter':
      case 'data-size-converter':
        return convertUnitInput(tool.id, value);
      default:
        if (tool.type === 'text') return value;
        return `No execution handler yet for ${tool.id}.`;
    }
  }

  async function getAudioContext() {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) throw new Error('Web Audio API is not available in this browser.');
    if (!sharedAudioContext) {
      sharedAudioContext = new Ctor();
    }
    if (sharedAudioContext.state === 'suspended') {
      await sharedAudioContext.resume();
    }
    return sharedAudioContext;
  }

  async function decodeAudioFile(file) {
    const context = await getAudioContext();
    const bytes = await file.arrayBuffer();
    return context.decodeAudioData(bytes.slice(0));
  }

  function detectAudioFormat(file, bytes, buffer) {
    const header = new Uint8Array(bytes.slice(0, 16));
    const ascii = toAscii(header.slice(0, 4));
    let format = 'Unknown';

    if (header.length >= 12 && ascii === 'RIFF' && toAscii(header.slice(8, 12)) === 'WAVE') format = 'WAV/RIFF';
    else if (ascii === 'fLaC') format = 'FLAC';
    else if (ascii === 'OggS') format = 'OGG/Vorbis/Opus';
    else if (header[0] === 0xff && (header[1] & 0xe0) === 0xe0) format = 'MP3';
    else if (ascii === 'ID3') format = 'MP3 (ID3 tagged)';
    else if (header[0] === 0x1f && header[1] === 0x8b) format = 'Compressed audio stream';
    else if (ascii === 'MThd') format = 'MIDI';
    else if (ascii === 'FORM') format = 'AIFF';
    else if (header.length >= 12 && toAscii(header.slice(4, 8)) === 'ftyp') format = 'M4A/AAC/MP4';
    else if (header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3) format = 'WebM/Matroska';
    else if (file.type) format = file.type;

    return {
      fileName: file.name,
      detectedFormat: format,
      mimeType: file.type || 'unknown',
      duration: buffer ? formatSeconds(buffer.duration) : 'Unknown',
      sampleRate: buffer ? `${buffer.sampleRate} Hz` : 'Unknown',
      channels: buffer ? buffer.numberOfChannels : 'Unknown',
      fileSize: formatBytes(file.size)
    };
  }

  function extractAudioMetadata(file, bytes, buffer) {
    const meta = {
      fileName: file.name,
      mimeType: file.type || 'unknown',
      size: formatBytes(file.size),
      lastModified: file.lastModified ? new Date(file.lastModified).toISOString() : 'Unknown',
      duration: buffer ? formatSeconds(buffer.duration) : 'Unknown',
      sampleRate: buffer ? buffer.sampleRate : 'Unknown',
      channels: buffer ? buffer.numberOfChannels : 'Unknown'
    };

    const id3v1 = readId3v1(bytes);
    if (id3v1) {
      meta.tags = id3v1;
    }

    const wav = readWavHeader(bytes);
    if (wav) {
      meta.wavHeader = wav;
    }

    return meta;
  }

  function readId3v1(bytes) {
    if (bytes.length < 128) return null;
    const tail = bytes.slice(bytes.length - 128);
    if (toAscii(tail.slice(0, 3)) !== 'TAG') return null;

    return {
      title: decodeTextBlock(tail.slice(3, 33)),
      artist: decodeTextBlock(tail.slice(33, 63)),
      album: decodeTextBlock(tail.slice(63, 93)),
      year: decodeTextBlock(tail.slice(93, 97)),
      comment: decodeTextBlock(tail.slice(97, 127))
    };
  }

  function readWavHeader(bytes) {
    if (bytes.length < 44 || toAscii(bytes.slice(0, 4)) !== 'RIFF' || toAscii(bytes.slice(8, 12)) !== 'WAVE') return null;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 12;
    let fmt = null;

    while (offset + 8 <= bytes.length) {
      const chunkId = toAscii(bytes.slice(offset, offset + 4));
      const chunkSize = view.getUint32(offset + 4, true);
      if (chunkId === 'fmt ') {
        fmt = {
          audioFormat: view.getUint16(offset + 8, true),
          channels: view.getUint16(offset + 10, true),
          sampleRate: view.getUint32(offset + 12, true),
          byteRate: view.getUint32(offset + 16, true),
          blockAlign: view.getUint16(offset + 20, true),
          bitsPerSample: view.getUint16(offset + 22, true)
        };
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    return fmt;
  }

  function analyzeAudioBuffer(buffer) {
    const mono = toMono(buffer);
    let peak = 0;
    let peakSample = 0;
    let sumSquares = 0;
    let clippingSamples = 0;

    for (let index = 0; index < mono.length; index += 1) {
      const sample = mono[index];
      const abs = Math.abs(sample);
      if (abs > peak) {
        peak = abs;
        peakSample = sample;
      }
      if (abs >= 0.9995) clippingSamples += 1;
      sumSquares += sample * sample;
    }

    const rms = mono.length ? Math.sqrt(sumSquares / mono.length) : 0;
    const peakDbfs = toDbfs(peak);
    const rmsDbfs = toDbfs(rms);

    return {
      peak,
      peakSample,
      peakDbfs,
      rms,
      rmsDbfs,
      headroomDb: peakDbfs <= -120 ? 0 : Math.abs(peakDbfs),
      clippingSamples,
      clippingRatio: mono.length ? clippingSamples / mono.length : 0
    };
  }

  function findSilenceSegments(buffer) {
    const mono = toMono(buffer);
    const sampleRate = buffer.sampleRate;
    const windowSize = Math.max(1, Math.floor(sampleRate * 0.25));
    const threshold = dbfsToAmplitude(-45);
    const segments = [];
    let currentStart = null;

    for (let offset = 0; offset < mono.length; offset += windowSize) {
      const end = Math.min(mono.length, offset + windowSize);
      let sumSquares = 0;
      for (let index = offset; index < end; index += 1) {
        sumSquares += mono[index] * mono[index];
      }
      const rms = Math.sqrt(sumSquares / Math.max(1, end - offset));
      if (rms <= threshold) {
        if (currentStart === null) currentStart = offset / sampleRate;
      } else if (currentStart !== null) {
        const segmentEnd = offset / sampleRate;
        if (segmentEnd - currentStart >= 0.25) {
          segments.push({ start: currentStart, end: segmentEnd });
        }
        currentStart = null;
      }
    }

    if (currentStart !== null) {
      const segmentEnd = buffer.duration;
      if (segmentEnd - currentStart >= 0.25) {
        segments.push({ start: currentStart, end: segmentEnd });
      }
    }

    return {
      segments,
      totalSilentSeconds: segments.reduce((sum, segment) => sum + (segment.end - segment.start), 0)
    };
  }

  function estimatePitch(buffer) {
    const mono = toMono(buffer);
    const sampleRate = buffer.sampleRate;
    const maxSamples = Math.min(mono.length, sampleRate * 2);
    const samples = mono.slice(0, maxSamples);

    let mean = 0;
    for (const sample of samples) mean += sample;
    mean /= Math.max(1, samples.length);

    const centered = new Float32Array(samples.length);
    for (let index = 0; index < samples.length; index += 1) {
      centered[index] = samples[index] - mean;
    }

    const minFrequency = 50;
    const maxFrequency = 1000;
    const minLag = Math.max(1, Math.floor(sampleRate / maxFrequency));
    const maxLag = Math.min(centered.length - 1, Math.floor(sampleRate / minFrequency));
    let bestLag = 0;
    let bestScore = -Infinity;

    for (let lag = minLag; lag <= maxLag; lag += 1) {
      let numerator = 0;
      let energyA = 0;
      let energyB = 0;
      for (let index = 0; index < centered.length - lag; index += 1) {
        const a = centered[index];
        const b = centered[index + lag];
        numerator += a * b;
        energyA += a * a;
        energyB += b * b;
      }

      const denominator = Math.sqrt(energyA * energyB) || 1;
      const score = numerator / denominator;
      if (score > bestScore) {
        bestScore = score;
        bestLag = lag;
      }
    }

    if (!bestLag || !Number.isFinite(bestScore) || bestScore < 0.1) {
      return { frequency: null, note: null, confidence: 0 };
    }

    const frequency = sampleRate / bestLag;
    return {
      frequency,
      note: frequencyToNote(frequency),
      confidence: Math.max(0, Math.min(1, bestScore))
    };
  }

  async function startLiveAudioVisualization({ canvas, player, mode, state }) {
    const context = await getAudioContext();

    if (!state.source) {
      state.source = context.createMediaElementSource(player);
      state.analyser = context.createAnalyser();
      state.analyser.fftSize = 2048;
      state.source.connect(state.analyser);
      state.analyser.connect(context.destination);
    }

    const analyser = state.analyser;
    const canvasContext = canvas.getContext('2d');
    if (!canvasContext) return;

    const drawFrame = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;
      canvasContext.clearRect(0, 0, width, height);

      const background = canvasContext.createLinearGradient(0, 0, width, height);
      background.addColorStop(0, 'rgba(111, 180, 255, 0.22)');
      background.addColorStop(1, 'rgba(124, 240, 212, 0.1)');
      canvasContext.fillStyle = background;
      canvasContext.fillRect(0, 0, width, height);

      const stroke = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#64e4c6';
      const secondary = getComputedStyle(document.documentElement).getPropertyValue('--accent-3') || '#6fb4ff';
      const timeData = new Uint8Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteTimeDomainData(timeData);
      analyser.getByteFrequencyData(freqData);

      if (mode === 'spectrum') {
        const barCount = Math.min(96, freqData.length);
        const barWidth = width / barCount;
        for (let index = 0; index < barCount; index += 1) {
          const value = freqData[index];
          const barHeight = (value / 255) * height;
          canvasContext.fillStyle = index % 2 === 0 ? stroke : secondary;
          canvasContext.fillRect(index * barWidth, height - barHeight, Math.max(1, barWidth - 2), barHeight);
        }
      } else {
        canvasContext.lineWidth = 3;
        canvasContext.strokeStyle = stroke;
        canvasContext.beginPath();
        for (let index = 0; index < timeData.length; index += 1) {
          const x = (index / (timeData.length - 1)) * width;
          const y = (timeData[index] / 255) * height;
          if (index === 0) {
            canvasContext.moveTo(x, y);
          } else {
            canvasContext.lineTo(x, y);
          }
        }
        canvasContext.stroke();

        canvasContext.lineWidth = 1;
        canvasContext.strokeStyle = secondary;
        canvasContext.beginPath();
        for (let index = 0; index < freqData.length; index += 1) {
          const x = (index / (freqData.length - 1)) * width;
          const y = height - (freqData[index] / 255) * (height * 0.65);
          if (index === 0) {
            canvasContext.moveTo(x, y);
          } else {
            canvasContext.lineTo(x, y);
          }
        }
        canvasContext.stroke();

        canvasContext.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        canvasContext.beginPath();
        canvasContext.moveTo(0, centerY);
        canvasContext.lineTo(width, centerY);
        canvasContext.stroke();
      }

      if (player.paused || player.ended) {
        state.rafId = null;
        return;
      }

      state.rafId = requestAnimationFrame(drawFrame);
    };

    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }

    drawFrame();
  }

  function drawWaveform(canvas, buffer) {
    const context = canvas.getContext('2d');
    if (!context) return;

    const width = canvas.width;
    const height = canvas.height;
    context.clearRect(0, 0, width, height);

    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, 'rgba(111, 180, 255, 0.18)');
    background.addColorStop(1, 'rgba(124, 240, 212, 0.1)');
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    context.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    context.beginPath();
    context.moveTo(0, height / 2);
    context.lineTo(width, height / 2);
    context.stroke();

    const mono = toMono(buffer);
    const step = Math.max(1, Math.floor(mono.length / width));
    const halfHeight = height / 2;
    context.lineWidth = 1.5;
    context.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#64e4c6';
    context.beginPath();

    for (let x = 0; x < width; x += 1) {
      let min = 1;
      let max = -1;
      const start = x * step;
      const end = Math.min(start + step, mono.length);
      for (let index = start; index < end; index += 1) {
        const sample = mono[index];
        if (sample < min) min = sample;
        if (sample > max) max = sample;
      }

      context.moveTo(x, halfHeight + min * halfHeight);
      context.lineTo(x, halfHeight + max * halfHeight);
    }

    context.stroke();
  }

  function toMono(buffer) {
    const length = buffer.length;
    const channelCount = Math.max(1, buffer.numberOfChannels);
    const mono = new Float32Array(length);
    const channels = [];

    for (let channel = 0; channel < channelCount; channel += 1) {
      channels.push(buffer.getChannelData(channel));
    }

    for (let index = 0; index < length; index += 1) {
      let total = 0;
      for (let channel = 0; channel < channelCount; channel += 1) {
        total += channels[channel][index] || 0;
      }
      mono[index] = total / channelCount;
    }

    return mono;
  }

  function roundNumber(value, digits) {
    if (!Number.isFinite(value)) return value;
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
  }

  function toDbfs(value) {
    if (!value || value <= 0) return -120;
    return 20 * Math.log10(value);
  }

  function dbfsToAmplitude(value) {
    return 10 ** (value / 20);
  }

  function formatSeconds(seconds) {
    if (!Number.isFinite(seconds)) return '0:00.000';
    const whole = Math.max(0, seconds);
    const minutes = Math.floor(whole / 60);
    const remaining = whole % 60;
    return `${minutes}:${remaining.toFixed(3).padStart(6, '0')}`;
  }

  function toAscii(bytes) {
    return Array.from(bytes, byte => String.fromCharCode(byte)).join('');
  }

  function decodeTextBlock(bytes) {
    return toAscii(bytes).replace(/\0+$/g, '').trim();
  }

  function frequencyToNote(frequency) {
    if (!Number.isFinite(frequency) || frequency <= 0) return null;
    const noteNumber = Math.round(12 * Math.log2(frequency / 440) + 69);
    const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const name = noteNames[((noteNumber % 12) + 12) % 12];
    const octave = Math.floor(noteNumber / 12) - 1;
    return `${name}${octave}`;
  }

  function sliceAudioBuffer(buffer, startSeconds, endSeconds) {
    const sampleRate = buffer.sampleRate;
    const start = Math.max(0, Math.floor(startSeconds * sampleRate));
    const end = Math.min(buffer.length, Math.floor(endSeconds * sampleRate));
    const length = Math.max(1, end - start);
    const context = sharedAudioContext || new (window.AudioContext || window.webkitAudioContext)();
    const out = context.createBuffer(buffer.numberOfChannels, length, sampleRate);

    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const src = buffer.getChannelData(channel).subarray(start, end);
      out.getChannelData(channel).set(src);
    }

    return out;
  }

  function concatAudioBuffers(buffers) {
    if (!buffers.length) throw new Error('No audio buffers provided.');
    const sampleRate = buffers[0].sampleRate;
    const channels = Math.max(...buffers.map(buffer => buffer.numberOfChannels));
    const totalLength = buffers.reduce((sum, buffer) => sum + buffer.length, 0);
    const context = sharedAudioContext || new (window.AudioContext || window.webkitAudioContext)();
    const out = context.createBuffer(channels, totalLength, sampleRate);

    let offset = 0;
    for (const buffer of buffers) {
      for (let channel = 0; channel < channels; channel += 1) {
        const src = channel < buffer.numberOfChannels
          ? buffer.getChannelData(channel)
          : buffer.getChannelData(0);
        out.getChannelData(channel).set(src, offset);
      }
      offset += buffer.length;
    }

    return out;
  }

  function applyGainToBuffer(buffer, gain, clampOutput = false) {
    const context = sharedAudioContext || new (window.AudioContext || window.webkitAudioContext)();
    const out = context.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);

    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const src = buffer.getChannelData(channel);
      const target = out.getChannelData(channel);
      for (let index = 0; index < src.length; index += 1) {
        const value = src[index] * gain;
        target[index] = clampOutput ? Math.max(-1, Math.min(1, value)) : value;
      }
    }

    return out;
  }

  function normalizeAudioBuffer(buffer, targetDbfs = -14) {
    const analysis = analyzeAudioBuffer(buffer);
    const current = analysis.rmsDbfs;
    const gainDb = targetDbfs - current;
    const gain = 10 ** (gainDb / 20);
    const out = applyGainToBuffer(buffer, gain, true);
    const outAnalysis = analyzeAudioBuffer(out);
    return {
      buffer: out,
      before: current,
      after: outAnalysis.rmsDbfs
    };
  }

  function cleanVoiceBuffer(buffer, strength = 0.6) {
    const context = sharedAudioContext || new (window.AudioContext || window.webkitAudioContext)();
    const out = context.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    const windowSize = Math.max(1, Math.floor(buffer.sampleRate * 0.008));
    const gateThreshold = dbfsToAmplitude(-54 + (strength * 18));

    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const src = buffer.getChannelData(channel);
      const target = out.getChannelData(channel);
      let previous = 0;

      for (let index = 0; index < src.length; index += 1) {
        const hp = src[index] - (previous * 0.985);
        previous = src[index];
        const start = Math.max(0, index - windowSize);
        let rmsAcc = 0;
        for (let w = start; w <= index; w += 1) {
          rmsAcc += src[w] * src[w];
        }
        const rms = Math.sqrt(rmsAcc / Math.max(1, index - start + 1));
        const gate = rms < gateThreshold ? 0.25 : 1;
        const value = hp * gate * (1 + strength * 0.25);
        target[index] = Math.max(-1, Math.min(1, value));
      }
    }

    return out;
  }

  function splitStereoStems(buffer) {
    const context = sharedAudioContext || new (window.AudioContext || window.webkitAudioContext)();
    const channels = Math.max(2, buffer.numberOfChannels);
    const vocal = context.createBuffer(channels, buffer.length, buffer.sampleRate);
    const instrumental = context.createBuffer(channels, buffer.length, buffer.sampleRate);

    const left = buffer.getChannelData(0);
    const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : buffer.getChannelData(0);

    for (let index = 0; index < buffer.length; index += 1) {
      const mid = (left[index] + right[index]) / 2;
      const side = (left[index] - right[index]) / 2;

      for (let channel = 0; channel < channels; channel += 1) {
        vocal.getChannelData(channel)[index] = mid;
        instrumental.getChannelData(channel)[index] = side;
      }
    }

    return { vocal, instrumental };
  }

  function audioBufferToWavBytes(buffer) {
    const channelCount = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const samples = buffer.length;
    const bitsPerSample = 16;
    const blockAlign = channelCount * (bitsPerSample / 8);
    const byteRate = sampleRate * blockAlign;
    const dataSize = samples * blockAlign;
    const bufferSize = 44 + dataSize;

    const out = new ArrayBuffer(bufferSize);
    const view = new DataView(out);

    writeAscii(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeAscii(view, 8, 'WAVE');
    writeAscii(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channelCount, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeAscii(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    const channels = [];
    for (let channel = 0; channel < channelCount; channel += 1) {
      channels.push(buffer.getChannelData(channel));
    }

    let offset = 44;
    for (let index = 0; index < samples; index += 1) {
      for (let channel = 0; channel < channelCount; channel += 1) {
        const sample = Math.max(-1, Math.min(1, channels[channel][index] || 0));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }

    return out;
  }

  function writeAscii(view, offset, value) {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  }

  function mountFallback(tool, mountNode) {
    const box = document.createElement('div');
    box.className = 'workspace-card';
    box.textContent = `${tool.name} is loaded from JSON. Execution handler can be added in tool-engine.js.`;
    mountNode.appendChild(box);
  }

  async function getPdfLib() {
    if (window.PDFLib?.PDFDocument) return window.PDFLib;
    throw new Error('PDF engine not loaded. Refresh the page and try again.');
  }

  function mountDownload(previewNode, bytes, fileName, mime) {
    previewNode.innerHTML = '';
    previewNode.appendChild(makeDownloadButton(bytes, fileName, mime));
  }

  function makeDownloadButton(bytes, fileName, mime) {
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.className = 'workspace-btn secondary';
    link.href = url;
    const ext = (fileName.split('.').pop() || mime.split('/').pop() || 'bin').toLowerCase();
    link.download = buildOneForAllFileName(ext, 'export');
    link.textContent = `Download ${link.download}`;
    return link;
  }

  function stripExt(name) {
    return name.replace(/\.[^.]+$/, '');
  }

  function createParametersSection(tool) {
    const params = document.createElement('div');
    params.className = 'tool-parameters';

    if (tool.id === 'image-resizer' || tool.id === 'image-resize') {
      const label = document.createElement('label');
      label.className = 'param-field';
      const labelText = document.createElement('span');
      labelText.textContent = 'Scale %';
      const input = document.createElement('input');
      input.type = 'number';
      input.value = 70;
      input.min = 10;
      input.max = 200;
      input.addEventListener('change', (e) => {
        window.__toolParams = window.__toolParams || {};
        window.__toolParams.resizeScale = Number(e.target.value);
      });
      label.appendChild(labelText);
      label.appendChild(input);
      params.appendChild(label);

      if (Array.isArray(tool.config?.outputs) && tool.config.outputs.length > 1) {
        const formatSelect = createCustomSelectField({
          label: 'Output format',
          options: tool.config.outputs.map(format => ({ value: format, label: format.toUpperCase() })),
          value: tool.config.outputs[0],
          placeholder: 'Select format',
          onChange: (nextValue) => {
            window.__toolParams = window.__toolParams || {};
            window.__toolParams.outputFormat = nextValue;
          }
        });

        params.appendChild(formatSelect.field);
        window.__toolParams = window.__toolParams || {};
        window.__toolParams.outputFormat = tool.config.outputs[0];
      }

      return params;
    }

    if (tool.id === 'image-rotate') {
      const angleSelect = createCustomSelectField({
        label: 'Angle',
        options: [90, 180, 270, 45, 135, 225, 315].map(angle => ({ value: String(angle), label: `${angle}°` })),
        value: '90',
        placeholder: 'Select angle',
        onChange: (nextValue) => {
          window.__toolParams = window.__toolParams || {};
          window.__toolParams.rotateAngle = Number(nextValue);
        }
      });
      params.appendChild(angleSelect.field);

      if (Array.isArray(tool.config?.outputs) && tool.config.outputs.length > 1) {
        const formatSelect = createCustomSelectField({
          label: 'Output format',
          options: tool.config.outputs.map(format => ({ value: format, label: format.toUpperCase() })),
          value: tool.config.outputs[0],
          placeholder: 'Select format',
          onChange: (nextValue) => {
            window.__toolParams = window.__toolParams || {};
            window.__toolParams.outputFormat = nextValue;
          }
        });

        params.appendChild(formatSelect.field);
        window.__toolParams = window.__toolParams || {};
        window.__toolParams.outputFormat = tool.config.outputs[0];
      }

      return params;
    }

    if (tool.id === 'image-crop') {
      const widthLabel = document.createElement('label');
      widthLabel.className = 'param-field';
      const widthText = document.createElement('span');
      widthText.textContent = 'Width';
      const widthInput = document.createElement('input');
      widthInput.type = 'number';
      widthInput.placeholder = 'auto';
      widthInput.min = 10;
      widthLabel.appendChild(widthText);
      widthLabel.appendChild(widthInput);
      params.appendChild(widthLabel);

      const heightLabel = document.createElement('label');
      heightLabel.className = 'param-field';
      const heightText = document.createElement('span');
      heightText.textContent = 'Height';
      const heightInput = document.createElement('input');
      heightInput.type = 'number';
      heightInput.placeholder = 'auto';
      heightInput.min = 10;
      heightLabel.appendChild(heightText);
      heightLabel.appendChild(heightInput);
      params.appendChild(heightLabel);

      [widthInput, heightInput].forEach(input => {
        input.addEventListener('change', () => {
          window.__toolParams = window.__toolParams || {};
          window.__toolParams.cropWidth = widthInput.value ? Number(widthInput.value) : undefined;
          window.__toolParams.cropHeight = heightInput.value ? Number(heightInput.value) : undefined;
        });
      });

      if (Array.isArray(tool.config?.outputs) && tool.config.outputs.length > 1) {
        const formatSelect = createCustomSelectField({
          label: 'Output format',
          options: tool.config.outputs.map(format => ({ value: format, label: format.toUpperCase() })),
          value: tool.config.outputs[0],
          placeholder: 'Select format',
          onChange: (nextValue) => {
            window.__toolParams = window.__toolParams || {};
            window.__toolParams.outputFormat = nextValue;
          }
        });

        params.appendChild(formatSelect.field);
        window.__toolParams = window.__toolParams || {};
        window.__toolParams.outputFormat = tool.config.outputs[0];
      }

      return params;
    }

    if (Array.isArray(tool.config?.outputs) && tool.config.outputs.length > 1) {
      const formatSelect = createCustomSelectField({
        label: 'Output format',
        options: tool.config.outputs.map(format => ({ value: format, label: format.toUpperCase() })),
        value: tool.config.outputs[0],
        placeholder: 'Select format',
        onChange: (nextValue) => {
          window.__toolParams = window.__toolParams || {};
          window.__toolParams.outputFormat = nextValue;
        }
      });

      params.appendChild(formatSelect.field);
      window.__toolParams = window.__toolParams || {};
      window.__toolParams.outputFormat = tool.config.outputs[0];
      return params;
    }

    if (tool.id === 'image-flip') {
      const flipSelect = createCustomSelectField({
        label: 'Flip direction',
        options: [
          { value: 'horizontal', label: 'Horizontal' },
          { value: 'vertical', label: 'Vertical' }
        ],
        value: 'horizontal',
        placeholder: 'Select direction',
        onChange: (nextValue) => {
          window.__toolParams = window.__toolParams || {};
          window.__toolParams.flipAxis = nextValue;
        }
      });

      params.appendChild(flipSelect.field);
      window.__toolParams = window.__toolParams || {};
      window.__toolParams.flipAxis = 'horizontal';
      return params;
    }

    return null;
  }

  function inferOutputMime(toolId, fallbackMime, selectedFormat) {
    if (selectedFormat) {
      return mapFormatToMime(selectedFormat) || fallbackMime || 'image/png';
    }

    const map = {
      'jpg-to-png': 'image/png',
      'png-to-jpg': 'image/jpeg',
      'webp-to-jpg': 'image/jpeg',
      'webp-to-png': 'image/png',
      'jpg-to-webp': 'image/webp',
      'png-to-webp': 'image/webp',
      'png-compressor': 'image/png'
    };
    return map[toolId] || fallbackMime || 'image/png';
  }

  function mapFormatToMime(format) {
    const normalized = String(format).toLowerCase();
    if (normalized === 'png') return 'image/png';
    if (normalized === 'jpg' || normalized === 'jpeg') return 'image/jpeg';
    if (normalized === 'webp') return 'image/webp';
    if (normalized === 'pdf') return 'application/pdf';
    return null;
  }

  function buildOutputName(fileName, mime) {
    const ext = mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1] || 'png';
    return buildOneForAllFileName(ext, 'image');
  }

  function incrementOperationCount() {
    if (window.ToolAtlasCounter?.increment) {
      window.ToolAtlasCounter.increment();
      return;
    }

    try {
      const current = Number(localStorage.getItem(OPERATION_COUNT_KEY) || '0');
      const next = Number.isFinite(current) ? current + 1 : 1;
      localStorage.setItem(OPERATION_COUNT_KEY, String(next));
      window.dispatchEvent(new CustomEvent('toolAtlasOperationCountChanged', { detail: { count: next } }));
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }

  function buildOneForAllFileName(ext, label = 'file') {
    if (window.ToolAtlasCounter?.buildOneForAllFileName) {
      return window.ToolAtlasCounter.buildOneForAllFileName(ext, label);
    }

    const safeExt = String(ext || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomStamp = Math.random().toString(36).slice(2, 8);
    const safeLabel = String(label || 'file').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
    return `oneforall-${safeLabel}-${dateStamp}-${randomStamp}.${safeExt}`;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
  }

  function encodeHtmlEntities(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function decodeHtmlEntities(value) {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = String(value);
    return textarea.value;
  }

  function generateLoremText(value) {
    const source = 'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua';
    const words = source.split(/\s+/);
    const requested = Math.max(1, Math.min(8, Number(String(value).trim()) || 3));
    const paragraphs = [];

    for (let p = 0; p < requested; p += 1) {
      const start = (p * 9) % words.length;
      const paragraphWords = [];
      for (let i = 0; i < 48; i += 1) {
        paragraphWords.push(words[(start + i) % words.length]);
      }
      const sentence = paragraphWords.join(' ').replace(/^./, char => char.toUpperCase());
      paragraphs.push(`${sentence}.`);
    }

    return paragraphs.join('\n\n');
  }

  function createSimpleDiff(value) {
    const [left = '', right = ''] = String(value).split(/\n---+\n/);
    const leftLines = left.split(/\r?\n/);
    const rightLines = right.split(/\r?\n/);
    const max = Math.max(leftLines.length, rightLines.length);
    const out = [];

    for (let i = 0; i < max; i += 1) {
      const a = leftLines[i] ?? '';
      const b = rightLines[i] ?? '';
      if (a === b) {
        if (a) out.push(`  ${a}`);
      } else {
        if (a) out.push(`- ${a}`);
        if (b) out.push(`+ ${b}`);
      }
    }

    return out.join('\n') || 'Use two text blocks separated by a line with ---';
  }

  function formatXml(value) {
    const input = String(value).trim();
    if (!input) return '';
    try {
      const parser = new DOMParser();
      const xml = parser.parseFromString(input, 'application/xml');
      if (xml.querySelector('parsererror')) return 'Invalid XML input';
      const raw = new XMLSerializer().serializeToString(xml);
      const withLines = raw.replace(/(>)(<)(\/*)/g, '$1\n$2$3');
      let indent = 0;
      return withLines.split('\n').map(line => {
        const trimmed = line.trim();
        if (/^<\//.test(trimmed)) indent = Math.max(0, indent - 1);
        const output = `${'  '.repeat(indent)}${trimmed}`;
        if (/^<[^!?/][^>]*[^/]>$/.test(trimmed)) indent += 1;
        return output;
      }).join('\n');
    } catch {
      return 'Invalid XML input';
    }
  }

  function decodeAsciiSequence(value) {
    const parts = String(value).trim().split(/[\s,]+/).filter(Boolean);
    if (!parts.length) return '';
    if (parts.every(part => /^\d+$/.test(part))) {
      return parts.map(code => String.fromCharCode(Number(code))).join('');
    }
    return Array.from(String(value)).map(char => char.charCodeAt(0)).join(' ');
  }

  function transformXorRot13Hex(value) {
    const input = String(value);
    const [modeRaw, ...rest] = input.split(':');
    const mode = modeRaw.trim().toLowerCase();
    const payload = rest.length ? rest.join(':') : input;

    if (mode === 'hex') {
      return Array.from(payload).map(char => char.charCodeAt(0).toString(16).padStart(2, '0')).join(' ');
    }

    if (mode === 'unhex') {
      return payload.split(/[\s,]+/).filter(Boolean).map(part => String.fromCharCode(parseInt(part, 16))).join('');
    }

    if (mode === 'xor') {
      const [keyRaw = '13', ...textParts] = payload.split('|');
      const key = Number(keyRaw.trim());
      const text = textParts.join('|');
      if (!Number.isInteger(key)) return 'Use xor:key|text';
      return Array.from(text).map(char => String.fromCharCode(char.charCodeAt(0) ^ key)).join('');
    }

    return payload.replace(/[a-z]/gi, char => {
      const base = char <= 'Z' ? 65 : 97;
      return String.fromCharCode(((char.charCodeAt(0) - base + 13) % 26) + base);
    });
  }

  function minifyCss(value) {
    return String(value)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,>])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim();
  }

  function minifyJs(value) {
    return String(value)
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}();,:+\-*/=<>&|!?\[\]])\s*/g, '$1')
      .trim();
  }

  function renderCaseVariants(value) {
    const input = String(value);
    const title = input.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
    const slug = input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return [
      `UPPERCASE:\n${input.toUpperCase()}`,
      `lowercase:\n${input.toLowerCase()}`,
      `Title Case:\n${title}`,
      `slug-case:\n${slug}`
    ].join('\n\n');
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function getInputPlaceholder(tool) {
    const map = {
      'regex-tester': 'Line1: /pattern/gi\nLine2+: test text',
      'random-number': 'min max [count]  ->  1 100 5',
      'percentage-calculator': 'part total  ->  35 140',
      'timezone-converter': 'Date-time (optional), e.g. 2026-04-09T14:30:00',
      'gradient-generator': 'Optional colors: #0ea5e9 #22c55e',
      'qr-generator': 'Text or URL for QR code',
      'length-converter': 'value from to  ->  10 m ft',
      'weight-converter': 'value from to  ->  5 kg lb',
      'temperature-converter': 'value from to  ->  100 c f',
      'area-converter': 'value from to  ->  2 acre m2',
      'speed-converter': 'value from to  ->  120 kmh mph',
      'data-size-converter': 'value from to  ->  2048 mb gb'
    };
    return map[tool.id] || 'Enter your input here...';
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generatePassword(length, charsOrGroups = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*') {
    const groups = Array.isArray(charsOrGroups) ? charsOrGroups.filter(Boolean) : [String(charsOrGroups || '')];
    const chars = groups.join('');
    if (!chars) return '';

    const output = [];

    if (Array.isArray(charsOrGroups)) {
      groups.forEach(group => {
        output.push(randomCharFrom(group));
      });
    }

    while (output.length < length) {
      output.push(randomCharFrom(chars));
    }

    secureShuffle(output);
    return output.slice(0, length).join('');
  }

  function randomCharFrom(chars) {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    return chars[bytes[0] % chars.length];
  }

  function secureShuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const bytes = new Uint32Array(1);
      crypto.getRandomValues(bytes);
      const swapIndex = bytes[0] % (index + 1);
      [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
    return items;
  }

  function renderSimpleMarkdown(value) {
    return value
      .replace(/^###\s+(.*)$/gm, '<h3>$1</h3>')
      .replace(/^##\s+(.*)$/gm, '<h2>$1</h2>')
      .replace(/^#\s+(.*)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/_(.*?)_/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }

  function convertUnitInput(toolId, value) {
    const parts = value.trim().split(/\s+/);
    if (parts.length < 3) return 'Input format: value from to';

    const amount = Number(parts[0]);
    const from = parts[1].toLowerCase();
    const to = parts[2].toLowerCase();
    if (Number.isNaN(amount)) return 'Invalid numeric value.';

    const converters = {
      'length-converter': createLinearConverter({ mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 }),
      'weight-converter': createLinearConverter({ mg: 0.000001, g: 0.001, kg: 1, oz: 0.028349523125, lb: 0.45359237 }),
      'area-converter': createLinearConverter({ mm2: 0.000001, cm2: 0.0001, m2: 1, km2: 1000000, ft2: 0.09290304, yd2: 0.83612736, acre: 4046.8564224, hectare: 10000 }),
      'speed-converter': createLinearConverter({ ms: 1, kmh: 0.2777777778, mph: 0.44704, knot: 0.514444 }),
      'data-size-converter': createLinearConverter({ b: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 })
    };

    if (toolId === 'temperature-converter') {
      const result = convertTemperature(amount, from, to);
      if (result == null) return 'Supported units: c, f, k';
      return `${amount} ${from} = ${result.toFixed(4)} ${to}`;
    }

    const fn = converters[toolId];
    if (!fn) return 'Converter is not available.';
    const result = fn(amount, from, to);
    if (result == null) return 'Unit not supported for this converter.';
    return `${amount} ${from} = ${result.toFixed(6)} ${to}`;
  }

  function createLinearConverter(map) {
    return (amount, from, to) => {
      if (!(from in map) || !(to in map)) return null;
      const base = amount * map[from];
      return base / map[to];
    };
  }

  function convertTemperature(value, from, to) {
    const f = from.toLowerCase();
    const t = to.toLowerCase();

    let celsius;
    if (f === 'c') celsius = value;
    else if (f === 'f') celsius = (value - 32) * (5 / 9);
    else if (f === 'k') celsius = value - 273.15;
    else return null;

    if (t === 'c') return celsius;
    if (t === 'f') return (celsius * 9 / 5) + 32;
    if (t === 'k') return celsius + 273.15;
    return null;
  }

  window.ToolAtlasEngine = { mount };
})();
