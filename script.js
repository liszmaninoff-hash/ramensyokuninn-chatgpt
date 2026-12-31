// 湯切り一閃 Ver.2.0 - game logic
const screens = {
  title: document.getElementById('title-screen'),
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

const STAGES = {
  3: { name: '初級', target: 3 },
  5: { name: '中級', target: 5 },
  7: { name: '上級', target: 7 }
};
const BEST_KEY = 'yugiri-isshun-stage-records-v2';
let stageTime = 5;
let state = 'title';
let startTime = 0;
let timerIds = [];

// ステージごとに誤差の自己ベストを保存する。小さいほど良い記録。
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
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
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
  bestScoreDisplay.textContent = best === null ? '---' : `±${best.toFixed(2)}秒`;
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

function showScreen(name) {
  Object.entries(screens).forEach(([key, element]) => {
    element.classList.toggle('hidden', key !== name);
  });
  state = name;
  const labels = {
    title: '営業前・ステージ選択',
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
    timeOptions.forEach(option => option.classList.toggle('selected', option === button));
    updateBestDisplays();
  });
});

function startGame() {
  if (state === 'countdown' || state === 'play') return;
  clearTimers();
  targetDisplay.textContent = stageTime.toFixed(2);
  countdownLine.textContent = `${stageName()}の修行だ。集中しろ！`;
  showScreen('countdown');
  let count = 3;
  countdownNumber.textContent = count;
  later(() => { count = 2; countdownNumber.textContent = count; }, 1000);
  later(() => { count = 1; countdownNumber.textContent = count; }, 2000);
  later(() => {
    countdownNumber.textContent = 'GO!';
    countdownLine.textContent = '麺を投入！ここから勝負だ！';
    later(beginCooking, 350);
  }, 3000);
}

function beginCooking() {
  if (state !== 'countdown') return;
  playLine.textContent = `${stageName()}・目標${stageTime}秒。湯気と麺を見ろ！`;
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

function getRank(difference) {
  if (difference <= 0.05) return { name: 'LEGEND', message: '神業だ……！大将も脱帽の湯切り！', className: 'legend' };
  if (difference <= 0.15) return { name: 'PERFECT', message: '完璧な湯切り！最高の一杯だ！', className: '' };
  if (difference <= 0.35) return { name: 'EXCELLENT', message: '素晴らしい感覚。かなりの腕前だ！', className: '' };
  if (difference <= 0.7) return { name: 'GOOD', message: 'いい線だ。もう少し感覚を研ぎ澄ませ！', className: '' };
  if (difference <= 1.2) return { name: 'NORMAL', message: 'まだまだ修行が必要だな。', className: '' };
  return { name: 'MISS', message: '麺が伸びちまった……出直してこい！', className: 'miss' };
}

function showResult(elapsed) {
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
  resultLine.textContent = isNewRecord ? 'おおっ！今日一番の湯切りだ！' : 'よし、いい一杯に仕上がった！';
  updateBestDisplays();
  showScreen('result');
}

startButton.addEventListener('click', startGame);
stopButton.addEventListener('click', stopCooking);
retryButton.addEventListener('click', startGame);
homeButton.addEventListener('click', () => {
  clearTimers();
  updateBestDisplays();
  showScreen('title');
});

document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.repeat || state !== 'play') return;
  event.preventDefault();
  stopCooking();
});

// タブを離れた場合、カウントダウン中のタイマーを安全に中断する。
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'countdown') {
    clearTimers();
    showScreen('title');
  }
});
