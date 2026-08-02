// js/BoardEditor.js
export class BoardEditor {
    constructor(app) {
        this.app = app;
        this.isEditMode = false;
        this.selectedPalettePiece = null;
        
        this.bindEvents();
    }

    bindEvents() {
        const toggleBtn = document.getElementById('btn-editor-mode');
        if(toggleBtn) {
            toggleBtn.addEventListener('click', () => this.toggleMode());
        }

        document.getElementById('btn-clear-board')?.addEventListener('click', () => this.clearBoard());
        document.getElementById('btn-start-pos')?.addEventListener('click', () => this.loadStartPos());
        document.getElementById('btn-export-fen')?.addEventListener('click', () => this.exportFEN());

        // Palette piece selection
        document.querySelectorAll('.palette-piece').forEach(el => {
            el.addEventListener('click', (e) => {
                document.querySelectorAll('.palette-piece').forEach(p => p.classList.remove('bg-blue-500'));
                e.target.classList.add('bg-blue-500');
                this.selectedPalettePiece = e.target.dataset.piece; // e.g., 'wK', 'bP'
            });
        });

        // Trash logic via interaction pane
        this.app.dom.interaction.addEventListener('pointerup', e => {
            if(this.isEditMode && e.button === 0 && !this.app.board.getSquareFromEvent(e, true)) {
                // Dropped outside board bounds
                if (this.app.dragManager.dragState.sq) {
                    this.removePiece(this.app.dragManager.dragState.sq);
                    this.app.dragManager.endDrag(null, true); // force remove
                }
            }
        });
    }

    toggleMode() {
        this.isEditMode = !this.isEditMode;
        document.getElementById('editor-panel').classList.toggle('hidden', !this.isEditMode);
        document.getElementById('puzzle-panel').classList.toggle('hidden', this.isEditMode);
        
        if (this.isEditMode) {
            this.app.setStatus("Board Editor Active. Drag pieces or click to place.", "text-amber-400");
        } else {
            this.app.puzzle.loadNextPuzzle(); // Reload puzzles when leaving
        }
    }

    clearBoard() {
        this.app.game.clear();
        this.app.board.renderPieces();
    }

    loadStartPos() {
        this.app.game.reset();
        this.app.board.renderPieces();
    }

    removePiece(sq) {
        this.app.game.remove(sq);
        this.app.board.renderPieces();
    }

    placePiece(sq, pieceCode) {
        if (!pieceCode) return;
        const color = pieceCode[0];
        const type = pieceCode[1].toLowerCase();
        this.app.game.put({ type, color }, sq);
        this.app.board.renderPieces();
    }

    exportFEN() {
        const fen = this.app.game.fen();
        navigator.clipboard.writeText(fen);
        alert("FEN copied to clipboard: \n" + fen);
    }
}