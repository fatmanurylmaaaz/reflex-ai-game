/*
  ════════════════════════════════════════════════════════════════
    REFLEX AI - Game Modülü (game.js)

    Bu modül, oyunun ana motorunu ve mantığını içerir:
    - HTML5 Canvas API ile oyun objelerinin çizimi
    - AI zorluk ayarı (adaptif zorluk sistemi)
    - Skor, combo, seviye ve can sistemi
    - Oyun döngüsü (game loop)
    - Objelerin spawn, yaşam süresi ve çarpışma kontrolü

    Canvas API, tarayıcıda 2D grafik çizmek için kullanılan
    güçlü bir JavaScript API'sidir.
  ════════════════════════════════════════════════════════════════
*/

/**
 * Game Sınıfı
 * Oyunun ana motoru - tüm oyun mantığı ve render işlemleri
 * bu sınıfta yönetilir.
 */
class Game {
    /**
     * Constructor - oyun değişkenlerini başlatır
     */
    constructor() {
        // Canvas elementleri
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        // Oyun durumu
        this.running = false;
        this.paused = false;
        this.animationId = null;
        this.lastFrameTime = 0;

        // Skor ve istatistikler
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.lives = 3;
        this.level = 1;
        this.hits = 0;
        this.misses = 0;
        this.totalClicks = 0;
        this.reactionTimes = []; // AI için refleks verisi
        this.startTime = 0;
        this.playTime = 0;

        // Combo sistemi
        this.comboTimer = null;
        this.comboTimeLeft = 0;
        this.COMBO_TIMEOUT = 2000; // Combo süresi (ms)

        // Spawn sistemi
        this.objects = [];        // Aktif oyun objeleri
        this.lastSpawnTime = 0;
        this.spawnInterval = 1500; // İlk spawn aralığı (ms)
        this.objectLifetime = 2500; // Objelerin ekranda kalma süresi
        this.spawnTimer = null;

        // AI Zorluk parametreleri
        this.aiDifficulty = 1.0;  // AI zorluk çarpanı
        this.avgReactionTime = 800; // Ortalama refleks süresi (ms)
        this.playerSkill = 0.5;   // Oyuncu becerisi (0-1 arası)

        // Seviye atlama kontrolü
        this.lastLevel = 1;

        // Ayarlar
        this.settings = {
            particlesEnabled: true,
            difficulty: 'normal'
        };

        // Canvas boyutlandırma
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // Tıklama event listener'ları
        this._bindClickEvents();
    }

