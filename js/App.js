// ======================================================================= 
// Chess Vision Pro v6.5 - Professional Engine (Right-Click Arrows & Persistent Highlights) 
// ======================================================================= 

// --- SOUND MANAGER --- 
class SoundManager {     
    constructor() {         
        this.unlocked = false;         
        this.muted = localStorage.getItem('cvp_muted') === 'true';         
        this.sounds = {             
            move: new Audio('assets/sounds/move.ogg'),             
            capture: new Audio('assets/sounds/capture.mp3'),             
            correct: new Audio('assets/sounds/correct.mp3'),             
            castle: new Audio('assets/sounds/castle.ogg'),             
            wrong: new Audio('assets/sounds/illegal.mp3'),             
            check: new Audio('assets/sounds/check.mp3'),             
            checkmate: new Audio('assets/sounds/checkmate.mp3')         
        };                  
        const unlock = () => {             
            if (this.unlocked) return;             
            Object.values(this.sounds).forEach(audio => {                 
                audio.volume = 0;                  
                audio.play().then(() => { audio.pause(); audio.currentTime = 0; }).catch(()=>{});             
            });             
            this.unlocked = true;             
            document.removeEventListener('pointerdown', unlock);             
            document.removeEventListener('touchstart', unlock);         
        };         
        document.addEventListener('pointerdown', unlock);     
        document.addEventListener('touchstart', unlock, {passive: true});     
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
            clone.play().catch(e => console.warn('Audio blocked:', e));         
        }     
    } 
}

// --- APP PAGE THEME MANAGER ---
class AppThemeManager {
    constructor() {
        this.themes = {
            'dark': { bg: '#161512', panel: '#262421', border: '#363431', text: '#d4d4d8' },
            'light': { bg: '#f3f4f6', panel: '#ffffff', border: '#e5e7eb', text: '#1f2937' },
            'mordant': { bg: '#0f172a', panel: '#1e293b', border: '#334155', text: '#f1f5f9' },
            'emerald': { bg: '#064e3b', panel: '#065f46', border: '#047857', text: '#ecfdf5' },
            'neon': { bg: '#09090b', panel: '#18181b', border: '#27272a', text: '#22d3ee' }
        };
        this.currentTheme = localStorage.getItem('cvp_app_theme') || 'dark';
    }
    applyPageTheme(themeKey) {
        if (!this.themes[themeKey]) themeKey = 'dark';
        this.currentTheme = themeKey;
        localStorage.setItem('cvp_app_theme', themeKey);
        
        const t = this.themes[themeKey];
        const body = document.getElementById('app-body');
        const header = document.getElementById('app-header');
        const panels = document.querySelectorAll('.bg-panel');
        const borders = document.querySelectorAll('.border-border');
        
        if (body) { body.style.backgroundColor = t.bg; body.style.color = t.text; }
        if (header) { header.style.backgroundColor = t.panel; header.style.borderColor = t.border; }
        panels.forEach(p => { p.style.backgroundColor = t.panel; p.style.borderColor = t.border; });
        borders.forEach(b => { b.style.borderColor = t.border; });
    }
}

// --- THEME MANAGER --- 
class ThemeManager {     
    constructor(boardAPI) {         
        this.board = boardAPI;         
        this.boardThemes = {             
            'chess.com-green': { light: '#eeeed2', dark: '#769656' },             
            'chess.com-brown': { light: '#f0d9b5', dark: '#b58863' },             
            'lichess-blue': { light: '#cdd7e5', dark: '#70a2a3' },             
            'wood-classic': { light: '#e6d3a8', dark: '#a87f54' },             
            'oled-black': { light: '#27272a', dark: '#000000' }         
        };         
        this.pieceThemes = ['cburnett', 'merida', 'alpha', 'neo', 'fantasy', 'staunty'];         
        this.currentBoardTheme = localStorage.getItem('cvp_board_theme') || 'chess.com-green';         
        this.currentPieceTheme = localStorage.getItem('cvp_piece_theme') || 'cburnett';     
    }     
    applyThemes() {         
        this.setBoardTheme(this.currentBoardTheme);         
        this.setPieceTheme(this.currentPieceTheme);     
    }     
    setBoardTheme(themeName) {         
        if (!this.boardThemes[themeName]) themeName = 'chess.com-green';         
        this.currentBoardTheme = themeName;         
        localStorage.setItem('cvp_board_theme', themeName);         
        const colors = this.boardThemes[themeName];         
        const root = document.documentElement;                  
        root.style.setProperty('--board-light', colors.light);         
        root.style.setProperty('--board-dark', colors.dark);         
        root.style.setProperty('--coord-light', colors.dark);         
        root.style.setProperty('--coord-dark', this.getContrast(colors.dark));     
    }     
    setPieceTheme(themeName) {         
        this.currentPieceTheme = themeName;         
        localStorage.setItem('cvp_piece_theme', themeName);         
        this.board.config.pieceTheme = `assets/pieces/${themeName}/{piece}.svg`;         
        this.board.renderPieces();     
    }     
    getContrast(hexColor) {         
        const hex = hexColor.replace('#', '');         
        const r = parseInt(hex.substr(0, 2), 16), g = parseInt(hex.substr(2, 2), 16), b = parseInt(hex.substr(4, 2), 16);         
        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;         
        return (yiq >= 128) ? '#1a1a1a' : '#f8f8f8';     
    }
}

