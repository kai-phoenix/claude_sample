import pygame
import random
from enum import Enum

# ゲーム設定
SCREEN_WIDTH = 400
SCREEN_HEIGHT = 600
GRID_WIDTH = 10
GRID_HEIGHT = 20
GRID_SIZE = 30

# 色定義
BLACK = (0, 0, 0)
WHITE = (255, 255, 255)
GRAY = (128, 128, 128)
COLORS = [
    (255, 0, 0),      # I - 赤
    (255, 165, 0),    # O - オレンジ
    (255, 255, 0),    # T - 黄
    (0, 255, 0),      # S - 緑
    (0, 0, 255),      # Z - 青
    (75, 0, 130),     # J - 紫
    (255, 192, 203),  # L - ピンク
]

# テトロミノの形状定義
TETROMINOES = [
    # I
    [[1, 1, 1, 1]],
    # O
    [[1, 1], [1, 1]],
    # T
    [[0, 1, 0], [1, 1, 1]],
    # S
    [[0, 1, 1], [1, 1, 0]],
    # Z
    [[1, 1, 0], [0, 1, 1]],
    # J
    [[1, 0, 0], [1, 1, 1]],
    # L
    [[0, 0, 1], [1, 1, 1]],
]


class GameState(Enum):
    PLAYING = 1
    GAME_OVER = 2


class Tetromino:
    def __init__(self, shape_index):
        self.shape_index = shape_index
        self.shape = [row[:] for row in TETROMINOES[shape_index]]
        self.color = COLORS[shape_index]
        self.x = GRID_WIDTH // 2 - len(self.shape[0]) // 2
        self.y = 0

    def rotate(self):
        """テトロミノを回転させる"""
        old_shape = self.shape
        self.shape = [[old_shape[len(old_shape) - 1 - j][i] for j in range(len(old_shape))]
                      for i in range(len(old_shape[0]))]
        return self.shape

    def undo_rotate(self):
        """回転を戻す"""
        for _ in range(3):
            self.rotate()