    /**
     * Canvas boyutlarını pencereye göre ayarla
     * Responsive tasarım için önemli
     */
    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    /**
     * Tıklama event listener'larını bağla
     * Hem mouse hem touch desteği
     */
    _bindClickEvents() {
        // Mouse tıklama
        this.canvas.addEventListener('mousedown', (e) => this.handleClick(e));

        // Touch desteği (mobil cihazlar için)
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.handleClick({ clientX: touch.clientX, clientY: touch.clientY });
        }, { passive: false });
    }

    /**
     * Oyun objesi tipleri
     * Her tip farklı şekil, renk ve puan değerine sahip
     */
    get OBJECT_TYPES() {
        return [
            { name: 'circle',   color: '#00ffcc', glow: '#00ffcc', points: 10,  radius: 35 },
            { name: 'square',   color: '#ff3366', glow: '#ff3366', points: 15,  radius: 35 },
            { name: 'triangle', color: '#ffaa00', glow: '#ffaa00', points: 20,  radius: 35 },
            { name: 'diamond',  color: '#aa66ff', glow: '#aa66ff', points: 25,  radius: 35 },
            { name: 'star',     color: '#00aaff', glow: '#00aaff', points: 30,  radius: 40 }
        ];
    }

    /**
     * Başlangıç zorluğuna göre ayarları uygula
     */
    applyDifficultyPreset() {
        const presets = {
            easy:   { spawnInterval: 2000, objectLifetime: 3000, aiDifficulty: 0.3 },
            normal: { spawnInterval: 1500, objectLifetime: 2500, aiDifficulty: 0.5 },
            hard:   { spawnInterval: 1000, objectLifetime: 1800, aiDifficulty: 0.8 }
        };

        const preset = presets[this.settings.difficulty] || presets.normal;
        this.spawnInterval = preset.spawnInterval;
        this.objectLifetime = preset.objectLifetime;
        this.aiDifficulty = preset.aiDifficulty;
    }

    /**
     * Oyunu başlat
     */
    start() {
        // Ayarları yükle
        const savedSettings = storage.getSettings();
        this.settings.particlesEnabled = savedSettings.particlesEnabled;
        this.settings.difficulty = savedSettings.difficulty;

        // Başlangıç zorluğunu uygula
        this.applyDifficultyPreset();

        // Oyun değişkenlerini sıfırla
        this.running = true;
        this.paused = false;
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.lives = 3;
        this.level = 1;
        this.lastLevel = 1;
        this.hits = 0;
        this.misses = 0;
        this.totalClicks = 0;
        this.reactionTimes = [];
        this.objects = [];
        this.startTime = Date.now();
        this.playTime = 0;
        this.comboTimeLeft = 0;

        // Partikül sistemini temizle
        particleSystem.clear();

        // İlk objeyi hemen spawnla
        this.spawnObject();

        // Spawn döngüsünü başlat
        this._scheduleNextSpawn();

        // Oyun döngüsünü başlat
        this.lastFrameTime = performance.now();
        this.gameLoop();

        // Ses efekti
        audioManager.play('gameStart');

        console.log('[Game] Oyun başlatıldı - Zorluk:', this.settings.difficulty);
    }

    /**
     * Oyunu durdur
     */
    stop() {
        this.running = false;
        this.paused = false;

        // Animasyonu iptal et
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }

        // Spawn timer'ı temizle
        if (this.spawnTimer) {
            clearTimeout(this.spawnTimer);
            this.spawnTimer = null;
        }

        // Oynama süresini hesapla
        this.playTime = Math.floor((Date.now() - this.startTime) / 1000);

        console.log('[Game] Oyun durduruldu. Skor:', this.score);
    }

    /**
     * Oyunu duraklat / devam ettir
     */
    togglePause() {
        if (!this.running) return;

        this.paused = !this.paused;

        if (this.paused) {
            // Duraklat
            cancelAnimationFrame(this.animationId);
            if (this.spawnTimer) clearTimeout(this.spawnTimer);
        } else {
            // Devam ettir
            this.lastFrameTime = performance.now();
            this.gameLoop();
            this._scheduleNextSpawn();
        }

        return this.paused;
    }

    /**
     * Sonraki spawn'ı planla
     */
    _scheduleNextSpawn() {
        if (!this.running || this.paused) return;

        const nextInterval = this.spawnInterval * (0.7 + Math.random() * 0.6);
        this.spawnTimer = setTimeout(() => {
            this.spawnObject();
            this._scheduleNextSpawn();
        }, nextInterval);
    }

    /**
     * Yeni oyun objesi oluştur (spawn)
     */
    spawnObject() {
        if (!this.running || this.paused) return;

        // Maksimum obje sayısı (seviyeye göre artar)
        const maxObjects = Math.min(3 + Math.floor(this.level / 2), 8);

        if (this.objects.length < maxObjects) {
            this.objects.push(new GameObject(this.canvas, this.level, this.objectLifetime));
        }
    }

    /**
     * Tıklama olayını işle
     * @param {MouseEvent|TouchEvent} e - Event objesi
     */
    handleClick(e) {
        if (!this.running || this.paused) return;

        // Canvas koordinatlarını hesapla
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        this.totalClicks++;
        let hit = false;

        // Ters sırada kontrol et (en üstteki obje önce)
        for (let i = this.objects.length - 1; i >= 0; i--) {
            const obj = this.objects[i];

            if (!obj.clicked && obj.isHit(mx, my)) {
                hit = true;
                obj.clicked = true;

                // Reaksiyon zamanını kaydet (AI için)
                const reactionTime = Date.now() - obj.createdAt;
                this.reactionTimes.push(reactionTime);

                // Combo güncelle
                this.combo++;
                if (this.combo > this.maxCombo) {
                    this.maxCombo = this.combo;
                }
                this.comboTimeLeft = this.COMBO_TIMEOUT;

                // Skor hesaplama - combo çarpanı uygula
                const comboMultiplier = 1 + (this.combo - 1) * 0.5;
                const points = Math.floor(obj.type.points * comboMultiplier);
                this.score += points;
                this.hits++;

                // Partikül efekti
                if (this.settings.particlesEnabled) {
                    particleSystem.createExplosion(obj.x, obj.y, obj.type.color, 20);
                }

                // Yüzen skor metni
                let text = `+${points}`;
                let textSize = Math.min(16 + this.combo * 2, 48);

                if (this.combo >= 5) {
                    text = `🔥 +${points}`;
                    audioManager.play('combo');
                }
                if (this.combo >= 10) {
                    text = `⚡ MEGA +${points}`;
                    audioManager.play('megaCombo');
                }
                if (this.combo >= 20) {
                    text = `👑 GODLIKE +${points}`;
                }

                particleSystem.addFloatingText(obj.x, obj.y - 20, text, obj.type.color, textSize);

                // Özel combo bildirimleri
                if (this.combo >= 5 && this.combo % 5 === 0) {
                    particleSystem.addFloatingText(
                        this.canvas.width / 2, 
                        this.canvas.height / 2, 
                        `${this.combo} COMBO!`, 
                        '#ffaa00', 
                        36
                    );
                }

                break; // Sadece bir objeye tıkla
            }
        }

        if (!hit) {
            // Boş yere tıklama - combo reset
            this.combo = 0;
            this.comboTimeLeft = 0;
            particleSystem.addFloatingText(mx, my, 'MISS', '#ff3366', 16);
            audioManager.play('click');
        } else {
            // Başarılı tıklama sesi
            audioManager.play('hit');
        }
    }

    /**
     * Ana oyun döngüsü (Game Loop)
     * requestAnimationFrame ile ~60 FPS çalışır
     */
    gameLoop() {
        if (!this.running || this.paused) return;

        // Delta time hesaplama (pürüzsüz animasyon için)
        const now = performance.now();
        const deltaTime = now - this.lastFrameTime;
        this.lastFrameTime = now;

        // Canvas'ı temizle
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Combo timer güncelle
        if (this.combo > 1) {
            this.comboTimeLeft -= deltaTime;
            if (this.comboTimeLeft <= 0) {
                this.combo = 0;
                this.comboTimeLeft = 0;
            }
        }

        // Objeleri güncelle ve çiz
        this.objects = this.objects.filter(obj => {
            const dead = obj.update();

            // Süre doldu - kaçırma
            if (obj.dying && !obj.clicked && obj.dieProgress >= 1) {
                this.lives--;
                this.misses++;
                this.combo = 0;
                this.comboTimeLeft = 0;

                // Efektler
                if (this.settings.particlesEnabled) {
                    particleSystem.createExplosion(obj.x, obj.y, '#ff3366', 8);
                }
                particleSystem.addFloatingText(obj.x, obj.y, 'KAÇIRMA!', '#ff3366', 18);

                // Ekran sarsıntısı
                document.body.classList.add('shake');
                setTimeout(() => document.body.classList.remove('shake'), 400);

                // Ses efekti
                audioManager.play('miss');
                if (this.lives <= 0) {
                    audioManager.play('lifeLost');
                }

                // Oyun bitti mi?
                if (this.lives <= 0) {
                    setTimeout(() => this.gameOver(), 500);
                }
            }

            // Objeyi çiz (hâlâ yaşıyorsa)
            if (!dead) obj.draw(this.ctx);

            return !dead;
        });

        // Partikül sistemini güncelle
        particleSystem.updateAndDraw(this.ctx, 'game');

        // AI zorluk ayarını güncelle
        this.updateAI();

        // HUD'u güncelle
        this.updateHUD();

        // Sonraki frame'i planla
        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }

    /**
     * AI Zorluk Ayarı
     * Oyuncunun refleks süresine göre zorluğu dinamik olarak ayarlar.
     * Bu, oyunun her oyuncu için kişiselleştirilmiş bir deneyim
     * sunmasını sağlar.
     */
    updateAI() {
        if (this.reactionTimes.length < 3) return; // Yeterli veri yok

        // Son 10 reaksiyon zamanının ortalaması
        const recent = this.reactionTimes.slice(-10);
        this.avgReactionTime = recent.reduce((a, b) => a + b, 0) / recent.length;

        // Refleks skoru: 200ms = çok iyi (1.0), 1000ms = kötü (0.0)
        this.playerSkill = Math.max(0, Math.min(1, (1000 - this.avgReactionTime) / 800));

        // AI zorluğu: Player skill arttıkça daha zor
        this.aiDifficulty = 0.5 + this.playerSkill * 1.5;

        // Spawn hızı (daha hızlı = daha zor)
        const baseSpawn = this.settings.difficulty === 'easy' ? 2000 : 
                          this.settings.difficulty === 'hard' ? 1000 : 1500;
        const minSpawn = 350;
        this.spawnInterval = Math.max(minSpawn, baseSpawn - (this.aiDifficulty - 0.5) * 900);

        // Objelerin ekranda kalma süresi (daha kısa = daha zor)
        const baseLifetime = this.settings.difficulty === 'easy' ? 3000 : 
                             this.settings.difficulty === 'hard' ? 1800 : 2500;
        const minLifetime = 600;
        this.objectLifetime = Math.max(minLifetime, baseLifetime - (this.aiDifficulty - 0.5) * 1400);

        // Seviye hesaplama - skora göre sabit ilerleme
        const newLevel = Math.floor(this.score / 1000) + 1;

        if (newLevel > this.level) {
            this.level = newLevel;
            this.lastLevel = newLevel;
            this.onLevelUp(newLevel);
        }
    }

    /**
     * Seviye atlama callback'i
     * @param {number} newLevel - Yeni seviye
     */
    onLevelUp(newLevel) {
        // Seviye atlama bildirimi
        const notif = document.getElementById('level-up-notification');
        const text = document.getElementById('level-up-text');
        text.textContent = `Seviye ${newLevel}`;
        notif.style.display = 'block';

        // Ses efekti
        audioManager.play('levelUp');

        // 2 saniye sonra gizle
        setTimeout(() => {
            notif.style.display = 'none';
        }, 2000);
    }

    /**
     * HUD'u güncelle
     */
    updateHUD() {
        document.getElementById('hud-score').textContent = this.score;
        document.getElementById('hud-combo').textContent = 'x' + (this.combo > 1 ? this.combo : 1);
        document.getElementById('hud-level').textContent = this.level;

        // Refleks süresini göster
        const reflexText = this.avgReactionTime < 9999 
            ? Math.round(this.avgReactionTime) + 'ms' 
            : '---';
        document.getElementById('hud-reflex').textContent = reflexText;

        // Canları emoji olarak göster
        let hearts = '';
        for (let i = 0; i < this.lives; i++) hearts += '❤️';
        for (let i = this.lives; i < 3; i++) hearts += '🖤';
        document.getElementById('hud-lives').textContent = hearts;

        // Combo bar
        const comboBar = document.getElementById('combo-bar-container');
        const comboText = document.getElementById('combo-text');
        if (this.combo > 1) {
            comboBar.style.display = 'block';
            comboText.style.display = 'block';
            comboText.textContent = `🔥 COMBO x${this.combo}!`;
            const progress = Math.max(0, this.comboTimeLeft / this.COMBO_TIMEOUT);
            document.getElementById('combo-bar').style.width = (progress * 100) + '%';
        } else {
            comboBar.style.display = 'none';
            comboText.style.display = 'none';
        }
    }

    /**
     * Oyun bitti - sonuç ekranını göster
     */
    gameOver() {
        this.stop();

        // Ses efekti
        audioManager.play('gameOver');
        audioManager.stopMusic();

        // İstatistikleri kaydet
        const stats = {
            score: this.score,
            maxCombo: this.maxCombo,
            hits: this.hits,
            misses: this.misses,
            totalClicks: this.totalClicks,
            avgReflex: this.avgReactionTime < 9999 ? Math.round(this.avgReactionTime) : 0,
            playTime: this.playTime
        };

        storage.updateStats(stats);

        // UI'yi güncelle
        ui.showGameOver(stats);
    }

    /**
     * Oyun sonuç verilerini getir
     * @returns {Object} - Oyun sonuç objesi
     */
    getResult() {
        return {
            score: this.score,
            maxCombo: this.maxCombo,
            hits: this.hits,
            misses: this.misses,
            totalClicks: this.totalClicks,
            avgReflex: this.avgReactionTime < 9999 ? Math.round(this.avgReactionTime) : 0,
            playTime: this.playTime,
            level: this.level
        };
    }
}