// --- CORE BOARD RENDERING --- 
class CoreBoard {     
    constructor(game) {         
        this.game = game;         
        this.config = { isFlipped: localStorage.getItem('cvp_flip') === 'true', pieceTheme: '' };                  
        this.dom = {             
            wrapper: document.getElementById('board-wrapper'),             
            squares: document.getElementById('layer-1-squares'),             
            pieces: document.getElementById('layer-4-pieces'),             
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
            rankText.setAttribute('x', '0.8');              
            rankText.setAttribute('y', (i * 12.5) + 3);             
            rankText.setAttribute('font-size', '2.5');              
            rankText.setAttribute('class', (i % 2 === 0) ? 'coord-light' : 'coord-dark');             
            rankText.style.pointerEvents = 'none';              
            rankText.textContent = isWhite ? 8 - i : i + 1;             
            this.dom.coords.appendChild(rankText);             
            
            const fileText = document.createElementNS('http://www.w3.org/2000/svg', 'text');             
            fileText.setAttribute('x', (i * 12.5) + 11.5);              
            fileText.setAttribute('y', '99');             
            fileText.setAttribute('font-size', '2.5');              
            fileText.setAttribute('text-anchor', 'end');              
            fileText.setAttribute('class', (i % 2 !== 0) ? 'coord-light' : 'coord-dark');             
            fileText.style.pointerEvents = 'none';              
            fileText.textContent = isWhite ? files[i] : files[7 - i];             
            this.dom.coords.appendChild(fileText);         
        }     
    }     
    renderPieces() {         
        this.dom.pieces.innerHTML = '';         
        this.pieceNodes = {};         
        const board = this.game.board();         
        for (let r = 0; r < 8; r++) {             
            for (let c = 0; c < 8; c++) {                 
                if (board[r][c]) {                     
                    const piece = board[r][c];                     
                    const sq = String.fromCharCode(97 + c) + (8 - r);                     
                    const el = document.createElement('div');                     
                    el.className = 'piece';                     
                    const pCode = piece.color + piece.type.toUpperCase();                                          
                    el.style.backgroundImage = `url("${this.config.pieceTheme.replace('{piece}', pCode)}")`;                     
                    this.placePieceNode(el, c, r);                     
                    this.dom.pieces.appendChild(el);                     
                    this.pieceNodes[sq] = el;                 
                }             
            }         
        }     
    }     
    placePieceNode(el, col, row) {         
        const visualCol = this.config.isFlipped ? 7 - col : col;         
        const visualRow = this.config.isFlipped ? 7 - row : row;         
        el.style.transform = `translate(${visualCol * 100}%, ${visualRow * 100}%)`;     
    }     
    getSquareFromEvent(e, ignoreBounds = false) {         
        const rect = this.dom.wrapper.getBoundingClientRect();         
        const clientX = e.touches ? (e.touches[0] ? e.touches[0].clientX : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : 0)) : e.clientX;
        const clientY = e.touches ? (e.touches[0] ? e.touches[0].clientY : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : 0)) : e.clientY;

        const x = clientX - rect.left;         
        const y = clientY - rect.top;         
        if (!ignoreBounds && (x < 0 || y < 0 || x > rect.width || y > rect.height)) return null;         
        const clampedX = Math.max(0, Math.min(x, rect.width - 1));         
        const clampedY = Math.max(0, Math.min(y, rect.height - 1));         
        const sqSize = rect.width / 8;                  
        let col = Math.floor(clampedX / sqSize);         
        let row = Math.floor(clampedY / sqSize);         
        if (this.config.isFlipped) { col = 7 - col; row = 7 - row; }         
        return String.fromCharCode(97 + col) + (8 - row);     
    }     
    getSvgCoords(sq) {         
        const file = sq.charCodeAt(0) - 97, rank = 8 - parseInt(sq[1]);         
        const x = this.config.isFlipped ? 7 - file : file;         
        const y = this.config.isFlipped ? 7 - rank : rank;         
        return { x: x + 0.5, y: y + 0.5 };     
    } 
}

