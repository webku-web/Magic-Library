/**
 * Teacher / Admin Question Editor (PIN-Protected)
 * Supports editing all 5 levels, stories, and 25 questions (MC, True/False, Fill-in-the-Blank),
 * saving to Firebase/localStorage, resetting to defaults, and JSON Export / Import.
 */

(function (global) {
  const ML = (global.MagicLibrary = global.MagicLibrary || {});

  class TeacherEditor {
    constructor({ getCurrentData, getCurrentPracticeQuestions, getCurrentStudyMaterials, onDataSaved, showToast }) {
      this.getCurrentData = getCurrentData;
      this.getCurrentPracticeQuestions = getCurrentPracticeQuestions;
      this.getCurrentStudyMaterials = getCurrentStudyMaterials;
      this.onDataSaved = onDataSaved;
      this.showToast = showToast;

      this.draftData = null;
      this.draftPracticeQuestions = [];
      this.draftStudyMaterials = [];
      this.activeTab = 0; // 0..4 for Levels 1-5, 'practice' for Quick Practice, 'study' for Study Scroll (Materi)

      // DOM elements
      this.pinModal = document.getElementById('modal-teacher-pin');
      this.pinInput = document.getElementById('input-teacher-pin');
      this.pinError = document.getElementById('pin-error');
      this.editorModal = document.getElementById('modal-teacher-editor');
      this.tabsContainer = document.getElementById('editor-level-tabs');
      this.bodyContainer = document.getElementById('editor-body');
      this.statusBar = document.getElementById('editor-status-bar');
      this.newPinInput = document.getElementById('input-editor-new-pin');
      this.storageNote = document.getElementById('editor-storage-note');

      this._bindEvents();
    }

    _bindEvents() {
      const openBtn = document.getElementById('btn-open-teacher-pin');
      if (openBtn) {
        openBtn.addEventListener('click', () => {
          global.playSound('click');
          this.openPinModal();
        });
      }

      document.getElementById('btn-cancel-pin').addEventListener('click', () => {
        global.playSound('click');
        this.closePinModal();
      });

      document.getElementById('btn-submit-pin').addEventListener('click', () => {
        this._verifyPin();
      });

      this.pinInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this._verifyPin();
      });

      document.getElementById('btn-close-editor').addEventListener('click', () => {
        global.playSound('click');
        this.closeEditor();
      });

      document.getElementById('btn-editor-save').addEventListener('click', () => {
        this._handleSaveToCloud();
      });

      document.getElementById('btn-editor-reset').addEventListener('click', () => {
        this._handleResetDefaults();
      });

      document.getElementById('btn-editor-export').addEventListener('click', () => {
        this._handleExportJson();
      });

      document.getElementById('input-editor-import').addEventListener('change', (e) => {
        this._handleImportJson(e);
      });

      document.getElementById('btn-save-pin').addEventListener('click', () => {
        this._handleUpdatePin();
      });
    }

    openPinModal() {
      this.pinInput.value = '';
      this.pinError.classList.add('hidden');
      this.pinModal.classList.remove('view-hidden');
      setTimeout(() => this.pinInput.focus(), 50);
    }

    closePinModal() {
      this.pinModal.classList.add('view-hidden');
    }

    async _verifyPin() {
      const entered = this.pinInput.value.trim();
      const expected = await ML.dbLayer.getTeacherPin();
      if (entered === expected) {
        global.playSound('correct');
        this.closePinModal();
        this.openEditor(expected);
      } else {
        global.playSound('wrong');
        this.pinError.classList.remove('hidden');
        this.pinInput.select();
      }
    }

    openEditor(currentPin) {
      this.draftData = JSON.parse(JSON.stringify(this.getCurrentData()));
      const currentPractice = this.getCurrentPracticeQuestions
        ? this.getCurrentPracticeQuestions()
        : ML.cloneDefaultPracticeQuestions();
      this.draftPracticeQuestions = JSON.parse(JSON.stringify(currentPractice));
      const currentStudy = this.getCurrentStudyMaterials
        ? this.getCurrentStudyMaterials()
        : ML.cloneDefaultStudyMaterials();
      this.draftStudyMaterials = JSON.parse(JSON.stringify(currentStudy));
      this.activeTab = 0;
      this.newPinInput.value = currentPin;
      this._hideStatus();

      const mode = ML.dbLayer.getStorageMode();
      const saveBtn = document.getElementById('btn-editor-save');
      if (mode === 'firebase') {
        saveBtn.textContent = 'SAVE TO CLOUD (FIREBASE)';
        this.storageNote.textContent =
          'Sync target: Firebase RTDB (questions/, practiceQuestions/, studyMaterials/)';
      } else {
        saveBtn.textContent = 'SAVE CHANGES (LOCAL)';
        this.storageNote.textContent = 'Sync target: Local Mode (Offline Ready — saved in localStorage)';
      }

      this._renderTabs();
      this._renderActiveTabForm();
      this.editorModal.classList.remove('view-hidden');
    }

    closeEditor() {
      this.editorModal.classList.add('view-hidden');
    }

    _showStatus(message, isError = false) {
      this.statusBar.textContent = message;
      this.statusBar.className = isError
        ? 'px-4 py-2 text-xs font-bold bg-red-950 text-red-200 border-b border-red-400/50'
        : 'px-4 py-2 text-xs font-bold bg-emerald-950 text-emerald-200 border-b border-emerald-400/50';
    }

    _hideStatus() {
      this.statusBar.className = 'hidden px-4 py-2 text-xs font-bold';
    }

    _renderTabs() {
      this.tabsContainer.innerHTML = '';
      this.draftData.levels.forEach((lvl, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isActive = this.activeTab === idx;
        btn.className = isActive
          ? 'pixel-btn pixel-btn-gold px-3 py-2 text-[9px]'
          : 'pixel-btn pixel-btn-navy px-3 py-2 text-[9px]';
        btn.textContent = `LVL ${idx + 1}`;
        btn.title = lvl.title;
        btn.addEventListener('click', () => {
          global.playSound('click');
          this._syncCurrentFormToDraft();
          this.activeTab = idx;
          this._renderTabs();
          this._renderActiveTabForm();
        });
        this.tabsContainer.appendChild(btn);
      });

      // Dedicated Quick Practice (Susun Kalimat) Tab
      const practiceBtn = document.createElement('button');
      practiceBtn.type = 'button';
      const isPracticeActive = this.activeTab === 'practice';
      practiceBtn.className = isPracticeActive
        ? 'pixel-btn pixel-btn-gold px-3 py-2 text-[9px]'
        : 'pixel-btn pixel-btn-cyan px-3 py-2 text-[9px]';
      practiceBtn.textContent = `QUICK PRACTICE (${this.draftPracticeQuestions.length})`;
      practiceBtn.title = 'Quick Practice (Susun Kalimat)';
      practiceBtn.addEventListener('click', () => {
        global.playSound('click');
        this._syncCurrentFormToDraft();
        this.activeTab = 'practice';
        this._renderTabs();
        this._renderActiveTabForm();
      });
      this.tabsContainer.appendChild(practiceBtn);

      // Dedicated Study Scroll (Materi) Tab
      const studyBtn = document.createElement('button');
      studyBtn.type = 'button';
      const isStudyActive = this.activeTab === 'study';
      studyBtn.className = isStudyActive
        ? 'pixel-btn pixel-btn-gold px-3 py-2 text-[9px]'
        : 'pixel-btn pixel-btn-cyan px-3 py-2 text-[9px]';
      studyBtn.textContent = `STUDY SCROLL (${this.draftStudyMaterials.length})`;
      studyBtn.title = 'Study Scroll (Materi)';
      studyBtn.addEventListener('click', () => {
        global.playSound('click');
        this._syncCurrentFormToDraft();
        this.activeTab = 'study';
        this._renderTabs();
        this._renderActiveTabForm();
      });
      this.tabsContainer.appendChild(studyBtn);
    }

    _renderActiveTabForm() {
      if (this.activeTab === 'practice') {
        this._renderPracticeEditorForm();
      } else if (this.activeTab === 'study') {
        this._renderStudyMaterialsEditorForm();
      } else {
        this._renderActiveLevelForm();
      }
    }

    _renderStudyMaterialsEditorForm() {
      const container = this.bodyContainer;
      container.innerHTML = '';

      const headerCard = document.createElement('div');
      headerCard.className =
        'bg-slate-900/90 border-2 border-amber-400/70 p-4 flex flex-wrap items-center justify-between gap-3';
      headerCard.innerHTML = `
        <div>
          <div class="font-pixel text-[10px] text-amber-300 mb-1">
            STUDY SCROLL (MATERI) — ${this.draftStudyMaterials.length} TOPICS
          </div>
          <p class="text-xs text-sky-200/90">
            Synced to Firebase under <code class="text-amber-300">studyMaterials/</code>. Add, edit, or delete grammar &amp; reading topics freely.
          </p>
        </div>
        <button id="btn-add-study-topic" type="button" class="pixel-btn pixel-btn-gold px-3.5 py-2 text-[9px]">
          + TAMBAH MATERI BARU
        </button>
      `;
      container.appendChild(headerCard);

      headerCard.querySelector('#btn-add-study-topic').addEventListener('click', () => {
        global.playSound('click');
        this._syncCurrentFormToDraft();
        const nextNum = this.draftStudyMaterials.length + 1;
        this.draftStudyMaterials.push({
          id: Date.now(),
          shortTitle: `${nextNum}. New Topic`,
          title: `${nextNum}. New Topic`,
          explanation: '',
          patterns: [],
          examples: []
        });
        this._renderTabs();
        this._renderStudyMaterialsEditorForm();
        container.scrollTop = container.scrollHeight;
      });

      this.draftStudyMaterials.forEach((topic, idx) => {
        const card = document.createElement('div');
        card.className = 'bg-slate-900/80 border-2 border-blue-700/80 p-4 space-y-3';
        card.dataset.studyIndex = String(idx);

        const patternsText = Array.isArray(topic.patterns) ? topic.patterns.join(' | ') : '';
        const examplesText = Array.isArray(topic.examples) ? topic.examples.join('\n') : '';

        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-pixel text-[10px] text-sky-300">MATERI #${idx + 1}</span>
            <button type="button" class="btn-delete-study-topic pixel-btn pixel-btn-danger px-2.5 py-1 text-[8px]">
              HAPUS MATERI
            </button>
          </div>

          <div>
            <label class="block text-xs font-semibold text-amber-300 mb-1">Topic Title (Judul Materi)</label>
            <input
              type="text"
              class="ed-st-title pixel-input w-full px-3 py-2 text-sm"
              placeholder="e.g. 7. Describing People"
              value="${this._escapeAttr(topic.title || '')}"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">Explanation / Penjelasan</label>
            <textarea
              rows="2"
              class="ed-st-explanation pixel-input w-full px-3 py-2 text-sm leading-relaxed"
              placeholder="Explain when and how to use this topic..."
            >${this._escapeHtml(topic.explanation || '')}</textarea>
          </div>

          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">
              Sentence Patterns / Pola Kalimat <span class="text-sky-400 font-normal">(separate multiple patterns with <code class="text-amber-300">|</code> or comma)</span>
            </label>
            <input
              type="text"
              class="ed-st-patterns pixel-input w-full px-3 py-2 text-sm"
              placeholder="e.g. He is tall. | She has long hair."
              value="${this._escapeAttr(patternsText)}"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">
              Examples / Contoh Kalimat <span class="text-sky-400 font-normal">(one example per line)</span>
            </label>
            <textarea
              rows="3"
              class="ed-st-examples pixel-input w-full px-3 py-2 text-sm leading-relaxed"
              placeholder="Enter one example sentence per line..."
            >${this._escapeHtml(examplesText)}</textarea>
          </div>
        `;

        card.querySelector('.btn-delete-study-topic').addEventListener('click', () => {
          if (this.draftStudyMaterials.length <= 1) {
            global.playSound('wrong');
            this._showStatus('At least 1 Study Scroll topic must remain.', true);
            return;
          }
          const confirmed = global.confirm(
            `Hapus materi "${topic.title || `Materi #${idx + 1}`}"?`
          );
          if (!confirmed) return;

          global.playSound('click');
          this._syncCurrentFormToDraft();
          this.draftStudyMaterials.splice(idx, 1);
          this._renderTabs();
          this._renderStudyMaterialsEditorForm();
        });

        container.appendChild(card);
      });
    }

    _renderPracticeEditorForm() {
      const container = this.bodyContainer;
      container.innerHTML = '';

      const headerCard = document.createElement('div');
      headerCard.className = 'bg-slate-900/90 border-2 border-amber-400/70 p-4 flex flex-wrap items-center justify-between gap-3';
      headerCard.innerHTML = `
        <div>
          <div class="font-pixel text-[10px] text-amber-300 mb-1">
            QUICK PRACTICE (SUSUN KALIMAT) — ${this.draftPracticeQuestions.length} SENTENCES
          </div>
          <p class="text-xs text-sky-200/90">
            Synced to Firebase under <code class="text-amber-300">practiceQuestions/</code>. Edit, add, or delete scrambled-sentence exercises below.
          </p>
        </div>
        <button id="btn-add-practice-q" type="button" class="pixel-btn pixel-btn-gold px-3.5 py-2 text-[9px]">
          + TAMBAH SOAL
        </button>
      `;
      container.appendChild(headerCard);

      headerCard.querySelector('#btn-add-practice-q').addEventListener('click', () => {
        global.playSound('click');
        this._syncCurrentFormToDraft();
        this.draftPracticeQuestions.push({
          id: 'sp_' + Date.now().toString(36),
          type: 'scramble',
          prompt: 'Susun kata menjadi kalimat yang benar.',
          answer: '',
          translationHint: '',
          hint: 'Perhatikan pola kalimat di Study Scroll lalu susun kata dengan teliti!'
        });
        this._renderTabs();
        this._renderPracticeEditorForm();
        container.scrollTop = container.scrollHeight;
      });

      if (this.draftPracticeQuestions.length === 0) {
        const emptyCard = document.createElement('div');
        emptyCard.className = 'p-6 text-center bg-slate-900/70 border-2 border-dashed border-sky-400/50 text-sky-200 text-sm';
        emptyCard.textContent = 'No sentences yet. Click "+ TAMBAH SOAL" above to add a scrambled-sentence exercise!';
        container.appendChild(emptyCard);
        return;
      }

      this.draftPracticeQuestions.forEach((pq, idx) => {
        const card = document.createElement('div');
        card.className = 'bg-slate-900/80 border-2 border-blue-700/80 p-4 space-y-3';
        card.dataset.practiceIndex = String(idx);

        card.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="font-pixel text-[10px] text-sky-300">SENTENCE #${idx + 1}</span>
            <button type="button" class="btn-delete-practice-q pixel-btn pixel-btn-danger px-2.5 py-1 text-[8px]">
              DELETE
            </button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-amber-300 mb-1">Target English Sentence</label>
              <input
                type="text"
                class="ed-pq-answer pixel-input w-full px-3 py-2 text-sm"
                placeholder="e.g. There is a lamp on the desk"
                value="${this._escapeAttr(pq.answer || '')}"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-sky-200 mb-1">Indonesian Meaning Hint (Artinya)</label>
              <input
                type="text"
                class="ed-pq-translation pixel-input w-full px-3 py-2 text-sm"
                placeholder="e.g. Ada lampu di atas meja."
                value="${this._escapeAttr(pq.translationHint || '')}"
              />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">Barnaby's Hint (optional)</label>
            <input
              type="text"
              class="ed-pq-hint pixel-input w-full px-3 py-1.5 text-xs"
              placeholder="Helpful tip if student answers wrong..."
              value="${this._escapeAttr(pq.hint || '')}"
            />
          </div>
        `;

        card.querySelector('.btn-delete-practice-q').addEventListener('click', () => {
          global.playSound('click');
          this._syncCurrentFormToDraft();
          this.draftPracticeQuestions.splice(idx, 1);
          this._renderTabs();
          this._renderPracticeEditorForm();
        });

        container.appendChild(card);
      });
    }

    _renderActiveLevelForm() {
      const level = this.draftData.levels[this.activeTab];
      const container = this.bodyContainer;
      container.innerHTML = '';

      const metaCard = document.createElement('div');
      metaCard.className = 'bg-slate-900/90 border-2 border-sky-400/50 p-4 space-y-3';
      metaCard.innerHTML = `
        <div class="font-pixel text-[10px] text-amber-300">
          LEVEL ${level.id} DETAILS &amp; READING PASSAGE
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">Level Title</label>
            <input id="ed-lvl-title" type="text" class="pixel-input w-full px-3 py-2 text-sm" value="${this._escapeAttr(level.title)}" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">Reading Skill Tag</label>
            <input id="ed-lvl-skill" type="text" class="pixel-input w-full px-3 py-2 text-sm" value="${this._escapeAttr(level.skillTag || '')}" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-sky-200 mb-1">Story Passage</label>
          <textarea id="ed-lvl-story" rows="4" class="pixel-input w-full px-3 py-2 text-sm leading-relaxed">${this._escapeHtml(level.story)}</textarea>
        </div>
      `;
      container.appendChild(metaCard);

      level.questions.forEach((q, qIdx) => {
        const globalNum = this.activeTab * 5 + qIdx + 1;
        const qCard = document.createElement('div');
        qCard.className = 'bg-slate-900/80 border-2 border-blue-700/80 p-4 space-y-3';
        qCard.dataset.qIndex = String(qIdx);

        qCard.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-pixel text-[10px] text-sky-300">QUESTION ${globalNum} (Level ${level.id} &bull; #${qIdx + 1})</span>
            <div class="flex items-center gap-2">
              <label class="text-xs text-sky-200 font-semibold">Type:</label>
              <select class="ed-q-type pixel-input px-2.5 py-1 text-xs font-semibold" data-q-idx="${qIdx}">
                <option value="multiple_choice" ${q.type === 'multiple_choice' ? 'selected' : ''}>Multiple Choice (A-D)</option>
                <option value="true_false" ${q.type === 'true_false' ? 'selected' : ''}>True / False</option>
                <option value="fill_blank" ${q.type === 'fill_blank' ? 'selected' : ''}>Fill in the Blank</option>
                <option value="scramble" ${q.type === 'scramble' ? 'selected' : ''}>Sentence Builder (Susun Kalimat)</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">Question Prompt</label>
            <input type="text" class="ed-q-prompt pixel-input w-full px-3 py-2 text-sm" value="${this._escapeAttr(q.prompt)}" />
          </div>

          <div class="ed-q-answer-fields"></div>

          <div>
            <label class="block text-xs font-semibold text-sky-200 mb-1">Barnaby's Hint (shown on wrong answer)</label>
            <input type="text" class="ed-q-hint pixel-input w-full px-3 py-1.5 text-xs" value="${this._escapeAttr(q.hint || '')}" />
          </div>
        `;

        const answerFieldsContainer = qCard.querySelector('.ed-q-answer-fields');
        this._renderQuestionTypeFields(answerFieldsContainer, q, qIdx);

        qCard.querySelector('.ed-q-type').addEventListener('change', (e) => {
          const newType = e.target.value;
          this._syncCurrentFormToDraft();
          const targetQ = this.draftData.levels[this.activeTab].questions[qIdx];
          targetQ.type = newType;
          if (newType === 'multiple_choice') {
            targetQ.options =
              targetQ.options && targetQ.options.length === 4
                ? targetQ.options
                : ['Option A', 'Option B', 'Option C', 'Option D'];
            targetQ.answer = typeof targetQ.answer === 'number' ? targetQ.answer : 0;
          } else if (newType === 'true_false') {
            targetQ.answer = targetQ.answer === true;
          } else if (newType === 'scramble') {
            targetQ.answer = typeof targetQ.answer === 'string' ? targetQ.answer : '';
            targetQ.translationHint = targetQ.translationHint || '';
            if (!targetQ.prompt) {
              targetQ.prompt = 'Susun kata menjadi kalimat yang benar.';
            }
          } else {
            targetQ.answer = typeof targetQ.answer === 'string' ? targetQ.answer : '';
            targetQ.acceptedAnswers = Array.isArray(targetQ.acceptedAnswers)
              ? targetQ.acceptedAnswers
              : targetQ.answer
                ? [targetQ.answer]
                : [];
          }
          this._renderQuestionTypeFields(answerFieldsContainer, targetQ, qIdx);
        });

        container.appendChild(qCard);
      });
    }

    _renderQuestionTypeFields(wrapper, q, qIdx) {
      if (q.type === 'multiple_choice') {
        const opts = q.options && q.options.length === 4 ? q.options : ['', '', '', ''];
        const letters = ['A', 'B', 'C', 'D'];
        wrapper.innerHTML = `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${letters
              .map(
                (letter, i) => `
              <div class="flex items-center gap-2">
                <input
                  type="radio"
                  name="ed-mc-ans-${qIdx}"
                  value="${i}"
                  class="ed-mc-radio accent-amber-400 w-4 h-4 shrink-0"
                  ${Number(q.answer) === i ? 'checked' : ''}
                  title="Mark Option ${letter} as correct"
                />
                <span class="font-pixel text-[10px] text-amber-300 w-4">${letter}</span>
                <input
                  type="text"
                  data-opt-idx="${i}"
                  class="ed-mc-opt pixel-input flex-1 px-2.5 py-1.5 text-xs"
                  value="${this._escapeAttr(opts[i] || '')}"
                />
              </div>
            `
              )
              .join('')}
          </div>
          <p class="text-[11px] text-sky-300/80 mt-1.5">Select the radio button next to the correct option.</p>
        `;
      } else if (q.type === 'true_false') {
        wrapper.innerHTML = `
          <div class="flex items-center gap-4">
            <span class="text-xs font-semibold text-sky-200">Correct Answer:</span>
            <label class="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300 cursor-pointer">
              <input type="radio" name="ed-tf-ans-${qIdx}" value="true" class="ed-tf-radio accent-emerald-400" ${q.answer === true ? 'checked' : ''} />
              True
            </label>
            <label class="inline-flex items-center gap-1.5 text-sm font-bold text-red-300 cursor-pointer">
              <input type="radio" name="ed-tf-ans-${qIdx}" value="false" class="ed-tf-radio accent-red-400" ${q.answer !== true ? 'checked' : ''} />
              False
            </label>
          </div>
        `;
      } else if (q.type === 'scramble') {
        wrapper.innerHTML = `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-amber-300 mb-1">Target English Sentence (words auto-split by spaces)</label>
              <input
                type="text"
                class="ed-scramble-answer pixel-input w-full px-3 py-1.5 text-sm"
                placeholder="e.g. There is a lamp on the desk"
                value="${this._escapeAttr(String(q.answer || ''))}"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-sky-200 mb-1">Indonesian Meaning Hint (Artinya)</label>
              <input
                type="text"
                class="ed-scramble-translation pixel-input w-full px-3 py-1.5 text-sm"
                placeholder="e.g. Ada lampu di atas meja."
                value="${this._escapeAttr(String(q.translationHint || ''))}"
              />
            </div>
          </div>
        `;
      } else {
        const alts = Array.isArray(q.acceptedAnswers)
          ? q.acceptedAnswers.filter((a) => a.toLowerCase() !== String(q.answer || '').toLowerCase())
          : [];
        wrapper.innerHTML = `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-amber-300 mb-1">Correct Answer (case-insensitive)</label>
              <input type="text" class="ed-fill-answer pixel-input w-full px-3 py-1.5 text-sm" value="${this._escapeAttr(String(q.answer || ''))}" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-sky-200 mb-1">Alternative Accepted Answers (comma-separated, optional)</label>
              <input type="text" class="ed-fill-alts pixel-input w-full px-3 py-1.5 text-sm" placeholder="e.g. keyring, key-ring" value="${this._escapeAttr(alts.join(', '))}" />
            </div>
          </div>
        `;
      }
    }

    _syncCurrentFormToDraft() {
      if (this.activeTab === 'practice') {
        const pCards = this.bodyContainer.querySelectorAll('[data-practice-index]');
        if (pCards.length > 0) {
          this.draftPracticeQuestions = Array.from(pCards).map((card, idx) => {
            const existing = this.draftPracticeQuestions[idx] || {};
            return {
              id: existing.id || `sp_${idx + 1}`,
              type: 'scramble',
              prompt: 'Susun kata menjadi kalimat yang benar.',
              answer: card.querySelector('.ed-pq-answer').value.trim(),
              translationHint: card.querySelector('.ed-pq-translation').value.trim(),
              hint: card.querySelector('.ed-pq-hint').value.trim()
            };
          });
        }
        return;
      }

      if (this.activeTab === 'study') {
        const sCards = this.bodyContainer.querySelectorAll('[data-study-index]');
        if (sCards.length > 0) {
          this.draftStudyMaterials = Array.from(sCards).map((card, idx) => {
            const existing = this.draftStudyMaterials[idx] || {};
            const title = card.querySelector('.ed-st-title').value.trim();
            const explanation = card.querySelector('.ed-st-explanation').value.trim();
            const patternsRaw = card.querySelector('.ed-st-patterns').value.trim();
            const examplesRaw = card.querySelector('.ed-st-examples').value;

            // Split patterns by '|' first; if no '|' present, fall back to comma
            const patterns = patternsRaw
              ? (patternsRaw.includes('|') ? patternsRaw.split('|') : patternsRaw.split(','))
                  .map((p) => p.trim())
                  .filter(Boolean)
              : [];
            const examples = examplesRaw
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean);

            return {
              id: existing.id || idx + 1,
              shortTitle: title || `Materi ${idx + 1}`,
              title: title || `Materi ${idx + 1}`,
              explanation,
              patterns,
              examples
            };
          });
        }
        return;
      }

      if (!this.draftData) return;
      const level = this.draftData.levels[this.activeTab];

      const titleEl = document.getElementById('ed-lvl-title');
      const skillEl = document.getElementById('ed-lvl-skill');
      const storyEl = document.getElementById('ed-lvl-story');
      if (titleEl) level.title = titleEl.value.trim() || `Level ${level.id}`;
      if (skillEl) level.skillTag = skillEl.value.trim() || 'Reading';
      if (storyEl) level.story = storyEl.value.trim();

      const qCards = this.bodyContainer.querySelectorAll('[data-q-index]');
      qCards.forEach((card) => {
        const qIdx = Number(card.dataset.qIndex);
        const q = level.questions[qIdx];
        if (!q) return;

        q.type = card.querySelector('.ed-q-type').value;
        q.prompt = card.querySelector('.ed-q-prompt').value.trim();
        q.hint = card.querySelector('.ed-q-hint').value.trim();

        if (q.type === 'multiple_choice') {
          const optInputs = card.querySelectorAll('.ed-mc-opt');
          q.options = Array.from(optInputs).map((inp) => inp.value.trim());
          const checked = card.querySelector('.ed-mc-radio:checked');
          q.answer = checked ? Number(checked.value) : 0;
          delete q.acceptedAnswers;
        } else if (q.type === 'true_false') {
          const checked = card.querySelector('.ed-tf-radio:checked');
          q.answer = checked ? checked.value === 'true' : true;
          delete q.options;
          delete q.acceptedAnswers;
          delete q.translationHint;
        } else if (q.type === 'scramble') {
          const targetSentence = card.querySelector('.ed-scramble-answer').value.trim();
          const transHint = card.querySelector('.ed-scramble-translation').value.trim();
          q.answer = targetSentence;
          q.translationHint = transHint;
          if (!q.prompt) {
            q.prompt = 'Susun kata menjadi kalimat yang benar.';
          }
          delete q.options;
          delete q.acceptedAnswers;
        } else {
          const primary = card.querySelector('.ed-fill-answer').value.trim();
          const altRaw = card.querySelector('.ed-fill-alts').value.trim();
          const alts = altRaw
            ? altRaw
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : [];
          q.answer = primary;
          q.acceptedAnswers = Array.from(new Set([primary, ...alts].filter(Boolean)));
          delete q.options;
        }
      });
    }

    async _handleSaveToCloud() {
      this._syncCurrentFormToDraft();
      const validPractice = this.draftPracticeQuestions.filter((pq) => String(pq.answer || '').trim().length > 0);
      if (validPractice.length === 0) {
        global.playSound('wrong');
        this._showStatus('Quick Practice must have at least 1 sentence with a Target English Sentence.', true);
        return;
      }
      const validStudy = this.draftStudyMaterials.filter((st) => String(st.title || '').trim().length > 0);
      if (validStudy.length === 0) {
        global.playSound('wrong');
        this._showStatus('Study Scroll must have at least 1 topic with a Title.', true);
        return;
      }
      this.draftPracticeQuestions = validPractice;
      this.draftStudyMaterials = validStudy;

      try {
        const [res] = await Promise.all([
          ML.dbLayer.saveGameContent(this.draftData),
          ML.dbLayer.savePracticeQuestions(this.draftPracticeQuestions),
          ML.dbLayer.saveStudyMaterials(this.draftStudyMaterials)
        ]);
        global.playSound('levelup');
        const targetLabel = res.mode === 'firebase' ? 'Firebase Cloud' : 'Local Storage';
        this._showStatus(
          `Saved 5 levels, ${this.draftPracticeQuestions.length} Quick Practice sentences & ${this.draftStudyMaterials.length} Study Scroll topics to ${targetLabel}!`
        );
        this.onDataSaved(this.draftData, this.draftPracticeQuestions, this.draftStudyMaterials);
        this._renderTabs();
        this.showToast(`All levels, Quick Practice & Study Scroll saved to ${targetLabel}!`);
      } catch (err) {
        global.playSound('wrong');
        this._showStatus(`Save failed: ${err.message}`, true);
      }
    }

    async _handleResetDefaults() {
      const confirmed = global.confirm(
        'Reset all 5 stories, 25 questions, 7 Quick Practice sentences, and 6 Study Scroll topics back to defaults?'
      );
      if (!confirmed) return;

      this.draftData = ML.cloneDefaultGameData();
      this.draftPracticeQuestions = ML.cloneDefaultPracticeQuestions();
      this.draftStudyMaterials = ML.cloneDefaultStudyMaterials();
      this._renderTabs();
      this._renderActiveTabForm();
      try {
        await Promise.all([
          ML.dbLayer.saveGameContent(this.draftData),
          ML.dbLayer.savePracticeQuestions(this.draftPracticeQuestions),
          ML.dbLayer.saveStudyMaterials(this.draftStudyMaterials)
        ]);
        global.playSound('correct');
        this._showStatus('Restored default 5 stories, 25 questions, 7 Quick Practice & 6 Study Scroll topics!');
        this.onDataSaved(this.draftData, this.draftPracticeQuestions, this.draftStudyMaterials);
      } catch (err) {
        this._showStatus(`Reset locally, but cloud sync failed: ${err.message}`, true);
      }
    }

    _handleExportJson() {
      this._syncCurrentFormToDraft();
      const exportPayload = Object.assign({}, this.draftData, {
        practiceQuestions: this.draftPracticeQuestions,
        studyMaterials: this.draftStudyMaterials
      });
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'magic-library-backup.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      global.playSound('click');
      this._showStatus('Exported magic-library-backup.json (includes Levels, Quick Practice & Study Scroll)!');
    }

    _handleImportJson(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !Array.isArray(parsed.levels) || parsed.levels.length !== 5) {
            throw new Error('JSON must contain a "levels" array with 5 levels.');
          }
          this.draftData = {
            version: parsed.version || 1,
            levels: parsed.levels
          };
          if (Array.isArray(parsed.practiceQuestions) && parsed.practiceQuestions.length > 0) {
            this.draftPracticeQuestions = parsed.practiceQuestions;
          }
          if (Array.isArray(parsed.studyMaterials) && parsed.studyMaterials.length > 0) {
            this.draftStudyMaterials = parsed.studyMaterials;
          }
          this.activeTab = 0;
          this._renderTabs();
          this._renderActiveTabForm();
          global.playSound('correct');
          this._showStatus('Imported JSON backup into editor! Click "SAVE" to publish.');
        } catch (err) {
          global.playSound('wrong');
          this._showStatus(`Invalid JSON file: ${err.message}`, true);
        } finally {
          event.target.value = '';
        }
      };
      reader.readAsText(file);
    }

    async _handleUpdatePin() {
      const newPin = this.newPinInput.value.trim();
      if (newPin.length < 3) {
        this._showStatus('PIN must be at least 3 characters.', true);
        return;
      }
      try {
        await ML.dbLayer.saveTeacherPin(newPin);
        global.playSound('correct');
        this._showStatus(`Teacher PIN updated to "${newPin}".`);
      } catch (err) {
        this._showStatus(`Could not update PIN: ${err.message}`, true);
      }
    }

    _escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    _escapeAttr(str) {
      return this._escapeHtml(str).replace(/"/g, '&quot;');
    }
  }

  ML.TeacherEditor = TeacherEditor;
})(window);