class TetrisGame:
    def __init__(self):
        pygame.init()
        self.screen = pygame.display.set_mode((SCREEN_WIDTH, SCREEN_HEIGHT))
        pygame.display.set_caption("テトリス")
        self.clock = pygame.time.Clock()
        self.running = True
        self.state = GameState.PLAYING

        # ゲームボード (0=空, 1以上=ブロックあり)
        self.board = [[0 for _ in range(GRID_WIDTH)] for _ in range(GRID_HEIGHT)]

        # 現在のテトロミノ
        self.current_tetromino = self._spawn_tetromino()
        self.next_tetromino = self._spawn_tetromino()

        # ゲーム変数
        self.score = 0
        self.level = 1
        self.lines_cleared = 0
        self.fall_speed = 30  # フレーム数

        # フレームカウンター
        self.frame_count = 0

    def _spawn_tetromino(self):
        """新しいテトロミノを生成"""
        shape_index = random.randint(0, len(TETROMINOES) - 1)
        return Tetromino(shape_index)

    def _can_place(self, tetromino, x, y):
        """テトロミノを配置できるか判定"""
        for i, row in enumerate(tetromino.shape):
            for j, cell in enumerate(row):
                if cell == 1:
                    board_x = x + j
                    board_y = y + i

                    # 境界チェック
                    if board_x < 0 or board_x >= GRID_WIDTH or board_y >= GRID_HEIGHT:
                        return False

                    # 既存ブロックとの衝突チェック
                    if board_y >= 0 and self.board[board_y][board_x] != 0:
                        return False

        return True

    def _place_tetromino(self, tetromino):
        """テトロミノをボードに配置"""
        for i, row in enumerate(tetromino.shape):
            for j, cell in enumerate(row):
                if cell == 1:
                    board_x = tetromino.x + j
                    board_y = tetromino.y + i

                    if 0 <= board_y < GRID_HEIGHT and 0 <= board_x < GRID_WIDTH:
                        self.board[board_y][board_x] = tetromino.shape_index + 1

    def _check_lines(self):
        """完成した行を削除"""
        lines_to_remove = []

        for i in range(GRID_HEIGHT):
            if all(self.board[i]):
                lines_to_remove.append(i)

        # 完成した行を削除
        for line in lines_to_remove:
            del self.board[line]
            self.board.insert(0, [0] * GRID_WIDTH)

        # スコア計算
        if lines_to_remove:
            self.lines_cleared += len(lines_to_remove)
            self.score += len(lines_to_remove) ** 2 * 100

            # レベル計算
            self.level = 1 + self.lines_cleared // 10
            self.fall_speed = max(5, 30 - (self.level - 1) * 2)

        return len(lines_to_remove)

    def update(self):
        """ゲーム状態を更新"""
        if self.state != GameState.PLAYING:
            return

        self.frame_count += 1

        # テトロミノを落とす
        if self.frame_count >= self.fall_speed:
            self.frame_count = 0

            if self._can_place(self.current_tetromino, self.current_tetromino.x, self.current_tetromino.y + 1):
                self.current_tetromino.y += 1
            else:
                # テトロミノをボードに配置
                self._place_tetromino(self.current_tetromino)

                # 完成した行をチェック
                self._check_lines()

                # 新しいテトロミノを生成
                self.current_tetromino = self.next_tetromino
                self.next_tetromino = self._spawn_tetromino()

                # ゲームオーバーチェック
                if not self._can_place(self.current_tetromino, self.current_tetromino.x, self.current_tetromino.y):
                    self.state = GameState.GAME_OVER

    def handle_input(self):
        """ユーザー入力を処理"""
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                self.running = False
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_LEFT:
                    if self._can_place(self.current_tetromino, self.current_tetromino.x - 1, self.current_tetromino.y):
                        self.current_tetromino.x -= 1
                elif event.key == pygame.K_RIGHT:
                    if self._can_place(self.current_tetromino, self.current_tetromino.x + 1, self.current_tetromino.y):
                        self.current_tetromino.x += 1
                elif event.key == pygame.K_DOWN:
                    if self._can_place(self.current_tetromino, self.current_tetromino.x, self.current_tetromino.y + 1):
                        self.current_tetromino.y += 1
                        self.score += 1
                elif event.key == pygame.K_UP:
                    self.current_tetromino.rotate()
                    if not self._can_place(self.current_tetromino, self.current_tetromino.x, self.current_tetromino.y):
                        self.current_tetromino.undo_rotate()
                elif event.key == pygame.K_SPACE:
                    # ハードドロップ
                    while self._can_place(self.current_tetromino, self.current_tetromino.x, self.current_tetromino.y + 1):
                        self.current_tetromino.y += 1
                        self.score += 2
                elif event.key == pygame.K_r:
                    # ゲームをリセット
                    self.__init__()

    def draw(self):
        """画面に描画"""
        self.screen.fill(BLACK)

        # グリッドを描画
        for i in range(GRID_HEIGHT):
            for j in range(GRID_WIDTH):
                rect = pygame.Rect(j * GRID_SIZE, i * GRID_SIZE, GRID_SIZE, GRID_SIZE)
                pygame.draw.rect(self.screen, GRAY, rect, 1)

                # ボードのブロックを描画
                if self.board[i][j] != 0:
                    color = COLORS[self.board[i][j] - 1]
                    pygame.draw.rect(self.screen, color, rect)
                    pygame.draw.rect(self.screen, WHITE, rect, 1)

        # 現在のテトロミノを描画
        for i, row in enumerate(self.current_tetromino.shape):
            for j, cell in enumerate(row):
                if cell == 1:
                    x = (self.current_tetromino.x + j) * GRID_SIZE
                    y = (self.current_tetromino.y + i) * GRID_SIZE
                    rect = pygame.Rect(x, y, GRID_SIZE, GRID_SIZE)
                    pygame.draw.rect(self.screen, self.current_tetromino.color, rect)
                    pygame.draw.rect(self.screen, WHITE, rect, 1)

        # スコア情報を描画
        font = pygame.font.Font(None, 24)
        score_text = font.render(f"Score: {self.score}", True, WHITE)
        level_text = font.render(f"Level: {self.level}", True, WHITE)
        lines_text = font.render(f"Lines: {self.lines_cleared}", True, WHITE)

        self.screen.blit(score_text, (10, 10))
        self.screen.blit(level_text, (10, 40))
        self.screen.blit(lines_text, (10, 70))

        # ゲームオーバー表示
        if self.state == GameState.GAME_OVER:
            font_large = pygame.font.Font(None, 48)
            game_over_text = font_large.render("GAME OVER", True, (255, 0, 0))
            restart_text = font.render("Press R to restart", True, WHITE)

            text_rect = game_over_text.get_rect(center=(SCREEN_WIDTH // 2, SCREEN_HEIGHT // 2))
            restart_rect = restart_text.get_rect(center=(SCREEN_WIDTH // 2, SCREEN_HEIGHT // 2 + 50))

            self.screen.blit(game_over_text, text_rect)
            self.screen.blit(restart_text, restart_rect)

        pygame.display.flip()

    def run(self):
        """ゲームループ"""
        while self.running:
            self.handle_input()
            self.update()
            self.draw()
            self.clock.tick(60)  # 60 FPS

        pygame.quit()


if __name__ == "__main__":
    game = TetrisGame()
    game.run()