/**
 * GameObject Sınıfı
 * Ekranda beliren ve tıklanabilen oyun objeleri.
 * Her obje farklı şekil, renk ve puan değerine sahiptir.
 */
class GameObject {
    /**
     * Constructor
     * @param {HTMLCanvasElement} canvas - Oyun canvas'ı
     * @param {number} level - Mevcut seviye
     * @param {number} lifetime - Objeyn ekranda kalma süresi (ms)
     */
    constructor(canvas, level, lifetime) {
        // Rastgele pozisyon (kenarlardan uzak)
        const margin = 80;
        this.x = margin + Math.random() * (canvas.width - margin * 2);
        this.y = margin + Math.random() * (canvas.height - margin * 2);

        // Objey tipini belirle (seviyeye göre)
        const types = [
            { name: 'circle',   color: '#00ffcc', glow: '#00ffcc', points: 10,  radius: 35 },
            { name: 'square',   color: '#ff3366', glow: '#ff3366', points: 15,  radius: 35 },
            { name: 'triangle', color: '#ffaa00', glow: '#ffaa00', points: 20,  radius: 35 },
            { name: 'diamond',  color: '#aa66ff', glow: '#aa66ff', points: 25,  radius: 35 },
            { name: 'star',     color: '#00aaff', glow: '#00aaff', points: 30,  radius: 40 }
        ];

        // Seviye arttıkça daha zor objeler çıkar
        const maxTypeIndex = Math.min(level - 1, types.length - 1);
        if (level > 1 && Math.random() < 0.35) {
            this.type = types[Math.floor(Math.random() * (maxTypeIndex + 1))];
        } else {
            this.type = types[0]; // İlk seviyede daire
        }

        this.radius = this.type.radius;
        this.createdAt = Date.now();
        this.lifetime = lifetime;

        // Animasyon değişkenleri
        this.scale = 0;           // Spawn animasyonu için
        this.maxScale = 1;
        this.pulsePhase = Math.random() * Math.PI * 2;
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.025;

        // Durum değişkenleri
        this.clicked = false;
        this.dying = false;
        this.dieProgress = 0;
    }

