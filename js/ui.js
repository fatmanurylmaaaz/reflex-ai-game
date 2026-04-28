/*
  ════════════════════════════════════════════════════════════════
    REFLEX AI - UI Modülü (ui.js)

    Bu modül, kullanıcı arayüzü (UI) yönetimini sağlar:
    - Ekranlar arası geçişler (menü, oyun, game over, vb.)
    - HUD güncellemeleri
    - Liderlik tablosu gösterimi
    - Tutorial ve ayarlar ekranları
    - Hata mesajları ve kullanıcı bildirimleri

    Tüm UI işlemleri bu merkezi sınıf üzerinden yönetilir.
  ════════════════════════════════════════════════════════════════
*/

/**
 * UI Sınıfı
 * Kullanıcı arayüzü elemanlarının yönetiminden sorumlu.
 */
class UI {
    /**
     * Constructor - DOM element referanslarını alır
     */
    constructor() {
        // Ekran elementleri
        this.screens = {
            menu: document.getElementById('menu-screen'),
            game: document.getElementById('game-screen'),
            gameOver: document.getElementById('gameover-screen'),
            nameInput: document.getElementById('name-input-container'),
            leaderboard: document.getElementById('leaderboard-screen'),
            tutorial: document.getElementById('tutorial-screen'),
            settings: document.getElementById('settings-screen')
        };

        // HUD elementleri
        this.hud = document.getElementById('hud');

        // Duraklatma modalı
        this.pauseModal = document.getElementById('pause-modal');

        // Hata mesajı elementi
        this.errorElement = null;

        // Aktif ekran
        this.activeScreen = 'menu';
    }

    // ════════════════════════════════════════════════
    // EKRAN YÖNETİMİ
    // ════════════════════════════════════════════════

    /**
     * Belirtilen ekranı göster, diğerlerini gizle
     * @param {string} screenName - Gösterilecek ekran adı
     */
    showScreen(screenName) {
        // Tüm ekranları gizle
        Object.values(this.screens).forEach(screen => {
            if (screen) screen.style.display = 'none';
        });

        // İstenen ekranı göster
        const target = this.screens[screenName];
        if (target) {
            target.style.display = 'flex';
            this.activeScreen = screenName;
        }
        // 
        this.pauseModal.style.display = 'none';

        this.hud.style.display = screenName === 'game' ? 'flex' : 'none';

        if (screenName !== 'game') {
            document.getElementById('combo-bar-container').style.display = 'none';
            document.getElementById('combo-text').style.display = 'none';
        }    

        // HUD'u sadece oyun ekranında göster
        this.hud.style.display = screenName === 'game' ? 'flex' : 'none';

        // Combo bar'ı gizle
        if (screenName !== 'game') {
            document.getElementById('combo-bar-container').style.display = 'none';
            document.getElementById('combo-text').style.display = 'none';
        }
    }

    /**
     * Menü ekranını göster
     */
    showMenu() {
        this.showScreen('menu');
        this.loadMenuStats();

        // Karşılama mesajı
        const settings = storage.getSettings();
        const welcomeEl = document.getElementById('welcome-message');
        if (settings.username) {
            welcomeEl.textContent = `Hoş geldin, ${settings.username}! 👋`;
        } else {
            welcomeEl.textContent = '';
        }
    }

    /**
     * Oyun ekranını göster ve oyunu başlat
     */
    showGame() {
        this.showScreen('game');

        // ESC modal kapalı başlasın
        this.pauseModal.style.display = 'none';

        game.start();
    }

    /**
     * Oyun bitiş ekranını göster
     * @param {Object} stats - Oyun sonuç istatistikleri
     */
    showGameOver(stats) {
        this.showScreen('gameOver');

        // Skor ve istatistikleri göster
        document.getElementById('final-score').textContent = stats.score;
        document.getElementById('final-maxcombo').textContent = stats.maxCombo;
        document.getElementById('final-hits').textContent = stats.hits;
        document.getElementById('final-misses').textContent = stats.misses;
        document.getElementById('final-avgreflex').textContent = stats.avgReflex + 'ms';

        // Rank belirleme
        const rankEl = document.getElementById('final-rank');
        let rank = '';
        if (stats.score >= 2000) rank = '🏆 USTA';
        else if (stats.score >= 1000) rank = '⭐ PROFESYONEL';
        else if (stats.score >= 500) rank = '🔥 YETENEKLİ';
        else if (stats.score >= 200) rank = '🌱 ACEMİ';
        else rank = '💤 UYKUCU';
        rankEl.textContent = rank;

        // Yüksek skor kontrolü
        const highScore = storage.getStats().highScore;
        if (stats.score >= highScore) {
            // Yeni rekor - isim girişi göster
            setTimeout(() => {
                this.screens.gameOver.style.display = 'none'; // GameOver'ı kapat
                this.showNameInput(stats.score);
            }, 1500);
        }
    }

    /**
     * İsim giriş ekranını göster
     * @param {number} score - Kaydedilecek skor
     */
    showNameInput(score) {
        document.getElementById('record-score-display').textContent = score;
        document.getElementById('player-name').value = '';
        document.getElementById('name-error').textContent = '';
        this.screens.nameInput.style.display = 'flex';

        // Input'a odaklan
        setTimeout(() => {
            document.getElementById('player-name').focus();
        }, 100);
    }

