/*
  ════════════════════════════════════════════════════════════════
    REFLEX AI - Audio Modülü (audio.js)

    Bu modül, Web Audio API kullanarak oyun içi ses efektleri
    üretir. Harici ses dosyası kullanmadan, programatik olarak
    oscillator ve gain node'lar ile ses oluşturur.

    Web Audio API, tarayıcıda ses işleme ve sentezleme için
    kullanılan güçlü bir JavaScript API'sidir [^9^].
    OscillatorNode ile farklı dalga formları (sine, square,
    triangle, sawtooth) üretilebilir [^8^].
  ════════════════════════════════════════════════════════════════
*/

/**
 * AudioManager Sınıfı
 * Web Audio API kullanarak oyun ses efektlerini yönetir.
 * Harici ses dosyası gerektirmez - tüm sesler programatik
 * olarak üretilir.
 */
class AudioManager {
    /**
     * Constructor - AudioContext oluşturur ve ayarları yükler
     */
    constructor() {
        // AudioContext - Web Audio API'nin temel arayüzü [^9^]
        this.audioContext = null;

        // Ses ayarları
        this.soundEnabled = true;
        this.musicEnabled = false;
        this.masterVolume = 0.3; // Genel ses seviyesi (0-1)

        // Arka plan müziği için interval
        this.musicInterval = null;

        // Ses tanımlamaları - frekans ve süre değerleri
        this.sounds = {
            // Doğru tıklama sesi - yüksek tonlu sine wave
            hit: {
                type: 'sine',
                frequency: 880,    // A5 notası
                duration: 0.1,     // 100ms
                volume: 0.4,
                fadeOut: true
            },
            // Combo sesi - artan frekanslı
            combo: {
                type: 'triangle',
                frequency: 660,    // E5 notası
                duration: 0.15,
                volume: 0.35,
                fadeOut: true,
                slide: 200         // Frekans kayması (Hz)
            },
            // Mega combo - daha yüksek ton
            megaCombo: {
                type: 'square',
                frequency: 1047,   // C6 notası
                duration: 0.2,
                volume: 0.3,
                fadeOut: true,
                slide: 300
            },
            // Kaçırma sesi - düşük tonlu
            miss: {
                type: 'sawtooth',
                frequency: 150,    // Düşük frekans
                duration: 0.3,
                volume: 0.25,
                fadeOut: true
            },
            // Oyun başlangıcı
            gameStart: {
                type: 'sine',
                frequency: 523,    // C5
                duration: 0.4,
                volume: 0.3,
                fadeOut: true,
                slide: 400
            },
            // Oyun bitişi - düşen ton
            gameOver: {
                type: 'sine',
                frequency: 400,
                duration: 0.6,
                volume: 0.3,
                fadeOut: true,
                slide: -200
            },
            // Seviye atlama
            levelUp: {
                type: 'triangle',
                frequency: 784,    // G5
                duration: 0.3,
                volume: 0.35,
                fadeOut: true,
                slide: 400
            },
            // Buton tıklama
            click: {
                type: 'sine',
                frequency: 1200,
                duration: 0.05,
                volume: 0.15,
                fadeOut: true
            },
            // Can kaybı - uyarı tonu
            lifeLost: {
                type: 'square',
                frequency: 200,
                duration: 0.4,
                volume: 0.3,
                fadeOut: true,
                slide: -100
            }
        };
    }

    /**
     * AudioContext'i başlat
     * Kullanıcı etkileşimi sonrası çağrılmalı (tarayıcı politikası)
     */
    init() {
        if (!this.audioContext) {
            try {
                // AudioContext oluştur - tarayıcı uyumluluğu [^8^]
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                this.audioContext = new AudioContextClass();
            } catch (e) {
                console.warn('Web Audio API desteklenmiyor:', e);
                this.soundEnabled = false;
            }
        }

        // Eğer suspend durumundaysa resume et
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    /**
     * Ses efekti çal
     * @param {string} soundName - Çalınacak sesin adı
     */
    play(soundName) {
        // Ses kapalıysa veya AudioContext yoksa çık
        if (!this.soundEnabled || !this.audioContext) return;

        const sound = this.sounds[soundName];
        if (!sound) {
            console.warn('Bilinmeyen ses:', soundName);
            return;
        }

        try {
            this._playTone(sound);
        } catch (e) {
            console.error('Ses çalma hatası:', e);
        }
    }

    /**
     * Tek bir ton çal (dahili metod)
     * @param {Object} sound - Ses tanım objesi
     */
    _playTone(sound) {
        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Oscillator oluştur - ses kaynağı [^1^][^8^]
        const oscillator = ctx.createOscillator();
        oscillator.type = sound.type || 'sine';
        oscillator.frequency.setValueAtTime(sound.frequency, now);

        // Frekans kayması (slide) varsa uygula
        if (sound.slide) {
            oscillator.frequency.linearRampToValueAtTime(
                sound.frequency + sound.slide,
                now + sound.duration
            );
        }

        // Gain node - ses seviyesi kontrolü [^4^]
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(sound.volume * this.masterVolume, now);

        // Fade out efekti - sesin yavaşça kapanması [^4^]
        if (sound.fadeOut) {
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + sound.duration);
        }

        // Ses grafiğini bağla: Oscillator -> Gain -> Çıkış [^9^]
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        // Sesi başlat ve durdur
        oscillator.start(now);
        oscillator.stop(now + sound.duration);

        // Bellek temizliği - oscillator kullanımdan sonra silinir [^2^]
        oscillator.onended = () => {
            oscillator.disconnect();
            gainNode.disconnect();
        };
    }

    /**
     * Arka plan müziğini başlat
     * Basit bir arpej (yükselen-nota dizisi) çalar
     */
    startMusic() {
        if (!this.musicEnabled || !this.audioContext) return;

        // Önceki müziği durdur
        this.stopMusic();

        const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
        let noteIndex = 0;

        this.musicInterval = setInterval(() => {
            if (!this.musicEnabled) return;

            this._playTone({
                type: 'sine',
                frequency: notes[noteIndex],
                duration: 0.3,
                volume: 0.08,
                fadeOut: true
            });

            noteIndex = (noteIndex + 1) % notes.length;
        }, 400);
    }

    /**
     * Arka plan müziğini durdur
     */
    stopMusic() {
        if (this.musicInterval) {
            clearInterval(this.musicInterval);
            this.musicInterval = null;
        }
    }

    /**
     * Ses efektlerini aç/kapat
     * @param {boolean} enabled - Açık mı?
     */
    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
    }

    /**
     * Müziği aç/kapat
     * @param {boolean} enabled - Açık mı?
     */
    setMusicEnabled(enabled) {
        this.musicEnabled = enabled;
        if (enabled) {
            this.startMusic();
        } else {
            this.stopMusic();
        }
    }

    /**
     * Master ses seviyesini ayarla
     * @param {number} volume - 0 ile 1 arası
     */
    setVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
    }
}

// Global AudioManager instance'ı
const audioManager = new AudioManager();
