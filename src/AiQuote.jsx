// AI 명언 생성 화면: 언어와 주제를 고르면 GPT가 어울리는 실제 명언을 찾아 줍니다.
import { useEffect, useRef, useState } from 'react';

export const AI_STORAGE_KEY = 'letters-of-wisdom:ai-quotes';

// 고를 수 있는 언어 목록
const LANGUAGES = [
  { code: 'ko', label: '한국어', name: '한국어', lang: 'ko' },
  { code: 'en', label: 'English', name: '영어', lang: 'en' },
  { code: 'ja', label: '日本語', name: '일본어', lang: 'ja' },
  { code: 'zh', label: '中文', name: '중국어', lang: 'zh-Hans' },
  { code: 'es', label: 'Español', name: '스페인어', lang: 'es' },
];

const findLanguage = (code) => LANGUAGES.find((item) => item.code === code);

// 저장해 둔 AI 명언을 불러옵니다.
export function loadAiQuotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(AI_STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((item) => item?.id && item.text && findLanguage(item.language)) : [];
  } catch {
    return [];
  }
}

const UNAVAILABLE = 'AI 명언 생성은 내 컴퓨터에서 npm run dev로 실행했을 때만 사용할 수 있어요.';

// 서버에 명언을 요청합니다. API 키는 서버에만 있습니다.
async function requestAiQuote(options) {
  // GitHub Pages에 배포된 사이트에서는 서버 요청 없이 바로 안내합니다.
  if (window.location.hostname.endsWith('github.io')) throw new Error(UNAVAILABLE);
  let response;
  try {
    response = await fetch('/api/generate-quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
  } catch {
    throw new Error('서버에 연결하지 못했어요. npm run dev가 실행 중인지 확인해 주세요.');
  }
  // GitHub Pages 같은 정적 호스팅에는 서버 기능이 없습니다.
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error(UNAVAILABLE);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '명언을 가져오지 못했어요.');
  return data;
}

