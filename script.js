(function() {
  'use strict';

  // ==================== CONFIG ====================
  var CONFIG = {
    appName: 'High & Low Casino',
    storageKey: 'mdg_highlow',
    startBalance: 1000,
    refillAmount: 500,
    minBet: 25,
    flipDuration: 650,
  };

  var RANK_LABELS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = [
    { symbol: '♠', cls: 'suit-black' }, // spade
    { symbol: '♥', cls: 'suit-red' },   // heart
    { symbol: '♦', cls: 'suit-red' },   // diamond
    { symbol: '♣', cls: 'suit-black' }, // club
  ];

  // ==================== STATE ====================
  var state = {
    currentScreen: 'home',
    screenHistory: [],
    data: {
      balance: CONFIG.startBalance,
      bestStreak: 0,
      totalWins: 0,
    },
    round: {
      phase: 'bet',      // bet | guess | flipping | win | draw | lose | broke
      pot: 0,
      streak: 0,
      current: null,
      next: null,
    },
  };

  // ==================== DOM REFS ====================
  var screens = {};
  var el = {};

  function collectRefs() {
    document.querySelectorAll('.screen').forEach(function(s) {
      if (s.id) screens[s.id] = s;
    });
    [
      'home-balance', 'stat-streak', 'stat-wins',
      'game-balance', 'pot-pill', 'pot-label', 'pot-value',
      'streak-pill', 'streak-value',
      'card-current', 'card-next', 'front-current', 'front-next',
      'banner',
      'bet-controls', 'guess-controls', 'win-controls',
      'draw-controls', 'lose-controls', 'broke-controls',
    ].forEach(function(id) { el[id] = document.getElementById(id); });
  }

  // ==================== NAVIGATION ====================
  function navigateTo(screenId, options) {
    options = options || {};
    if (options.addToHistory !== false && state.currentScreen) {
      state.screenHistory.push(state.currentScreen);
    }
    Object.values(screens).forEach(function(s) { s.classList.add('hidden'); });
    if (screens[screenId]) {
      screens[screenId].classList.remove('hidden');
      state.currentScreen = screenId;
      onScreenEnter(screenId);
      focusFirst(screens[screenId]);
    }
  }

  function navigateBack() {
    if (state.screenHistory.length > 0) {
      navigateTo(state.screenHistory.pop(), { addToHistory: false });
    }
  }

  // ==================== FOCUS MANAGEMENT ====================
  function focusFirst(container) {
    var target = container.querySelector(
      '.controls:not(.hidden) .focusable:not([disabled])'
    ) || container.querySelector('.focusable:not([disabled])');
    if (target) target.focus();
  }

  function moveFocus(direction) {
    var container = screens[state.currentScreen];
    if (!container) return;
    var focusables = Array.from(
      container.querySelectorAll('.focusable:not([disabled])')
    ).filter(function(f) { return f.offsetParent !== null; });
    if (focusables.length === 0) return;

    var idx = focusables.indexOf(document.activeElement);
    if (idx === -1) { focusables[0].focus(); return; }

    var nextIdx;
    if (direction === 'up' || direction === 'left') {
      nextIdx = idx > 0 ? idx - 1 : focusables.length - 1;
    } else {
      nextIdx = idx < focusables.length - 1 ? idx + 1 : 0;
    }
    focusables[nextIdx].focus();
  }

  // ==================== CARDS ====================
  function drawCard() {
    return {
      rank: Math.floor(Math.random() * 13),          // 0=A ... 12=K
      suit: Math.floor(Math.random() * 4),
    };
  }

  function renderCardFront(faceEl, card) {
    var suit = SUITS[card.suit];
    var label = RANK_LABELS[card.rank];
    faceEl.innerHTML =
      '<span class="corner corner-tl ' + suit.cls + '">' + label + '<br>' + suit.symbol + '</span>' +
      '<span class="big-suit ' + suit.cls + '">' + suit.symbol + '</span>' +
      '<span class="corner corner-br ' + suit.cls + '">' + label + '<br>' + suit.symbol + '</span>';
  }

  function setFaceDownInstant(cardEl) {
    cardEl.classList.add('no-anim');
    cardEl.classList.add('face-down');
    cardEl.offsetHeight; // reflow so the transition skip applies
    cardEl.classList.remove('no-anim');
  }

  function clearCardGlow() {
    el['card-next'].classList.remove('glow-win', 'glow-lose');
  }

  // ==================== GAME FLOW ====================
  function dealNewPair() {
    state.round.current = drawCard();
    state.round.next = drawCard();
    renderCardFront(el['front-current'], state.round.current);
    renderCardFront(el['front-next'], state.round.next);
    el['card-current'].classList.remove('face-down');
    clearCardGlow();
    setFaceDownInstant(el['card-next']);
  }

  function setPhase(phase) {
    state.round.phase = phase;
    ['bet-controls', 'guess-controls', 'win-controls', 'draw-controls', 'lose-controls', 'broke-controls']
      .forEach(function(id) { el[id].classList.add('hidden'); });
    var map = {
      bet: 'bet-controls',
      guess: 'guess-controls',
      win: 'win-controls',
      draw: 'draw-controls',
      lose: 'lose-controls',
      broke: 'broke-controls',
    };
    if (map[phase]) el[map[phase]].classList.remove('hidden');
    updateHud();
    focusFirst(screens.game);
  }

  function updateHud() {
    var r = state.round;
    document.getElementById('game-balance').textContent = state.data.balance;
    el['pot-pill'].classList.toggle('hidden', r.pot <= 0);
    el['pot-label'].textContent = r.streak > 0 ? 'POT' : 'BET';
    el['pot-value'].textContent = r.pot;
    el['streak-pill'].classList.toggle('hidden', r.streak <= 0);
    el['streak-value'].textContent = r.streak;
  }

  function showBanner(type, text) {
    el.banner.className = 'banner banner-' + type;
    el.banner.textContent = text;
    el.banner.classList.remove('hidden');
  }

  function hideBanner() {
    el.banner.classList.add('hidden');
  }

  function enterBetPhase() {
    state.round.pot = 0;
    state.round.streak = 0;
    hideBanner();
    dealNewPair();
    setPhase(state.data.balance < CONFIG.minBet ? 'broke' : 'bet');
  }

  function placeBet(amount) {
    var bet = amount === 'all' ? state.data.balance : parseInt(amount, 10);
    if (bet > state.data.balance) {
      showToast('チップがたりない！', 'error');
      return;
    }
    state.data.balance -= bet;
    state.round.pot = bet;
    saveData();
    hideBanner();
    setPhase('guess');
  }

  function resolveGuess(guessHigh) {
    var r = state.round;
    r.phase = 'flipping';
    // めくっている間は操作ボタンを隠す
    el['guess-controls'].classList.add('hidden');
    el['card-next'].classList.remove('face-down');

    setTimeout(function() {
      var diff = r.next.rank - r.current.rank;
      if (diff === 0) {
        showBanner('draw', 'DRAW ひきわけ');
        setPhase('draw');
      } else if ((diff > 0) === guessHigh) {
        r.pot *= 2;
        r.streak += 1;
        state.data.totalWins += 1;
        if (r.streak > state.data.bestStreak) state.data.bestStreak = r.streak;
        saveData();
        el['card-next'].classList.add('glow-win');
        showBanner('win', 'WIN! POT ' + r.pot);
        setPhase('win');
      } else {
        r.pot = 0;
        el['card-next'].classList.add('glow-lose');
        showBanner('lose', 'LOSE…');
        saveData();
        setPhase(state.data.balance < CONFIG.minBet ? 'broke' : 'lose');
      }
    }, CONFIG.flipDuration);
  }

  function continueRound(keepCurrent) {
    var r = state.round;
    if (!keepCurrent) {
      // ダブルアップ: めくったカードが次の基準カードになる
      r.current = r.next;
      renderCardFront(el['front-current'], r.current);
    }
    r.next = drawCard();
    clearCardGlow();
    setFaceDownInstant(el['card-next']);
    // 裏返してから新しいカードを描画（透け防止に少し遅らせる）
    setTimeout(function() {
      renderCardFront(el['front-next'], state.round.next);
    }, 200);
    hideBanner();
    setPhase('guess');
  }

  function cashOut() {
    var winnings = state.round.pot;
    state.data.balance += winnings;
    saveData();
    showToast('💰 +' + winnings + ' チップかくとく！');
    enterBetPhase();
  }

  function refill() {
    state.data.balance += CONFIG.refillAmount;
    saveData();
    showToast('🎫 チップを' + CONFIG.refillAmount + '枚 補充した');
    enterBetPhase();
  }

  // ==================== UI HELPERS ====================
  function showToast(message, type) {
    var toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'toast' + (type ? ' ' + type : '');
    toast.offsetHeight;
    toast.classList.add('visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function() { toast.classList.remove('visible'); }, 2500);
  }

  // ==================== DATA PERSISTENCE ====================
  function loadData() {
    try {
      var saved = localStorage.getItem(CONFIG.storageKey);
      if (saved) Object.assign(state.data, JSON.parse(saved));
    } catch (e) {
      console.error('[Storage] Load error:', e);
    }
  }

  function saveData() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state.data));
    } catch (e) {
      console.error('[Storage] Save error:', e);
    }
  }

  // ==================== ACTION HANDLING ====================
  function handleAction(action, element) {
    switch (action) {
      case 'back':
        navigateBack();
        break;
      case 'start':
        navigateTo('game');
        break;
      case 'help':
        navigateTo('help');
        break;
      case 'go-home':
        state.screenHistory = [];
        navigateTo('home', { addToHistory: false });
        break;
      case 'bet':
        if (state.round.phase === 'bet') placeBet(element.dataset.amount);
        break;
      case 'guess-high':
        if (state.round.phase === 'guess') resolveGuess(true);
        break;
      case 'guess-low':
        if (state.round.phase === 'guess') resolveGuess(false);
        break;
      case 'double':
        if (state.round.phase === 'win') continueRound(false);
        break;
      case 'continue-draw':
        if (state.round.phase === 'draw') continueRound(true);
        break;
      case 'cashout':
        if (state.round.phase === 'win') cashOut();
        break;
      case 'retry':
        if (state.round.phase === 'lose') enterBetPhase();
        break;
      case 'refill':
        if (state.round.phase === 'broke') refill();
        break;
    }
  }

  function onScreenEnter(screenId) {
    if (screenId === 'home') {
      document.getElementById('home-balance').textContent = state.data.balance;
      document.getElementById('stat-streak').textContent = state.data.bestStreak;
      document.getElementById('stat-wins').textContent = state.data.totalWins;
    } else if (screenId === 'game') {
      enterBetPhase();
    }
  }

  // ==================== EVENT LISTENERS ====================
  function setupEvents() {
    document.addEventListener('click', function(e) {
      var actionEl = e.target.closest('[data-action]');
      if (actionEl) handleAction(actionEl.dataset.action, actionEl);
    });

    document.addEventListener('keydown', function(e) {
      switch (e.key) {
        case 'ArrowUp':
          moveFocus('up');
          e.preventDefault();
          break;
        case 'ArrowDown':
          moveFocus('down');
          e.preventDefault();
          break;
        case 'ArrowLeft':
          moveFocus('left');
          e.preventDefault();
          break;
        case 'ArrowRight':
          moveFocus('right');
          e.preventDefault();
          break;
        case 'Enter':
          if (document.activeElement &&
              document.activeElement.classList.contains('focusable')) {
            document.activeElement.click();
          }
          e.preventDefault();
          break;
        case 'Escape':
          // PC確認用の補助のみ。カードをめくっている最中は無視する
          if (state.round.phase !== 'flipping') navigateBack();
          e.preventDefault();
          break;
      }
    });
  }

  // ==================== INITIALIZATION ====================
  function init() {
    collectRefs();
    setupEvents();
    loadData();
    setTimeout(function() {
      navigateTo('home', { addToHistory: false });
    }, 100);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
