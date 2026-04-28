/*
  ════════════════════════════════════════════════════════════════
    REFLEX AI - Storage Modülü (storage.js)

    Bu modül, LocalStorage API kullanarak oyun verilerinin
    kalıcı olarak saklanmasını sağlar. Skorlar, ayarlar ve
    istatistikler burada yönetilir.

    LocalStorage: Tarayıcıda anahtar-değer çiftleri şeklinde
    veri saklayan Web Storage API'sidir. Sayfa kapatılsa bile
    veriler korunur.
  ════════════════════════════════════════════════════════════════
*/

/**
 * StorageManager Sınıfı
 * Oyun verilerinin LocalStorage'da saklanması ve yönetilmesi
 * için kullanılan merkezi sınıf.
 */
class StorageManager {
    /**
     * Constructor - varsayılan değerleri ayarlar
     */
    constructor() {
        // LocalStorage anahtar önekleri - çakışmayı önler
        this.PREFIX = 'reflex_ai_';

        // Varsayılan ayarlar
        this.defaultSettings = {
            soundEnabled: true,      // Ses efektleri açık
            musicEnabled: false,     // Arka plan müziği kapalı
            particlesEnabled: true,  // Partikül efektleri açık
            difficulty: 'normal',    // Başlangıç zorluğu
            username: ''             // Kullanıcı adı
        };

        // Varsayılan istatistikler
        this.defaultStats = {
            highScore: 0,            // En yüksek skor
            totalGames: 0,           // Toplam oynanan oyun
            totalClicks: 0,          // Toplam tıklama sayısı
            totalHits: 0,            // Toplam doğru tıklama
            totalMisses: 0,          // Toplam kaçırma
            bestCombo: 0,            // En yüksek combo
            bestReflex: 9999,        // En iyi refleks süresi (ms)
            totalPlayTime: 0         // Toplam oynama süresi (saniye)
        };
    }

    // ════════════════════════════════════════════════
    // GENEL YARDIMCI METODLAR
    // ════════════════════════════════════════════════

    /**
     * LocalStorage'a veri kaydet
     * @param {string} key - Anahtar adı
     * @param {any} value - Kaydedilecek veri (otomatik JSON stringify)
     */
    set(key, value) {
        try {
            localStorage.setItem(this.PREFIX + key, JSON.stringify(value));
        } catch (e) {
            console.error('Storage set error:', e);
            // LocalStorage dolu olabilir
            this.showError('Veri kaydedilemedi. Depolama alanı dolu olabilir.');
        }
    }