// --- INTERACTION & SVGS (RESTORED RIGHT-CLICK ARROWS & PERSISTENT LEGAL HIGHLIGHTS) --- 
class InteractionManager {     
    constructor(app) {         
        this.app = app;         
        this.board = app.board;         
        this.game = app.game;                  
        this.dom = {             
            pane: document.getElementById('layer-7-interaction') || document.body,             
            highlights: document.getElementById('layer-2-highlights'),             
            arrows: document.getElementById('layer-3-arrows'),             
            legal: document.getElementById('layer-5-legal')         
        };                  
        this.rightClickStart = null;         
        this.arrows = new Set();         
        this.highlights = new Set();         
        this.selectedSquare = null; // PERSISTENT STATE

        if (document.getElementById('layer-7-interaction')) {             
            this.bindEvents();         
        }     
    }     
    bindEvents() {         
        // RESTORED: Right-Click Arrow & Highlight Drawing Support
        this.dom.pane.addEventListener('contextmenu', e => e.preventDefault());         
        
        this.dom.pane.addEventListener('pointerdown', e => {
            const sq = this.board.getSquareFromEvent(e);
            if (!sq) return;

            if (e.button === 2) {
                e.preventDefault();
                this.rightClickStart = sq;
                return;
            }

            if (e.button === 0) {
                if (this.app.editor.isEditMode) return;
                
                const pData = this.app.game.get(sq);
                if (pData && pData.color === this.app.game.turn()) {
                    if (this.selectedSquare === sq) {
                        this.selectedSquare = null;
                        this.clearLegalMoves();
                        this.clearAll();
                    } else {
                        this.selectedSquare = sq;
                        this.clearAllHighlightsAndArrows();
                        this.toggleHighlight(sq, 'rgba(255, 255, 0, 0.4)');
                        this.drawLegalMoves(sq);
                        this.app.dragManager.startDrag(sq, e);
                    }
                } else if (this.selectedSquare) {
                    const success = this.app.puzzle.validateUserMove(this.selectedSquare, sq);
                    this.selectedSquare = null;
                    this.clearLegalMoves();
                    this.clearAll();
                } else {
                    this.selectedSquare = null;
                    this.clearLegalMoves();
                    this.clearAll();
                }
            }
        });

        this.dom.pane.addEventListener('pointerup', e => {
            if (e.button === 2 && this.rightClickStart) {
                const targetSq = this.board.getSquareFromEvent(e, true);
                if (targetSq) {
                    if (this.rightClickStart === targetSq) {
                        this.toggleHighlight(targetSq);
                    } else {
                        this.toggleArrow(this.rightClickStart, targetSq);
                    }
                }
                this.rightClickStart = null;
            }
        });
    }     

    clearAllHighlightsAndArrows() {
        this.arrows.clear();
        this.highlights.clear();
        this.renderHighlights();
        this.renderArrows();
    }

    toggleHighlight(sq, color = 'rgba(235, 97, 80, 0.8)') {         
        const id = `${sq}-${color}`;         
        this.highlights.has(id) ? this.highlights.delete(id) : this.highlights.add(id);         
        this.renderHighlights();     
    }     
    toggleArrow(from, to, color = 'rgba(21, 120, 27, 0.85)') {         
        const id = `${from}-${to}-${color}`;         
        this.arrows.has(id) ? this.arrows.delete(id) : this.arrows.add(id);         
        this.renderArrows();     
    }     
    clearAll() { this.arrows.clear(); this.highlights.clear(); this.renderHighlights(); this.renderArrows(); }     
    renderHighlights() {         
        if (!this.dom.highlights) return;         
        this.dom.highlights.innerHTML = '';         
        this.highlights.forEach(data => {             
            const [sq, color] = data.split('-');             
            const { x, y } = this.board.getSvgCoords(sq);             
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');             
            rect.setAttribute('x', x - 0.5); rect.setAttribute('y', y - 0.5);              
            rect.setAttribute('width', 1); rect.setAttribute('height', 1); rect.setAttribute('fill', color);             
            this.dom.highlights.appendChild(rect);         
        });     
    }     
    renderArrows() {         
        if (!this.dom.arrows) return;         
        this.dom.arrows.innerHTML = `<defs><marker id="arrowhead" markerWidth="2.5" markerHeight="2.5" refX="1.5" refY="1.25" orient="auto"><polygon points="0 0, 2.5 1.25, 0 2.5" fill="rgba(21, 120, 27, 0.85)"/></marker></defs>`;         
        this.arrows.forEach(data => {             
            const [from, to, color] = data.split('-');             
            const c1 = this.board.getSvgCoords(from), c2 = this.board.getSvgCoords(to);             
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');             
            line.setAttribute('x1', c1.x); line.setAttribute('y1', c1.y);              
            line.setAttribute('x2', c2.x); line.setAttribute('y2', c2.y);             
            line.setAttribute('class', 'pro-arrow'); line.style.stroke = color;             
            line.style.strokeWidth = 0.15; line.style.strokeLinecap = "round"; line.setAttribute("marker-end", "url(#arrowhead)");             
            this.dom.arrows.appendChild(line);         
        });     
    }     
    drawLegalMoves(sq) {         
        this.clearLegalMoves();         
        if (!this.dom.legal) return;         
        
        let moves = [];
        try {
            moves = this.game.moves({ square: sq, verbose: true });
        } catch (err) {
            moves = [];
        }

        moves.forEach(m => {             
            const { x, y } = this.board.getSvgCoords(m.to);             
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');             
            circle.setAttribute('cx', x); circle.setAttribute('cy', y);             
            if (m.flags.includes('c') || m.flags.includes('e')) {                 
                circle.setAttribute('r', 0.45); circle.setAttribute('fill', 'transparent');                  
                circle.setAttribute('stroke', 'rgba(0,0,0,0.5)'); circle.setAttribute('stroke-width', 0.12);             
            } else {                  
                circle.setAttribute('r', 0.22); circle.setAttribute('fill', 'rgba(21, 120, 27, 0.65)');              
            }             
            this.dom.legal.appendChild(circle);         
        });     
    }     
    clearLegalMoves() { if(this.dom.legal) this.dom.legal.innerHTML = ''; } 
}

