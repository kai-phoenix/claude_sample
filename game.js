// Game constants
const GRID_WIDTH = 10;
const GRID_HEIGHT = 20;
const GRID_SIZE = 30;

const TETROMINOES = [
    // I
    [[1, 1, 1, 1]],
    // O
    [[1, 1], [1, 1]],
    // T
    [[0, 1, 0], [1, 1, 1]],
    // S
    [[0, 1, 1], [1, 1, 0]],
    // Z
    [[1, 1, 0], [0, 1, 1]],
    // J
    [[1, 0, 0], [1, 1, 1]],
    // L
    [[0, 0, 1], [1, 1, 1]],
];

const COLORS = [
    '#ff0000',      // I - red
    '#ffa500',      // O - orange
    '#ffff00',      // T - yellow
    '#00ff00',      // S - green
    '#0000ff',      // Z - blue
    '#4b0082',      // J - indigo
    '#ffc0cb',      // L - pink
];

const GameState = {
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'gameOver'
};

class Tetromino {
    constructor(shapeIndex) {
        this.shapeIndex = shapeIndex;
        this.shape = TETROMINOES[shapeIndex].map(row => [...row]);
        this.color = COLORS[shapeIndex];
        this.x = Math.floor(GRID_WIDTH / 2) - Math.floor(this.shape[0].length / 2);
        this.y = 0;
    }

    rotate() {
        const oldShape = this.shape;
        const newShape = [];

        for (let i = 0; i < oldShape[0].length; i++) {
            const newRow = [];
            for (let j = oldShape.length - 1; j >= 0; j--) {
                newRow.push(oldShape[j][i]);
            }
            newShape.push(newRow);
        }

        this.shape = newShape;
    }

    undoRotate() {
        for (let i = 0; i < 3; i++) {
            this.rotate();
        }
    }
}

class TetrisGame {
    constructor() {
        this.board = Array(GRID_HEIGHT).fill(null).map(() => Array(GRID_WIDTH).fill(0));
        this.currentTetromino = this._spawnTetromino();
        this.nextTetromino = this._spawnTetromino();

        this.score = 0;
        this.level = 1;
        this.linesCleared = 0;
        this.fallSpeed = 30; // frames
        this.frameCount = 0;

        this.state = GameState.PLAYING;
        this.gameLoopId = null;

        this.setupDOM();
        this.setupEventListeners();
    }

    setupDOM() {
        this.gameBoard = document.getElementById('gameBoard');
        this.scoreDisplay = document.getElementById('score');
        this.levelDisplay = document.getElementById('level');
        this.linesDisplay = document.getElementById('lines');
        this.gameOverMessage = document.getElementById('gameOverMessage');
        this.finalScoreDisplay = document.getElementById('finalScore');

        this.startButton = document.getElementById('startButton');
        this.pauseButton = document.getElementById('pauseButton');
        this.restartButton = document.getElementById('restartButton');

        this.renderBoard();
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        this.startButton.addEventListener('click', () => this.start());
        this.pauseButton.addEventListener('click', () => this.togglePause());
        this.restartButton.addEventListener('click', () => this.restart());
    }

    _spawnTetromino() {
        const shapeIndex = Math.floor(Math.random() * TETROMINOES.length);
        return new Tetromino(shapeIndex);
    }

