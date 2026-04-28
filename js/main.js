/*
  ════════════════════════════════════════════════════════════════
    REFLEX AI - Main Modülü (main.js)

    Bu modül, uygulamanın giriş noktasıdır (entry point).
    Tüm event listener'ları bağlar, modülleri başlatır ve
    uygulama yaşam döngüsünü yönetir.

    Çalışma sırası:
    1. DOMContentLoaded event'i beklenir
    2. Modüller başlatılır (Audio, Storage, Particles)
    3. Event listener'lar bağlanır
    4. Menü ekranı gösterilir
  ════════════════════════════════════════════════════════════════
*/

/**
 * Uygulamayı başlat
 * DOM tamamen yüklendikten sonra çalışır.
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('[Main] REFLEX AI başlatılıyor...');

    // ════════════════════════════════════════════════
    // 1. MODÜLLERİ BAŞLAT
    // ════════════════════════════════════════════════

    // AudioContext'i başlat (kullanıcı etkileşimi gerekebilir)
    audioManager.init();

    // Ayarları yükle
    const settings = storage.getSettings();
    audioManager.setSoundEnabled(settings.soundEnabled);
    audioManager.setMusicEnabled(settings.musicEnabled);
    particleSystem.setEnabled(settings.particlesEnabled);

    // Arka plan parçacıklarını başlat
    const bgCanvas = document.getElementById('bg-particles');
    if (bgCanvas) {
        bgCanvas.width = window.innerWidth;
        bgCanvas.height = window.innerHeight;
        particleSystem.initBackground(80, bgCanvas.width, bgCanvas.height);
        animateBackground();
    }

    // ════════════════════════════════════════════════
    // 2. EVENT LISTENER'LARI BAĞLA
    // ════════════════════════════════════════════════

    // --- MENÜ BUTONLARI ---

    // Başla butonu
    const btnStart = document.getElementById('btn-start');
    if (btnStart) {
        btnStart.addEventListener('click', function() {
            audioManager.play('click');
            ui.showGame();
        });
    }

    // Nasıl Oynanır butonu
    const btnTutorial = document.getElementById('btn-tutorial');
    if (btnTutorial) {
        btnTutorial.addEventListener('click', function() {
            audioManager.play('click');
            ui.showTutorial();
        });
    }

    // Liderlik Tablosu butonu
    const btnLeaderboard = document.getElementById('btn-leaderboard');
    if (btnLeaderboard) {
        btnLeaderboard.addEventListener('click', function() {
            audioManager.play('click');
            ui.showLeaderboard();
        });
    }

    // Ayarlar butonu
    const btnSettings = document.getElementById('btn-settings');
    if (btnSettings) {
        btnSettings.addEventListener('click', function() {
            audioManager.play('click');
            ui.showSettings();
        });
    }

    // --- OYUN BİTİŞ BUTONLARI ---

    // Tekrar Oyna butonu
    const btnRestart = document.getElementById('btn-restart');
    if (btnRestart) {
        btnRestart.addEventListener('click', function() {
            audioManager.play('click');
            game.stop();
            ui.showGame();
        });
    }

    // Ana Menü butonu (game over)
    const btnMenu = document.getElementById('btn-menu');
    if (btnMenu) {
        btnMenu.addEventListener('click', function() {
            audioManager.play('click');
            ui.showMenu();
        });
    }

    // --- İSİM GİRİŞİ BUTONLARI ---

    // Kaydet butonu
    const btnSave = document.getElementById('btn-save');
    if (btnSave) {
        btnSave.addEventListener('click', function() {
            saveScore();
        });
    }

    // Atla butonu
    const btnSkip = document.getElementById('btn-skip');
    if (btnSkip) {
        btnSkip.addEventListener('click', function() {
            audioManager.play('click');
            ui.hideNameInput();
            ui.showLeaderboard();
        });
    }

    // İsim input'unda Enter tuşu
    const playerNameInput = document.getElementById('player-name');
    if (playerNameInput) {
        playerNameInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                saveScore();
            }
        });
    }

    // --- LİDERLİK TABLOSU BUTONLARI ---

    // Geri Dön butonu (leaderboard)
    const btnBack = document.getElementById('btn-back');
    if (btnBack) {
        btnBack.addEventListener('click', function() {
            audioManager.play('click');
            ui.showMenu();
        });
    }

    // --- TUTORIAL BUTONLARI ---

    // Geri Dön butonu (tutorial)
    const btnTutorialBack = document.getElementById('btn-tutorial-back');
    if (btnTutorialBack) {
        btnTutorialBack.addEventListener('click', function() {
            audioManager.play('click');
            ui.showMenu();
        });
    }

    // --- AYARLAR BUTONLARI ---

    // Kaydet butonu (ayarlar)
    const btnSettingsSave = document.getElementById('btn-settings-save');
    if (btnSettingsSave) {
        btnSettingsSave.addEventListener('click', function() {
            audioManager.play('click');
            ui.saveSettings();
        });
    }

    // Geri Dön butonu (ayarlar)
    const btnSettingsBack = document.getElementById('btn-settings-back');
    if (btnSettingsBack) {
        btnSettingsBack.addEventListener('click', function() {
            audioManager.play('click');
            ui.showMenu();
        });
    }

    // Verileri Sıfırla butonu
    const btnResetData = document.getElementById('btn-reset-data');
    if (btnResetData) {
        btnResetData.addEventListener('click', function() {
            audioManager.play('click');
            if (ui.resetAllData()) {
                ui.showMenu();
            }
        });
    }

    // --- DURAKLATMA MODAL BUTONLARI ---

    // Devam Et butonu
    const btnResume = document.getElementById('btn-resume');
    if (btnResume) {
        btnResume.addEventListener('click', function() {
            audioManager.play('click');
            const isPaused = game.togglePause();
            ui.showPauseModal(isPaused);
        });
    }

    // Ana Menü butonu (pause)
    const btnPauseMenu = document.getElementById('btn-pause-menu');
    if (btnPauseMenu) {
        btnPauseMenu.addEventListener('click', function() {
            audioManager.play('click');
            game.stop();
            ui.showPauseModal(false);
            ui.showMenu();
        });
    }

    // ════════════════════════════════════════════════
    // 3. KLAVYE KISAYOLLARI
    // ════════════════════════════════════════════════

    document.addEventListener('keydown', function(e) {
        // ESC tuşu - Duraklat / Devam Et
        if (e.key === 'Escape') {
            if (game.running) {
                const isPaused = game.togglePause();
                ui.showPauseModal(isPaused);
            }
        }
    });

    // ════════════════════════════════════════════════
    // 4. PENCERE EVENT'LERİ
    // ════════════════════════════════════════════════

    // Sayfa görünürlüğü değiştiğinde (sekme değiştirme vb.)
    document.addEventListener('visibilitychange', function() {
        if (document.hidden && game.running && !game.paused) {
            // Sekte değiştirildiğinde otomatik duraklat
            const isPaused = game.togglePause();
            ui.showPauseModal(isPaused);
        }
    });

    // ════════════════════════════════════════════════
    // 5. BAŞLANGIÇ
    // ════════════════════════════════════════════════

    // Menü ekranını göster
    ui.showMenu();

    console.log('[Main] REFLEX AI başarıyla başlatıldı!');
});

/**
 * Skoru liderlik tablosuna kaydet
 */