// --- 60FPS PHYSICS & MOBILE TOUCH DRAGGING --- 
class DragManager {     
    constructor(app) {         
        this.app = app;         
        this.board = app.board;         
        this.dragLayer = document.getElementById('layer-8-drag');         
        this.active = false;         
        this.dragState = { sq: null, el: null, offsetX: 0, offsetY: 0 };         
        this.bindEvents();     
    }     
    bindEvents() {         
        const handleMove = (e) => {
            if (this.active) { 
                e.preventDefault(); 
                requestAnimationFrame(() => this.moveDrag(e)); 
            }
        };
        const handleUp = (e) => {
            if (this.active) {                 
                this.endDrag(this.board.getSquareFromEvent(e, true));             
            }
        };

        document.addEventListener('pointermove', handleMove, { passive: false });         
        document.addEventListener('touchmove', handleMove, { passive: false });         
        document.addEventListener('pointerup', handleUp);         
        document.addEventListener('touchend', handleUp);         
    }     
    startDrag(sq, e) {         
        const pieceEl = this.board.pieceNodes[sq];         
        if (!pieceEl) return;                  
        
        if (!this.app.editor.isEditMode) {             
            const pData = this.app.game.get(sq);             
            if (!pData || pData.color !== this.app.game.turn()) return;         
        }         
        this.active = true;         
        this.dragState = { sq, el: pieceEl };         
        const rect = pieceEl.getBoundingClientRect();         
        
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        this.dragState.offsetX = clientX - rect.left;         
        this.dragState.offsetY = clientY - rect.top;         
        if (this.dragLayer) this.dragLayer.appendChild(pieceEl);         
        pieceEl.classList.add('dragging');         
        this.moveDrag(e);     
    }     
    moveDrag(e) {         
        if (!this.active || !this.dragState.el) return;
        const rect = this.board.dom.wrapper.getBoundingClientRect();         
        const clientX = e.touches ? (e.touches[0] ? e.touches[0].clientX : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : 0)) : e.clientX;
        const clientY = e.touches ? (e.touches[0] ? e.touches[0].clientY : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : 0)) : e.clientY;

        const x = clientX - rect.left - this.dragState.offsetX;         
        const y = clientY - rect.top - this.dragState.offsetY;         
        this.dragState.el.style.transform = `translate(${x}px, ${y}px) scale(1.15)`;     
    }     
    endDrag(targetSq) {         
        if (!this.active) return;
        this.active = false;         
        const { sq: sourceSq, el: pieceEl } = this.dragState;         
        if(!pieceEl) return;
        
        pieceEl.classList.remove('dragging');         
        
        if(this.board.dom.pieces) this.board.dom.pieces.appendChild(pieceEl);          
        
        if (this.app.editor.isEditMode) {             
            if (!targetSq) {                 
                this.app.editor.removePiece(sourceSq); 
            } else if (sourceSq !== targetSq) {                 
                const pData = this.app.game.get(sourceSq);                 
                this.app.game.remove(sourceSq);                 
                this.app.game.put(pData, targetSq);                 
                this.app.board.renderPieces();                 
                this.app.audio.play('move');             
            } else {
                const file = sourceSq.charCodeAt(0) - 97;
                const rank = 8 - parseInt(sourceSq[1], 10);
                this.board.placePieceNode(pieceEl, file, rank);
            }
            return;         
        }         
        
        if (targetSq && sourceSq !== targetSq) {
            this.app.puzzle.validateUserMove(sourceSq, targetSq);
        } else {             
            const file = sourceSq.charCodeAt(0) - 97; 
            const rank = 8 - parseInt(sourceSq[1], 10);             
            this.board.placePieceNode(pieceEl, file, rank);         
        }     
    } 
}

