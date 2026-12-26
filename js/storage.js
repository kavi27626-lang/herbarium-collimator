/* LocalStorage Progress & Score Persistence */

const STORAGE_KEY = "herbarium_collimator_save_v1";

const DEFAULT_SAVE = {
  unlockedLevel: 1,
  bestScores: {},
  bestMoves: {},
  bestStars: {},
  soundEnabled: true,
};

const GameStorage = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, bestScores: {}, bestMoves: {}, bestStars: {} };
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(7, Number(parsed.unlockedLevel) || 1)),
        bestScores: parsed.bestScores || {},
        bestMoves: parsed.bestMoves || {},
        bestStars: parsed.bestStars || {},
        soundEnabled: parsed.soundEnabled !== false,
      };
    } catch {
      return { ...DEFAULT_SAVE, bestScores: {}, bestMoves: {}, bestStars: {} };
    }
  },

  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },

  recordCompletion(levelId, score, moves, stars, totalLevels = 7) {
    const data = this.load();
    if (levelId < totalLevels) {
      data.unlockedLevel = Math.max(data.unlockedLevel, levelId + 1);
    }
    if (!data.bestScores[levelId] || score > data.bestScores[levelId]) {
      data.bestScores[levelId] = score;
    }
    if (!data.bestMoves[levelId] || moves < data.bestMoves[levelId]) {
      data.bestMoves[levelId] = moves;
    }
    if (!data.bestStars[levelId] || stars > data.bestStars[levelId]) {
      data.bestStars[levelId] = stars;
    }
    this.save(data);
    return data;
  },

  getTotalScore(data) {
    return Object.values(data.bestScores || {}).reduce((sum, v) => sum + (Number(v) || 0), 0);
  },

  getCompletedCount(data) {
    return Object.keys(data.bestStars || {}).length;
  },
};

window.GameStorage = GameStorage;
