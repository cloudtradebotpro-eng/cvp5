// js/DragManager.js
export class DragManager {
    constructor(app) {
        this.app = app;
        this.board = app.board;
        
        this.pane = document.getElementById('layer-7-interaction') || document.getElementById('layer-6-interaction');
        this.dragLayer = document.getElementById('layer-8-drag') || document.getElementById('layer-7-drag');
        
        this.state = 'IDLE';
        this.dragState = { sq: null, el: null, offsetX: 0, offsetY: 0, pointerId: null };
        this.rafId = null;
        this.lastClientX = 0;
        this.lastClientY = 0;

        this.bindEvents();
    }

    transition(newState) {
        this.state = newState;
    }

    bindEvents() {
        if (!this.pane) return;

        this.pane.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            if (this.state !== 'IDLE') return;
            
            const sq = this.board.getSquareFromEvent(e);
            if (sq) {
                this.transition('POINTER_DOWN');
                this.startDrag(sq, e);
            }
        });

        document.addEventListener('pointermove', (e) => {
            // Only respond to the pointer that initiated the drag
            if (this.state !== 'DRAGGING' && this.state !== 'POINTER_DOWN') return;
            if (this.dragState && this.dragState.pointerId !== null && e.pointerId !== this.dragState.pointerId) return;

            e.preventDefault();
            this.lastClientX = e.clientX;
            this.lastClientY = e.clientY;
            
            if (this.state === 'POINTER_DOWN') {
                this.transition('DRAGGING');
            }

            if (!this.rafId) {
                this.rafId = requestAnimationFrame(() => {
                    this.moveDrag();
                    this.rafId = null;
                });
            }
        }, { passive: false });

        document.addEventListener('pointerup', (e) => {
            if (this.state === 'DRAGGING' || this.state === 'POINTER_DOWN') {
                // make sure the pointerup corresponds to our active pointer
                if (this.dragState && this.dragState.pointerId !== null && e.pointerId !== this.dragState.pointerId) return;
                const targetSq = this.board.getSquareFromEvent(e, true);
                this.endDrag(targetSq);
            }
        });

        document.addEventListener('pointercancel', (e) => {
            // pointercancel may carry a pointerId
            if (this.dragState && this.dragState.pointerId !== null && e && e.pointerId !== undefined && e.pointerId !== this.dragState.pointerId) return;
            if (this.state !== 'IDLE' && this.state !== 'FINISHED') {
                this.cancelDrag();
            }
        });

        document.addEventListener('lostpointercapture', (e) => {
            if (this.dragState && this.dragState.pointerId !== null && e && e.pointerId !== undefined && e.pointerId !== this.dragState.pointerId) return;
            if (this.state !== 'IDLE' && this.state !== 'FINISHED') {
                this.cancelDrag();
            }
        });
    }

    startDrag(sq, e) {
        const pieceEl = this.board.pieceNodes[sq];
        if (!pieceEl) {
            this.transition('IDLE');
            return;
        }
        
        if (this.app.editor && !this.app.editor.isEditMode) {
            const pData = this.app.game.get(sq);
            if (!pData || pData.color !== this.app.game.turn()) {
                this.transition('IDLE');
                return;
            }
        }

        if (this.app.interaction) {
            this.app.interaction.clearAll(); 
        }

        this.dragState = { sq, el: pieceEl, pointerId: e.pointerId };

        try {
            // best-effort: capture pointer on the element
            pieceEl.setPointerCapture(e.pointerId);
        } catch(err) {}

        const pieceRect = pieceEl.getBoundingClientRect();
        this.dragState.offsetX = e.clientX - pieceRect.left;
        this.dragState.offsetY = e.clientY - pieceRect.top;

        if (this.dragLayer) {
            // Temporarily enable pointer events on the drag layer so the moved element can keep receiving events
            try { this.dragLayer.style.pointerEvents = 'auto'; } catch (err) {}
            this.dragLayer.appendChild(pieceEl);
        }
        pieceEl.classList.add('dragging');

        if (this.app.interaction && this.app.editor && !this.app.editor.isEditMode) {
            this.app.interaction.drawLegalMoves(sq);
        }

        this.lastClientX = e.clientX;
        this.lastClientY = e.clientY;
        this.moveDrag();
    }

    moveDrag() {
        if (this.state !== 'DRAGGING' || !this.dragState.el) return;
        
        const wrapper = this.board.dom.wrapper;
        if (!wrapper) return;

        const rect = wrapper.getBoundingClientRect();
        const x = this.lastClientX - rect.left - this.dragState.offsetX;
        const y = this.lastClientY - rect.top - this.dragState.offsetY;
        
        this.dragState.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.15)`;
    }

    async endDrag(targetSq) {
        if (this.state !== 'DRAGGING' && this.state !== 'POINTER_DOWN') return;
        this.transition('VALIDATING');

        const { sq: sourceSq, el: pieceEl } = this.dragState;
        
        if (!pieceEl) {
            this.resetDragState();
            return;
        }

        try {
            if (this.dragState.pointerId !== null) {
                pieceEl.releasePointerCapture(this.dragState.pointerId);
            }
        } catch(err) {}

        pieceEl.classList.remove('dragging');
        pieceEl.style.transform = '';
        
        if (this.app.interaction) {
            this.app.interaction.clearLegalMoves();
        }

        if (this.app.editor && this.app.editor.isEditMode) {
            if (!targetSq) {
                this.app.editor.removePiece(sourceSq);
            } else {
                const pData = this.app.game.get(sourceSq);
                this.app.game.remove(sourceSq);
                this.app.game.put(pData, targetSq);
                this.board.renderPieces();
                if (this.app.audio) this.app.audio.play('move');
            }
            this.resetDragState();
            return;
        }

        let moveSuccess = false;
        if (targetSq && sourceSq !== targetSq && this.app.puzzle) {
            try {
                const result = this.app.puzzle.validateUserMove(sourceSq, targetSq);
                moveSuccess = (result === true || (result && typeof result.then === 'function' && await result === true));
            } catch(e) {
                moveSuccess = false;
            }
        }

        if (!moveSuccess) {
            this.transition('SNAPBACK');
            this.snapBack(pieceEl, sourceSq);
        } else {
            this.transition('FINISHED');
            if (this.board.dom.pieces && pieceEl.parentNode !== this.board.dom.pieces) {
                this.board.dom.pieces.appendChild(pieceEl);
            }
            this.board.renderPieces();
        }

        this.resetDragState();
    }

    cancelDrag() {
        this.transition('SNAPBACK');
        const { sq: sourceSq, el: pieceEl } = this.dragState;
        if (pieceEl) {
            pieceEl.classList.remove('dragging');
            pieceEl.style.transform = '';
            this.snapBack(pieceEl, sourceSq);
        }
        if (this.app.interaction) {
            this.app.interaction.clearLegalMoves();
        }
        this.resetDragState();
    }

    resetDragState() {
        this.transition('IDLE');
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }

        // Only remove the active dragged element from the dragLayer instead of clearing all contents
        const activeEl = this.dragState && this.dragState.el ? this.dragState.el : null;
        if (this.dragLayer) {
            try {
                if (activeEl && this.dragLayer.contains(activeEl)) {
                    // If piece still in drag layer, remove it to avoid orphaned nodes
                    this.dragLayer.removeChild(activeEl);
                }
                // restore pointer-events to default (none)
                this.dragLayer.style.pointerEvents = 'none';
            } catch(err) {}
        }

        this.dragState = { sq: null, el: null, offsetX: 0, offsetY: 0, pointerId: null };
    }

    snapBack(pieceEl, sourceSq) {
        if (!pieceEl || !sourceSq) return;
        pieceEl.style.transform = '';
        if (this.board.dom.pieces && pieceEl.parentNode !== this.board.dom.pieces) {
            this.board.dom.pieces.appendChild(pieceEl);
        }
        const file = sourceSq.charCodeAt(0) - 97;
        const rank = 8 - parseInt(sourceSq[1], 10);
        this.board.placePieceNode(pieceEl, file, rank);
        this.board.renderPieces();
    }
}
