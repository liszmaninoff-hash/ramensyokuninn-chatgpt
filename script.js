// 湯切り一閃 Ver.5.0 - GA Events + Result Ranking

// Supabase接続
const SUPABASE_URL = 'https://lttaovzksltgnujhxfgf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_3tbfkuf_psQ5eiOEsV9u7A_JAdkgqo5';

let supabase = null;

const supabaseReady = import('https://esm.sh/@supabase/supabase-js@2')
  .then(({ createClient }) => {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    console.log('Supabase接続準備完了');
  })
  .catch(error => {
    console.error('Supabaseの読み込みに失敗:', error);
  });

// Google Analyticsイベント送信
function trackEvent(eventName, params = {}) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

// 画面要素
const screens = {
  title: document.getElementById('title-screen'),
  ranking: document.getElementById('ranking-screen'),
  countdown: document.getElementById('countdown-screen'),
  play: document.getElementById('play-screen'),
  result: document.getElementById('result-screen')
};

const statusLabel = document.getElementById('status-label');
const bestScoreDisplay = document.getElementById('best-score');
const headerStageLabel = document.getElementById('header-stage-label');
const selectedBestDisplay = document.getElementById('selected-best');

const startButton = document.getElementById('start-button');
const stopButton = document.getElementById('stop-button');
const retryButton = document.getElementById('retry-button');
const homeButton = document.getElementById('home-button');

const rankingButton = document.getElementById('ranking-button');
const rankingHomeButton = document.getElementById('ranking-home-button');
const rankingStageSelect = document.getElementById('ranking-stage');
const rankingList = document.getElementById('ranking-list');
const rankingMessage = document.getElementById('ranking-message');

// 結果画面のランキング要素
const resultRankingList = document.getElementById('result-ranking-list');
const resultRankingMessage = document.getElementById('result-ranking-message');

const countdownNumber = document.getElementById('countdown-number');
const countdownLine = document.getElementById('countdown-line');
const playLine = document.getElementById('play-line');
const resultLine = document.getElementById('result-line');
const targetDisplay = document.getElementById('target-display');
const actualTimeDisplay = document.getElementById('actual-time');
const rankDisplay = document.getElementById('rank');
const judgeText = document.getElementById('judge-text');
const resultTarget = document.getElementById('result-target');
const resultDiff = document.getElementById('result-diff');
const resultStage = document.getElementById('result-stage');
const resultBest = document.getElementById('result-best');
const newRecordBanner = document.getElementById('new-record-banner');

const timeOptions = document.querySelectorAll('.stage-option');
const playerNameInput = document.getElementById('player-name');

const STAGES = {
  3: { name: '初級', target: 3 },
  5: { name: '中級', target: 5 },
  7: { name: '上級', target: 7 }
};

const BEST_KEY = 'yugiri-isshun-stage-records-v2';
const NAME_KEY = 'yugiri-player-name';

let stageTime = 5;
let state = 'title';
let startTime = 0;
let timerIds = [];

// プレイヤー名を保存・復元
playerNameInput.value =
  localStorage.getItem(NAME_KEY) || 'ラーメン職人';

// ローカル自己ベスト
function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(BEST_KEY));
    return {
      3: validRecord(saved?.[3]),
      5: validRecord(saved?.[5]),
      7: validRecord(saved?.[7])
    };
  } catch {
    return { 3: null, 5: null, 7: null };
  }
}

function validRecord(value) {
  return typeof value === 'number' &&
    Number.isFinite(value) && value >= 0 ? value : null;
}

let records = loadRecords();

function stageName(time = stageTime) {
  return STAGES[time].name;
}

function formatError(value) {
  return value === null ? '未記録' : `±${value.toFixed(2)}秒`;
}

function updateBestDisplays() {
  const best = records[stageTime];

  bestScoreDisplay.textContent =
    best === null ? '---' : `±${best.toFixed(2)}秒`;

  headerStageLabel.textContent = `${stageName()} BEST`;
  selectedBestDisplay.textContent = formatError(best);
}

function saveRecords() {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(records));
  } catch (error) {
    console.warn('記録を保存できませんでした:', error);
  }
}

updateBestDisplays();

// 画面切り替え
function showScreen(name) {
  Object.entries(screens).forEach(([key, element]) => {
    element.classList.toggle('hidden', key !== name);
  });

  state = name;

  const labels = {
    title: '営業前・ステージ選択',
    ranking: '職人ランキング',
    countdown: '麺を投入！',
    play: '茹で上げ中…',
    result: '盛り付け・提供！'
  };

  statusLabel.textContent = labels[name];
}

