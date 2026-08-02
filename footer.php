<div id="settings-modal" class="hidden fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex justify-center items-center p-4">
        <div class="bg-panel border border-border rounded-xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            <div class="flex justify-between items-center border-b border-border pb-3">
                <h3 class="font-bold text-lg text-amber-400">⚙ Professional Settings & Themes</h3>
                <button id="btn-close-settings" class="text-zinc-400 hover:text-white font-bold text-lg px-2">✕</button>
            </div>
            
            <div class="flex flex-col gap-4 text-sm">
                <div class="flex flex-col gap-1.5">
                    <label class="text-xs text-zinc-400 font-semibold">App Interface Theme</label>
                    <select id="modal-sel-pagetheme" class="bg-zinc-800 text-xs px-3 py-2 rounded border border-zinc-700 outline-none cursor-pointer text-zinc-200">
                        <option value="dark">Dark Theme (Classic)</option>
                        <option value="light">Clean Light Theme</option>
                        <option value="mordant">Mordant Slate</option>
                        <option value="emerald">Emerald Pro</option>
                        <option value="neon">Cyberpunk Neon</option>
                    </select>
                </div>

                <div class="flex flex-col gap-1.5">
                    <label class="text-xs text-zinc-400 font-semibold">Chess Board Theme Style</label>
                    <select id="modal-sel-theme" class="bg-zinc-800 text-xs px-3 py-2 rounded border border-zinc-700 outline-none cursor-pointer text-zinc-200"></select>
                </div>

                <div class="flex flex-col gap-1.5">
                    <label class="text-xs text-zinc-400 font-semibold">Chess Piece Set Style</label>
                    <select id="modal-sel-pieces" class="bg-zinc-800 text-xs px-3 py-2 rounded border border-zinc-700 outline-none cursor-pointer text-zinc-200"></select>
                </div>

                <div class="flex items-center justify-between pt-2">
                    <span class="text-xs text-zinc-400 font-semibold">Show Board Coordinates</span>
                    <input type="checkbox" id="modal-toggle-coords" checked class="form-checkbox h-4 w-4 text-amber-500 rounded bg-zinc-900 border-zinc-700 cursor-pointer">
                </div>

                <div class="flex items-center justify-between">
                    <span class="text-xs text-zinc-400 font-semibold">Auto-Load Next Puzzle</span>
                    <input type="checkbox" id="modal-toggle-autoload" checked class="form-checkbox h-4 w-4 text-amber-500 rounded bg-zinc-900 border-zinc-700 cursor-pointer">
                </div>
            </div>

            <div class="pt-3 border-t border-border flex justify-end">
                <button id="btn-save-settings" class="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold transition shadow-md">Save & Apply</button>
            </div>
        </div>
    </div>

    <footer class="bg-panel border-t border-border px-4 py-2 text-center text-xs text-zinc-500 shrink-0 flex justify-between items-center z-40">
        <div>&copy; <?php echo date('Y'); ?> Chess Vision Pro. All rights reserved.</div>
        <div class="hidden sm:block">Elite Edition v18</div>
    </footer>

    <nav id="mobile-bottom-nav" class="hidden fixed bottom-0 left-0 right-0 bg-panel border-t border-border px-4 py-2.5 justify-around items-center z-50 shadow-2xl">
        <button id="m-btn-prev" class="flex flex-col items-center text-xs text-zinc-400 font-medium active:text-amber-400">
            <span class="text-base font-bold">⏮</span> Prev
        </button>
        <button id="m-btn-hint" class="flex flex-col items-center text-xs text-amber-400 font-medium active:text-amber-200">
            <span class="text-base font-bold">💡</span> Hint
        </button>
        <button id="m-btn-flip" class="flex flex-col items-center text-xs text-zinc-300 font-medium active:text-amber-400">
            <span class="text-base font-bold">🔄</span> Flip
        </button>
        <button id="m-btn-next" class="flex flex-col items-center text-xs text-blue-400 font-bold active:text-blue-300">
            <span class="text-base font-bold">⏭</span> Next
        </button>
    </nav>

    <script src="js/App.js?v=18"></script> 
</body> 
</html>