    /**
     * LocalStorage'dan veri oku
     * @param {string} key - Anahtar adı
     * @param {any} defaultValue - Varsayılan değer (veri yoksa döner)
     * @returns {any} - Okunan veri veya varsayılan değer
     */
    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(this.PREFIX + key);
            return item !== null ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.error('Storage get error:', e);
            return defaultValue;
        }
    }

    /**
     * LocalStorage'dan veri sil
     * @param {string} key - Silinecek anahtar adı
     */
    remove(key) {
        try {
            localStorage.removeItem(this.PREFIX + key);
        } catch (e) {
            console.error('Storage remove error:', e);
        }
    }

    /**
     * Tüm oyun verilerini temizle
     */
    clearAll() {
        try {
            // Sadece bizim prefix'li anahtarları sil
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.PREFIX)) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
        } catch (e) {
            console.error('Storage clear error:', e);
        }
    }

    // ════════════════════════════════════════════════
    // AYARLAR YÖNETİMİ
    // ════════════════════════════════════════════════

    /**
     * Kullanıcı ayarlarını getir
     * @returns {Object} - Mevcut ayarlar
     */
    getSettings() {
        return this.get('settings', { ...this.defaultSettings });
    }

    /**
     * Kullanıcı ayarlarını kaydet
     * @param {Object} settings - Yeni ayarlar objesi
     */
    saveSettings(settings) {
        this.set('settings', settings);
    }

    /**
     * Tek bir ayarı güncelle
     * @param {string} key - Ayar anahtarı
     * @param {any} value - Yeni değer
     */
    updateSetting(key, value) {
        const settings = this.getSettings();
        settings[key] = value;
        this.saveSettings(settings);
    }

    // ════════════════════════════════════════════════
    // İSTATİSTİKLER YÖNETİMİ
    // ════════════════════════════════════════════════

    /**
     * Oyun istatistiklerini getir
     * @returns {Object} - Mevcut istatistikler
     */
    getStats() {
        return this.get('stats', { ...this.defaultStats });
    }

    /**
     * Oyun istatistiklerini kaydet
     * @param {Object} stats - Yeni istatistikler
     */
    saveStats(stats) {
        this.set('stats', stats);
    }

    /**
     * Oyun sonrası istatistikleri güncelle
     * @param {Object} gameResult - Oyun sonuç verileri
     */
    updateStats(gameResult) {
        const stats = this.getStats();

        // Toplam oyun sayısı
        stats.totalGames++;

        // Toplam tıklama
        stats.totalClicks += gameResult.totalClicks || 0;
        stats.totalHits += gameResult.hits || 0;
        stats.totalMisses += gameResult.misses || 0;

        // En yüksek skor kontrolü
        if (gameResult.score > stats.highScore) {
            stats.highScore = gameResult.score;
        }

        // En yüksek combo kontrolü
        if (gameResult.maxCombo > stats.bestCombo) {
            stats.bestCombo = gameResult.maxCombo;
        }

        // En iyi refleks kontrolü
        if (gameResult.avgReflex && gameResult.avgReflex < stats.bestReflex) {
            stats.bestReflex = gameResult.avgReflex;
        }

        // Oynama süresi
        if (gameResult.playTime) {
            stats.totalPlayTime += gameResult.playTime;
        }

        this.saveStats(stats);
        return stats;
    }

    // ════════════════════════════════════════════════
    // LİDERLİK TABLOSU YÖNETİMİ
    // ════════════════════════════════════════════════

    /**
     * Liderlik tablosunu getir
     * @returns {Array} - Skor listesi (sıralı)
     */
    getLeaderboard() {
        return this.get('leaderboard', []);
    }

    /**
     * Liderlik tablosuna yeni skor ekle
     * @param {Object} entry - {name, score, level, date} formatında
     * @returns {Array} - Güncellenmiş liderlik tablosu
     */
    addToLeaderboard(entry) {
        // Giriş doğrulama
        if (!entry.name || typeof entry.score !== 'number') {
            console.error('Invalid leaderboard entry');
            return this.getLeaderboard();
        }

        const board = this.getLeaderboard();

        let cleanName = entry.name.trim().substring(0, 15);
        if (!cleanName) cleanName = 'Anonim';
        
        // Yeni kaydı ekle
        board.push({
            name: cleanName,
            score: Math.max(0, entry.score),
            level: entry.level || 1,
            date: entry.date || new Date().toLocaleDateString('tr-TR'),
            timestamp: Date.now() // Sıralama için
        });

        // Skora göre azalan sırala
        board.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return b.timestamp - a.timestamp; // aynı skorda yeni olan üstte
        });

        // Sadece top 10 tut
        const top10 = board.slice(0, 10);

        this.set('leaderboard', top10);
        return top10;
    }

    /**
     * Liderlik tablosunu temizle
     */
    clearLeaderboard() {
        this.remove('leaderboard');
    }

    // ════════════════════════════════════════════════
    // HATA YÖNETİMİ
    // ════════════════════════════════════════════════

    /**
     * Kullanıcıya hata mesajı göster
     * @param {string} message - Hata mesajı
     */
    showError(message) {
        console.error('[Storage Error]', message);
        // Gerekirse UI üzerinden gösterilebilir
    }

    /**
     * LocalStorage kullanılabilirliğini kontrol et
     * @returns {boolean} - Kullanılabilir mi?
     */
    isAvailable() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }
}

// Global StorageManager instance'ı oluştur
const storage = new StorageManager();
