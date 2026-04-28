/*
  ════════════════════════════════════════════════════════════════
    REFLEX AI - Particles Modülü (particles.js)

    Bu modül, oyun içi görsel efektleri yönetir:
    - Arka plan parçacıkları (Canvas 2D)
    - Patlama/partikül efektleri
    - Yüzen skor metinleri
    - Objelerin spawn/die animasyonları

    Canvas 2D API kullanılarak yüksek performanslı
    görsel efektler üretilir.
  ════════════════════════════════════════════════════════════════
*/

/**
 * Particle Sınıfı
 * Patlama efektlerinde kullanılan tek bir parçacık.
 */
class Particle {
    /**
     * Constructor
     * @param {number} x - Başlangıç X koordinatı
     * @param {number} y - Başlangıç Y koordinatı
     * @param {string} color - Parçacık rengi (hex)
     * @param {number} count - Parçacık sayısı (opsiyonel)
     */
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        // Rastgele hız vektörü (patlama etkisi)
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 10;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;

        // Yaşam süresi ve boyut
        this.life = 1.0; // 1.0 = tam canlı, 0.0 = ölü
        this.decay = 0.015 + Math.random() * 0.025; // Her frame azalma miktarı
        this.size = 2 + Math.random() * 6;
        this.color = color;

        // Yerçekimi etkisi
        this.gravity = 0.15;
    }

    /**
     * Parçacığı güncelle
     * @returns {boolean} - Parçacık hâlâ yaşıyor mu?
     */
    update() {
        // Fizik hesaplamaları
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity; // Yerçekimi
        this.vx *= 0.96; // Hava direnci (yavaşlama)
        this.vy *= 0.96;

        // Yaşam süresi azalt
        this.life -= this.decay;
        this.size *= 0.97; // Küçülme

        return this.life > 0;
    }

    /**
     * Parçacığı canvas üzerine çiz
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
     */
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 8 * this.life;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

/**
 * FloatingText Sınıfı
 * Ekranda yükselen skor/combo metinleri.
 */
class FloatingText {
    /**
     * Constructor
     * @param {number} x - Başlangıç X koordinatı
     * @param {number} y - Başlangıç Y koordinatı
     * @param {string} text - Gösterilecek metin
     * @param {string} color - Metin rengi
     * @param {number} size - Yazı boyutu (px)
     */
    constructor(x, y, text, color, size = 24) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.size = size;
        this.life = 1.0;
        this.vy = -2.5; // Yukarı doğru hareket
        this.maxLife = 1.0;
    }

    /**
     * Metni güncelle
     * @returns {boolean} - Metin hâlâ görünür mü?
     */
    update() {
        this.y += this.vy;
        this.life -= 0.025;
        return this.life > 0;
    }

    /**
     * Metni canvas üzerine çiz
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
     */
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.font = `bold ${this.size}px 'Orbitron', sans-serif`;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

/**
 * BackgroundParticle Sınıfı
 * Menü ekranındaki arka plan parçacıkları.
 */
class BackgroundParticle {
    /**
     * Constructor
     * @param {number} canvasWidth - Canvas genişliği
     * @param {number} canvasHeight - Canvas yüksekliği
     */
    constructor(canvasWidth, canvasHeight) {
        this.x = Math.random() * canvasWidth;
        this.y = Math.random() * canvasHeight;
        this.vx = (Math.random() - 0.5) * 0.6;
        this.vy = (Math.random() - 0.5) * 0.6;
        this.size = Math.random() * 2.5 + 0.5;
        this.alpha = Math.random() * 0.4 + 0.1;
        // Neon renk paleti
        const colors = ['#00ffcc', '#ff3366', '#ffaa00', '#aa66ff', '#00aaff'];
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
    }

    /**
     * Parçacığı güncelle
     */
    update() {
        this.x += this.vx;
        this.y += this.vy;

        // Ekran sınırlarını kontrol et (wrap-around)
        if (this.x < 0) this.x = this.canvasWidth;
        if (this.x > this.canvasWidth) this.x = 0;
        if (this.y < 0) this.y = this.canvasHeight;
        if (this.y > this.canvasHeight) this.y = 0;
    }

    /**
     * Parçacığı çiz
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
     */
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

/**
 * ParticleSystem Sınıfı
 * Tüm partikül efektlerini yöneten merkezi sistem.
 */
class ParticleSystem {
    /**
     * Constructor
     */
    constructor() {
        this.particles = [];      // Patlama parçacıkları
        this.floatingTexts = [];  // Yüzen metinler
        this.bgParticles = [];    // Arka plan parçacıkları
        this.particlesEnabled = true;
    }

    /**
     * Arka plan parçacıklarını başlat
     * @param {number} count - Parçacık sayısı
     * @param {number} width - Canvas genişliği
     * @param {number} height - Canvas yüksekliği
     */
    initBackground(count, width, height) {
        this.bgParticles = [];
        for (let i = 0; i < count; i++) {
            this.bgParticles.push(new BackgroundParticle(width, height));
        }
    }

    /**
     * Patlama efekti oluştur
     * @param {number} x - Patlama merkezi X
     * @param {number} y - Patlama merkezi Y
     * @param {string} color - Parçacık rengi
     * @param {number} count - Parçacık sayısı
     */
    createExplosion(x, y, color, count = 15) {
        if (!this.particlesEnabled) return;

        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    /**
     * Yüzen metin ekle
     * @param {number} x - X koordinatı
     * @param {number} y - Y koordinatı
     * @param {string} text - Metin
     * @param {string} color - Renk
     * @param {number} size - Boyut
     */
    addFloatingText(x, y, text, color, size = 24) {
        if (!this.particlesEnabled) return;

        this.floatingTexts.push(new FloatingText(x, y, text, color, size));
    }

    /**
     * Tüm parçacıkları güncelle ve çiz
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
     * @param {string} type - 'bg' (arka plan) veya 'game' (oyun)
     */
    updateAndDraw(ctx, type = 'game') {
        if (type === 'bg') {
            // Arka plan parçacıklarını güncelle ve çiz
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            this.bgParticles.forEach(p => {
                p.update();
                p.draw(ctx);
            });
        } else {
            // Oyun parçacıklarını güncelle ve çiz
            if (!this.particlesEnabled) {
                this.particles = [];
                this.floatingTexts = [];
                return;
            }

            // Partikülleri güncelle (ölü olanları filtrele)
            this.particles = this.particles.filter(p => {
                const alive = p.update();
                if (alive) p.draw(ctx);
                return alive;
            });

            // Yüzen metinleri güncelle
            this.floatingTexts = this.floatingTexts.filter(ft => {
                const alive = ft.update();
                if (alive) ft.draw(ctx);
                return alive;
            });
        }
    }

    /**
     * Tüm parçacıkları temizle
     */
    clear() {
        this.particles = [];
        this.floatingTexts = [];
    }

    /**
     * Partikül efektlerini aç/kapat
     * @param {boolean} enabled - Açık mı?
     */
    setEnabled(enabled) {
        this.particlesEnabled = enabled;
        if (!enabled) {
            this.clear();
        }
    }
}

// Global ParticleSystem instance'ı
const particleSystem = new ParticleSystem();
