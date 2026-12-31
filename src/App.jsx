import { useEffect, useRef, useState } from 'react';
import quotes, { categories } from './data/quotes.js';
import AiQuoteDialog, { AI_STORAGE_KEY, AiQuoteContent, loadAiQuotes } from './AiQuote.jsx';

// 브라우저 저장소(localStorage)에 즐겨찾기를 저장할 때 쓰는 이름
const STORAGE_KEY = 'letters-of-wisdom:favorites';

// 봉투가 열리는 애니메이션 전체 시간(밀리초). App.css의 시간과 맞춰 둡니다.
const OPEN_DURATION = 1900;

/* ---------- 도우미 함수 ---------- */

// 운영체제에서 '동작 줄이기'를 켰는지 확인합니다.
function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// 방금 본 명언을 제외한 나머지 중에서 하나를 무작위로 고릅니다. (연속 중복 방지)
function pickRandomQuote(previousId) {
  const candidates = quotes.filter((quote) => quote.id !== previousId);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

// 저장된 즐겨찾기 번호 목록을 불러옵니다. 데이터가 손상되어도 앱이 멈추지 않게 합니다.
function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((id) => quotes.some((quote) => quote.id === id));
  } catch {
    return [];
  }
}

// 복사할 때 사용할 문장 형식
function formatForCopy(quote) {
  return `${quote.ko}\n\n${quote.original}\n\n— ${quote.author}, ${quote.source}`;
}

// 클립보드에 글을 복사합니다. 기본 방식이 막혀 있으면 예전 방식으로 한 번 더 시도합니다.
async function copyText(text, container = document.body) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const previousFocus = document.activeElement;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    container.appendChild(textarea);
    textarea.select();
    let success = false;
    try {
      success = document.execCommand('copy');
    } catch {
      success = false;
    }
    container.removeChild(textarea);
    previousFocus?.focus();
    return success;
  }
}

const categoryNames = Object.keys(categories);

// 검색어와 어울리는 카테고리를 찾습니다. (예: '친구' → '우정', '사랑에' → '사랑')
function findCategories(word) {
  if (categoryNames.includes(word)) return [word];
  return categoryNames.filter((name) =>
    [name, ...categories[name]].some(
      (keyword) =>
        keyword.includes(word) ||
        (keyword.length > 1 ? word.includes(keyword) : word.startsWith(keyword) && word.length <= 3),
    ),
  );
}

// 검색어로 명언을 찾습니다. 카테고리가 맞는 명언을 먼저 보여 줍니다.
function searchQuotes(query) {
  const filler = ['명언', '관한', '대한', '관련', '검색', '카테고리'];
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/명언$/, ''))
    .filter((word) => word && !filler.includes(word));

  const matched = [...new Set(words.flatMap(findCategories))];
  const byCategory = quotes.filter((quote) => quote.categories.some((name) => matched.includes(name)));

  // 카테고리 이름을 정확히 입력했다면 그 카테고리의 명언만 보여 줍니다.
  const textWords = words.filter((word) => !categoryNames.includes(word));
  const byText = quotes.filter((quote) => {
    if (byCategory.includes(quote)) return false;
    const text = [quote.ko, quote.original, quote.author, quote.role, quote.source].join(' ').toLowerCase();
    return textWords.some((word) => text.includes(word));
  });

  return { matched, results: [...byCategory, ...byText] };
}

/* ---------- 작은 화면 조각(컴포넌트) ---------- */

