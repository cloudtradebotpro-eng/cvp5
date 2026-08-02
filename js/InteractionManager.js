// js/InteractionManager.js
export class InteractionManager {
    constructor(app) {
        this.app = app;
        this.board = app.board;
        this.game = app.game;
        
        this.dom = {
            pane: document.getElementById('layer-7-interaction'),
            dragLayer: document.getElementById('layer-8-drag'),
            highlights: document.getElementById('layer-2-highlights'),
            arrows: document.getElementById('layer-3-arrows'),
            legal: document.getElementById('layer-5-legal')
        };
        
        // Dragging is handled exclusively by DragManager
        this.rightClickStart = null;
        this.arrows = new Set();
        this.highlights = new Set();

        this.bindEvents();
    }

    bindEvents() {
        this.dom.pane.addEventListener("contextmenu", e => e.preventDefault());

        this.dom.pane.addEventListener("pointerdown", e => {
            const sq = this.board.getSquareFromEvent(e);
            if (!sq) return;

            // Right click
            if (e.button === 2) {
                e.preventDefault();
                this.rightClickStart = sq;
                return;
            }

            // Left click
            if (e.button !== 0) return;
            if (this.app.editor?.isEditMode) return;

            this.clearAll();
            this.drawLegalMoves(sq);
        });

        document.addEventListener("pointerup", e => {
            if (e.button !== 2) return;
            if (!this.rightClickStart) return;

            const targetSq = this.board.getSquareFromEvent(e, true);
            if (targetSq) {
                if (targetSq === this.rightClickStart) {
                    this.toggleHighlight(targetSq);
                } else {
                    this.toggleArrow(this.rightClickStart, targetSq);
                }
            }
            this.rightClickStart = null;
        });
    }

    // --- SVG ENGINE ---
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

    clearAll(){
        this.clearLegalMoves();
        this.highlights.clear();
        this.arrows.clear();
        this.renderHighlights();
        this.renderArrows();
    }

    renderHighlights() {
        this.dom.highlights.innerHTML = '';
        this.highlights.forEach(data => {
            const [sq, color] = data.split('-');
            const { x, y } = this.board.getSvgCoords(sq);
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', x - 0.5); rect.setAttribute('y', y - 0.5); rect.setAttribute('width', 1); rect.setAttribute('height', 1); rect.setAttribute('fill', color);
            this.dom.highlights.appendChild(rect);
        });
    }

    renderArrows() {
        this.dom.arrows.innerHTML = `<defs><marker id="arrowhead" markerWidth="2.5" markerHeight="2.5" refX="1.5" refY="1.25" orient="auto"><polygon points="0 0, 2.5 1.25, 0 2.5" fill="rgba(21, 120, 27, 0.85)"/></marker></defs>`;
        this.arrows.forEach(data => {
            const [from, to, color] = data.split('-');
            const c1 = this.board.getSvgCoords(from), c2 = this.board.getSvgCoords(to);
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', c1.x); line.setAttribute('y1', c1.y); line.setAttribute('x2', c2.x); line.setAttribute('y2', c2.y);
            line.setAttribute('class', 'pro-arrow'); line.style.stroke = color;
            this.dom.arrows.appendChild(line);
        });
    }

    drawLegalMoves(square){
        this.clearLegalMoves();
        let moves=[];
        try{
            moves=this.game.moves({
                square,
                verbose:true
            });
        }catch{
            return;
        }
        for(const move of moves){
            const {x,y}=this.board.getSvgCoords(move.to);
            const circle=document.createElementNS(
                "http://www.w3.org/2000/svg",
                "circle"
            );
            circle.setAttribute("cx",x);
            circle.setAttribute("cy",y);
            if(move.flags.includes("c")||move.flags.includes("e")){
                circle.setAttribute("r",0.45);
                circle.setAttribute("fill","transparent");
                circle.setAttribute("stroke","rgba(0,0,0,.45)");
                circle.setAttribute("stroke-width","0.12");
            }else{
                circle.setAttribute("r",0.22);
                circle.setAttribute("fill","rgba(21,120,27,.65)");
            }
            this.dom.legal.appendChild(circle);
        }
    }

    clearLegalMoves() { 
        if (this.dom.legal) this.dom.legal.innerHTML = ''; 
    }
}