function saveScore() {
    const nameInput = document.getElementById('player-name');
    const errorEl = document.getElementById('name-error');
    const name = nameInput.value.trim();

    // Hata kontrolü - boş isim
    if (!name) {
        errorEl.textContent = 'Lütfen bir isim girin!';
        nameInput.focus();
        return;
    }

    // Hata kontrolü - çok kısa isim
    if (name.length < 2) {
        errorEl.textContent = 'İsim en az 2 karakter olmalı!';
        nameInput.focus();
        return;
    }

    // Hata kontrolü - geçersiz karakterler
    const invalidChars = /[<>"'&]/;
    if (invalidChars.test(name)) {
        errorEl.textContent = 'İsimde geçersiz karakterler var!';
        nameInput.focus();
        return;
    }

    // Başarılı - skoru kaydet
    ui.clearError('name-error');
    audioManager.play('click');

    const result = game.getResult();
    storage.addToLeaderboard({
        name: name,
        score: result.score,
        level: result.level,
        date: new Date().toLocaleDateString('tr-TR')
    });

    ui.hideNameInput();
    ui.showLeaderboard();
}

/**
 * Arka plan parçacıklarını animasyon döngüsü
 * requestAnimationFrame ile sürekli çalışır.
 */
function animateBackground() {
    const bgCanvas = document.getElementById('bg-particles');
    if (!bgCanvas) return;

    const ctx = bgCanvas.getContext('2d');
    ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);

    // Partikül sistemini güncelle ve çiz
    particleSystem.updateAndDraw(ctx, 'bg');

    // Sonraki frame
    requestAnimationFrame(animateBackground);
}

window.addEventListener('resize', function() {
    const bgCanvas = document.getElementById('bg-particles');
    if (bgCanvas) {
        bgCanvas.width = window.innerWidth;
        bgCanvas.height = window.innerHeight;
    }
});