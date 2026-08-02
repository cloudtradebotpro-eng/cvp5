<?php
// Include the common header file
include 'header.php';
?>

    <main class="flex-1 flex flex-col lg:flex-row p-3 lg:p-6 gap-6 overflow-y-auto min-h-0">                  
        <div class="flex-1 flex justify-center items-center">             
            <div class="board-container">                 
                <div id="board-wrapper">                     
                    <div id="layer-1-squares" class="layer"></div>                     
                    <svg id="layer-2-highlights" class="layer" viewBox="0 0 8 8"></svg>                     
                    <svg id="layer-3-arrows" class="layer" viewBox="0 0 8 8">                         
                        <defs><marker id="arrowhead" markerWidth="2.5" markerHeight="2.5" refX="1.5" refY="1.25" orient="auto"><polygon points="0 0, 2.5 1.25, 0 2.5" fill="rgba(21, 120, 27, 0.85)"/></marker></defs>                     
                    </svg>                     
                    <div id="layer-4-pieces" class="layer"></div>                     
                    <svg id="layer-5-legal" class="layer" viewBox="0 0 8 8"></svg>                     
                    <svg id="layer-6-coords" class="layer" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>                     
                    <div id="layer-7-interaction" class="layer absolute inset-0"></div>                     
                    <div id="layer-8-drag" class="layer"></div>                 
                </div>             
            </div>         
        </div>         
        <div class="w-full lg:w-[400px] flex flex-col gap-4 shrink-0 z-10">                          
            
            <div id="filter-panel" class="bg-panel border border-border rounded-lg p-3.5 shadow-lg flex flex-col gap-2.5 transition-colors duration-300">
                <div class="border-b border-border pb-1.5 mb-1 flex justify-between items-center">
                    <span class="text-xs font-bold uppercase tracking-wider text-amber-500">Performance & ELO Thresholds</span>
                    <span id="puzzle-count-badge" class="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30 font-mono">Matched: ...</span>
                </div>
                
                <div class="flex flex-col gap-2 text-sm text-zinc-300">
                    <div class="flex justify-between items-center">
                        <label for="filter-rating-min" class="text-xs text-zinc-400">Min. Rating:</label>
                        <input type="number" id="filter-rating-min" value="600" step="50" class="w-24 bg-zinc-800 text-center border border-zinc-700 rounded py-1 outline-none focus:border-amber-500 transition text-xs text-zinc-200">
                    </div>
                    <div class="flex justify-between items-center">
                        <label for="filter-rating-max" class="text-xs text-zinc-400">Max. Rating:</label>
                        <input type="number" id="filter-rating-max" value="3000" step="50" class="w-24 bg-zinc-800 text-center border border-zinc-700 rounded py-1 outline-none focus:border-amber-500 transition text-xs text-zinc-200">
                    </div>
                </div>

                <div class="border-b border-border pb-1.5 mt-1.5 mb-1">
                    <span class="text-xs font-bold uppercase tracking-wider text-amber-500">Tactical Context Filters</span>
                </div>
                
                <div class="flex flex-col gap-2.5 text-sm text-zinc-300">
                    <div class="flex flex-col gap-1">
                        <label for="filter-theme" class="text-xs text-zinc-400">Tactical Motif / Theme</label>
                        <select id="filter-theme" class="bg-zinc-800 border border-zinc-700 rounded py-1.5 px-2 outline-none focus:border-amber-500 transition cursor-pointer w-full text-xs text-zinc-200">
                            <option value="all">Healthy Mix (All Themes)</option>
                            <option value="opening">Opening Phase</option>
                            <option value="middlegame">Middlegame Phase</option>
                            <option value="endgame">Endgame Phase</option>
                            <option value="fork">Fork / Double Attack</option>
                            <option value="pin">Pin</option>
                            <option value="skewer">Skewer</option>
                            <option value="discoveredAttack">Discovered Attack</option>
                            <option value="sacrifice">Sacrifice</option>
                            <option value="mate">Any Checkmate</option>
                            <option value="mateIn1">Mate in 1</option>
                            <option value="mateIn2">Mate in 2</option>
                        </select>
                    </div>

                    <div id="variation-container" class="flex flex-col gap-1 hidden">
                        <label for="filter-variation" class="text-xs text-zinc-400">Opening / Variation System</label>
                        <select id="filter-variation" class="bg-zinc-800 border border-zinc-700 rounded py-1.5 px-2 outline-none focus:border-amber-500 transition cursor-pointer w-full text-xs text-zinc-200">
                            <option value="any">Any Opening / System</option>
                            <option value="Sicilian_Defense">Sicilian Defense</option>
                            <option value="French_Defense">French Defense</option>
                            <option value="Italian_Game">Italian Game</option>
                            <option value="Ruy_Lopez">Ruy Lopez</option>
                            <option value="Caro-Kann_Defense">Caro-Kann Defense</option>
                            <option value="Queens_Gambit_Declined">Queen's Gambit Declined</option>
                            <option value="Kings_Indian_Defense">King's Indian Defense</option>
                            <option value="London_System">London System</option>
                        </select>
                    </div>

                    <div class="flex flex-col gap-1 mt-0.5">
                        <label class="text-xs text-zinc-400 mb-1">Side to Move</label>
                        <div class="flex items-center justify-between text-xs px-1">
                            <label class="flex items-center gap-1.5 cursor-pointer">
                                <input type="radio" name="filter-color" value="any" checked class="cvp-radio h-3 w-3 bg-zinc-900 border-zinc-700">
                                <span>Any Side</span>
                            </label>
                            <label class="flex items-center gap-1.5 cursor-pointer">
                                <input type="radio" name="filter-color" value="black" class="cvp-radio h-3 w-3 bg-zinc-900 border-zinc-700">
                                <span>White to Play</span>
                            </label>
                            <label class="flex items-center gap-1.5 cursor-pointer">
                                <input type="radio" name="filter-color" value="white" class="cvp-radio h-3 w-3 bg-zinc-900 border-zinc-700">
                                <span>Black to Play</span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            <div id="puzzle-panel" class="flex flex-col gap-4 h-full">                 
                <div class="bg-panel border border-border rounded-lg p-4 shadow-lg flex flex-col transition-colors duration-300">                     
                    <div class="flex justify-between items-center mb-3 border-b border-border pb-2">                         
                        <span class="font-bold text-white flex items-center gap-2">
                            Tactical Trainer 
                            <span id="turn-indicator-badge" class="inline-flex items-center gap-1 text-[11px] bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700 font-mono text-amber-400">
                                <span id="turn-dot" class="w-2 h-2 rounded-full bg-white inline-block"></span> 
                                <span id="turn-text">White to move</span>
                            </span>
                        </span>                         
                        <span id="ui-rating" class="text-xs bg-zinc-800 text-amber-400 px-2 py-1 rounded border border-amber-500/25">Elo: ---</span>                     
                    </div>                     
                    <div id="ui-status" class="bg-black/40 text-blue-400 p-3 rounded text-sm text-center font-medium mb-3 border border-blue-500/10">Initializing Engine...</div>                                          
                    <div class="grid grid-cols-3 gap-2">                         
                        <button id="btn-prev" class="bg-zinc-800 hover:bg-zinc-700 py-2.5 rounded text-sm text-zinc-400 font-bold transition">Prev</button>                         
                        <button id="btn-hint" class="bg-zinc-800 hover:bg-zinc-700 py-2.5 rounded text-sm text-amber-400 font-bold transition">Hint</button>                         
                        <button id="btn-next" class="bg-blue-600 hover:bg-blue-500 py-2.5 rounded text-sm text-white font-bold transition shadow-lg shadow-blue-900/50">Next</button>                     
                    </div>                 
                </div>                 
                <div class="bg-panel border border-border rounded-lg flex-1 shadow-lg flex flex-col overflow-hidden min-h-[140px] transition-colors duration-300">                     
                    <div class="bg-black/20 p-2 border-b border-border text-xs font-bold uppercase tracking-wider text-zinc-500">Move Notation</div>                     
                    <div id="notation-body" class="p-3 text-sm font-mono overflow-y-auto flex-1 flex flex-wrap content-start gap-1"></div>                 
                </div>             
            </div>
            
            <div id="editor-panel" class="hidden bg-panel border border-border rounded-lg p-4 shadow-lg flex flex-col h-full transition-colors duration-300">                 
                <div class="flex justify-between items-center border-b border-border pb-2 mb-4">                     
                    <span class="font-bold text-white">Board Setup</span>                     
                    <button id="btn-export-fen" class="text-xs bg-zinc-700 hover:bg-zinc-600 px-3 py-1.5 rounded transition font-bold">Copy FEN</button>                 
                </div>                 
                <p class="text-xs text-zinc-500 mb-2 italic">Select a piece, then click squares to place.</p>                 
                <div class="flex justify-around bg-white/5 p-2 rounded-lg mb-2 border border-white/10">                     
                    <img src="assets/pieces/cburnett/wK.svg" data-piece="wK" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/wQ.svg" data-piece="wQ" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/wR.svg" data-piece="wR" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/wB.svg" data-piece="wB" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/wN.svg" data-piece="wN" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/wP.svg" data-piece="wP" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                 
                </div>                 
                <div class="flex justify-around bg-black/40 p-2 rounded-lg mb-auto border border-black/50">                     
                    <img src="assets/pieces/cburnett/bK.svg" data-piece="bK" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/bQ.svg" data-piece="bQ" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/bR.svg" data-piece="bR" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/bB.svg" data-piece="bB" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/bN.svg" data-piece="bN" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                     
                    <img src="assets/pieces/cburnett/bP.svg" data-piece="bP" class="palette-piece w-10 h-10 cursor-pointer rounded transition hover:scale-110">                 
                </div>                 
                <div class="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-border">                     
                    <button id="btn-clear-board" class="bg-red-900/40 hover:bg-red-900/80 py-2.5 rounded text-sm text-red-300 font-bold transition border border-red-800">Clear Board</button>                     
                    <button id="btn-start-pos" class="bg-zinc-700 hover:bg-zinc-600 py-2.5 rounded text-sm text-white font-bold transition">Start Pos</button>                 
                </div>             
            </div>         
        </div>     
    </main>     

    <script>
        document.addEventListener('DOMContentLoaded', () => {
            const themeSelect = document.getElementById('filter-theme');
            const variationContainer = document.getElementById('variation-container');

            function updateVariationVisibility() {
                if (themeSelect.value === 'all') {
                    variationContainer.classList.add('hidden');
                } else {
                    variationContainer.classList.remove('hidden');
                }
            }

            // Run on load
            updateVariationVisibility();

            // Run on change
            themeSelect.addEventListener('change', updateVariationVisibility);
        });
    </script>

<?php
// Include the common footer file
include 'footer.php';
?>