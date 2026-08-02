// js/ThemeManager.js
export class ThemeManager {
    constructor(boardAPI) {
        this.board = boardAPI;
        
        // Comprehensive Professional Board Themes
        this.boardThemes = {
            'chess.com-green': { light: '#eeeed2', dark: '#769656' },
            'chess.com-brown': { light: '#f0d9b5', dark: '#b58863' },
            'lichess-blue': { light: '#cdd7e5', dark: '#70a2a3' },
            'lichess-brown': { light: '#f0d9b5', dark: '#b58863' },
            'wood-classic': { light: '#e6d3a8', dark: '#a87f54' },
            'walnut': { light: '#d1b99f', dark: '#75543c' },
            'mahogany': { light: '#cbaea3', dark: '#6e3f36' },
            'oak': { light: '#e8d2a5', dark: '#9c7349' },
            'marble-white': { light: '#f2f2f2', dark: '#b0b0b0' },
            'marble-black': { light: '#4d4d4d', dark: '#1a1a1a' },
            'slate': { light: '#a6abae', dark: '#5c6368' },
            'ocean': { light: '#dbeafe', dark: '#2563eb' },
            'emerald': { light: '#dcfce7', dark: '#10b981' },
            'purple': { light: '#f3e8ff', dark: '#9333ea' },
            'red': { light: '#fee2e2', dark: '#ef4444' },
            'carbon': { light: '#52525b', dark: '#18181b' },
            'neon': { light: '#ccfbf1', dark: '#14b8a6' },
            'oled-black': { light: '#27272a', dark: '#000000' }
        };

        // Comprehensive Piece Themes
        this.pieceThemes = [
            'cburnett', 'merida', 'alpha', 'neo', 'fantasy', 'book', 'leipzig', 
            'case', 'california', 'chesscom', 'lichess', 'gioco', 
            'governor', 'horsey', 'kosal', 'maya', 'modern', 'pixel', 'staunton', 
            'tatiana', 'tournament', 'wood', 'metal', 'glass', '3d-plastic', 'crystal'
        ];

        this.currentBoardTheme = localStorage.getItem('cvp_board_theme') || 'chess.com-green';
        this.currentPieceTheme = localStorage.getItem('cvp_piece_theme') || 'cburnett';
        this.currentPageTheme = localStorage.getItem('cvp_page_theme') || 'dark';
    }

    applyThemes() {
        this.setBoardTheme(this.currentBoardTheme);
        this.setPieceTheme(this.currentPieceTheme);
        this.setPageTheme(this.currentPageTheme);
    }

    setBoardTheme(themeName) {
        if (!this.boardThemes[themeName]) themeName = 'chess.com-green';
        this.currentBoardTheme = themeName;
        localStorage.setItem('cvp_board_theme', themeName);

        const colors = this.boardThemes[themeName];
        const root = document.documentElement;
        
        // Apply CSS Variables
        root.style.setProperty('--board-light', colors.light);
        root.style.setProperty('--board-dark', colors.dark);

        // Auto Contrast Logic for Coordinates (ensures readability)
        root.style.setProperty('--coord-light', colors.dark); // Light squares get dark text
        root.style.setProperty('--coord-dark', this.getContrast(colors.dark)); // Dark squares get contrasting light text
    }

    setPieceTheme(themeName) {
        this.currentPieceTheme = themeName;
        localStorage.setItem('cvp_piece_theme', themeName);
        this.board.config.pieceTheme = `assets/pieces/${themeName}/{piece}.svg`;
        this.board.renderPieces();
    }

    setPageTheme(themeName) {
        this.currentPageTheme = themeName;
        localStorage.setItem('cvp_page_theme', themeName);
        
        const root = document.getElementById('app-html-root') || document.documentElement;
        
        // Remove existing theme modifier classes
        root.classList.remove('dark', 'light', 'mordant', 'emerald', 'neon');
        
        // Add the selected page theme class
        if (themeName === 'light') {
            root.classList.remove('dark');
            root.classList.add('light');
        } else {
            root.classList.add('dark');
            if (themeName !== 'dark') {
                root.classList.add(themeName);
            }
        }
    }

    getContrast(hexColor) {
        const hex = hexColor.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
        return (yiq >= 128) ? '#1a1a1a' : '#f8f8f8';
    }
}