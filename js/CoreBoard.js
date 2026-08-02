// js/CoreBoard.js
export class CoreBoard {
    constructor(game) {
        this.game = game;
        this.config = { isFlipped: localStorage.getItem('cvp_flip') === 'true', pieceTheme: '' };
        
        this.dom = {
            wrapper: document.getElementById('board-wrapper'),
            squares: document.getElementById('layer-1-squares'),
            pieces: document.getElementById('layer-4-pieces'),
            drag: document.getElementById('layer-8-drag') || document.getElementById('layer-7-drag'),
            coords: document.getElementById('layer-6-coords')
        };
        this.pieceNodes = {};
        this.initSquares();
        this.renderCoordinates();
    }

    flip() {
        this.config.isFlipped = !this.config.isFlipped;
        localStorage.setItem('cvp_flip', this.config.isFlipped);
        this.renderPieces();
        this.renderCoordinates();
    }

    initSquares() {
        this.dom.squares.innerHTML = '';
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const sq = document.createElement('div');
                sq.className = (row + col) % 2 === 0 ? 'sq-light' : 'sq-dark';
                this.dom.squares.appendChild(sq);
            }
        }
    }

    renderCoordinates() {
        if (!this.dom.coords) return;
        this.dom.coords.innerHTML = '';
        const files = ['a','b','c','d','e','f','g','h'];
        const isWhite = !this.config.isFlipped;
        
        for (let i = 0; i < 8; i++) {
            const rankText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            rankText.setAttribute('x', '1'); rankText.setAttribute('y', (i * 12.5) + 3.5);
            rankText.setAttribute('class', (i % 2 === 0) ? 'coord-light' : 'coord-dark');
            rankText.textContent = isWhite ? 8 - i : i + 1;
            this.dom.coords.appendChild(rankText);

            const fileText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            fileText.setAttribute('x', (i * 12.5) + 10.5); fileText.setAttribute('y', '98.5');
            fileText.setAttribute('class', (i % 2 !== 0) ? 'coord-light' : 'coord-dark');
            fileText.textContent = isWhite ? files[i] : files[7 - i];
            this.dom.coords.appendChild(fileText);
        }
    }

    renderPieces() {
        const activeDragEl = window.chessApp && window.chessApp.dragManager && window.chessApp.dragManager.dragState ? window.chessApp.dragManager.dragState.el : null;
        const board = this.game.board();
        const existingSquares = new Set();

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = board[r][c];
                if (piece) {
                    const sq = String.fromCharCode(97 + c) + (8 - r);
                    existingSquares.add(sq);
                    const pCode = piece.color + piece.type.toUpperCase();
                    
                    let el = this.pieceNodes[sq];
                    if (el && el === activeDragEl) {
                        continue;
                    }

                    if (!el) {
                        el = document.createElement('div');
                        el.className = `piece ${pCode}`;
                        el.setAttribute('data-square', sq);
                        const themePath = this.config.pieceTheme || 'assets/pieces/cburnett/{piece}.svg';
                        el.style.backgroundImage = `url("${themePath.replace('{piece}', pCode)}")`;
                        if (this.dom.pieces) {
                            this.dom.pieces.appendChild(el);
                        }
                    } else {
                        el.className = `piece ${pCode}`;
                        el.setAttribute('data-square', sq);
                        const themePath = this.config.pieceTheme || 'assets/pieces/cburnett/{piece}.svg';
                        el.style.backgroundImage = `url("${themePath.replace('{piece}', pCode)}")`;
                        if (el.parentNode !== this.dom.pieces && el !== activeDragEl) {
                            if (this.dom.pieces) this.dom.pieces.appendChild(el);
                        }
                    }

                    this.placePieceNode(el, c, r);
                    this.pieceNodes[sq] = el;
                }
            }
        }

        for (let sq in this.pieceNodes) {
            if (!existingSquares.has(sq)) {
                const el = this.pieceNodes[sq];
                if (el && el !== activeDragEl) {
                    el.remove();
                }
                delete this.pieceNodes[sq];
            }
        }
    }

    placePieceNode(el, col, row) {
        const visualCol = this.config.isFlipped ? 7 - col : col;
        const visualRow = this.config.isFlipped ? 7 - row : row;
        el.style.transform = `translate3d(${visualCol * 100}%, ${visualRow * 100}%, 0)`;
    }

    getSquareFromEvent(e, ignoreBounds = false) {
        const wrapper = this.dom.wrapper;
        if (!wrapper) return null;
        const rect = wrapper.getBoundingClientRect();
        
        const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : 0));
        const clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : 0));

        const x = clientX - rect.left;
        const y = clientY - rect.top;

        if (!ignoreBounds && (x < 0 || y < 0 || x > rect.width || y > rect.height)) return null;

        const clampedX = Math.max(0, Math.min(x, rect.width - 0.001));
        const clampedY = Math.max(0, Math.min(y, rect.height - 0.001));
        const sqSize = rect.width / 8;
        
        let col = Math.floor(clampedX / sqSize);
        let row = Math.floor(clampedY / sqSize);

        if (this.config.isFlipped) { 
            col = 7 - col; 
            row = 7 - row; 
        }

        return String.fromCharCode(97 + col) + (8 - row);
    }

    getSvgCoords(sq) {
        const file = sq.charCodeAt(0) - 97, rank = 8 - parseInt(sq[1]);
        const x = this.config.isFlipped ? 7 - file : file;
        const y = this.config.isFlipped ? 7 - rank : rank;
        return { x: x + 0.5, y: y + 0.5 };
    }

    clear() {
        if (this.dom.pieces) this.dom.pieces.innerHTML = '';
        if (this.dom.drag) this.dom.drag.innerHTML = '';
        this.pieceNodes = {};
        
        const hl = document.getElementById('layer-2-highlights');
        if (hl) hl.innerHTML = '';

        const lg = document.getElementById('layer-5-legal');
        if (lg) lg.innerHTML = '';

        const ar = document.getElementById('layer-3-arrows');
        if (ar) {
            ar.querySelectorAll('line, path, polygon').forEach(el => el.remove());
        }
    }
}