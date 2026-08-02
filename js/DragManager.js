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

        // bound window listener references for add/remove
        this._boundWindowMove = (e) => this._onWindowPointerMove(e);
        this._boundWindowUp = (e) => this._onWindowPointerUp(e);
        this._boundWindowCancel = (e) => this._onWindowPointerCancel(e);

        this.bindEvents();
    }

    transition(newState) {
        this.state = newState;
    }

    bindEvents() {
        if (!this.pane) return;

        // Only listen for pointerdown on the interaction pane. All other pointer events
        // will be handled by window listeners attached during an active drag.
        this.pane.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            if (this.state !== 'IDLE') return;
            
            const sq = this.board.getSquareFromEvent(e);
            if (sq) {
                this.transition('POINTER_DOWN');
                this.startDrag(sq, e);
            }
        });

        // lostpointercapture can still fire; observe it and cancel if it references our pointer
        document.addEventListener('lostpointercapture', (e) => {
            if (!this.dragState || this.dragState.pointerId === null) return;
            if (e && e.pointerId !== undefined && e.pointerId !== this.dragState.pointerId) return;
            if (this.state !== 'IDLE' && this.state !== 'FINISHED') {
                this.cancelDrag();
            }
        });
    }

    // Window-level pointer handlers (attached on startDrag, removed in resetDragState)
    _onWindowPointerMove(e) {
        if (!this.dragState || this.dragState.pointerId === null) return;
        if (e.pointerId !== this.dragState.pointerId) return;

        if (this.state !== 'DRAGGING' && this.state !== 'POINTER_DOWN') return;

        e.preventDefault();
        this.lastClientX = e.clientX;
        this.lastClientY = e.clientY;

        if (this.state === 'POINTER_DOWN') this.transition('DRAGGING');

        if (!this.rafId) {
            this.rafId = requestAnimationFrame(() => {
                this.moveDrag();
                this.rafId = null;
            });
        }
    }

    _onWindowPointerUp(e) {
        if (!this.dragState || this.dragState.pointerId === null) return;
        if (e.pointerId !== this.dragState.pointerId) return;

        if (this.state === 'DRAGGING' || this.state === 'POINTER_DOWN') {
            const targetSq = this.board.getSquareFromEvent(e, true);
            this.endDrag(targetSq);
        }
    }

    _onWindowPointerCancel(e) {
        if (!this.dragState || this.dragState.pointerId === null) return;
        if (e && e.pointerId !== undefined && e.pointerId !== this.dragState.pointerId) return;
        if (this.state !== 'IDLE' && this.state !== 'FINISHED') {
            this.cancelDrag();
        }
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

        // initialize drag state
        this.dragState = { sq, el: pieceEl, pointerId: e.pointerId };

        try {
            // best-effort pointer capture on the piece element; useful when not reparenting
            pieceEl.setPointerCapture && pieceEl.setPointerCapture(e.pointerId);
        } catch(err) {}

        const pieceRect = pieceEl.getBoundingClientRect();
        this.dragState.offsetX = (e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0)) - pieceRect.left;
        this.dragState.offsetY = (e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0)) - pieceRect.top;

        // Reparent to drag layer so visual stacking is correct. Do NOT rely on dragLayer receiving pointer events;
        // instead we attach window-level pointer listeners to track pointermove/up reliably across layers.
        if (this.dragLayer) {
            this.dragLayer.appendChild(pieceEl);
        }
        pieceEl.classList.add('dragging');

        if (this.app.interaction && this.app.editor && !this.app.editor.isEditMode) {
            this.app.interaction.drawLegalMoves(sq);
        }

        this.lastClientX = (e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0));
        this.lastClientY = (e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0));
        this.moveDrag();

        // Attach window-level listeners to guarantee we receive pointer events even if the element is reparented
        window.addEventListener('pointermove', this._boundWindowMove, { passive: false });
        window.addEventListener('pointerup', this._boundWindowUp, { passive: false });
        window.addEventListener('pointercancel', this._boundWindowCancel, { passive: false });
    }

    moveDrag() {
        if (this.state !== 'DRAGGING' || !this.dragState.el) return;
        
        const wrapper = this.board.dom.wrapper;
        if (!wrapper) return;

        const rect = wrapper.getBoundingClientRect();
        const x = this.lastClientX - rect.left - this.dragState.offsetX;
        const y = this.lastClientY - rect.top - this.dragState.offsetY;
        
        // Use transform for performant movement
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
                pieceEl.releasePointerCapture && pieceEl.releasePointerCapture(this.dragState.pointerId);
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

        // Remove active element from dragLayer if still present, but do not clear the entire layer
        const activeEl = this.dragState && this.dragState.el ? this.dragState.el : null;
        if (this.dragLayer) {
            try {
                if (activeEl && this.dragLayer.contains(activeEl)) {
                    // Re-insert into board pieces container so subsequent render/renderPieces keep state
                    if (this.board.dom.pieces) this.board.dom.pieces.appendChild(activeEl);
                }
            } catch(err) {}
        }

        // Remove window-level listeners that were attached during startDrag
        try {
            window.removeEventListener('pointermove', this._boundWindowMove, { passive: false });
        } catch(e) {
            // Some browsers don't accept the options object on removeEventListener
            try { window.removeEventListener('pointermove', this._boundWindowMove); } catch(_) {}
        }
        try { window.removeEventListener('pointerup', this._boundWindowUp); } catch(_) {}
        try { window.removeEventListener('pointercancel', this._boundWindowCancel); } catch(_) {}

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
