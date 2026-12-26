/* Herbarium Collimator – Main Application Bootstrapper */

(function () {
  const canvas = document.getElementById("game-canvas");
  const engine = new GameEngine(canvas);
  const bg = new GreenhouseBackground(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const raycaster = new Raycaster(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const tutorial = new TutorialController();

  let saveData = GameStorage.load();
  const sound = new SoundManager(saveData.soundEnabled);

  // Active level state
  let currentLevelIndex = 0;
  let sources = [];
  let crystals = [];
  let targets = [];
  let obstacles = [];
  let spores = [];
  let rails = [];
  let segments = [];
  let selectedIndex = 0;
  let moves = 0;
  let currentScore = 0;
  let railConflict = false;
  let winDelay = 0;
  let celebrationMode = false;

  // UI refs
  const el = {
    hud: document.getElementById("hud"),
    hudLevel: document.getElementById("hud-level"),
    hudLevelName: document.getElementById("hud-level-name"),
    hudProgressBar: document.getElementById("hud-progress-bar"),
    hudScore: document.getElementById("hud-score"),
    hudMoves: document.getElementById("hud-moves"),
    btnSound: document.getElementById("btn-sound"),
    touchControls: document.getElementById("touch-controls"),
    statusToast: document.getElementById("status-toast"),
    screenWelcome: document.getElementById("screen-welcome"),
    screenLevels: document.getElementById("screen-levels"),
    screenHow: document.getElementById("screen-how"),
    screenPause: document.getElementById("screen-pause"),
    screenComplete: document.getElementById("screen-complete"),
    screenVictory: document.getElementById("screen-victory"),
    levelGrid: document.getElementById("level-grid"),
    welcomeProgress: document.getElementById("welcome-progress"),
    completeTitle: document.getElementById("complete-title"),
    completeSubtitle: document.getElementById("complete-subtitle"),
    completeScore: document.getElementById("complete-score"),
    completeMoves: document.getElementById("complete-moves"),
    completeStars: document.getElementById("complete-stars"),
    btnNextLevel: document.getElementById("btn-next-level"),
    victoryScore: document.getElementById("victory-score"),
  };

  function showOnlyOverlay(overlay) {
    [el.screenWelcome, el.screenLevels, el.screenHow, el.screenPause, el.screenComplete, el.screenVictory].forEach((s) => {
      s.classList.toggle("hidden", s !== overlay);
    });
  }

  function showHUD(visible) {
    el.hud.classList.toggle("hidden", !visible);
    el.touchControls.classList.toggle("hidden", !visible);
    setTimeout(() => engine.resize(), 0);
  }

  function showToast(msg) {
    if (!msg) {
      el.statusToast.classList.add("hidden");
      return;
    }
    el.statusToast.textContent = msg;
    el.statusToast.classList.remove("hidden");
  }

  function updateWelcomeProgress() {
    const done = GameStorage.getCompletedCount(saveData);
    el.welcomeProgress.textContent = `Progress: ${done} / ${LEVELS.length} Levels Restored`;
  }

  function updateSoundButton() {
    el.btnSound.textContent = sound.enabled ? "🔊" : "🔇";
  }

  function updateHUD() {
    const lvl = LEVELS[currentLevelIndex];
    el.hudLevel.textContent = engine.state === "tutorial" ? "DEMO" : `${lvl.id} / ${LEVELS.length}`;
    el.hudLevelName.textContent = engine.state === "tutorial" ? "Interactive Tutorial" : lvl.name;
    el.hudMoves.textContent = String(moves);
    el.hudScore.textContent = String(currentScore);
    const pct = targets.length
      ? (targets.filter((t) => t.energized).length / targets.length) * 100
      : 0;
    el.hudProgressBar.style.width = `${Math.round(pct)}%`;
  }

  function loadLevel(index, isTutorial = false) {
    currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[currentLevelIndex];

    rails = (lvl.rails || []).map((r) => ({ id: r.id, stops: r.stops.map((s) => ({ ...s })) }));
    const railMap = Object.fromEntries(rails.map((r) => [r.id, r]));

    sources = lvl.sources.map((s) => new LightSource(s));
    crystals = lvl.crystals.map((c) => new CrystalNode({
      ...c,
      rail: c.railId ? railMap[c.railId] : null,
    }));
    targets = lvl.targets.map((t) => new TargetAperture(t));
    obstacles = (lvl.obstacles || []).map((o) => new Obstacle(o));
    spores = (lvl.spores || []).map((sp) => new SporeObstacle(sp));

    selectedIndex = crystals.findIndex((c) => !c.locked);
    if (selectedIndex < 0) selectedIndex = 0;
    crystals.forEach((c, i) => (c.selected = i === selectedIndex));

    moves = 0;
    currentScore = 0;
    winDelay = 0;
    celebrationMode = false;
    showToast("");

    showOnlyOverlay(null);
    showHUD(true);

    if (isTutorial) {
      engine.state = "tutorial";
      tutorial.start();
    } else {
      tutorial.stop();
      engine.state = "playing";
    }

    railConflict = raycaster.checkRailConflicts(crystals, rails);
    segments = raycaster.trace(sources, crystals, targets, obstacles, spores);
    updateHUD();
  }

  function selectCrystal(idx) {
    if (!crystals.length) return;
    selectedIndex = (idx + crystals.length) % crystals.length;
    crystals.forEach((c, i) => (c.selected = i === selectedIndex));
    sound.select();
  }

  function handleRotate(dir = 1) {
    const node = crystals[selectedIndex];
    if (!node || !node.rotate(dir)) return;
    moves += 1;
    sound.rotate();
    railConflict = raycaster.checkRailConflicts(crystals, rails);
    if (railConflict) {
      sound.conflict();
      showToast("⚠ Two identical charged crystals cannot share the same rail!");
    } else {
      showToast("");
    }
    if (engine.state === "tutorial") {
      // Trace immediately with target angle check for instant step feedback
      const tempSegs = raycaster.trace(sources, crystals, targets, obstacles, spores);
      tutorial.onPlayerRotated(targets.every((t) => t.energized));
      segments = tempSegs;
    }
    updateHUD();
  }

  function handleRailMove(dir = 1) {
    const node = crystals[selectedIndex];
    if (!node || !node.rail) return;
    if (node.slideOnRail(dir)) {
      moves += 1;
      sound.slide();
      railConflict = raycaster.checkRailConflicts(crystals, rails);
      if (railConflict) {
        sound.conflict();
        showToast("⚠ Two identical charged crystals cannot share the same rail!");
      } else {
        showToast("");
      }
      updateHUD();
    }
  }

  function handlePointerSelect(px, py) {
    for (let i = 0; i < crystals.length; i++) {
      if (crystals[i].contains(px, py)) {
        if (i === selectedIndex) {
          handleRotate(1);
        } else {
          selectCrystal(i);
        }
        return;
      }
    }
  }

  function calcStars(lvl, moveCount) {
    if (moveCount <= lvl.parMoves) return 3;
    if (moveCount <= lvl.parMoves + 3) return 2;
    return 1;
  }

  function completeCurrentLevel() {
    const lvl = LEVELS[currentLevelIndex];
    const stars = calcStars(lvl, moves);
    const movePenalty = Math.max(0, moves - lvl.parMoves) * 40;
    currentScore = Math.max(200, 1000 - movePenalty);
    saveData = GameStorage.recordCompletion(lvl.id, currentScore, moves, stars, LEVELS.length);
    updateWelcomeProgress();

    targets.forEach((t) => bg.triggerBurst(t.x, t.y, 26, "#ffe07d"));

    if (currentLevelIndex === LEVELS.length - 1) {
      engine.state = "victory";
      celebrationMode = true;
      sound.victory();
      el.victoryScore.textContent = String(GameStorage.getTotalScore(saveData));
      showOnlyOverlay(el.screenVictory);
    } else {
      engine.state = "complete";
      sound.complete();
      el.completeTitle.textContent = `Level ${lvl.id} Completed!`;
      el.completeSubtitle.textContent = `${lvl.name} glows brightly once more.`;
      el.completeScore.textContent = String(currentScore);
      el.completeMoves.textContent = String(moves);
      el.completeStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      showOnlyOverlay(el.screenComplete);
    }
  }

  function renderLevelGrid() {
    el.levelGrid.innerHTML = "";
    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.id <= saveData.unlockedLevel;
      const stars = saveData.bestStars[lvl.id] || 0;
      const best = saveData.bestScores[lvl.id] || 0;
      const btn = document.createElement("button");
      btn.className = "level-card";
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="level-card-num">Level ${lvl.id}</span>
        <span class="level-card-name">${lvl.name}</span>
        <span class="level-card-meta">${unlocked ? (stars ? `${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${best} pts` : "Ready to play") : "Locked 🔒"}</span>
      `;
      btn.addEventListener("click", () => {
        sound.select();
        loadLevel(idx, false);
      });
      el.levelGrid.appendChild(btn);
    });
  }

  function togglePause() {
    if (engine.state === "playing" || engine.state === "tutorial") {
      engine.previousState = engine.state;
      engine.state = "paused";
      showOnlyOverlay(el.screenPause);
    } else if (engine.state === "paused") {
      engine.state = engine.previousState || "playing";
      showOnlyOverlay(null);
    }
  }

  // Engine hooks
  engine.onUpdate = (dt, elapsed) => {
    bg.update(dt);
    if (engine.state === "paused") return;

    for (const sp of spores) sp.update(elapsed);
    for (const c of crystals) c.update(dt);

    if (engine.state === "playing" || engine.state === "tutorial") {
      railConflict = raycaster.checkRailConflicts(crystals, rails);
      segments = raycaster.trace(sources, crystals, targets, obstacles, spores);

      const allEnergized = targets.length > 0 && targets.every((t) => t.energized);
      if (allEnergized && !railConflict) {
        if (engine.state === "tutorial") {
          tutorial.onPlayerRotated(true);
        } else {
          winDelay += dt;
          if (winDelay >= 0.45) {
            completeCurrentLevel();
          }
        }
      } else {
        winDelay = 0;
      }

      updateHUD();
    }
  };

  engine.onRender = (ctx, elapsed) => {
    bg.draw(ctx, elapsed, celebrationMode);
    if (engine.state === "welcome" || engine.state === "levelSelect") return;

    drawRails(ctx, rails);
    for (const o of obstacles) o.draw(ctx);
    for (const sp of spores) sp.draw(ctx, elapsed);
    raycaster.drawSegments(ctx, segments, elapsed);
    for (const src of sources) src.draw(ctx, elapsed);
    for (const tgt of targets) tgt.draw(ctx, elapsed);
    for (const c of crystals) c.draw(ctx, elapsed);

    if (engine.state === "tutorial") {
      tutorial.drawHighlight(ctx, elapsed, sources, crystals, targets);
    }
  };

  // Input setup
  const input = new InputHandler(canvas, engine, {
    onPointerSelect: handlePointerSelect,
    onRotate: handleRotate,
    onCycleNode: (dir) => selectCrystal(selectedIndex + dir),
    onRailMove: handleRailMove,
    onPause: togglePause,
    onRestart: () => loadLevel(currentLevelIndex, engine.state === "tutorial"),
  });

  input.bindTouchButtons({
    prev: document.getElementById("btn-prev-node"),
    next: document.getElementById("btn-next-node"),
    rotateLeft: document.getElementById("btn-rotate-left"),
    rotateRight: document.getElementById("btn-rotate-right"),
    railMove: document.getElementById("btn-rail-move"),
  });

  // UI button bindings
  document.getElementById("btn-start").addEventListener("click", () => {
    sound.unlock();
    sound.select();
    loadLevel(Math.min(saveData.unlockedLevel - 1, LEVELS.length - 1), false);
  });

  document.getElementById("btn-levels").addEventListener("click", () => {
    sound.select();
    renderLevelGrid();
    showOnlyOverlay(el.screenLevels);
    showHUD(false);
    engine.state = "levelSelect";
  });

  document.getElementById("btn-levels-back").addEventListener("click", () => {
    sound.select();
    showOnlyOverlay(el.screenWelcome);
    engine.state = "welcome";
  });

  document.getElementById("btn-demo").addEventListener("click", () => {
    sound.unlock();
    sound.select();
    loadLevel(0, true);
  });

  document.getElementById("btn-how").addEventListener("click", () => {
    sound.select();
    showOnlyOverlay(el.screenHow);
  });

  document.getElementById("btn-how-back").addEventListener("click", () => showOnlyOverlay(el.screenWelcome));
  document.getElementById("btn-how-close").addEventListener("click", () => showOnlyOverlay(el.screenWelcome));
  document.getElementById("btn-how-demo").addEventListener("click", () => {
    sound.unlock();
    loadLevel(0, true);
  });

  document.getElementById("btn-tutorial-skip").addEventListener("click", () => {
    tutorial.stop();
    loadLevel(0, false);
  });

  document.getElementById("btn-tutorial-next").addEventListener("click", () => {
    const finished = tutorial.next();
    if (finished) loadLevel(0, false);
  });

  document.getElementById("btn-home").addEventListener("click", () => {
    tutorial.stop();
    showHUD(false);
    showOnlyOverlay(el.screenWelcome);
    engine.state = "welcome";
  });

  el.btnSound.addEventListener("click", () => {
    saveData.soundEnabled = sound.toggle();
    GameStorage.save(saveData);
    updateSoundButton();
  });

  document.getElementById("btn-restart").addEventListener("click", () => {
    sound.select();
    loadLevel(currentLevelIndex, engine.state === "tutorial");
  });

  document.getElementById("btn-pause").addEventListener("click", togglePause);
  document.getElementById("btn-resume").addEventListener("click", togglePause);

  document.getElementById("btn-pause-restart").addEventListener("click", () => {
    loadLevel(currentLevelIndex, engine.previousState === "tutorial");
  });

  document.getElementById("btn-pause-levels").addEventListener("click", () => {
    tutorial.stop();
    showHUD(false);
    renderLevelGrid();
    showOnlyOverlay(el.screenLevels);
    engine.state = "levelSelect";
  });

  document.getElementById("btn-pause-home").addEventListener("click", () => {
    tutorial.stop();
    showHUD(false);
    showOnlyOverlay(el.screenWelcome);
    engine.state = "welcome";
  });

  el.btnNextLevel.addEventListener("click", () => {
    sound.select();
    loadLevel(currentLevelIndex + 1, false);
  });

  document.getElementById("btn-complete-replay").addEventListener("click", () => {
    sound.select();
    loadLevel(currentLevelIndex, false);
  });

  document.getElementById("btn-complete-levels").addEventListener("click", () => {
    showHUD(false);
    renderLevelGrid();
    showOnlyOverlay(el.screenLevels);
    engine.state = "levelSelect";
  });

  document.getElementById("btn-victory-replay").addEventListener("click", () => loadLevel(0, false));
  document.getElementById("btn-victory-levels").addEventListener("click", () => {
    showHUD(false);
    renderLevelGrid();
    showOnlyOverlay(el.screenLevels);
    engine.state = "levelSelect";
  });
  document.getElementById("btn-victory-home").addEventListener("click", () => {
    celebrationMode = false;
    showHUD(false);
    showOnlyOverlay(el.screenWelcome);
    engine.state = "welcome";
  });

  // Boot
  updateSoundButton();
  updateWelcomeProgress();
  engine.start();
})();