    _canPlace(tetromino, x, y) {
        for (let i = 0; i < tetromino.shape.length; i++) {
            for (let j = 0; j < tetromino.shape[i].length; j++) {
                if (tetromino.shape[i][j] === 1) {
                    const boardX = x + j;
                    const boardY = y + i;

                    if (boardX < 0 || boardX >= GRID_WIDTH || boardY >= GRID_HEIGHT) {
                        return false;
                    }

                    if (boardY >= 0 && this.board[boardY][boardX] !== 0) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    _placeTetromino(tetromino) {
        for (let i = 0; i < tetromino.shape.length; i++) {
            for (let j = 0; j < tetromino.shape[i].length; j++) {
                if (tetromino.shape[i][j] === 1) {
                    const boardX = tetromino.x + j;
                    const boardY = tetromino.y + i;

                    if (boardY >= 0 && boardY < GRID_HEIGHT && boardX >= 0 && boardX < GRID_WIDTH) {
                        this.board[boardY][boardX] = tetromino.shapeIndex + 1;
                    }
                }
            }
        }
    }

    _checkLines() {
        const linesToRemove = [];

        for (let i = 0; i < GRID_HEIGHT; i++) {
            if (this.board[i].every(cell => cell !== 0)) {
                linesToRemove.push(i);
            }
        }

        for (let line of linesToRemove.reverse()) {
            this.board.splice(line, 1);
            this.board.unshift(Array(GRID_WIDTH).fill(0));
        }

        if (linesToRemove.length > 0) {
            this.linesCleared += linesToRemove.length;
            this.score += linesToRemove.length ** 2 * 100;

            this.level = 1 + Math.floor(this.linesCleared / 10);
            this.fallSpeed = Math.max(5, 30 - (this.level - 1) * 2);
        }

        return linesToRemove.length;
    }

    update() {
        if (this.state !== GameState.PLAYING) {
            return;
        }

        this.frameCount++;

        if (this.frameCount >= this.fallSpeed) {
            this.frameCount = 0;

            if (this._canPlace(this.currentTetromino, this.currentTetromino.x, this.currentTetromino.y + 1)) {
                this.currentTetromino.y++;
            } else {
                this._placeTetromino(this.currentTetromino);
                this._checkLines();

                this.currentTetromino = this.nextTetromino;
                this.nextTetromino = this._spawnTetromino();

                if (!this._canPlace(this.currentTetromino, this.currentTetromino.x, this.currentTetromino.y)) {
                    this.endGame();
                }
            }
        }

        this.renderBoard();
        this.updateUI();
    }

    handleKeyDown(e) {
        if (this.state !== GameState.PLAYING) {
            if (e.key.toLowerCase() === 'r') {
                this.restart();
            }
            return;
        }

        switch (e.key) {
            case 'ArrowLeft':
                if (this._canPlace(this.currentTetromino, this.currentTetromino.x - 1, this.currentTetromino.y)) {
                    this.currentTetromino.x--;
                }
                break;
            case 'ArrowRight':
                if (this._canPlace(this.currentTetromino, this.currentTetromino.x + 1, this.currentTetromino.y)) {
                    this.currentTetromino.x++;
                }
                break;
            case 'ArrowDown':
                if (this._canPlace(this.currentTetromino, this.currentTetromino.x, this.currentTetromino.y + 1)) {
                    this.currentTetromino.y++;
                    this.score += 1;
                }
                break;
            case 'ArrowUp':
                this.currentTetromino.rotate();
                if (!this._canPlace(this.currentTetromino, this.currentTetromino.x, this.currentTetromino.y)) {
                    this.currentTetromino.undoRotate();
                }
                break;
            case ' ':
                // Hard drop
                while (this._canPlace(this.currentTetromino, this.currentTetromino.x, this.currentTetromino.y + 1)) {
                    this.currentTetromino.y++;
                    this.score += 2;
                }
                break;
            case 'r':
            case 'R':
                this.restart();
                break;
        }

        e.preventDefault();
    }

    renderBoard() {
        this.gameBoard.innerHTML = '';

        // Draw board with current tetromino
        const displayBoard = this.board.map(row => [...row]);

        // Add current tetromino to display
        for (let i = 0; i < this.currentTetromino.shape.length; i++) {
            for (let j = 0; j < this.currentTetromino.shape[i].length; j++) {
                if (this.currentTetromino.shape[i][j] === 1) {
                    const boardX = this.currentTetromino.x + j;
                    const boardY = this.currentTetromino.y + i;

                    if (boardY >= 0 && boardY < GRID_HEIGHT && boardX >= 0 && boardX < GRID_WIDTH) {
                        displayBoard[boardY][boardX] = this.currentTetromino.shapeIndex + 1;
                    }
                }
            }
        }

        // Render all cells
        for (let i = 0; i < GRID_HEIGHT; i++) {
            for (let j = 0; j < GRID_WIDTH; j++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.id = `cell-${i}-${j}`;

                if (displayBoard[i][j] !== 0) {
                    cell.classList.add('filled');
                    cell.style.backgroundColor = COLORS[displayBoard[i][j] - 1];
                }

                this.gameBoard.appendChild(cell);
            }
        }
    }

    updateUI() {
        this.scoreDisplay.textContent = this.score;
        this.levelDisplay.textContent = this.level;
        this.linesDisplay.textContent = this.linesCleared;
    }

    start() {
        if (this.state === GameState.PLAYING) {
            return;
        }

        this.state = GameState.PLAYING;
        this.startButton.textContent = 'Game Running';
        this.startButton.disabled = true;
        this.gameOverMessage.style.display = 'none';

        this.gameLoopId = setInterval(() => this.update(), 1000 / 60);
    }

    togglePause() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
            this.pauseButton.textContent = 'Resume';
            clearInterval(this.gameLoopId);
        } else if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
            this.pauseButton.textContent = 'Pause';
            this.gameLoopId = setInterval(() => this.update(), 1000 / 60);
        }
    }

    endGame() {
        this.state = GameState.GAME_OVER;
        clearInterval(this.gameLoopId);

        this.finalScoreDisplay.textContent = this.score;
        this.gameOverMessage.style.display = 'block';

        this.startButton.textContent = 'Start Game';
        this.startButton.disabled = false;
        this.pauseButton.textContent = 'Pause';
    }

    restart() {
        clearInterval(this.gameLoopId);
        this.board = Array(GRID_HEIGHT).fill(null).map(() => Array(GRID_WIDTH).fill(0));
        this.currentTetromino = this._spawnTetromino();
        this.nextTetromino = this._spawnTetromino();

        this.score = 0;
        this.level = 1;
        this.linesCleared = 0;
        this.fallSpeed = 30;
        this.frameCount = 0;

        this.state = GameState.PLAYING;
        this.startButton.textContent = 'Game Running';
        this.startButton.disabled = true;
        this.pauseButton.textContent = 'Pause';

        this.gameOverMessage.style.display = 'none';
        this.updateUI();
        this.renderBoard();

        this.gameLoopId = setInterval(() => this.update(), 1000 / 60);
    }
}

// Initialize game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.tetrisGame = new TetrisGame();
});
