import './style.css';
import eggImage from './assets/egg.png?url';

const imageModules = import.meta.glob('./assets/characters/*.{png,PNG}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const CUSTOM_NAMES = {
  // 예시: 'sample.png': '승희몬',
  // PNG 파일을 src/assets/characters/ 안에 넣은 뒤 파일명별 표시 이름을 여기에 적으시면 됩니다.
};

const characters = Object.entries(imageModules).map(([path, src], index) => {
  const fileName = path.split('/').pop();
  const baseName = fileName.replace(/\.[^.]+$/, '');

  return {
    id: fileName,
    fileName,
    name: CUSTOM_NAMES[fileName] ?? baseName,
    src,
    number: String(index + 1).padStart(3, '0'),
  };
});

const REQUIRED_TAPS = 15;
const savedSeenIds = JSON.parse(localStorage.getItem('birthday-seen-ids') ?? '[]');

const state = {
  taps: 0,
  revealed: null,
  revealPhase: 'idle',
  collectionOpen: false,
  hasOpened: localStorage.getItem('birthday-has-opened') === 'true' || savedSeenIds.length > 0,
  seenIds: new Set(savedSeenIds),
};

const app = document.querySelector('#app');

const pickRandomCharacter = () => {
  if (characters.length === 0) return null;
  return characters[Math.floor(Math.random() * characters.length)];
};

const saveSeen = () => {
  localStorage.setItem('birthday-seen-ids', JSON.stringify([...state.seenIds]));
};

const revealCharacter = () => {
  const character = pickRandomCharacter();

  if (!character) {
    state.taps = 0;
    render();
    return;
  }

  state.revealed = character;
  state.revealPhase = 'burst';
  state.hasOpened = true;

  state.seenIds.add(character.id);
  localStorage.setItem('birthday-has-opened', 'true');
  saveSeen();

  render();

  window.setTimeout(() => {
    state.revealPhase = 'settled';
    render();
  }, 1150);
};

const handleStagePress = () => {
  if (state.collectionOpen || state.revealPhase === 'burst') return;

  if (state.revealed) {
    closeReveal();
    return;
  }

  state.taps += 1;

  if (state.taps >= REQUIRED_TAPS) {
    state.taps = REQUIRED_TAPS;
    revealCharacter();
    return;
  }

  render();
};

const openCollection = () => {
  state.collectionOpen = true;
  render();
};

const closeCollection = () => {
  state.collectionOpen = false;
  render();
};

const closeReveal = () => {
  state.taps = 0;
  state.revealed = null;
  state.revealPhase = 'idle';
  render();
};

const renderStage = () => {
  const hasCharacters = characters.length > 0;
  const revealed = state.revealed;
  const isBurst = state.revealPhase === 'burst';

  if (revealed) {
    return `
      <section class="stage revealed ${isBurst ? 'is-bursting' : 'is-settled'}" aria-label="발견한 승희">
        <div class="reveal-flash"></div>
        <div class="egg-opening" aria-hidden="true">
          <img class="egg-half egg-top-open" src="${eggImage}" alt="" draggable="false" />
          <img class="egg-half egg-bottom-open" src="${eggImage}" alt="" draggable="false" />
        </div>
        <div class="encounter-display ${revealed.fileName === '한우축제지친승희.png' ? 'is-compact-character' : ''}">
          <img class="character-image" src="${revealed.src}" alt="${revealed.name}" draggable="false" />
          <h1>${revealed.name}</h1>
        </div>
      </section>
    `;
  }

  return `
    <button class="stage" type="button" aria-label="생일 캡슐 열기">
      <div class="capsule ${state.taps > 0 ? 'is-active' : ''}">
        <img class="egg-image" src="${eggImage}" alt="" draggable="false" />
      </div>
      <div class="tap-count">
        <strong>연타하세요!</strong>
        ${hasCharacters ? '' : '<span>이미지 없음</span>'}
      </div>
    </button>
  `;
};

const renderCollection = () => {
  if (!state.collectionOpen) return '';

  const list = characters.length
    ? characters
      .map((character) => {
        const seen = state.seenIds.has(character.id);
        return `
            <article class="dex-item ${seen ? 'is-seen' : 'is-locked'}">
              <div class="dex-thumb">
                ${seen ? `<img src="${character.src}" alt="${character.name}" draggable="false" />` : '<span class="locked-mark">???</span>'}
              </div>
              <div>
                ${seen ? `<p>No.${character.number}</p>` : ''}
                <h2>${seen ? character.name : '???'}</h2>
              </div>
            </article>
          `;
      })
      .join('')
    : '<p class="empty-dex">PNG를 넣어주세요.</p>';

  return `
    <section class="collection" aria-label="도감">
      <div class="collection-sheet">
        <header class="sheet-header">
          <div>
            <h1>도감</h1>
          </div>
          <button class="icon-button" type="button" data-action="close-dex" aria-label="닫기">×</button>
        </header>
        <div class="dex-grid">${list}</div>
      </div>
    </section>
  `;
};

const render = () => {
  app.innerHTML = `
    <main class="phone-app">
      <header class="topbar">
        <div>
          <h1 class="app-title">승히야 생일축하해 사랑해</h1>
        </div>
        <button class="dex-button" type="button" data-action="open-dex">
          도감
        </button>
      </header>
      ${renderStage()}
      ${renderCollection()}
    </main>
  `;

  app.querySelector('.stage')?.addEventListener('pointerdown', handleStagePress);
  app.querySelector('[data-action="open-dex"]')?.addEventListener('click', openCollection);
  app.querySelector('[data-action="close-dex"]')?.addEventListener('click', closeCollection);
};

render();