// --- BOARD EDITOR MANAGER --- 
class BoardEditor {     
    constructor(app) {         
        this.app = app;         
        this.isEditMode = false;         
        this.selectedPiece = null;                  
        document.getElementById('btn-editor-mode')?.addEventListener('click', () => this.toggleMode());         
        document.getElementById('btn-clear-board')?.addEventListener('click', () => { this.app.game.clear(); this.app.board.renderPieces(); });         
        document.getElementById('btn-start-pos')?.addEventListener('click', () => { this.app.game.reset(); this.app.board.renderPieces(); });         
        document.getElementById('btn-export-fen')?.addEventListener('click', () => {             
            navigator.clipboard.writeText(this.app.game.fen());             
            alert('FEN Copied to Clipboard!');         
        });                  
        document.querySelectorAll('.palette-piece').forEach(el => {             
            el.addEventListener('click', (e) => {                 
                document.querySelectorAll('.palette-piece').forEach(p => p.classList.remove('bg-blue-500'));                 
                e.target.classList.add('bg-blue-500');                 
                this.selectedPiece = e.target.dataset.piece;             
            });         
        });         
        
        const pane = document.getElementById('layer-7-interaction');         
        if (pane) {             
            pane.addEventListener('pointerdown', e => {                 
                if (this.isEditMode && e.button === 0 && this.selectedPiece) {                     
                    const sq = this.app.board.getSquareFromEvent(e);                     
                    if (sq && !this.app.board.pieceNodes[sq]) {                         
                        this.app.game.put({ type: this.selectedPiece[1].toLowerCase(), color: this.selectedPiece[0] }, sq);                         
                        this.app.board.renderPieces();                         
                        this.app.audio.play('move');                     
                    }                 
                }             
            });         
        }     
    }     
    toggleMode() {         
        this.isEditMode = !this.isEditMode;                  
        const edPanel = document.getElementById('editor-panel');         
        const pzPanel = document.getElementById('puzzle-panel');         
        const btnMode = document.getElementById('btn-editor-mode');         
        if (edPanel) edPanel.classList.toggle('hidden', !this.isEditMode);         
        if (pzPanel) pzPanel.classList.toggle('hidden', this.isEditMode);                  
        if (this.isEditMode) {             
            this.app.setStatus("Board Editor Active. Drag or place pieces.", "text-amber-400");             
            if (btnMode) { btnMode.classList.add('bg-amber-500', 'text-white'); btnMode.classList.remove('text-amber-500', 'bg-amber-600/20'); }         
        } else {             
            if (btnMode) { btnMode.classList.remove('bg-amber-500', 'text-white'); btnMode.classList.add('text-amber-500', 'bg-amber-600/20'); }             
            this.app.puzzle.loadNextPuzzle();          
        }     
    }     
    removePiece(sq) {         
        this.app.game.remove(sq);         
        this.app.board.renderPieces();     
    } 
}

// --- DEVICE MEMORY CACHING & RESILIENT SYNC PUZZLE MANAGER --- 
class PuzzleManager {     
    constructor(app) {         
        this.app = app;         
        this.currentPuzzle = null;         
        this.solutionMoves = [];         
        this.moveCursor = 0;         
        this.hintStage = 0;                  
        this.history = [];         
        this.historyIndex = -1;         
        this.cacheBuffer = [];
        this.isFetching = false;
        
        window.addEventListener('online', () => {
            this.app.setStatus("Connection restored. Syncing buffer...", "text-green-400");
            this.fillCacheBuffer();
        });
        window.addEventListener('offline', () => {
            this.app.setStatus("Offline mode. Loading from memory cache.", "text-yellow-400");
        });
    }     
    