    /**
     * İsim giriş ekranını gizle
     */
    hideNameInput() {
        this.screens.nameInput.style.display = 'none';
    }

    /**
     * Liderlik tablosu ekranını göster
     */
    showLeaderboard() {
        this.showScreen('leaderboard');
        this.renderLeaderboard();
    }

    /**
     * Tutorial ekranını göster
     */
    showTutorial() {
        this.showScreen('tutorial');
    }

    /**
     * Ayarlar ekranını göster
     */
    showSettings() {
        this.showScreen('settings');
        this.loadSettings();
    }

    /**
     * Duraklatma modalını göster/gizle
     * @param {boolean} show - Gösterilsin mi?
     */
    showPauseModal(show) {
        this.pauseModal.style.display = show ? 'flex' : 'none';
    }

    // ════════════════════════════════════════════════
    // LİDERLİK TABLOSU
    // ════════════════════════════════════════════════

    /**
     * Liderlik tablosunu render et
     */
    renderLeaderboard() {
        const board = storage.getLeaderboard();
        const tbody = document.getElementById('leaderboard-body');
        const emptyMsg = document.getElementById('leaderboard-empty');

        tbody.innerHTML = '';

        if (board.length === 0) {
            // Boş tablo mesajı
            emptyMsg.style.display = 'block';
            tbody.style.display = 'none';
        } else {
            emptyMsg.style.display = 'none';
            tbody.style.display = 'table-row-group';

            // Her kaydı tabloya ekle
            board.forEach((entry, index) => {
                const row = document.createElement('tr');
                row.className = `rank-${index + 1}`;
                row.innerHTML = `
                    <td>${index + 1}</td>
                    <td>${this.escapeHtml(entry.name)}</td>
                    <td style="font-family: 'Orbitron', sans-serif;">${entry.score}</td>
                    <td>${entry.level || 1}</td>
                    <td style="font-size: 0.85rem; color: #8899aa;">${entry.date}</td>
                `;
                tbody.appendChild(row);
            });
        }
    }

    // ════════════════════════════════════════════════
    // AYARLAR
    // ════════════════════════════════════════════════

    /**
     * Ayarları ekrana yükle
     */
    loadSettings() {
        const settings = storage.getSettings();

        document.getElementById('setting-sound').checked = settings.soundEnabled;
        document.getElementById('setting-music').checked = settings.musicEnabled;
        document.getElementById('setting-particles').checked = settings.particlesEnabled;
        document.getElementById('setting-difficulty').value = settings.difficulty;
        document.getElementById('setting-username').value = settings.username || '';
    }

    /**
     * Ayarları kaydet
     */
    saveSettings() {
        const settings = {
            soundEnabled: document.getElementById('setting-sound').checked,
            musicEnabled: document.getElementById('setting-music').checked,
            particlesEnabled: document.getElementById('setting-particles').checked,
            difficulty: document.getElementById('setting-difficulty').value,
            username: document.getElementById('setting-username').value.trim()
        };

        storage.saveSettings(settings);

        // Ses ve partikül ayarlarını uygula
        audioManager.setSoundEnabled(settings.soundEnabled);
        audioManager.setMusicEnabled(settings.musicEnabled);
        particleSystem.setEnabled(settings.particlesEnabled);

        this.showNotification('Ayarlar kaydedildi! ✅');
    }

    // ════════════════════════════════════════════════
    // MENÜ İSTATİSTİKLERİ
    // ════════════════════════════════════════════════

    /**
     * Menü ekranındaki istatistikleri yükle
     */
    loadMenuStats() {
        const stats = storage.getStats();

        document.getElementById('menu-highscore').textContent = stats.highScore;
        document.getElementById('menu-games').textContent = stats.totalGames;
        document.getElementById('menu-totalclicks').textContent = stats.totalClicks;
    }

    // ════════════════════════════════════════════════
    // HATA YÖNETİMİ
    // ════════════════════════════════════════════════

    /**
     * Kullanıcıya hata mesajı göster
     * @param {string} message - Hata mesajı
     * @param {string} targetId - Hedef element ID'si (opsiyonel)
     */
    showError(message, targetId = null) {
        if (targetId) {
            const el = document.getElementById(targetId);
            if (el) el.textContent = message;
        } else {
            console.error('[UI Error]', message);
        }
    }

    /**
     * Hata mesajını temizle
     * @param {string} targetId - Hedef element ID'si
     */
    clearError(targetId) {
        const el = document.getElementById(targetId);
        if (el) el.textContent = '';
    }

    /**
     * Başarı bildirimi göster
     * @param {string} message - Bildirim mesajı
     */
    showNotification(message) {
        // Basit console bildirimi (geliştirilebilir)
        console.log('[Notification]', message);
    }

    // ════════════════════════════════════════════════
    // YARDIMCI METODLAR
    // ════════════════════════════════════════════════

    /**
     * HTML karakterlerini escape et (XSS koruması)
     * @param {string} text - Ham metin
     * @returns {string} - Güvenli metin
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Tüm verileri sıfırla
     */
    resetAllData() {
        if (confirm('Tüm oyun verileri silinecek! Emin misiniz?')) {
            storage.clearAll();
            this.loadMenuStats();
            this.showNotification('Tüm veriler silindi! 🗑️');
            return true;
        }
        return false;
    }
}

// Global UI instance'ı
const ui = new UI();
