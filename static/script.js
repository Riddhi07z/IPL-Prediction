const $ = (id) => document.getElementById(id);

const battingTeam = $('batting_team');
const bowlingTeam = $('bowling_team');
const city = $('city');
const target = $('target');
const currentScore = $('current_score');
const overs = $('overs_completed');
const wickets = $('wickets_fallen');

const formSection = $('formSection');
const resultSection = $('resultSection');
const predictBtn = $('predictBtn');
const errorMsg = $('errorMsg');
const loading = $('loadingOverlay');

function parseOvers(value) {
  const match = /^(\d{1,2})(?:\.([0-5]))?$/.exec(String(value).trim());
  if (!match) return null;
  const completed = Number(match[1]);
  const balls = Number(match[2] || 0);
  if (completed > 20 || (completed === 20 && balls > 0)) return null;
  const totalBalls = completed * 6 + balls;
  return { totalBalls, decimalOvers: totalBalls / 6 };
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.add('visible');
}
function clearError() {
  errorMsg.textContent = '';
  errorMsg.classList.remove('visible');
}

function updateStats() {
  const score = Number(currentScore.value || 0);
  const targetValue = Number(target.value || 0);
  const parsed = parseOvers(overs.value);
  const runsLeft = Math.max(0, targetValue - score);
  const ballsLeft = parsed ? 120 - parsed.totalBalls : null;
  const crr = parsed && parsed.totalBalls > 0 ? (score / parsed.decimalOvers).toFixed(2) : '—';
  const rrr = parsed && ballsLeft > 0 ? (runsLeft / (ballsLeft / 6)).toFixed(2) : '—';
  $('d_runs_left').textContent = target.value || currentScore.value ? runsLeft : '—';
  $('d_balls_left').textContent = parsed ? ballsLeft : '—';
  $('d_crr').textContent = crr;
  $('d_rrr').textContent = rrr;
}
[target, currentScore, overs, wickets].forEach((input) => input.addEventListener('input', updateStats));

function animateValue(element, value) {
  element.textContent = '0%';
  let current = 0;
  const step = Math.max(value / 45, 0.5);
  const timer = setInterval(() => {
    current = Math.min(current + step, value);
    element.textContent = Math.round(current) + '%';
    if (current >= value) clearInterval(timer);
  }, 18);
}

function showResult(data) {
  const {
    batting_team, bowling_team, batting_win_prob, bowling_win_prob,
    runs_left, balls_left, crr, rrr
  } = data;
  const battingWins = batting_win_prob >= bowling_win_prob;
  const winChance = Math.max(batting_win_prob, bowling_win_prob);

  $('winnerName').textContent = battingWins ? batting_team : bowling_team;
  $('battingTeamName').textContent = batting_team;
  $('bowlingTeamName').textContent = bowling_team;
  $('battingFill').style.width = batting_win_prob + '%';
  $('bowlingFill').style.width = bowling_win_prob + '%';
  animateValue($('battingPct'), batting_win_prob);
  animateValue($('bowlingPct'), bowling_win_prob);

  $('gaugeTrack').style.strokeDasharray = '502.65';
  $('gaugeTrack').style.strokeDashoffset = 502.65 * (1 - winChance / 100);
  animateValue($('gaugePct'), winChance);

  $('s_runs_left').textContent = runs_left;
  $('s_balls_left').textContent = balls_left;
  $('s_crr').textContent = crr;
  $('s_rrr').textContent = rrr;

  formSection.classList.add('hidden');
  resultSection.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

predictBtn.addEventListener('click', async () => {
  clearError();
  const payload = {
    batting_team: battingTeam.value,
    bowling_team: bowlingTeam.value,
    city: city.value,
    target: target.value,
    current_score: currentScore.value,
    overs_completed: overs.value,
    wickets_fallen: wickets.value
  };

  for (const [key, value] of Object.entries(payload)) {
    if (value === '') {
      showError('Please fill in all fields. Missing: ' + key.replace(/_/g, ' ') + '.');
      return;
    }
  }
  if (payload.batting_team === payload.bowling_team) {
    showError('Batting and bowling teams must be different.');
    return;
  }
  if (!parseOvers(payload.overs_completed)) {
    showError('Enter overs in cricket notation, e.g. 13.2 means 13 overs and 2 balls.');
    return;
  }
  const targetNumber = Number(payload.target);
  const scoreNumber = Number(payload.current_score);
  const wicketsNumber = Number(payload.wickets_fallen);
  if (!Number.isInteger(targetNumber) || targetNumber < 1 || targetNumber > 400) {
    showError('Target score must be a whole number between 1 and 400.');
    return;
  }
  if (!Number.isInteger(scoreNumber) || scoreNumber < 0 || scoreNumber > targetNumber) {
    showError('Current score must be a whole number between 0 and the target.');
    return;
  }
  if (!Number.isInteger(wicketsNumber) || wicketsNumber < 0 || wicketsNumber > 10) {
    showError('Wickets fallen must be a whole number between 0 and 10.');
    return;
  }

  loading.classList.remove('hidden');
  predictBtn.disabled = true;
  try {
    const response = await fetch('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Prediction failed.');
    showResult(result);
  } catch (error) {
    showError(error.message || 'Something went wrong. Please try again.');
  } finally {
    loading.classList.add('hidden');
    predictBtn.disabled = false;
  }
});

$('predictAgainBtn').addEventListener('click', () => {
  resultSection.classList.add('hidden');
  formSection.classList.remove('hidden');
  $('battingFill').style.width = '0%';
  $('bowlingFill').style.width = '0%';
  $('battingPct').textContent = '—';
  $('bowlingPct').textContent = '—';
  $('gaugeTrack').style.strokeDashoffset = '502.65';
  $('gaugePct').textContent = '0%';
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !resultSection.classList.contains('hidden')) return;
  if (event.key === 'Enter') predictBtn.click();
});