    async loadNextPuzzle() {         
        if (this.historyIndex < this.history.length - 1) {             
            this.historyIndex++;             
            this.loadPuzzleState(this.history[this.historyIndex]);             
            return;         
        }         
        
        if (this.cacheBuffer.length > 0) {
            const cachedPuzzle = this.cacheBuffer.shift();
            this.history.push(cachedPuzzle);
            this.historyIndex = this.history.length - 1;
            this.loadPuzzleState(cachedPuzzle);
            this.fillCacheBuffer(); 
            return;
        }

        try {             
            this.app.setStatus("Fetching optimal puzzle...", "text-blue-400");             
            const puzzle = await this.fetchPuzzleFromNetworkWithRetry();
            
            if (puzzle) {                 
                this.history.push(puzzle);                 
                this.historyIndex = this.history.length - 1;                 
                this.loadPuzzleState(puzzle);
                this.fillCacheBuffer(); 
            } else {                 
                this.app.setStatus("No puzzles found. Broaden your filters.", "text-yellow-400");             
            }         
        } catch(e) {             
            const localCache = localStorage.getItem('cvp_offline_puzzle');
            if (localCache) {
                const puzzle = JSON.parse(localCache);
                this.app.setStatus("Offline: Loaded from device storage.", "text-yellow-400");
                this.history.push(puzzle);
                this.historyIndex = this.history.length - 1;
                this.loadPuzzleState(puzzle);
            } else {
                this.app.setStatus("Network Error. Check connection.", "text-red-500");
            }
        }     
    }     

    async fetchPuzzleFromNetworkWithRetry(retries = 3, delay = 200) {
        const minR = document.getElementById('filter-rating-min')?.value || 600;
        const maxR = document.getElementById('filter-rating-max')?.value || 3000;
        const theme = document.getElementById('filter-theme')?.value || 'all';
        const variation = document.getElementById('filter-variation')?.value || 'any';
        const colorInput = document.querySelector('input[name="filter-color"]:checked');
        const color = colorInput ? colorInput.value : 'any';
        
        const fetchUrl = `api/load_puzzle.php?_t=${Date.now()}&min_rating=${minR}&max_rating=${maxR}&theme=${theme}&variation=${variation}&color=${color}`;

        for (let i = 0; i < retries; i++) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 4000); 
                
                const res = await fetch(fetchUrl, { signal: controller.signal });
                clearTimeout(timeoutId);
                
                const json = await res.json();
                
                const badge = document.getElementById('puzzle-count-badge');
                if (badge && json.total_count !== undefined) {
                    badge.innerText = `Matched: ${json.total_count.toLocaleString()}`;
                }