// "H"가 새겨진 실링왁스 인장 그림
function WaxSeal() {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="wax-body" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#b04a5e" />
          <stop offset="55%" stopColor="#862F42" />
          <stop offset="100%" stopColor="#5a1c2b" />
        </radialGradient>
        <radialGradient id="wax-inner" cx="65%" cy="70%" r="80%">
          <stop offset="0%" stopColor="#9a3a4e" />
          <stop offset="100%" stopColor="#6a2233" />
        </radialGradient>
      </defs>
      {/* 자연스럽게 녹아 퍼진 왁스 테두리 */}
      <path
        fill="url(#wax-body)"
        d="M60 4c10 0 14 6 22 8s16 1 21 9 2 14 6 22 9 12 7 21-9 12-11 20 0 16-8 21-15 2-22 6-9 7-17 6-12-7-20-9-16 0-21-8-2-14-6-22S2 67 4 58s8-12 10-20 1-15 9-20 14-2 21-6S51 4 60 4z"
      />
      {/* 도장으로 눌린 안쪽 원 */}
      <circle cx="60" cy="60" r="40" fill="url(#wax-inner)" stroke="#4e1825" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="42.5" fill="none" stroke="#c46a7b" strokeWidth="1.2" opacity="0.6" />
      <circle cx="60" cy="60" r="33" fill="none" stroke="#d9a3a0" strokeWidth="1.2" strokeDasharray="1.5 4" strokeLinecap="round" opacity="0.8" />
      {/* 그림자와 글자를 겹쳐 도장으로 찍은 듯한 입체감을 냅니다. */}
      <text x="61.5" y="78" textAnchor="middle" className="seal-letter seal-letter-light">H</text>
      <text x="60" y="76.5" textAnchor="middle" className="seal-letter">H</text>
    </svg>
  );
}

// 명언 한 편의 내용 (한글 번역, 원문, 인물명, 출처)
function QuoteContent({ quote }) {
  return (
    <figure className="quote">
      <blockquote>
        <p className="quote-ko">{quote.ko}</p>
        <p className="quote-original" lang={quote.lang}>
          {quote.original}
        </p>
      </blockquote>
      <figcaption className="quote-caption">
        <span className="quote-author">{quote.author}</span>
        <span className="quote-role">{quote.role}</span>
        <cite className="quote-source">{quote.source}</cite>
        <span className="quote-tags">
          {quote.categories.map((name) => (
            <span key={name} className="tag">
              #{name}
            </span>
          ))}
        </span>
      </figcaption>
    </figure>
  );
}