    /**
     * Objeyi güncelle
     * @returns {boolean} - Objey hâlâ yaşıyor mu?
     */
    update() {
        // Tıklandıysa ölüm animasyonu
        if (this.clicked) {
            this.dieProgress += 0.08;
            this.scale = 1 + this.dieProgress * 0.5;
            return this.dieProgress >= 1;
        }

        // Spawn animasyonu (büyüme)
        if (this.scale < this.maxScale) {
            this.scale += 0.08;
            if (this.scale > this.maxScale) this.scale = this.maxScale;
        }

        // Dönüş ve pulse animasyonu
        this.rotation += this.rotationSpeed;
        this.pulsePhase += 0.05;

        // Yaşlanma kontrolü
        const age = Date.now() - this.createdAt;
        const progress = age / this.lifetime;

        // Süre doldu - ölmeye başla
        if (progress >= 1 && !this.dying) {
            this.dying = true;
        }

        // Ölüm animasyonu
        if (this.dying) {
            this.dieProgress += 0.05;
            this.scale = Math.max(0, 1 - this.dieProgress);
            return this.dieProgress >= 1;
        }

        return false; // Hâlâ yaşıyor
    }

    /**
     * Objeyi canvas üzerine çiz
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
     */
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        ctx.rotate(this.rotation);

