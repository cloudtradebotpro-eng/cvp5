<!DOCTYPE html>  
<html lang="en" class="dark" id="app-html-root">  
<head>          
    <meta charset="UTF-8">          
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">          
    <title>Chess Vision Pro - Elite Edition</title>          
    <link rel="icon" type="image/x-icon" href="assets/icon.ico">     
    <script>                  
        const origWarn = console.warn;                  
        console.warn = (...args) => { if (typeof args[0] === 'string' && args[0].includes('tailwind')) return; origWarn(...args); };          
    </script>               
    <script src="js/tailwind.js"></script>          
    <script src="js/chess.min.js"></script>          
    <script>                  
        tailwind.config = { darkMode: 'class', theme: { extend: { colors: { cvpbg: '#161512', panel: '#262421', border: '#363431' } } } }          
    </script>          
    <style>                  
        :root {                          
            --board-light: #eeeed2;                           
            --board-dark: #769656;                          
            --coord-light: #1a1a1a;                          
            --coord-dark: #f8f8f8;                  
        }                           
        body { 
            touch-action: manipulation; 
            overscroll-behavior-y: none; 
            -webkit-tap-highlight-color: transparent; 
        }                           
        
        /* 🌟 PRO UI FIX: Perfect Chess.com / Lichess Responsive Layout Guard */
        .board-container { 
            width: 100%; 
            max-width: min(70vh, 100vw); 
            margin: 0 auto; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
        }
        
        #board-wrapper { 
            position: relative; 
            width: 100%; 
            max-width: min(70vh, 100vw); 
            aspect-ratio: 1 / 1; 
            user-select: none; 
            touch-action: none; 
            border-radius: 6px; 
            overflow: hidden; 
            box-shadow: 0 10px 30px rgba(0,0,0,0.6); 
        }

        .layer { position: absolute; inset: 0; pointer-events: none; }                  
        #layer-1-squares { display: grid; grid-template-columns: repeat(8, 1fr); grid-template-rows: repeat(8, 1fr); z-index: 1; }                  
        #layer-2-highlights { z-index: 2; width: 100%; height: 100%; }                  
        #layer-3-arrows { z-index: 3; width: 100%; height: 100%; overflow: visible; }                  
        #layer-4-pieces { z-index: 4; pointer-events: none; }                  
        #layer-5-legal { z-index: 5; width: 100%; height: 100%; pointer-events: none; }                  
        #layer-6-coords { z-index: 6; width: 100%; height: 100%; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 1.6vmin; font-weight: 700; transition: opacity 0.2s; pointer-events: none; }                  
        #layer-7-interaction { z-index: 7; pointer-events: auto; cursor: pointer; touch-action: none; }                  
        #layer-8-drag { z-index: 8; pointer-events: none; }                  
        
        .sq-light { background-color: var(--board-light); }                  
        .sq-dark { background-color: var(--board-dark); }                  
        .coord-light { fill: var(--coord-light); }                  
        .coord-dark { fill: var(--coord-dark); }                           
        
        .piece {                           
            position: absolute; 
            width: 12.5%; 
            height: 12.5%;                           
            background-size: 100% 100%; 
            background-repeat: no-repeat;                          
            transition: transform 0.15s ease-out; 
            will-change: transform;                  
        }                  
        
        .piece.dragging { 
            transition: none; 
            filter: drop-shadow(0 15px 15px rgba(0,0,0,0.6)); 
            transform: scale(1.15); 
            z-index: 100; 
        }                  
        
        .notation-move { cursor: pointer; padding: 3px 6px; border-radius: 4px; transition: 0.2s; display: inline-block; }                  
        .notation-move:hover { background: rgba(255,255,255,0.1); }                  
        .notation-move.active { background: #3b82f6; color: white; font-weight: bold; }              
        .cvp-radio { accent-color: #f59e0b; }         
        
        @media (max-width: 1023px) {             
            body { padding-bottom: 64px; }             
            #mobile-bottom-nav { display: flex !important; }             
            main { padding: 8px !important; gap: 12px !important; }             
            .board-container { max-width: 100vw; }         
        }     
    </style>  
</head> 
<body class="bg-cvpbg text-zinc-300 font-sans flex flex-col h-screen overflow-hidden transition-colors duration-300" id="app-body">     
    <header class="bg-panel border-b border-border px-3 py-2 flex justify-between items-center shadow-md shrink-0 flex-wrap gap-2 z-50 transition-colors duration-300" id="app-header">         
        <div class="flex items-center space-x-2">             
            <span class="text-xl text-amber-500">
                <img src="assets/logo.png" alt="cvp Logo" width="50" height="50">
            </span>             
            <h1 class="font-bold text-base hidden sm:block bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">Chess Vision Pro</h1>         
        </div>         
        <div class="flex items-center space-x-1.5 flex-wrap">             
            <button id="btn-editor-mode" class="bg-amber-600/20 text-amber-500 hover:bg-amber-600/40 px-2.5 py-1 rounded text-xs transition border border-amber-600/50">Editor</button>             
            <button id="btn-flip" class="bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700 px-2.5 py-1 rounded text-xs transition">Flip</button>
            <button id="btn-sound" class="bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700 px-2.5 py-1 rounded text-xs transition">Sound</button>             
            <button id="btn-settings" class="bg-zinc-800 hover:bg-zinc-700 px-3 py-1 rounded text-xs transition text-amber-400 font-bold border border-zinc-700">⚙ Settings</button>         
        </div>     
    </header>