// 명언 검색 대화상자(dialog)
function SearchDialog({ isOpen, onClose, onRead, favorites, onToggleFavorite }) {
  const [query, setQuery] = useState('');
  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      inputRef.current.focus();
    }
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  const trimmed = query.trim();
  const { matched, results } = searchQuotes(trimmed);

  return (
    <dialog
      className="archive"
      ref={dialogRef}
      aria-labelledby="search-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="archive-inner">
        <div className="archive-header">
          <h2 id="search-title">명언 검색</h2>
          <button type="button" className="btn btn-small" onClick={onClose}>
            닫기
          </button>
        </div>

        <form role="search" className="search-form" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="search-input" className="search-label">
            찾고 싶은 주제를 입력하거나 아래에서 골라 보세요.
          </label>
          <input
            id="search-input"
            ref={inputRef}
            className="search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="예: 사랑, 용기, 친구, 공자"
            autoComplete="off"
          />
        </form>

        <div className="chips" role="group" aria-label="명언 카테고리">
          {categoryNames.map((name) => (
            <button
              key={name}
              type="button"
              className={`chip ${matched.includes(name) ? 'chip-active' : ''}`}
              aria-pressed={trimmed === name}
              onClick={() => setQuery(trimmed === name ? '' : name)}
            >
              {name}
            </button>
          ))}
        </div>

        <p className="search-summary" role="status">
          {trimmed &&
            (results.length > 0
              ? `${matched.length > 0 ? `[${matched.join(', ')}] 관련 ` : ''}명언 ${results.length}편을 찾았어요.`
              : '관련 명언을 찾지 못했어요. 다른 낱말로 검색해 보세요.')}
        </p>

        <ul className="archive-list">
          {results.map((result) => {
            const saved = favorites.includes(result.id);
            return (
              <li key={result.id} className="archive-item">
                <QuoteContent quote={result} />
                <div className="archive-actions">
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => {
                      dialogRef.current.close();
                      onRead(result);
                    }}
                    aria-label={`${result.author}의 명언 편지로 보기`}
                  >
                    편지로 보기
                  </button>
                  <button
                    type="button"
                    className={`btn btn-small ${saved ? 'btn-active' : ''}`}
                    onClick={() => onToggleFavorite(result.id)}
                    aria-pressed={saved}
                    aria-label={`${result.author}의 명언 즐겨찾기`}
                  >
                    <span aria-hidden="true">{saved ? '♥' : '♡'}</span> 즐겨찾기
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}

/* ---------- 앱 전체 ---------- */

export default function App() {
  // 봉투 상태(state): 'closed'(닫힘) → 'opening'(열리는 중) → 'open'(열림)
  const [phase, setPhase] = useState('closed');
  const [quote, setQuote] = useState(null);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [message, setMessage] = useState('');
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  // AI로 찾아서 저장한 명언 목록
  const [aiQuotes, setAiQuotes] = useState(loadAiQuotes);
  // 열린 편지에서 다른 명언으로 바꿨는지 여부 (글자가 나타나는 효과에 사용)
  const [hasChanged, setHasChanged] = useState(false);

  // 화면 요소와 타이머를 기억해 두는 참조(ref)
  const letterRef = useRef(null);
  const openButtonRef = useRef(null);
  const archiveRef = useRef(null);
  const archiveCloseRef = useRef(null);
  const openTimer = useRef(null);
  const messageTimer = useRef(null);
  const hasClosed = useRef(false);

  const isFavorite = quote !== null && favorites.includes(quote.id);
  const savedQuotes = favorites.map((id) => quotes.find((item) => item.id === id));

  // 즐겨찾기가 바뀔 때마다 localStorage에 저장합니다.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      setMessage('브라우저 설정 때문에 즐겨찾기를 저장하지 못했어요.');
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(aiQuotes));
    } catch {
      setMessage('브라우저 설정 때문에 명언을 저장하지 못했어요.');
    }
  }, [aiQuotes]);

  // 봉투가 다 열리면 편지지로, 닫히면 '명언 열기' 버튼으로 키보드 초점을 옮깁니다.
  useEffect(() => {
    if (phase === 'open') {
      if (!document.querySelector('dialog[open]')) letterRef.current?.focus({ preventScroll: true });
    } else if (phase === 'closed' && hasClosed.current) {
      openButtonRef.current?.focus();
    }
  }, [phase]);

  // 보관함 대화상자(dialog)를 열고 닫습니다.
  useEffect(() => {
    const dialog = archiveRef.current;
    if (isArchiveOpen && !dialog.open) dialog.showModal();
    if (!isArchiveOpen && dialog.open) dialog.close();
  }, [isArchiveOpen]);

  // 화면이 사라질 때 남아 있는 타이머를 정리합니다.
  useEffect(() => {
    return () => {
      clearTimeout(openTimer.current);
      clearTimeout(messageTimer.current);
    };
  }, []);

  // 짧은 안내 문구를 잠시 보여 줍니다.
  function showMessage(text) {
    setMessage(text);
    clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(''), 2500);
  }

  function clearMessage() {
    clearTimeout(messageTimer.current);
    setMessage('');
  }

  // 명언 열기: 새 명언을 고르고 봉투를 엽니다.
  function openEnvelope() {
    if (phase !== 'closed') return;
    setQuote(pickRandomQuote(quote?.id));
    setHasChanged(false);
    clearMessage();

    if (prefersReducedMotion()) {
      setPhase('open');
      return;
    }
    setPhase('opening');
    openTimer.current = setTimeout(() => setPhase('open'), OPEN_DURATION);
  }

  // 새로운 명언 받기
  function nextQuote() {
    setQuote(pickRandomQuote(quote.id));
    setHasChanged(true);
    clearMessage();
  }

  // 봉투 다시 닫기 (직전에 본 명언은 기억해 두어 연속 중복을 막습니다.)
  function closeEnvelope() {
    hasClosed.current = true;
    clearMessage();
    setPhase('closed');
  }

  // 명언 복사
  async function handleCopy() {
    const success = await copyText(formatForCopy(quote));
    showMessage(success ? '명언을 복사했어요.' : '복사하지 못했어요. 문장을 직접 선택해 복사해 주세요.');
  }

  // 즐겨찾기 추가 또는 해제
  function toggleFavorite() {
    if (isFavorite) {
      setFavorites(favorites.filter((id) => id !== quote.id));
      showMessage('보관함에서 뺐어요.');
    } else {
      setFavorites([quote.id, ...favorites]);
      showMessage('명언 보관함에 담았어요.');
    }
  }

  // 검색 결과에서 즐겨찾기를 켜고 끕니다.
  function toggleFavoriteById(id) {
    setFavorites(favorites.includes(id) ? favorites.filter((item) => item !== id) : [id, ...favorites]);
  }

  function saveAiQuote(item) {
    setAiQuotes((list) => [item, ...list]);
  }

  function removeAiQuote(id) {
    setAiQuotes((list) => list.filter((item) => item.id !== id));
  }

  function removeFavorite(id) {
    setFavorites(favorites.filter((item) => item !== id));
    // 삭제 버튼이 사라져도 키보드 초점을 잃지 않게 합니다.
    archiveCloseRef.current?.focus();
  }

  // 보관함이나 검색 결과에서 고른 명언을 편지지에 펼칩니다.
  function readSavedQuote(saved) {
    clearTimeout(openTimer.current);
    archiveRef.current.close();
    setIsArchiveOpen(false);
    setIsSearchOpen(false);
    clearMessage();
    setQuote(saved);
    setHasChanged(true);
    setPhase('open');
    requestAnimationFrame(() => letterRef.current?.focus({ preventScroll: true }));
  }

  const isOpen = phase === 'open';

  return (
    <div className={phase === 'closed' ? 'app' : 'app app-reading'}>
      <header className="header">
        <p className="eyebrow">오래된 지혜가 담긴 편지</p>
        <h1 lang="en">Letters of Wisdom</h1>
        <div className="ornament" aria-hidden="true">
          <span>❦</span>
        </div>
      </header>

      <main className="main">
        <section className={`scene scene-${phase}`} aria-label="명언 편지">
          {/* 편지지가 올라오는 자리 */}
          <div className="letter-slot">
            <div className="letter-clip">
              {phase !== 'closed' && quote && (
                <article className="letter" ref={letterRef} tabIndex={-1} aria-label="명언 편지지">
                  <div className="letter-mark" aria-hidden="true">“</div>
                  {/* aria-live: 명언이 바뀌면 화면 낭독기가 새 내용을 읽어 줍니다. */}
                  <div aria-live="polite" aria-atomic="true">
                    <div key={quote.id} className={hasChanged ? 'letter-body is-changed' : 'letter-body'}>
                      <QuoteContent quote={quote} />
                    </div>
                  </div>
                </article>
              )}
            </div>
          </div>

          {/* 빈티지 편지 봉투 */}
          <div className="envelope">
            <div className="env-back" aria-hidden="true" />
            <div className="env-flap" aria-hidden="true">
              <div className="env-flap-inner" />
            </div>
            <div className="env-front" aria-hidden="true">
              <div className="env-front-inner" />
              <span className="env-address" lang="en">To. You</span>
            </div>
            <button
              type="button"
              className="seal"
              onClick={openEnvelope}
              disabled={phase !== 'closed'}
              aria-hidden={phase !== 'closed'}
              aria-label="H 인장을 눌러 봉투 열기"
            >
              <WaxSeal />
            </button>
          </div>
        </section>

        {/* 기능 버튼 모음 */}
        <div className="controls">
          {!isOpen ? (
            <button
              type="button"
              className="btn btn-primary"
              ref={openButtonRef}
              onClick={openEnvelope}
              aria-disabled={phase === 'opening'}
            >
              {phase === 'opening' ? '편지를 여는 중…' : '명언 열기'}
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={nextQuote}>
                새로운 명언 받기
              </button>
              <button type="button" className="btn" onClick={handleCopy}>
                명언 복사
              </button>
              <button
                type="button"
                className={`btn ${isFavorite ? 'btn-active' : ''}`}
                onClick={toggleFavorite}
                aria-pressed={isFavorite}
              >
                <span aria-hidden="true">{isFavorite ? '♥' : '♡'}</span> 즐겨찾기
              </button>
            </>
          )}
          <button type="button" className="btn" onClick={() => setIsSearchOpen(true)} aria-haspopup="dialog">
            명언 검색
          </button>
          <button type="button" className="btn" onClick={() => setIsArchiveOpen(true)} aria-haspopup="dialog">
            명언 보관함 <span className="count">{favorites.length + aiQuotes.length}</span>
          </button>
          <button type="button" className="btn" onClick={() => setIsAiOpen(true)} aria-haspopup="dialog">
            AI 명언 생성
          </button>
        </div>

        {/* 안내 문구 영역 */}
        <p className="status" role="status">
          {message || (phase === 'closed' ? '봉투의 인장을 눌러 오늘의 편지를 열어 보세요.' : '')}
        </p>

        {isOpen && (
          <button type="button" className="btn-text" onClick={closeEnvelope}>
            봉투 다시 닫기
          </button>
        )}
      </main>

      {/* 명언 보관함: Esc 키나 바깥 영역을 눌러 닫을 수 있습니다. */}
      <dialog
        className="archive"
        ref={archiveRef}
        aria-labelledby="archive-title"
        onClose={() => setIsArchiveOpen(false)}
        onClick={(event) => {
          if (event.target === archiveRef.current) setIsArchiveOpen(false);
        }}
      >
        <div className="archive-inner">
          <div className="archive-header">
            <h2 id="archive-title">명언 보관함</h2>
            <button type="button" className="btn btn-small" ref={archiveCloseRef} onClick={() => setIsArchiveOpen(false)}>
              닫기
            </button>
          </div>

          {savedQuotes.length + aiQuotes.length === 0 ? (
            <p className="archive-empty">
              아직 보관한 명언이 없어요.
              <br />
              마음에 드는 편지에서 ‘즐겨찾기’를 눌러 보세요.
            </p>
          ) : (
            <ul className="archive-list">
              {/* AI로 찾아서 저장한 명언 */}
              {aiQuotes.map((item) => (
                <li key={item.id} className="archive-item">
                  <AiQuoteContent quote={item} />
                  <div className="archive-actions">
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-label={`${item.author}의 명언 삭제`}
                      onClick={() => {
                        removeAiQuote(item.id);
                        archiveCloseRef.current?.focus();
                      }}
                    >
                      삭제
                    </button>
                  </div>
                </li>
              ))}
              {savedQuotes.map((saved) => (
                <li key={saved.id} className="archive-item">
                  <QuoteContent quote={saved} />
                  <div className="archive-actions">
                    <button
                      type="button"
                      className="btn btn-small"
                      onClick={() => readSavedQuote(saved)}
                      aria-label={`${saved.author}의 명언 다시 읽기`}
                    >
                      다시 읽기
                    </button>
                    <button
                      type="button"
                      className="btn btn-small"
                      onClick={() => removeFavorite(saved.id)}
                      aria-label={`${saved.author}의 명언 삭제`}
                    >
                      삭제
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>

      <SearchDialog
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onRead={readSavedQuote}
        favorites={favorites}
        onToggleFavorite={toggleFavoriteById}
      />

      <AiQuoteDialog
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        savedQuotes={aiQuotes}
        onSave={saveAiQuote}
        onRemove={removeAiQuote}
        copyText={copyText}
      />
    </div>
  );
}
