// js/SoundManager.js
export class SoundManager {
    constructor() {
        this.unlocked = false;
        this.muted = localStorage.getItem('cvp_muted') === 'true';
        this.sounds = {
            move: new Audio('assets/sounds/move.ogg'),
            capture: new Audio('assets/sounds/capture.mp3'),
            correct: new Audio('assets/sounds/correct.mp3'),
            castle: new Audio('assets/sounds/castle.mp3'),
            wrong: new Audio('assets/sounds/illegal.mp3'),
            check: new Audio('assets/sounds/check.mp3'),
            checkmate: new Audio('assets/sounds/checkmate.mp3')
        };
        
        // Unlock Audio Context strictly on first pointerdown
        const unlock = () => {
            if (this.unlocked) return;
            Object.values(this.sounds).forEach(audio => {
                audio.volume = 0; 
                audio.play().then(() => { audio.pause(); audio.currentTime = 0; }).catch(()=>{});
            });
            this.unlocked = true;
            document.removeEventListener('pointerdown', unlock);
        };
        document.addEventListener('pointerdown', unlock);
    }

    toggleMute() {
        this.muted = !this.muted;
        localStorage.setItem('cvp_muted', this.muted);
        return this.muted;
    }

    play(name) {
        if (this.muted || !this.unlocked) return;
        const sound = this.sounds[name];
        if (sound) {
            const clone = sound.cloneNode();
            clone.volume = 1;
            clone.play().catch(e => console.warn('Audio play blocked:', e));
        }
    }
}