                if (json.success && json.data) {
                    localStorage.setItem('cvp_offline_puzzle', JSON.stringify(json.data));
                    return json.data;
                }
            } catch (err) {
                if (i < retries - 1) {
                    await new Promise(res => setTimeout(res, delay)); 
                }
            }
        }
        return null;
    }

    async fillCacheBuffer() {
        if (this.isFetching || this.cacheBuffer.length >= 3) return;
        this.isFetching = true;
        try {
            const nextP = await this.fetchPuzzleFromNetworkWithRetry(1, 0);
            if (nextP) {
                this.cacheBuffer.push(nextP);
            }
        } finally {
            this.isFetching = false;
        }
    }
    
    loadPreviousPuzzle() {         
        if (this.historyIndex > 0) {             
            this.historyIndex--;             
            this.loadPuzzleState(this.history[this.historyIndex]);         
        } else {             
            this.app.setStatus("No previous puzzles.", "text-yellow-500");         
        }     
    }     
    
    loadPuzzleState(puzzleData) {         
        this.currentPuzzle = puzzleData;         
        this.solutionMoves = this.currentPuzzle.moves.trim().split(' ');         
        this.moveCursor = 0;         
        this.hintStage = 0;                  
        
        this.app.game.load(this.currentPuzzle.fen);         
        this.app.board.renderPieces();         
        
        const notBody = document.getElementById('notation-body');         
        if(notBody) notBody.innerHTML = '';                   
        this.app.interaction.clearAll();         
        
        this.updateTurnIndicator();

        const colorToPlay = this.app.game.turn() === 'w' ? 'White' : 'Black';
        this.app.setStatus(`Opponent thinking... (${colorToPlay} to play)`, "text-amber-300 font-semibold");
        
        setTimeout(() => this.playOpponentMove(), 200);                  
        
        const rEl = document.getElementById('ui-rating');         
        if (rEl) rEl.innerText = `Elo: ${this.currentPuzzle.rating}`;     
    }    

    updateTurnIndicator() {
        const turnDot = document.getElementById('turn-dot');
        const turnText = document.getElementById('turn-text');
        if (!turnDot || !turnText) return;

        const isWhiteTurn = this.app.game.turn() === 'w';
        turnDot.className = `w-2.5 h-2.5 rounded-full inline-block ${isWhiteTurn ? 'bg-white border border-zinc-400' : 'bg-black border border-zinc-600'}`;
        turnText.innerText = isWhiteTurn ? 'White to move' : 'Black to move';
    }

    playOpponentMove() {         
        if (this.moveCursor >= this.solutionMoves.length) return;         
        const moveStr = this.solutionMoves[this.moveCursor];         
        const moveObj = this.app.game.move(moveStr, {sloppy: true});                  
        this.app.board.renderPieces();         
        this.addNotation(moveObj.san);                  
        this.app.interaction.clearAll();         
        this.app.interaction.toggleHighlight(moveStr.substring(0,2), 'rgba(255,255,0,0.3)');         
        this.app.interaction.toggleHighlight(moveStr.substring(2,4), 'rgba(255,255,0,0.4)');                  
        this.moveCursor++;         
        
        this.updateTurnIndicator();

        moveObj.captured ? this.app.audio.play('capture') : this.app.audio.play('move');         
        this.app.setStatus("Your turn. Find the best move.", "text-emerald-400 font-bold");     
    }     
    validateUserMove(source, target) {         
        const expectedMoveStr = this.solutionMoves[this.moveCursor];         
        const userMoveStr = source + target;          
        if (expectedMoveStr && expectedMoveStr.startsWith(userMoveStr)) {             
            const moveObj = this.app.game.move(expectedMoveStr, {sloppy: true});             
            this.app.audio.play(moveObj.captured ? 'capture' : 'move');             
            this.app.board.renderPieces();             
            this.addNotation(moveObj.san);             
            this.moveCursor++;             
            this.hintStage = 0;                          
            this.app.interaction.clearAll();             

            this.updateTurnIndicator();

            if (this.moveCursor >= this.solutionMoves.length) {                 
                this.app.audio.play('correct');                 
                this.app.setStatus("Puzzle Solved!", "text-green-400 font-bold");                 
                
                const autoLoadNext = document.getElementById('toggle-autoload');
                if (!autoLoadNext || autoLoadNext.checked) {
                    setTimeout(() => this.loadNextPuzzle(), 800);             
                }
            } else {                 
                this.app.setStatus("Correct! Opponent replying...", "text-green-300 font-semibold");                 
                setTimeout(() => this.playOpponentMove(), 200);             
            }             
            return true;         
        } else {             
            this.app.audio.play('wrong');             
            this.app.interaction.toggleHighlight(source, 'rgba(255,0,0,0.6)');             
            setTimeout(() => this.app.interaction.clearAll(), 1000);             
            this.app.setStatus("Incorrect move. Try again.", "text-red-400 font-bold");             
            return false;          
        }     
    }     
    addNotation(san) {         
        const notBody = document.getElementById('notation-body');         
        if(!notBody) return;         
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
        const from = nextMove.substring(0, 2);         
        const to = nextMove.substring(2, 4);         
        this.hintStage++;         
        this.app.interaction.clearAll();         
        if (this.hintStage === 1) {             
            this.app.interaction.toggleHighlight(from, 'rgba(255, 255, 0, 0.4)');             
            this.app.setStatus("Hint: Look at the highlighted piece.", "text-yellow-400 font-bold");         
        }          
        else if (this.hintStage === 2) {             
            this.app.interaction.toggleHighlight(from, 'rgba(255, 255, 0, 0.4)');             
            this.app.interaction.toggleArrow(from, to, 'rgba(21, 120, 27, 0.85)');             
            this.app.setStatus("Hint: Play this exact move.", "text-yellow-400 font-bold");         
        }         
        else {             
            this.app.interaction.toggleHighlight(from, 'rgba(255, 255, 0, 0.4)');             
            this.app.interaction.toggleArrow(from, to, 'rgba(21, 120, 27, 0.85)');             
            const p = this.app.game.get(from);             
            const pName = p ? p.type.toUpperCase() : '';             
            this.app.setStatus(`Solution: Move ${pName} from ${from} to ${to}`, "text-green-400 font-bold");         
        }     
    } 
}

