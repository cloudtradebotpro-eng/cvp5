// js/PuzzleManager.js
export class PuzzleManager {
    constructor(app) {
        this.app = app;
        this.currentPuzzle = null;
        this.solutionMoves = [];
        this.moveCursor = 0;
        this.hintStage = 0;
    }

    async loadNextPuzzle() {
        try {
            if (this.app && this.app.board && typeof this.app.board.clear === 'function') {
                this.app.board.clear();
            }
            if (this.app && this.app.interaction && typeof this.app.interaction.clearAll === 'function') {
                this.app.interaction.clearAll();
            }

            const legalLayer = document.getElementById('layer-5-legal');
            if (legalLayer) legalLayer.innerHTML = '';
            const highlightLayer = document.getElementById('layer-2-highlights');
            if (highlightLayer) highlightLayer.innerHTML = '';
            const arrowLayer = document.getElementById('layer-3-arrows');
            if (arrowLayer) {
                arrowLayer.querySelectorAll('line, path, polygon').forEach(el => el.remove());
            }

            this.app.setStatus("Fetching puzzle...", "text-blue-400");
            const res = await fetch('api/load_puzzle.php');
            const json = await res.json();
            
            if (json.success && json.data) {
                this.currentPuzzle = json.data;
                this.solutionMoves = this.currentPuzzle.moves.trim().split(' ');
                this.moveCursor = 0; 
                this.hintStage = 0;
                
                this.app.game.load(this.currentPuzzle.fen);
                this.app.board.renderPieces();
                
                const notBody = document.getElementById('notation-body');
                if (notBody) notBody.innerHTML = ''; 
                
                setTimeout(() => this.playOpponentMove(), 400);
                const ratingEl = document.getElementById('ui-rating');
                if (ratingEl) ratingEl.innerText = `Elo: ${this.currentPuzzle.rating}`;
            }
        } catch(e) { 
            this.app.setStatus("Database/Network Error.", "text-red-500"); 
        }
    }

    playOpponentMove() {
        if (this.moveCursor >= this.solutionMoves.length) return;
        const moveStr = this.solutionMoves[this.moveCursor];
        const moveObj = this.app.game.move(moveStr, {sloppy: true});
        
        this.app.board.renderPieces();
        this.addNotation(moveObj.san);
        this.app.interaction.toggleHighlight(moveStr.substring(0,2), 'rgba(255,255,0,0.3)');
        this.app.interaction.toggleHighlight(moveStr.substring(2,4), 'rgba(255,255,0,0.4)');
        
        this.moveCursor++;
        moveObj.captured ? this.app.audio.play('capture') : this.app.audio.play('move');
        this.app.setStatus("Your turn.", "text-white");
    }

    validateUserMove(source, target) {
        const expectedMoveStr = this.solutionMoves[this.moveCursor];
        const userMoveStr = source + target; 

        if (expectedMoveStr && expectedMoveStr.startsWith(userMoveStr)) {
            const moveObj = this.app.game.move(expectedMoveStr, {sloppy: true});
            this.app.audio.play(moveObj.captured ? 'capture' : 'move');
            this.addNotation(moveObj.san);
            this.moveCursor++; 
            this.hintStage = 0;
            this.app.interaction.clearAll();

            if (this.moveCursor >= this.solutionMoves.length) {
                this.app.audio.play('correct');
                this.app.setStatus("🎉 Solved!", "text-green-500 font-bold");
                setTimeout(() => this.loadNextPuzzle(), 2000);
            } else {
                this.app.setStatus("Correct! Opponent replying...", "text-green-400");
                setTimeout(() => this.playOpponentMove(), 500);
            }
            return true;
        } else {
            this.app.audio.play('wrong');
            this.app.interaction.toggleHighlight(source, 'rgba(255,0,0,0.6)');
            setTimeout(() => this.app.interaction.clearAll(), 800);
            this.app.setStatus("Incorrect move.", "text-red-400");
            return false; 
        }
    }

    addNotation(san) {
        const notBody = document.getElementById('notation-body');
        if (!notBody) return;
        Array.from(notBody.children).forEach(el => el.classList.remove('active'));
        const span = document.createElement('span');
        span.className = 'notation-move active';
        span.innerText = san;
        notBody.appendChild(span);
        notBody.scrollTop = notBody.scrollHeight;
    }

    triggerHint() {
        if (!this.currentPuzzle || this.moveCursor >= this.solutionMoves.length) return;
        const nextMove = this.solutionMoves[this.moveCursor];
        this.hintStage++;
        if (this.hintStage === 1) this.app.interaction.toggleHighlight(nextMove.substring(0, 2), 'rgba(255, 255, 0, 0.4)');
        else if (this.hintStage === 2) this.app.interaction.toggleArrow(nextMove.substring(0,2), nextMove.substring(2,4), 'rgba(21, 120, 27, 0.8)');
    }
}