function later(callback, delay) {
  const id = setTimeout(() => {
    timerIds = timerIds.filter(timerId => timerId !== id);
    callback();
  }, delay);

  timerIds.push(id);
  return id;
}

function clearTimers() {
  timerIds.forEach(id => clearTimeout(id));
  timerIds = [];
}

// ステージ選択
timeOptions.forEach(button => {
  button.addEventListener('click', () => {
    if (state !== 'title') return;

    stageTime = Number(button.dataset.time);

    timeOptions.forEach(option =>
      option.classList.toggle('selected', option === button)
    );

    updateBestDisplays();
  });
});

// ゲーム開始
function startGame() {
  if (state === 'countdown' || state === 'play') return;

  const playerName = playerNameInput.value.trim();

  if (!playerName) {
    alert('職人名を入力してください！');
    playerNameInput.focus();
    return;
  }

  playerNameInput.value = playerName;
  localStorage.setItem(NAME_KEY, playerName);

  // GA：ゲーム開始イベント
  trackEvent('game_start', {
    stage_time: stageTime,
    stage_name: stageName()
  });

  clearTimers();
  targetDisplay.textContent = stageTime.toFixed(2);
  countdownLine.textContent = `${stageName()}の修行だ。集中しろ！`;

  showScreen('countdown');

  let count = 3;
  countdownNumber.textContent = count;

  later(() => {
    count = 2;
    countdownNumber.textContent = count;
  }, 1000);

  later(() => {
    count = 1;
    countdownNumber.textContent = count;
  }, 2000);

  later(() => {
    countdownNumber.textContent = 'GO!';
    countdownLine.textContent = '麺を投入！ここから勝負だ！';
    later(beginCooking, 350);
  }, 3000);
}

function beginCooking() {
  if (state !== 'countdown') return;

  playLine.textContent =
    `${stageName()}・目標${stageTime}秒。湯気と麺を見ろ！`;

  showScreen('play');
  startTime = performance.now();
  stopButton.focus();
}

function stopCooking() {
  if (state !== 'play') return;

  const elapsed = (performance.now() - startTime) / 1000;

  if (elapsed < 0.2) return;

  showResult(elapsed);
}

// ランク判定
function getRank(difference) {
  if (difference <= 0.05)
    return {
      name: 'LEGEND',
      message: '神業だ……！大将も脱帽の湯切り！',
      className: 'legend'
    };

  if (difference <= 0.15)
    return {
      name: 'PERFECT',
      message: '完璧な湯切り！最高の一杯だ！',
      className: ''
    };

  if (difference <= 0.35)
    return {
      name: 'EXCELLENT',
      message: '素晴らしい感覚。かなりの腕前だ！',
      className: ''
    };

  if (difference <= 0.7)
    return {
      name: 'GOOD',
      message: 'いい線だ。もう少し感覚を研ぎ澄ませ！',
      className: ''
    };

  if (difference <= 1.2)
    return {
      name: 'NORMAL',
      message: 'まだまだ修行が必要だな。',
      className: ''
    };

  return {
    name: 'MISS',
    message: '麺が伸びちまった……出直してこい！',
    className: 'miss'
  };
}

// オンライン自己ベスト送信
async function submitOnlineRecord(playerName, stage, difference) {
  try {
    await supabaseReady;

    if (!supabase) {
      throw new Error('Supabaseに接続できませんでした');
    }

    const score = Number(difference.toFixed(2));

    const { data: existing, error: selectError } = await supabase
      .from('scores')
      .select('score')
      .eq('player_name', playerName)
      .eq('stage_time', stage)
      .maybeSingle();

    if (selectError) throw selectError;

    // オンライン記録の方が良ければ更新しない
    if (existing && Number(existing.score) <= score) {
      return { success: true, updated: false };
    }

    let result;

    if (existing) {
      result = await supabase
        .from('scores')
        .update({ score })
        .eq('player_name', playerName)
        .eq('stage_time', stage);
    } else {
      result = await supabase
        .from('scores')
        .insert({
          player_name: playerName,
          stage_time: stage,
          score
        });
    }

    if (result.error) throw result.error;

    console.log('オンライン記録を保存しました:', {
      playerName,
      stage,
      score
    });

    return { success: true, updated: true };

  } catch (error) {
    console.error('オンライン記録の保存に失敗:', error);
    return { success: false, error };
  }
}