        // Pulse efekti
        const pulse = 1 + Math.sin(this.pulsePhase) * 0.08;
        const age = Date.now() - this.createdAt;
        const progress = age / this.lifetime;

        // Süre azaldıkça aciliyet efekti (yanıp sönme)
        const urgency = progress > 0.7 ? 1 + Math.sin(Date.now() * 0.02) * 0.3 : 1;

        // Glow efekti
        ctx.shadowBlur = 25 * urgency;
        ctx.shadowColor = this.type.glow;

        // Çizim stili
        ctx.strokeStyle = this.type.color;
        ctx.lineWidth = 3;
        ctx.fillStyle = this.type.color + '20'; // %12 opaklık

        const r = this.radius * pulse;

        // Şekle göre çizim
        switch(this.type.name) {
            case 'circle':
                this._drawCircle(ctx, r);
                break;
            case 'square':
                this._drawSquare(ctx, r);
                break;
            case 'triangle':
                this._drawTriangle(ctx, r);
                break;
            case 'diamond':
                this._drawDiamond(ctx, r);
                break;
            case 'star':
                this._drawStar(ctx, r);
                break;
        }

        ctx.restore();

        // Süre çubuğu (objenin üstünde)
        if (!this.clicked && progress < 1) {
            this._drawTimerBar(ctx, r, progress, urgency);
        }
    }

    /**
     * Daire çiz
     */
    _drawCircle(ctx, r) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // İç halka
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
        ctx.strokeStyle = this.type.color + '60';
        ctx.stroke();
    }

    /**
     * Kare çiz
     */
    _drawSquare(ctx, r) {
        ctx.beginPath();
        ctx.rect(-r, -r, r * 2, r * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.rect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8);
        ctx.strokeStyle = this.type.color + '60';
        ctx.stroke();
    }

    /**
     * Üçgen çiz
     */
    _drawTriangle(ctx, r) {
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.866, r * 0.5);
        ctx.lineTo(-r * 0.866, r * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    /**
     * Elmas çiz
     */
    _drawDiamond(ctx, r) {
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.7, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    /**
     * Yıldız çiz
     */
    _drawStar(ctx, r) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const angle = (i * Math.PI) / 5 - Math.PI / 2;
            const radius = i % 2 === 0 ? r : r * 0.4;
            ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    /**
     * Süre çubuğu çiz
     */
    _drawTimerBar(ctx, r, progress, urgency) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 * urgency})`;
        ctx.fillRect(this.x - r, this.y - r - 12, r * 2 * (1 - progress), 4);
        ctx.strokeStyle = this.type.color + '40';
        ctx.strokeRect(this.x - r, this.y - r - 12, r * 2, 4);
        ctx.restore();
    }

    /**
     * Tıklama çarpışma kontrolü
     * @param {number} mx - Mouse X koordinatı
     * @param {number} my - Mouse Y koordinatı
     * @returns {boolean} - Tıklama objeyi vurdu mu?
     */
    isHit(mx, my) {
        const dx = mx - this.x;
        const dy = my - this.y;
        return Math.sqrt(dx * dx + dy * dy) < this.radius * 1.3;
    }
}

// Global Game instance'ı
const game = new Game();