// --- MAIN ORCHESTRATOR --- 
class App {    
    constructor() {         
        this.game = new Chess();                  
        this.audio = new SoundManager();         
        this.board = new CoreBoard(this.game);         
        this.theme = new ThemeManager(this.board);                  
        this.appTheme = new AppThemeManager(); 
        
        this.editor = new BoardEditor(this);         
        this.interaction = new InteractionManager(this);         
        this.dragManager = new DragManager(this);         
        this.puzzle = new PuzzleManager(this);                  
        
        this.theme.applyThemes();          
        this.appTheme.applyPageTheme(this.appTheme.currentTheme);
        
        this.bindSettings();                  
        if(!this.editor.isEditMode) {             
            this.puzzle.loadNextPuzzle();         
        }     
    }     
    bindSettings() {     
        const populateSelects = (themeSel, pieceSel) => {
            if (themeSel) {             
                themeSel.innerHTML = Object.keys(this.theme.boardThemes).map(t => `<option value="${t}">${t}</option>`).join('');             
                themeSel.value = this.theme.currentBoardTheme;             
            }         
            if (pieceSel) {             
                pieceSel.innerHTML = this.theme.pieceThemes.map(t => `<option value="${t}">${t}</option>`).join('');             
                pieceSel.value = this.theme.currentPieceTheme;             
            }
        };

        const modalSelTheme = document.getElementById('modal-sel-theme');
        const modalSelPieces = document.getElementById('modal-sel-pieces');

        populateSelects(modalSelTheme, modalSelPieces);

        modalSelTheme?.addEventListener('change', e => this.theme.setBoardTheme(e.target.value));
        modalSelPieces?.addEventListener('change', e => this.theme.setPieceTheme(e.target.value));

        const settingsModal = document.getElementById('settings-modal');
        document.getElementById('btn-settings')?.addEventListener('click', () => settingsModal?.classList.remove('hidden'));
        document.getElementById('btn-close-settings')?.addEventListener('click', () => settingsModal?.classList.add('hidden'));
        document.getElementById('btn-save-settings')?.addEventListener('click', () => settingsModal?.classList.add('hidden'));

        const modalSelPageTheme = document.getElementById('modal-sel-pagetheme');
        if (modalSelPageTheme) {
            modalSelPageTheme.value = this.appTheme.currentTheme;
            modalSelPageTheme.addEventListener('change', e => {
                this.appTheme.applyPageTheme(e.target.value);
            });
        }

        const handleNext = () => {
            this.puzzle.cacheBuffer = [];
            this.puzzle.historyIndex = this.puzzle.history.length; 
            this.puzzle.loadNextPuzzle();
        };
        const handlePrev = () => this.puzzle.loadPreviousPuzzle();
        const handleHint = () => this.puzzle.triggerHint();
        const handleFlip = () => { this.board.flip(); this.interaction.clearAll(); };

        document.getElementById('btn-prev')?.addEventListener('click', handlePrev);         
        document.getElementById('m-btn-prev')?.addEventListener('click', handlePrev);

        document.getElementById('btn-next')?.addEventListener('click', handleNext);         
        document.getElementById('m-btn-next')?.addEventListener('click', handleNext);

        document.getElementById('btn-hint')?.addEventListener('click', handleHint);         
        document.getElementById('m-btn-hint')?.addEventListener('click', handleHint);

        document.getElementById('btn-flip')?.addEventListener('click', handleFlip);         
        document.getElementById('m-btn-flip')?.addEventListener('click', handleFlip);

        const refreshOnFilterChange = () => {
            if(!this.editor.isEditMode) {
                this.puzzle.cacheBuffer = [];
                this.puzzle.historyIndex = this.puzzle.history.length;
                this.puzzle.loadNextPuzzle(); 
            }
        };
        document.getElementById('filter-rating-min')?.addEventListener('change', refreshOnFilterChange);
        document.getElementById('filter-rating-max')?.addEventListener('change', refreshOnFilterChange);
        document.getElementById('filter-theme')?.addEventListener('change', refreshOnFilterChange);
        document.getElementById('filter-variation')?.addEventListener('change', refreshOnFilterChange);
        document.querySelectorAll('input[name="filter-color"]').forEach(el => el.addEventListener('change', refreshOnFilterChange));
        
        const modalToggleCoords = document.getElementById('modal-toggle-coords');
        const updateCoordsVisibility = (visible) => {
            const el = document.getElementById('layer-6-coords');
            if(el) el.style.opacity = visible ? '1' : '0';
            if(modalToggleCoords) modalToggleCoords.checked = visible;
        };

        modalToggleCoords?.addEventListener('change', e => updateCoordsVisibility(e.target.checked));

        const btnSound = document.getElementById('btn-sound');         
        if (btnSound) {             
            btnSound.innerText = this.audio.muted ? 'Muted' : 'Sound';             
            btnSound.addEventListener('click', () => { 
                btnSound.innerText = this.audio.toggleMute() ? 'Muted' : 'Sound'; 
            });         
        }
    }     
    setStatus(msg, cssClass) {         
        const el = document.getElementById('ui-status');         
        if (el) {             
            el.className = `p-3 rounded text-sm text-center font-medium mb-3 border transition-colors duration-300 ${cssClass}`;             
            el.innerText = msg;         
        }     
    }  
}

window.addEventListener('DOMContentLoaded', () => {     
    window.chessApp = new App(); 
});