// ランキングの共通表示処理
async function fetchAndRenderRanking(stage, listElement, messageElement) {
  messageElement.textContent = 'ランキングを取得中...';
  listElement.replaceChildren();

  try {
    await supabaseReady;

    if (!supabase) {
      throw new Error('Supabaseに接続できませんでした');
    }

    const { data, error } = await supabase
      .from('scores')
      .select('player_name, score')
      .eq('stage_time', stage)
      .order('score', { ascending: true })
      .limit(10);

    if (error) throw error;

    listElement.replaceChildren();

    if (!data || data.length === 0) {
      messageElement.textContent =
        'まだ記録がありません。最初の職人を目指そう！';

      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 3;
      td.textContent = '記録なし';
      tr.appendChild(td);
      listElement.appendChild(tr);
      return;
    }

    data.forEach((player, index) => {
      const tr = document.createElement('tr');

      const rankCell = document.createElement('td');
      rankCell.textContent = index + 1;

      const nameCell = document.createElement('td');
      nameCell.textContent = player.player_name;

      const scoreCell = document.createElement('td');
      scoreCell.textContent =
        `±${Number(player.score).toFixed(2)}秒`;

      tr.append(rankCell, nameCell, scoreCell);
      listElement.appendChild(tr);
    });

    messageElement.textContent =
      `${stageName(stage)}・上位${data.length}名`;

  } catch (error) {
    console.error('ランキング取得エラー:', error);

    messageElement.textContent =
      'ランキングを取得できませんでした。通信状況を確認してください。';

    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 3;
    td.textContent = '読み込みに失敗しました';
    tr.appendChild(td);
    listElement.appendChild(tr);
  }
}

// 結果画面のランキング
async function loadResultRanking(stage) {
  await fetchAndRenderRanking(
    stage,
    resultRankingList,
    resultRankingMessage
  );
}

// ランキング専用画面
async function loadRanking() {
  const selectedStage = Number(rankingStageSelect.value);

  await fetchAndRenderRanking(
    selectedStage,
    rankingList,
    rankingMessage
  );
}

// 結果表示
async function showResult(elapsed) {
  clearTimers();

  const difference = Math.abs(elapsed - stageTime);
  const rank = getRank(difference);
  const oldBest = records[stageTime];
  const isNewRecord = oldBest === null || difference < oldBest;

  if (isNewRecord) {
    records[stageTime] = difference;
    saveRecords();
  }

  actualTimeDisplay.textContent = elapsed.toFixed(2);
  rankDisplay.textContent = rank.name;
  rankDisplay.className = `rank ${rank.className}`.trim();
  judgeText.textContent = rank.message;
  resultTarget.textContent = `${stageTime.toFixed(2)}秒`;
  resultDiff.textContent = `±${difference.toFixed(2)}秒`;
  resultStage.textContent = stageName();
  resultBest.textContent = formatError(records[stageTime]);

  newRecordBanner.classList.toggle('hidden', !isNewRecord);

  resultLine.textContent = isNewRecord
    ? 'おおっ！今日一番の湯切りだ！'
    : 'よし、いい一杯に仕上がった！';

  updateBestDisplays();

  // GA：ゲーム終了イベント
  trackEvent('game_end', {
    stage_time: stageTime,
    stage_name: stageName(),
    elapsed_time: Number(elapsed.toFixed(2)),
    difference: Number(difference.toFixed(2)),
    rank: rank.name
  });

  // 結果画面を先に表示
  showScreen('result');

  // ランキング表示を初期化
  resultRankingMessage.textContent = 'ランキングを取得中...';
  resultRankingList.replaceChildren();

  // オンライン保存が終わってからランキングを取得する
  const playerName = playerNameInput.value.trim();
  const saveResult = await submitOnlineRecord(
    playerName,
    stageTime,
    difference
  );

  if (!saveResult.success) {
    resultLine.textContent = 'オンライン保存に失敗しました。';
  } else if (saveResult.updated) {
    resultLine.textContent = 'オンライン自己ベスト更新！';
  }

  await loadResultRanking(stageTime);
}

// ボタン操作
startButton.addEventListener('click', startGame);
stopButton.addEventListener('click', stopCooking);
retryButton.addEventListener('click', startGame);

homeButton.addEventListener('click', () => {
  clearTimers();
  updateBestDisplays();
  showScreen('title');
});

// ランキング画面へ
rankingButton.addEventListener('click', () => {
  rankingStageSelect.value = String(stageTime);
  showScreen('ranking');
  loadRanking();
});

// ステージ選択を変えたら自動更新
rankingStageSelect.addEventListener('change', loadRanking);

// ランキングから戻る
rankingHomeButton.addEventListener('click', () => {
  updateBestDisplays();
  showScreen('title');
});

// スペースキーでも湯切り
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.repeat || state !== 'play') return;

  event.preventDefault();
  stopCooking();
});

// タブを離れた場合の安全処理
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'countdown') {
    clearTimers();
    showScreen('title');
  }
});