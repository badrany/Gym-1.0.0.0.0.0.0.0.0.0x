// =============================================
        // 1. DATA
        // =============================================
        const STORAGE_KEY = 'gymPlannerPro';
        let appData = loadData();
        let currentUser = null;
        let currentTab = 'stopwatch';
        let currentWeek = 1;
        let currentDay = 0;
        let selectedPlayer = null;

        // Stopwatch
        let swInterval = null,
            swTime = 0,
            swRunning = false;
        // Timer
        let timerInterval = null,
            timerSeconds = 90,
            timerRemaining = 90,
            timerRunning = false;

        const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const PARTS = ['ظهر', 'تراي سبس', 'باي', 'رجل', 'كارديو', 'بطن', 'رقبة', 'ساعد', 'كتف', 'سمانة'];
        const NOTES = ['ممتازة', 'جيدة', 'سيئة', 'معقولة'];

        function defaultData() {
            return { players: [], captains: [] };
        }

        function loadData() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (!parsed.players) parsed.players = [];
                    if (!parsed.captains) parsed.captains = [];
                    return parsed;
                }
            } catch (e) {}
            return defaultData();
        }

        function saveData() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
            try {
                const channel = new BroadcastChannel('gym_pro');
                channel.postMessage({ type: 'updated' });
                channel.close();
            } catch (e) {}
        }

        try {
            const channel = new BroadcastChannel('gym_pro');
            channel.onmessage = function(e) {
                if (e.data.type === 'updated') {
                    appData = loadData();
                    if (currentUser) renderCurrentTab();
                    showToast('🔄 تم تحديث البيانات');
                }
            };
        } catch (e) {}

        // =============================================
        // 2. LOGIN
        // =============================================
        function showLoginForm(role) {
            document.getElementById('playerForm').classList.remove('show');
            document.getElementById('captainForm').classList.remove('show');
            if (role === 'player') {
                document.getElementById('playerForm').classList.add('show');
            } else {
                document.getElementById('captainForm').classList.add('show');
            }
        }

        function loginPlayer() {
            const name = document.getElementById('pName').value.trim();
            const captain = document.getElementById('pCaptain').value.trim();
            const age = document.getElementById('pAge').value.trim();
            const phone = document.getElementById('pPhone').value.trim();
            if (!name || !captain || !age || !phone) {
                showToast('⚠️ من فضلك املأ جميع الحقول');
                return;
            }
            let player = appData.players.find(function(p) {
                return p.username === name && p.captainName === captain;
            });
            if (!player) {
                player = {
                    username: name,
                    captainName: captain,
                    age: age,
                    phone: phone,
                    height: '',
                    weight: '',
                    workouts: {},
                    diet: { breakfast: '', lunch: '', dinner: '', snack: '' }
                };
                appData.players.push(player);
                saveData();
            } else {
                player.age = age;
                player.phone = phone;
                saveData();
            }
            currentUser = { role: 'player', username: name, captainName: captain };
            enterApp();
        }

        function loginCaptain() {
            const name = document.getElementById('cName').value.trim();
            const age = document.getElementById('cAge').value.trim();
            const phone = document.getElementById('cPhone').value.trim();
            if (!name || !age || !phone) {
                showToast('⚠️ من فضلك املأ جميع الحقول');
                return;
            }
            let captain = appData.captains.find(function(c) {
                return c.username === name;
            });
            if (!captain) {
                captain = { username: name, age: age, phone: phone, height: '', weight: '' };
                appData.captains.push(captain);
                saveData();
            } else {
                captain.age = age;
                captain.phone = phone;
                saveData();
            }
            currentUser = { role: 'captain', username: name };
            enterApp();
        }

        function enterApp() {
            document.getElementById('loginScreen').classList.remove('active');
            document.getElementById('mainScreen').classList.add('active');
            switchTab('stopwatch');
        }

        function logout() {
            currentUser = null;
            selectedPlayer = null;
            document.getElementById('mainScreen').classList.remove('active');
            document.getElementById('loginScreen').classList.add('active');
            document.getElementById('playerForm').classList.remove('show');
            document.getElementById('captainForm').classList.remove('show');
            document.querySelectorAll('.login-form input').forEach(function(inp) { inp.value = ''; });
            showToast('🚪 تم تسجيل الخروج');
        }

        // =============================================
        // 3. NAVIGATION
        // =============================================
        document.querySelectorAll('.nav-item').forEach(function(btn) {
            btn.addEventListener('click', function() {
                switchTab(this.dataset.tab);
            });
        });

        function switchTab(tab) {
            currentTab = tab;
            document.querySelectorAll('.nav-item').forEach(function(b) {
                b.classList.remove('active');
            });
            document.querySelector('.nav-item[data-tab="' + tab + '"]').classList.add('active');
            renderCurrentTab();
        }

        function renderCurrentTab() {
            if (!currentUser) return;
            var area = document.getElementById('contentArea');
            if (currentTab === 'stopwatch') renderStopwatch(area);
            else if (currentTab === 'timer') renderTimer(area);
            else if (currentTab === 'workout') renderWorkout(area);
            else if (currentTab === 'diet') renderDiet(area);
            else if (currentTab === 'settings') renderSettings(area);
        }

        // =============================================
        // 4. HELPERS
        // =============================================
        function getCurrentUserData() {
            if (!currentUser) return null;
            if (currentUser.role === 'player') {
                return appData.players.find(function(p) {
                    return p.username === currentUser.username && p.captainName === currentUser.captainName;
                });
            } else {
                if (selectedPlayer) return selectedPlayer;
                var related = appData.players.filter(function(p) {
                    return p.captainName === currentUser.username;
                });
                if (related.length > 0) {
                    selectedPlayer = related[0];
                    return selectedPlayer;
                }
                return null;
            }
        }

        function getCaptainData(username) {
            return appData.captains.find(function(c) { return c.username === username; });
        }

        function showToast(msg) {
            var el = document.getElementById('toast');
            el.textContent = msg;
            el.classList.add('show');
            clearTimeout(el._hide);
            el._hide = setTimeout(function() { el.classList.remove('show'); }, 2500);
        }

        // =============================================
        // 5. STOPWATCH
        // =============================================
        function renderStopwatch(area) {
            area.innerHTML =
                '<h2><i class="fas fa-stopwatch"></i> استوب واتش</h2>' +
                '<div class="stopwatch-box">' +
                '<div class="timer-display" id="swDisplay">00:00:00</div>' +
                '<div class="timer-actions">' +
                '<button onclick="swStart()"><i class="fas fa-play"></i> بدء</button>' +
                '<button onclick="swPause()"><i class="fas fa-pause"></i> إيقاف</button>' +
                '<button class="danger" onclick="swReset()"><i class="fas fa-redo"></i> إعادة</button>' +
                '</div></div>';
            updateSwDisplay();
            if (swRunning) {
                clearInterval(swInterval);
                swInterval = setInterval(function() {
                    swTime++;
                    updateSwDisplay();
                }, 1000);
            }
        }

        function updateSwDisplay() {
            var el = document.getElementById('swDisplay');
            if (!el) return;
            var h = String(Math.floor(swTime / 3600)).padStart(2, '0');
            var m = String(Math.floor((swTime % 3600) / 60)).padStart(2, '0');
            var s = String(swTime % 60).padStart(2, '0');
            el.textContent = h + ':' + m + ':' + s;
        }

        function swStart() {
            if (!swRunning) {
                swRunning = true;
                swInterval = setInterval(function() {
                    swTime++;
                    updateSwDisplay();
                }, 1000);
            }
        }

        function swPause() {
            clearInterval(swInterval);
            swRunning = false;
        }

        function swReset() {
            clearInterval(swInterval);
            swRunning = false;
            swTime = 0;
            updateSwDisplay();
        }

        // =============================================
        // 6. TIMER
        // =============================================
        function renderTimer(area) {
            area.innerHTML =
                '<h2><i class="fas fa-hourglass-half"></i> تايمر الراحة</h2>' +
                '<div class="timer-box">' +
                '<div class="timer-display" id="timerDisplay">01:30</div>' +
                '<div style="margin:15px 0;display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;">' +
                '<input type="number" id="timerInput" value="' + timerSeconds + '" style="background:rgba(0,0,0,0.4);border:1px solid rgba(255,255,255,0.06);color:#e8e8e8;padding:12px 16px;border-radius:40px;width:120px;outline:none;" />' +
                '<button onclick="setTimer()" style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);color:#ccc;padding:12px 24px;border-radius:40px;cursor:pointer;"><i class="fas fa-check"></i> ضبط</button>' +
                '</div>' +
                '<div class="timer-actions">' +
                '<button onclick="timerStart()"><i class="fas fa-play"></i> بدء</button>' +
                '<button onclick="timerPause()"><i class="fas fa-pause"></i> إيقاف</button>' +
                '<button class="danger" onclick="timerReset()"><i class="fas fa-redo"></i> إعادة</button>' +
                '</div></div>';
            timerRemaining = timerSeconds;
            updateTimerDisplay();
        }

        function updateTimerDisplay() {
            var el = document.getElementById('timerDisplay');
            if (!el) return;
            var m = String(Math.floor(timerRemaining / 60)).padStart(2, '0');
            var s = String(timerRemaining % 60).padStart(2, '0');
            el.textContent = m + ':' + s;
        }

        function setTimer() {
            var val = parseInt(document.getElementById('timerInput').value);
            if (val > 0) {
                timerSeconds = val;
                timerRemaining = val;
                updateTimerDisplay();
                showToast('✅ تم ضبط التايمر');
            }
        }

        function timerStart() {
            if (timerRunning) return;
            if (timerRemaining <= 0) {
                timerRemaining = timerSeconds;
                updateTimerDisplay();
            }
            timerRunning = true;
            timerInterval = setInterval(function() {
                timerRemaining--;
                updateTimerDisplay();
                if (timerRemaining <= 0) {
                    clearInterval(timerInterval);
                    timerRunning = false;
                    showToast('⏰ انتهى الوقت!');
                }
            }, 1000);
        }

        function timerPause() {
            clearInterval(timerInterval);
            timerRunning = false;
        }

        function timerReset() {
            clearInterval(timerInterval);
            timerRunning = false;
            timerRemaining = timerSeconds;
            updateTimerDisplay();
        }

        // =============================================
        // 7. WORKOUT
        // =============================================
        function renderWorkout(area) {
            var html = '<h2><i class="fas fa-calendar-check"></i> جدول التمارين</h2>';

            html += '<div class="week-selector">';
            for (var w = 1; w <= 4; w++) {
                html += '<button onclick="setWeek(' + w + ')" class="' + (w === currentWeek ? 'active' : '') + '">أسبوع ' + w +
                    '</button>';
            }
            html += '</div>';

            html += '<div class="day-selector">';
            for (var d = 0; d < DAYS.length; d++) {
                html += '<button onclick="setDay(' + d + ')" class="' + (d === currentDay ? 'active' : '') + '">' + DAYS[d] +
                    '</button>';
            }
            html += '</div>';

            var user = getCurrentUserData();
            if (!user) {
                html += '<p style="color:#666;text-align:center;padding:30px;">لا توجد بيانات</p>';
                area.innerHTML = html;
                return;
            }

            var weekKey = 'week' + currentWeek;
            var dayKey = DAYS[currentDay];
            if (!user.workouts) user.workouts = {};
            if (!user.workouts[weekKey]) user.workouts[weekKey] = {};
            if (!user.workouts[weekKey][dayKey]) user.workouts[weekKey][dayKey] = [];
            var exercises = user.workouts[weekKey][dayKey];

            html += '<div id="exercisesContainer">';
            if (exercises.length === 0) {
                html +=
                    '<p style="color:#555;text-align:center;padding:20px;"><i class="fas fa-plus-circle"></i> أضف تمارين لهذا اليوم</p>';
            } else {
                for (var i = 0; i < exercises.length; i++) {
                    var ex = exercises[i];
                    html += '<div class="exercise-item">';
                    html +=
                        '<input type="text" value="' + (ex.name || '') + '" placeholder="اسم التمرين" onchange="updateExercise(' +
                        i + ', \'name\', this.value)" style="flex:2;" />';
                    html += '<select onchange="updateExercise(' + i + ', \'part\', this.value)">';
                    for (var p = 0; p < PARTS.length; p++) {
                        html += '<option value="' + PARTS[p] + '" ' + (PARTS[p] === ex.part ? 'selected' : '') + '>' + PARTS[
                        p] + '</option>';
                    }
                    html += '</select>';
                    html += '<select onchange="updateExercise(' + i + ', \'note\', this.value)">';
                    for (var n = 0; n < NOTES.length; n++) {
                        html += '<option value="' + NOTES[n] + '" ' + (NOTES[n] === ex.note ? 'selected' : '') + '>' + NOTES[
                        n] + '</option>';
                    }
                    html += '</select>';
                    html +=
                        '<input type="number" value="' + (ex.sets || 0) + '" placeholder="مج" onchange="updateExercise(' +
                        i + ', \'sets\', this.value)" style="flex:0 0 60px;" />';
                    html +=
                        '<input type="number" value="' + (ex.reps || 0) + '" placeholder="تك" onchange="updateExercise(' +
                        i + ', \'reps\', this.value)" style="flex:0 0 60px;" />';
                    html += '<button class="remove-ex" onclick="removeExercise(' + i +
                        ')"><i class="fas fa-times"></i></button>';
                    html += '</div>';
                }
            }
            html += '</div>';

            if (exercises.length < 10) {
                html +=
                    '<button class="add-ex-btn" onclick="addExercise()"><i class="fas fa-plus-circle"></i> إضافة تمرين</button>';
            } else {
                html +=
                    '<p style="color:#555;text-align:center;padding:10px;font-size:0.9rem;"><i class="fas fa-info-circle"></i> الحد الأقصى 10 تمارين</p>';
            }

            // Captain: show players
            if (currentUser.role === 'captain') {
                var related = appData.players.filter(function(p) {
                    return p.captainName === currentUser.username;
                });
                html += '<div class="captain-player-select">';
                html += '<label><i class="fas fa-users"></i> اختيار لاعب لعرض جدوله:</label>';
                html += '<select id="captainPlayerSelect" onchange="loadPlayerWorkout(this.value)">';
                html += '<option value="">-- اختر لاعب --</option>';
                for (var r = 0; r < related.length; r++) {
                    html += '<option value="' + related[r].username + '">' + related[r].username + '</option>';
                }
                html += '</select>';
                html += '</div>';

                if (selectedPlayer) {
                    var pData = selectedPlayer;
                    html += '<div class="player-info-card">';
                    html += '<div class="info">';
                    html += '<span class="name"><i class="fas fa-user"></i> ' + pData.username + '</span>';
                    html += '<span class="phone"><i class="fas fa-phone"></i> ' + (pData.phone || 'غير مسجل') + '</span>';
                    html += '</div>';
                    if (pData.phone) {
                        html +=
                            '<button class="whatsapp-small" onclick="window.open(\'https://wa.me/' + pData.phone.replace(
                                /[^0-9]/g, '') + '\',\'_blank\')"><i class="fab fa-whatsapp"></i></button>';
                    }
                    html += '</div>';
                }
            }

            area.innerHTML = html;
        }

        function setWeek(w) {
            currentWeek = w;
            renderCurrentTab();
        }

        function setDay(d) {
            currentDay = d;
            renderCurrentTab();
        }

        function addExercise() {
            var user = getCurrentUserData();
            if (!user) {
                showToast('⚠️ لا توجد بيانات');
                return;
            }
            var weekKey = 'week' + currentWeek;
            var dayKey = DAYS[currentDay];
            if (!user.workouts[weekKey]) user.workouts[weekKey] = {};
            if (!user.workouts[weekKey][dayKey]) user.workouts[weekKey][dayKey] = [];
            if (user.workouts[weekKey][dayKey].length >= 10) {
                showToast('⚠️ الحد الأقصى 10 تمارين');
                return;
            }
            user.workouts[weekKey][dayKey].push({ name: '', part: 'ظهر', note: 'جيدة', sets: 0, reps: 0 });
            saveData();
            renderCurrentTab();
        }

        function updateExercise(idx, field, value) {
            var user = getCurrentUserData();
            if (!user) return;
            var weekKey = 'week' + currentWeek;
            var dayKey = DAYS[currentDay];
            var ex = user.workouts[weekKey][dayKey][idx];
            if (ex) {
                if (field === 'sets' || field === 'reps') {
                    ex[field] = parseInt(value) || 0;
                } else {
                    ex[field] = value;
                }
                saveData();
            }
        }

        function removeExercise(idx) {
            var user = getCurrentUserData();
            if (!user) return;
            var weekKey = 'week' + currentWeek;
            var dayKey = DAYS[currentDay];
            user.workouts[weekKey][dayKey].splice(idx, 1);
            saveData();
            renderCurrentTab();
        }

        function loadPlayerWorkout(username) {
            if (!username) {
                selectedPlayer = null;
                renderCurrentTab();
                return;
            }
            var p = appData.players.find(function(pl) { return pl.username === username; });
            if (!p) {
                showToast('⚠️ لاعب غير موجود');
                return;
            }
            selectedPlayer = p;
            renderCurrentTab();
        }

        // =============================================
        // 8. DIET
        // =============================================
        function renderDiet(area) {
            var user = getCurrentUserData();
            if (!user) {
                area.innerHTML =
                    '<h2><i class="fas fa-utensils"></i> نظام غذائي</h2><p style="color:#666;text-align:center;padding:30px;">لا توجد بيانات</p>';
                return;
            }
            if (!user.diet) user.diet = { breakfast: '', lunch: '', dinner: '', snack: '' };
            var d = user.diet;
            var html = '<h2><i class="fas fa-utensils"></i> نظام غذائي</h2>';
            html += '<div class="diet-box">';
            html += '<label><i class="fas fa-sun"></i> الفطور</label>';
            html +=
                '<textarea onchange="updateDiet(\'breakfast\', this.value)">' + (d.breakfast || '') + '</textarea>';
            html += '<label><i class="fas fa-cloud-sun"></i> الغداء</label>';
            html += '<textarea onchange="updateDiet(\'lunch\', this.value)">' + (d.lunch || '') + '</textarea>';
            html += '<label><i class="fas fa-moon"></i> العشاء</label>';
            html += '<textarea onchange="updateDiet(\'dinner\', this.value)">' + (d.dinner || '') + '</textarea>';
            html += '<label><i class="fas fa-apple-alt"></i> سناك / مكملات</label>';
            html += '<textarea onchange="updateDiet(\'snack\', this.value)">' + (d.snack || '') + '</textarea>';
            html += '</div>';

            if (currentUser.role === 'captain' && selectedPlayer) {
                html +=
                    '<div style="margin-top:15px;padding:12px 16px;background:rgba(255,255,255,0.03);border-radius:16px;border:1px solid rgba(255,255,255,0.05);">';
                html += '<p style="color:#999;font-size:0.8rem;"><i class="fas fa-user"></i> غذاء اللاعب: ' + selectedPlayer
                    .username + '</p>';
                html += '</div>';
            }

            area.innerHTML = html;
        }

        function updateDiet(field, value) {
            var user = getCurrentUserData();
            if (!user) return;
            if (!user.diet) user.diet = { breakfast: '', lunch: '', dinner: '', snack: '' };
            user.diet[field] = value;
            saveData();
            showToast('✅ تم حفظ الوجبة');
        }

        // =============================================
        // 9. SETTINGS
        // =============================================
        function renderSettings(area) {
            var user = getCurrentUserData();
            var isPlayer = (currentUser.role === 'player');
            var captainData = isPlayer ? getCaptainData(currentUser.captainName) : null;

            var html = '<h2><i class="fas fa-sliders-h"></i> الإعدادات</h2>';

            html +=
                '<div class="settings-item"><label><i class="fas fa-user"></i> اسمي</label><input value="' + currentUser
                .username + '" disabled /></div>';

            if (isPlayer) {
                html +=
                    '<div class="settings-item"><label><i class="fas fa-user-tie"></i> اسم الكابتن</label><input value="' +
                    currentUser.captainName + '" disabled /></div>';
                if (captainData) {
                    html +=
                        '<div class="settings-item" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">';
                    html += '<div style="flex:1;">';
                    html += '<label><i class="fas fa-phone"></i> رقم الكابتن</label>';
                    html += '<input value="' + (captainData.phone || 'غير مسجل') + '" disabled style="flex:1;" />';
                    html += '</div>';
                    if (captainData.phone) {
                        html +=
                            '<button class="whatsapp-btn" style="width:auto;padding:12px 24px;margin:0;" onclick="window.open(\'https://wa.me/' +
                            captainData.phone.replace(/[^0-9]/g, '') + '\',\'_blank\')"><i class="fab fa-whatsapp"></i> واتس</button>';
                    }
                    html += '</div>';
                }
            } else {
                // Captain: show players with WhatsApp
                var relatedPlayers = appData.players.filter(function(p) {
                    return p.captainName === currentUser.username;
                });
                if (relatedPlayers.length > 0) {
                    html += '<div style="margin:15px 0;"><label style="color:#999;font-size:0.8rem;"><i class="fas fa-users"></i> لاعبيك:</label>';
                    for (var rp = 0; rp < relatedPlayers.length; rp++) {
                        var p = relatedPlayers[rp];
                        html += '<div class="player-info-card" style="margin:6px 0;">';
                        html += '<div class="info">';
                        html += '<span class="name">' + p.username + '</span>';
                        html += '<span class="phone"><i class="fas fa-phone"></i> ' + (p.phone || 'غير مسجل') + '</span>';
                        html += '</div>';
                        if (p.phone) {
                            html +=
                                '<button class="whatsapp-small" onclick="window.open(\'https://wa.me/' + p.phone.replace(
                                    /[^0-9]/g, '') + '\',\'_blank\')"><i class="fab fa-whatsapp"></i></button>';
                        }
                        html += '</div>';
                    }
                    html += '</div>';
                }
            }

            if (user) {
                html +=
                    '<div class="settings-item"><label><i class="fas fa-calendar-alt"></i> السن</label><input type="number" value="' +
                    (user.age || '') + '" onchange="updateUserField(\'age\', this.value)" /></div>';
                html +=
                    '<div class="settings-item"><label><i class="fas fa-phone"></i> رقم الهاتف</label><input type="text" value="' +
                    (user.phone || '') + '" onchange="updateUserField(\'phone\', this.value)" /></div>';
                html +=
                    '<div class="settings-item"><label><i class="fas fa-ruler-vertical"></i> الطول (سم)</label><input type="number" value="' +
                    (user.height || '') + '" onchange="updateUserField(\'height\', this.value)" /></div>';
                html +=
                    '<div class="settings-item"><label><i class="fas fa-weight"></i> الوزن (كجم)</label><input type="number" value="' +
                    (user.weight || '') + '" onchange="updateUserField(\'weight\', this.value)" /></div>';
            }

            if (user && user.phone) {
                html +=
                    '<button class="whatsapp-btn" onclick="window.open(\'https://wa.me/' + user.phone.replace(/[^0-9]/g,
                        '') + '\',\'_blank\')"><i class="fab fa-whatsapp"></i> تواصل عبر واتساب</button>';
            }

            html += '<div style="margin:15px 0;">';
            html +=
                '<label style="color:#999;font-size:0.8rem;display:block;margin-bottom:8px;"><i class="fas fa-download"></i> تحميل النشاط كصورة:</label>';
            html +=
                '<button class="export-btn" onclick="exportActivity(\'week\')"><i class="fas fa-calendar-week"></i> هذا الأسبوع</button>';
            html +=
                '<button class="export-btn" onclick="exportActivity(\'month\')"><i class="fas fa-calendar-alt"></i> هذا الشهر</button>';
            html +=
                '<button class="export-btn" onclick="exportActivity(\'year\')"><i class="fas fa-calendar-year"></i> هذه السنة</button>';
            html += '</div>';

            html +=
                '<button class="logout-btn" onclick="logout()"><i class="fas fa-sign-out-alt"></i> تسجيل خروج</button>';

            area.innerHTML = html;
        }

        function updateUserField(field, value) {
            var user = getCurrentUserData();
            if (!user) return;
            user[field] = value;
            saveData();
            showToast('✅ تم التحديث');
        }

        // =============================================
        // 10. EXPORT
        // =============================================
        function exportActivity(period) {
            var user = getCurrentUserData();
            if (!user || !user.workouts) {
                showToast('⚠️ لا توجد بيانات تمارين');
                return;
            }

            var container = document.createElement('div');
            container.style.cssText =
                'background:#0a0a0a;color:#e8e8e8;padding:24px;font-family:sans-serif;direction:rtl;max-width:600px;border-radius:20px;';
            container.id = 'exportContainer';

            var title = '';
            var weeksToShow = [];
            if (period === 'week') {
                title = '📅 نشاط الأسبوع ' + currentWeek;
                weeksToShow = [currentWeek];
            } else if (period === 'month') {
                title = '📅 نشاط الشهر الحالي';
                weeksToShow = [1, 2, 3, 4];
            } else {
                title = '📅 نشاط السنة الحالية';
                weeksToShow = [];
                for (var wi = 1; wi <= 52; wi++) weeksToShow.push(wi);
            }

            container.innerHTML = '<h2 style="color:#ddd;text-align:center;font-weight:300;">' + title +
                '</h2><hr style="border-color:#222;margin:15px 0;" />';

            var hasData = false;
            for (var wIdx = 0; wIdx < weeksToShow.length; wIdx++) {
                var wk = 'week' + weeksToShow[wIdx];
                if (!user.workouts[wk]) continue;
                var dayHtml = '<h3 style="color:#aaa;font-weight:300;">أسبوع ' + weeksToShow[wIdx] + '</h3>';
                for (var dIdx = 0; dIdx < DAYS.length; dIdx++) {
                    var day = DAYS[dIdx];
                    var exs = user.workouts[wk][day] || [];
                    if (exs.length === 0) continue;
                    hasData = true;
                    dayHtml += '<p style="color:#fff;font-weight:600;margin-top:8px;">' + day + ':</p>';
                    for (var eIdx = 0; eIdx < exs.length; eIdx++) {
                        var ex = exs[eIdx];
                        dayHtml += '<p style="color:#999;margin-right:15px;font-size:0.9rem;">• ' + (ex.name || 'تمرين') +
                            ' <span style="color:#666;">|</span> ' + (ex.part || '') + ' <span style="color:#666;">|</span> ' +
                            (ex.sets || 0) + '×' + (ex.reps || 0) + ' <span style="color:#666;">|</span> ' + (ex.note || '') +
                            '</p>';
                    }
                }
                if (dayHtml.includes('أسبوع')) container.innerHTML += dayHtml;
            }

            if (!hasData) {
                container.innerHTML +=
                    '<p style="color:#555;text-align:center;padding:30px;">لا توجد تمارين مسجلة</p>';
            }

            document.body.appendChild(container);
            html2canvas(container, { backgroundColor: '#0a0a0a', scale: 2, useCORS: true }).then(function(canvas) {
                var link = document.createElement('a');
                link.download = 'نشاط_' + period + '_' + new Date().toISOString().slice(0, 10) + '.png';
                link.href = canvas.toDataURL('image/png');
                link.click();
                document.body.removeChild(container);
                showToast('✅ تم تحميل الصورة');
            }).catch(function() {
                document.body.removeChild(container);
                showToast('⚠️ حدث خطأ في التصدير');
            });
        }

        console.log('💪 GYM PLANNER PRO جاهز!');