// 작은 국기 그림 (Windows에서는 국기 이모지가 보이지 않아 직접 그립니다.)
function Flag({ code }) {
  const flags = {
    ko: (
      <>
        <rect width="24" height="16" fill="#fff" />
        <g transform="rotate(34 12 8)">
          <path d="M8 8a4 4 0 0 1 8 0z" fill="#cd2e3a" />
          <path d="M8 8a4 4 0 0 0 8 0z" fill="#0047a0" />
          <circle cx="10" cy="8" r="2" fill="#cd2e3a" />
          <circle cx="14" cy="8" r="2" fill="#0047a0" />
        </g>
        <path d="M3.5 6 6 2.5M18 13.5l2.5-3.5M3.5 10 6 13.5M18 2.5 20.5 6" stroke="#222" strokeWidth="1.6" />
      </>
    ),
    en: (
      <>
        <rect width="24" height="16" fill="#fff" />
        <path d="M0 1h24M0 4.5h24M0 8h24M0 11.5h24M0 15h24" stroke="#b22234" strokeWidth="2" />
        <rect width="11" height="9" fill="#3c3b6e" />
        <path d="M2 2.5h7M2 4.5h7M2 6.5h7" stroke="#fff" strokeDasharray="1 1.4" />
      </>
    ),
    ja: (
      <>
        <rect width="24" height="16" fill="#fff" />
        <circle cx="12" cy="8" r="4.6" fill="#bc002d" />
      </>
    ),
    zh: (
      <>
        <rect width="24" height="16" fill="#de2910" />
        <path d="m5 2.5.9 2.7h2.8L6.4 6.9l.9 2.7L5 7.9 2.7 9.6l.9-2.7L1.3 5.2h2.8z" fill="#ffde00" />
        <path d="M10 2.5v.1M12 4.5v.1M12 7v.1M10 9v.1" stroke="#ffde00" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
    es: (
      <>
        <rect width="24" height="16" fill="#aa151b" />
        <rect y="4" width="24" height="8" fill="#f1bf00" />
      </>
    ),
  };
  return (
    <svg className="flag" viewBox="0 0 24 16" aria-hidden="true" focusable="false">
      {flags[code]}
    </svg>
  );
}

// AI가 찾아온 명언 한 편의 내용
export function AiQuoteContent({ quote }) {
  const language = findLanguage(quote.language);
  return (
    <figure className="quote">
      <blockquote>
        <p className="quote-ko ai-text" lang={language.lang}>
          {quote.text}
        </p>
        {quote.korean && <p className="ai-korean">{quote.korean}</p>}
      </blockquote>
      <figcaption className="quote-caption">
        <span className="quote-author" lang={language.lang}>
          — {quote.author}
        </span>
        {quote.source && (
          <cite className="quote-source" lang={language.lang}>
            {quote.source}
          </cite>
        )}
        <span className="quote-tags">
          <span className="badge">{quote.topic}</span>
          <span className="badge badge-lang">
            <Flag code={quote.language} />
            <span lang={language.lang}>{language.label}</span>
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export default function AiQuoteDialog({ isOpen, onClose, savedQuotes, onSave, onRemove, copyText }) {
  const [language, setLanguage] = useState('ko');
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const dialogRef = useRef(null);
  const savedTitleRef = useRef(null);
  const recentRef = useRef([]); // 최근에 본 명언 (같은 명언이 반복되지 않게 전달)

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    setNotice('');
    try {
      const data = await requestAiQuote({ language, topic, recent: recentRef.current });
      recentRef.current = [`${data.author}: ${data.text}`.slice(0, 120), ...recentRef.current].slice(0, 5);
      setResult({ ...data, id: `ai-${Date.now()}` });
    } catch (err) {
      setResult(null);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  const savedMatch = result && savedQuotes.find((item) => item.text === result.text);

  async function handleCopy() {
    const credit = [result.author, result.source].filter(Boolean).join(', ');
    const text = [result.text, result.korean, `— ${credit}`].filter(Boolean).join('\n\n');
    const success = await copyText(text, dialogRef.current);
    setNotice(success ? '명언을 복사했어요.' : '복사하지 못했어요. 문장을 직접 선택해 복사해 주세요.');
  }

  function handleSave() {
    if (savedMatch) return;
    onSave(result);
    setNotice('명언을 저장했어요.');
  }

  return (
    <dialog
      className="archive"
      ref={dialogRef}
      aria-labelledby="ai-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="archive-inner">
        <div className="archive-header">
          <h2 id="ai-title">AI 명언 생성</h2>
          <button type="button" className="btn btn-small" onClick={onClose}>
            닫기
          </button>
        </div>

        <form className="ai-form" onSubmit={handleSubmit}>
          <fieldset className="ai-fieldset">
            <legend>언어 선택</legend>
            <div className="chips">
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  className={`chip chip-lang ${language === item.code ? 'chip-active' : ''}`}
                  aria-pressed={language === item.code}
                  aria-label={item.code === 'ko' ? item.name : `${item.label} (${item.name})`}
                  lang={item.lang}
                  onClick={() => setLanguage(item.code)}
                >
                  <Flag code={item.code} />
                  {item.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="ai-topic">
            <label htmlFor="ai-topic" className="search-label">
              어떤 주제의 명언을 찾으세요? (비워 두면 무작위)
            </label>
            <input
              id="ai-topic"
              className="search-input"
              type="text"
              value={topic}
              maxLength={40}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="예: 휴식, 도전, 우정"
              autoComplete="off"
            />
          </div>

          <button type="submit" className="btn btn-primary" aria-disabled={isLoading}>
            {isLoading ? '명언을 찾는 중…' : '명언 생성하기'}
          </button>
        </form>

        {isLoading && (
          <p className="ai-note" role="status">
            웹에서 원문과 출처를 확인하고 있어요. 10~30초쯤 걸릴 수 있어요.
          </p>
        )}

        {error && (
          <p className="ai-error" role="alert">
            {error}
          </p>
        )}

        <div aria-live="polite" aria-busy={isLoading}>
          {result && (
            <div className={`archive-item ai-result ${isLoading ? 'is-loading' : ''}`}>
              <AiQuoteContent quote={result} />
              <div className="archive-actions">
                <button
                  type="button"
                  className={`btn btn-small ${savedMatch ? 'btn-active' : 'btn-primary'}`}
                  onClick={handleSave}
                  aria-disabled={Boolean(savedMatch)}
                >
                  {savedMatch ? '저장됨' : '저장하기'}
                </button>
                <button type="button" className="btn btn-small" onClick={handleCopy}>
                  명언 복사
                </button>
              </div>
              {notice && <p className="status">{notice}</p>}
            </div>
          )}
        </div>

        {/* 저장된 명언 목록 */}
        <section className="ai-saved" aria-labelledby="ai-saved-title">
          <h3 id="ai-saved-title" ref={savedTitleRef} tabIndex={-1}>
            저장된 명언 ({savedQuotes.length})
          </h3>
          {savedQuotes.length === 0 ? (
            <p className="ai-note">아직 저장한 명언이 없어요.</p>
          ) : (
            <ul className="archive-list ai-saved-list">
              {savedQuotes.map((item) => (
                <li key={item.id} className="archive-item">
                  <AiQuoteContent quote={item} />
                  <div className="archive-actions">
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-label={`${item.author}의 명언 삭제`}
                      onClick={() => {
                        onRemove(item.id);
                        setNotice('');
                        savedTitleRef.current?.focus();
                      }}
                    >
                      삭제
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </dialog>
  );
}
