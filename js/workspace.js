(function () {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
    }

    window.toggleTheme = function () {
        const html = document.documentElement;
        if (html.getAttribute('data-theme') === 'dark') {
            html.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
        } else {
            html.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
        }
    };

    const defaultCourses = [
        { name: 'Algoritmalar', credit: 4, score: 85 },
        { name: 'Lineer Cebir', credit: 3, score: 78 }
    ];

    const defaultBudget = {
        limit: 5000,
        items: [
            { title: 'Yemek', category: 'Yemek', amount: 850 },
            { title: 'Abonman', category: 'Ulaşım', amount: 450 }
        ]
    };

    const projectCount = 5;
    const skillCount = 4;

    let courses = JSON.parse(localStorage.getItem('asim_courses') || 'null') || [...defaultCourses];
    let budgetData = JSON.parse(localStorage.getItem('asim_budget') || 'null') || {
        limit: defaultBudget.limit,
        items: [...defaultBudget.items]
    };

    function saveCourses() {
        localStorage.setItem('asim_courses', JSON.stringify(courses));
    }

    function saveBudget() {
        localStorage.setItem('asim_budget', JSON.stringify(budgetData));
    }

    function scoreToGpa(score) {
        if (score >= 90) return 4.0;
        if (score >= 85) return 3.5;
        if (score >= 80) return 3.0;
        if (score >= 75) return 2.5;
        if (score >= 70) return 2.0;
        if (score >= 60) return 1.5;
        if (score >= 50) return 1.0;
        return 0.0;
    }

    function scoreToLetter(score) {
        if (score >= 90) return 'AA';
        if (score >= 85) return 'BA';
        if (score >= 80) return 'BB';
        if (score >= 75) return 'CB';
        if (score >= 70) return 'CC';
        if (score >= 60) return 'DC';
        if (score >= 50) return 'DD';
        return 'FF';
    }

    function calculateGradeSummary(list) {
        if (!list.length) {
            return { totalCredit: 0, weightedScore: 0, weightedGpa: 0, avgScore: 0 };
        }
        let totalCredit = 0;
        let sumScoreCredit = 0;
        let sumGpaCredit = 0;

        list.forEach(item => {
            const c = Number(item.credit);
            const s = Number(item.score);
            totalCredit += c;
            sumScoreCredit += s * c;
            sumGpaCredit += scoreToGpa(s) * c;
        });

        return {
            totalCredit,
            avgScore: sumScoreCredit / totalCredit,
            weightedGpa: sumGpaCredit / totalCredit
        };
    }

    function calculateBudgetSummary(data) {
        const spent = data.items.reduce((acc, item) => acc + Number(item.amount), 0);
        const remaining = Number(data.limit) - spent;
        const usagePercent = data.limit > 0 ? (spent / Number(data.limit)) * 100 : 0;
        const byCategory = {};

        data.items.forEach(item => {
            const cat = item.category || 'Genel';
            byCategory[cat] = (byCategory[cat] || 0) + Number(item.amount);
        });

        return {
            limit: Number(data.limit),
            spent,
            remaining,
            usagePercent,
            byCategory
        };
    }

    function formatNow() {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        const dateStr = now.toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            weekday: 'short'
        });
        return { timeStr, dateStr };
    }

    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'ws-launcher';
    launcher.id = 'ws-launcher';
    launcher.textContent = '>_ Terminal & Araçlar';
    document.body.appendChild(launcher);

    const drawer = document.createElement('section');
    drawer.className = 'ws-drawer';
    drawer.id = 'ws-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = `
        <div class="ws-header">
            <div class="ws-title">Asım CLI & Uygulama Alanı</div>
            <div class="ws-tabs">
                <button type="button" class="ws-tab active" data-tab="terminal">Terminal</button>
                <button type="button" class="ws-tab" data-tab="grades">Not Hesapla</button>
                <button type="button" class="ws-tab" data-tab="budget">Bütçe</button>
            </div>
            <div class="ws-clock" id="ws-clock" aria-live="off"></div>
            <button type="button" class="ws-close" id="ws-close">&times;</button>
        </div>

        <div class="ws-body">
            <div class="ws-pane active" id="ws-pane-terminal">
                <div class="ws-log" id="ws-log"></div>
                <form class="ws-cmd-form" id="ws-cmd-form">
                    <span class="ws-prompt">asim@web:~$</span>
                    <input type="text" id="ws-cmd-input" class="ws-cmd-input" placeholder="help yazın, Tab ile tamamlayın..." autocomplete="off">
                    <button type="submit" class="btn ws-send-btn">Çalıştır</button>
                </form>
            </div>

            <div class="ws-pane" id="ws-pane-grades">
                <div class="ws-tool-top">
                    <label class="ws-file-btn">
                        Dosya Yükle (.txt / .csv)
                        <input type="file" id="ws-grade-file" accept=".txt,.csv" hidden>
                    </label>
                    <button type="button" class="ws-ghost-btn" id="ws-grade-clear">Listeyi Temizle</button>
                </div>
                <p class="ws-hint">Dosya satır formatı: <code>Ders Adı,Kredi,Not</code> (Örnek: <code>Algoritmalar,4,85</code>)</p>

                <form class="ws-inline-form" id="ws-grade-form">
                    <input type="text" id="ws-course-name" class="ws-input" placeholder="Ders adı" required>
                    <input type="number" id="ws-course-credit" class="ws-input ws-num" placeholder="Kredi" min="1" max="20" step="0.5" required>
                    <input type="number" id="ws-course-score" class="ws-input ws-num" placeholder="Not (0-100)" min="0" max="100" step="0.1" required>
                    <button type="submit" class="btn ws-mini-btn">Ekle</button>
                </form>

                <div class="ws-result-box" id="ws-grade-summary"></div>
                <div class="ws-list" id="ws-grade-list"></div>
            </div>

            <div class="ws-pane" id="ws-pane-budget">
                <div class="ws-tool-top">
                    <label class="ws-file-btn">
                        Dosya Yükle (.json / .csv)
                        <input type="file" id="ws-budget-file" accept=".json,.csv" hidden>
                    </label>
                    <button type="button" class="ws-ghost-btn" id="ws-budget-reset">Sıfırla</button>
                </div>
                <p class="ws-hint">CSV formatı: <code>Başlık,Kategori,Tutar</code> | JSON: <code>{"limit":5000,"items":[{"title":"...","category":"...","amount":100}]}</code></p>

                <form class="ws-inline-form" id="ws-budget-limit-form">
                    <input type="number" id="ws-budget-limit" class="ws-input" placeholder="Toplam bütçe (TL)" min="0" step="1" required>
                    <button type="submit" class="btn ws-mini-btn">Bütçe Ayarla</button>
                </form>

                <form class="ws-inline-form" id="ws-expense-form">
                    <input type="text" id="ws-expense-title" class="ws-input" placeholder="Harcama adı" required>
                    <input type="text" id="ws-expense-cat" class="ws-input" placeholder="Kategori (Yemek, Ulaşım...)" required>
                    <input type="number" id="ws-expense-amount" class="ws-input ws-num" placeholder="Tutar" min="0.01" step="0.01" required>
                    <button type="submit" class="btn ws-mini-btn">Harcama Ekle</button>
                </form>

                <div class="ws-result-box" id="ws-budget-summary"></div>
                <div class="ws-list" id="ws-budget-list"></div>
            </div>
        </div>
    `;
    document.body.appendChild(drawer);

    const closeBtn = document.getElementById('ws-close');
    const clockEl = document.getElementById('ws-clock');
    const tabs = drawer.querySelectorAll('.ws-tab[data-tab]');
    const panes = drawer.querySelectorAll('.ws-pane');
    const logEl = document.getElementById('ws-log');
    const cmdForm = document.getElementById('ws-cmd-form');
    const cmdInput = document.getElementById('ws-cmd-input');

    function updateClock() {
        const { timeStr, dateStr } = formatNow();
        clockEl.textContent = `${timeStr} • ${dateStr}`;
    }

    updateClock();
    setInterval(updateClock, 1000);

    const commandHistory = [];
    let historyIndex = -1;
    const knownCommands = ['help', 'istatistik', 'saat', 'not-hesapla', 'butce', 'theme', 'projeler', 'yetenekler', 'hakkimda', 'iletisim', 'clear'];

    function switchTab(tabName) {
        tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
        panes.forEach(p => p.classList.toggle('active', p.id === `ws-pane-${tabName}`));
        if (tabName === 'terminal') {
            cmdInput.focus();
        }
    }

    function openDrawer(tabName = 'terminal') {
        drawer.classList.add('open');
        drawer.setAttribute('aria-hidden', 'false');
        switchTab(tabName);
    }

    function closeDrawer() {
        drawer.classList.remove('open');
        drawer.setAttribute('aria-hidden', 'true');
    }

    launcher.addEventListener('click', () => {
        if (drawer.classList.contains('open')) {
            closeDrawer();
        } else {
            openDrawer('terminal');
        }
    });

    closeBtn.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawer.classList.contains('open')) {
            closeDrawer();
        }
    });

    tabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    function appendLog(html, isCommand = false) {
        const entry = document.createElement('div');
        entry.className = isCommand ? 'ws-line ws-line-cmd' : 'ws-line';
        entry.innerHTML = html;
        logEl.appendChild(entry);
        logEl.scrollTop = logEl.scrollHeight;
    }

    function printHelp() {
        appendLog(`
            <div><strong>Kullanılabilir Komutlar:</strong></div>
            <div><code>help</code> — Komut listesini gösterir</div>
            <div><code>istatistik</code> — Ders, proje, yetenek ve bütçe özetini gösterir</div>
            <div><code>saat</code> — Güncel saat ve tarihi gösterir</div>
            <div><code>not-hesapla</code> — Not hesaplayıcıyı açar veya özet basar (Örn: <code>not-hesapla 85 4 70 3</code>)</div>
            <div><code>butce</code> — Bütçe aracını açar veya özet basar (Örn: <code>butce limit 6000</code> veya <code>butce ekle yemek 120</code>)</div>
            <div><code>projeler</code>, <code>yetenekler</code>, <code>hakkimda</code>, <code>iletisim</code> — İlgili sayfaya gider</div>
            <div><code>theme</code> — Açık/Koyu temayı değiştirir</div>
            <div><code>clear</code> — Terminal ekranını temizler</div>
        `);
    }

    function printStats() {
        const gradeSum = calculateGradeSummary(courses);
        const budgetSum = calculateBudgetSummary(budgetData);
        appendLog(`
            <div><strong>Sistem & Portföy Özeti:</strong></div>
            <div>• Kayıtlı Proje: <strong>${projectCount}</strong> | Kayıtlı Yetenek: <strong>${skillCount}</strong></div>
            <div>• Ders Sayısı: <strong>${courses.length}</strong> | Ort: <strong>${gradeSum.avgScore.toFixed(2)}</strong> | GNO: <strong>${gradeSum.weightedGpa.toFixed(2)}</strong></div>
            <div>• Bütçe Kullanımı: <strong>${budgetSum.spent.toFixed(0)} / ${budgetSum.limit.toFixed(0)} TL</strong> (%<strong>${budgetSum.usagePercent.toFixed(0)}</strong>)</div>
        `);
    }

    function handleNotHesaplaCommand(args) {
        if (!args.length) {
            const summary = calculateGradeSummary(courses);
            switchTab('grades');
            appendLog(`Not Hesaplayıcı açıldı. Mevcut ${courses.length} ders | Ort: <strong>${summary.avgScore.toFixed(2)}</strong> | GNO: <strong>${summary.weightedGpa.toFixed(2)}</strong>`);
            return;
        }

        const temp = [];
        for (let i = 0; i + 1 < args.length; i += 2) {
            const score = parseFloat(args[i]);
            const credit = parseFloat(args[i + 1]);
            if (!Number.isNaN(score) && !Number.isNaN(credit) && credit > 0) {
                temp.push({ name: `Ders ${temp.length + 1}`, score, credit });
            }
        }

        if (!temp.length) {
            appendLog('Kullanım: <code>not-hesapla not1 kredi1 not2 kredi2</code> (Örn: <code>not-hesapla 85 4 90 3</code>)');
            return;
        }

        const res = calculateGradeSummary(temp);
        appendLog(`Hızlı Hesap (${temp.length} ders): Ortalama <strong>${res.avgScore.toFixed(2)}</strong> | 4'lük GNO <strong>${res.weightedGpa.toFixed(2)}</strong>`);
    }

    function handleButceCommand(args) {
        if (!args.length) {
            const sum = calculateBudgetSummary(budgetData);
            switchTab('budget');
            appendLog(`Bütçe aracı açıldı. Limit: <strong>${sum.limit} TL</strong> | Harcanan: <strong>${sum.spent} TL</strong> | Kalan: <strong>${sum.remaining} TL</strong>`);
            return;
        }

        const sub = args[0].toLowerCase();
        if (sub === 'limit' && args[1]) {
            const val = parseFloat(args[1]);
            if (!Number.isNaN(val) && val >= 0) {
                budgetData.limit = val;
                saveBudget();
                renderBudgetUI();
                appendLog(`Bütçe limiti <strong>${val} TL</strong> olarak güncellendi.`);
                return;
            }
        }

        if (sub === 'ekle' && args.length >= 3) {
            const amount = parseFloat(args[args.length - 1]);
            const cat = args[args.length - 2];
            const title = args.slice(1, args.length - 2).join(' ') || cat;
            if (!Number.isNaN(amount) && amount > 0) {
                budgetData.items.push({ title, category: cat, amount });
                saveBudget();
                renderBudgetUI();
                const sum = calculateBudgetSummary(budgetData);
                appendLog(`Eklendi: <strong>${title}</strong> (${cat}) — ${amount} TL | Kalan: <strong>${sum.remaining} TL</strong>`);
                return;
            }
        }

        appendLog('Kullanım: <code>butce</code>, <code>butce limit 5000</code> veya <code>butce ekle yemek 200</code>');
    }

    function runCommand(raw) {
        const trimmed = raw.trim();
        if (!trimmed) return;

        commandHistory.push(trimmed);
        historyIndex = commandHistory.length;

        appendLog(`<span class="ws-prompt">asim@web:~$</span> ${escapeHtml(trimmed)}`, true);

        const parts = trimmed.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const args = parts.slice(1);

        if (cmd === 'help') {
            printHelp();
        } else if (cmd === 'istatistik' || cmd === 'stats') {
            printStats();
        } else if (cmd === 'saat' || cmd === 'time') {
            const { timeStr, dateStr } = formatNow();
            appendLog(`Saat: <strong>${timeStr}</strong> • ${escapeHtml(dateStr)}`);
        } else if (cmd === 'clear') {
            logEl.innerHTML = '';
        } else if (cmd === 'theme') {
            toggleTheme();
            appendLog('Tema değiştirildi.');
        } else if (cmd === 'not-hesapla' || cmd === 'not') {
            handleNotHesaplaCommand(args);
        } else if (cmd === 'butce' || cmd === 'bütçe') {
            handleButceCommand(args);
        } else if (cmd === 'projeler') {
            window.location.href = 'projeler.html';
        } else if (cmd === 'yetenekler') {
            window.location.href = 'yetenekler.html';
        } else if (cmd === 'hakkimda' || cmd === 'hakkımda') {
            window.location.href = 'hakkimda.html';
        } else if (cmd === 'iletisim' || cmd === 'iletişim') {
            window.location.href = 'iletisim.html';
        } else {
            appendLog(`Komut bulunamadı: <code>${escapeHtml(cmd)}</code>. Yardım için <code>help</code> yazın.`);
        }
    }

    function escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    cmdInput.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp') {
            if (!commandHistory.length) return;
            e.preventDefault();
            if (historyIndex > 0) {
                historyIndex -= 1;
            }
            cmdInput.value = commandHistory[historyIndex] || '';
        } else if (e.key === 'ArrowDown') {
            if (!commandHistory.length) return;
            e.preventDefault();
            if (historyIndex < commandHistory.length - 1) {
                historyIndex += 1;
                cmdInput.value = commandHistory[historyIndex] || '';
            } else {
                historyIndex = commandHistory.length;
                cmdInput.value = '';
            }
        } else if (e.key === 'Tab') {
            const current = cmdInput.value.trim().toLowerCase();
            if (!current || current.includes(' ')) return;
            const matches = knownCommands.filter(c => c.startsWith(current));
            if (matches.length === 1) {
                e.preventDefault();
                cmdInput.value = matches[0] + ' ';
            } else if (matches.length > 1) {
                e.preventDefault();
                appendLog(`Olası komutlar: ${matches.map(m => `<code>${m}</code>`).join(' ')}`);
            }
        }
    });

    cmdForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const val = cmdInput.value;
        cmdInput.value = '';
        runCommand(val);
    });

    const gradeForm = document.getElementById('ws-grade-form');
    const courseNameInput = document.getElementById('ws-course-name');
    const courseCreditInput = document.getElementById('ws-course-credit');
    const courseScoreInput = document.getElementById('ws-course-score');
    const gradeFileInput = document.getElementById('ws-grade-file');
    const gradeClearBtn = document.getElementById('ws-grade-clear');
    const gradeSummaryEl = document.getElementById('ws-grade-summary');
    const gradeListEl = document.getElementById('ws-grade-list');

    function renderGradesUI() {
        const summary = calculateGradeSummary(courses);
        gradeSummaryEl.innerHTML = `
            <div><strong>Toplam Kredi:</strong> ${summary.totalCredit}</div>
            <div><strong>Ortalama:</strong> ${summary.avgScore.toFixed(2)}</div>
            <div><strong>4'lük GNO:</strong> ${summary.weightedGpa.toFixed(2)}</div>
        `;

        if (!courses.length) {
            gradeListEl.innerHTML = '<div class="ws-empty">Henüz ders eklenmedi. Formdan ekleyebilir veya .txt/.csv yükleyebilirsin.</div>';
            return;
        }

        gradeListEl.innerHTML = courses.map((c, idx) => `
            <div class="ws-row">
                <div>
                    <strong>${escapeHtml(c.name)}</strong>
                    <span class="ws-sub">${c.credit} Kredi • Not: ${c.score} (${scoreToLetter(c.score)})</span>
                </div>
                <button type="button" class="ws-del-btn" data-del-course="${idx}">Sil</button>
            </div>
        `).join('');

        gradeListEl.querySelectorAll('[data-del-course]').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.delCourse);
                courses.splice(idx, 1);
                saveCourses();
                renderGradesUI();
            });
        });
    }

    gradeForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = courseNameInput.value.trim();
        const credit = parseFloat(courseCreditInput.value);
        const score = parseFloat(courseScoreInput.value);
        if (!name || Number.isNaN(credit) || credit <= 0 || Number.isNaN(score) || score < 0 || score > 100) return;

        courses.push({ name, credit, score });
        saveCourses();
        renderGradesUI();
        gradeForm.reset();
        courseNameInput.focus();
    });

    gradeFileInput.addEventListener('change', function () {
        const file = gradeFileInput.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function () {
            const lines = String(reader.result || '').split(/\r?\n/);
            const parsed = [];
            lines.forEach(line => {
                const clean = line.trim();
                if (!clean) return;
                const cols = clean.split(/[,;\t]/).map(s => s.trim());
                if (cols.length >= 3) {
                    const credit = parseFloat(cols[1]);
                    const score = parseFloat(cols[2]);
                    if (cols[0] && !Number.isNaN(credit) && credit > 0 && !Number.isNaN(score) && score >= 0 && score <= 100) {
                        parsed.push({ name: cols[0], credit, score });
                    }
                }
            });

            if (parsed.length) {
                courses = parsed;
                saveCourses();
                renderGradesUI();
            }
            gradeFileInput.value = '';
        };
        reader.readAsText(file);
    });

    gradeClearBtn.addEventListener('click', function () {
        courses = [];
        saveCourses();
        renderGradesUI();
    });

    const budgetLimitForm = document.getElementById('ws-budget-limit-form');
    const budgetLimitInput = document.getElementById('ws-budget-limit');
    const expenseForm = document.getElementById('ws-expense-form');
    const expenseTitleInput = document.getElementById('ws-expense-title');
    const expenseCatInput = document.getElementById('ws-expense-cat');
    const expenseAmountInput = document.getElementById('ws-expense-amount');
    const budgetFileInput = document.getElementById('ws-budget-file');
    const budgetResetBtn = document.getElementById('ws-budget-reset');
    const budgetSummaryEl = document.getElementById('ws-budget-summary');
    const budgetListEl = document.getElementById('ws-budget-list');

    function renderBudgetUI() {
        const sum = calculateBudgetSummary(budgetData);
        budgetLimitInput.value = sum.limit;

        const catText = Object.entries(sum.byCategory)
            .map(([k, v]) => `${escapeHtml(k)}: ${v.toFixed(2)} TL`)
            .join(' • ') || 'Henüz harcama yok';

        budgetSummaryEl.innerHTML = `
            <div><strong>Bütçe:</strong> ${sum.limit.toFixed(2)} TL</div>
            <div><strong>Harcanan:</strong> ${sum.spent.toFixed(2)} TL (%${sum.usagePercent.toFixed(0)})</div>
            <div><strong>Kalan:</strong> ${sum.remaining.toFixed(2)} TL</div>
            <div class="ws-full"><strong>Kategoriler:</strong> ${catText}</div>
        `;

        if (!budgetData.items.length) {
            budgetListEl.innerHTML = '<div class="ws-empty">Harcama kaydı bulunmuyor.</div>';
            return;
        }

        budgetListEl.innerHTML = budgetData.items.map((item, idx) => `
            <div class="ws-row">
                <div>
                    <strong>${escapeHtml(item.title)}</strong>
                    <span class="ws-sub">${escapeHtml(item.category)} • ${Number(item.amount).toFixed(2)} TL</span>
                </div>
                <button type="button" class="ws-del-btn" data-del-exp="${idx}">Sil</button>
            </div>
        `).join('');

        budgetListEl.querySelectorAll('[data-del-exp]').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.delExp);
                budgetData.items.splice(idx, 1);
                saveBudget();
                renderBudgetUI();
            });
        });
    }

    budgetLimitForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const val = parseFloat(budgetLimitInput.value);
        if (Number.isNaN(val) || val < 0) return;
        budgetData.limit = val;
        saveBudget();
        renderBudgetUI();
    });

    expenseForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const title = expenseTitleInput.value.trim();
        const category = expenseCatInput.value.trim();
        const amount = parseFloat(expenseAmountInput.value);
        if (!title || !category || Number.isNaN(amount) || amount <= 0) return;

        budgetData.items.push({ title, category, amount });
        saveBudget();
        renderBudgetUI();
        expenseForm.reset();
        expenseTitleInput.focus();
    });

    budgetFileInput.addEventListener('change', function () {
        const file = budgetFileInput.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function () {
            const rawText = String(reader.result || '').trim();
            if (!rawText) return;

            if (file.name.toLowerCase().endsWith('.json')) {
                try {
                    const parsedJson = JSON.parse(rawText);
                    if (typeof parsedJson.limit === 'number' && Array.isArray(parsedJson.items)) {
                        budgetData = {
                            limit: Math.max(0, parsedJson.limit),
                            items: parsedJson.items
                                .filter(i => i && typeof i.amount === 'number' && i.amount > 0)
                                .map(i => ({
                                    title: String(i.title || 'Harcama'),
                                    category: String(i.category || 'Genel'),
                                    amount: Number(i.amount)
                                }))
                        };
                        saveBudget();
                        renderBudgetUI();
                    }
                } catch (_) {}
            } else {
                const lines = rawText.split(/\r?\n/);
                const importedItems = [];
                lines.forEach(line => {
                    const clean = line.trim();
                    if (!clean) return;
                    const cols = clean.split(/[,;\t]/).map(s => s.trim());
                    if (cols.length >= 3) {
                        const amount = parseFloat(cols[2]);
                        if (cols[0] && !Number.isNaN(amount) && amount > 0) {
                            importedItems.push({
                                title: cols[0],
                                category: cols[1] || 'Genel',
                                amount
                            });
                        }
                    }
                });
                if (importedItems.length) {
                    budgetData.items = importedItems;
                    saveBudget();
                    renderBudgetUI();
                }
            }
            budgetFileInput.value = '';
        };
        reader.readAsText(file);
    });

    budgetResetBtn.addEventListener('click', function () {
        budgetData = {
            limit: defaultBudget.limit,
            items: [...defaultBudget.items]
        };
        saveBudget();
        renderBudgetUI();
    });

    function initCardTilt() {
        const cards = document.querySelectorAll('.card, .timeline-item');
        cards.forEach(card => {
            card.addEventListener('mousemove', function (e) {
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                const rotateY = (x * 6).toFixed(2);
                const rotateX = (-y * 6).toFixed(2);
                card.style.transform = `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
            });

            card.addEventListener('mouseleave', function () {
                card.style.transform = '';
            });
        });
    }

    appendLog('Hazır. Komutları görmek için <code>help</code> yazın veya <code>Tab</code> ile komut tamamlayın.');
    renderGradesUI();
    renderBudgetUI();
    initCardTilt();
})();