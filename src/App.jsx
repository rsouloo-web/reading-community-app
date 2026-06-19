import { useEffect, useMemo, useState } from "react";
import { searchOpenLibraryBooks } from "./lib/bookSearchApi";

const STORAGE_KEY = "reading-community-books-v1";

const SAMPLE_BOOKS = [
  {
    id: "b1",
    title: "작은 습관의 힘",
    author: "김하늘",
    status: "reading",
    progress: 35,
  },
  {
    id: "b2",
    title: "오늘의 문장들",
    author: "이서연",
    status: "done",
    progress: 100,
  },
  {
    id: "b3",
    title: "코드 읽는 밤",
    author: "박준호",
    status: "reading",
    progress: 68,
  },
  {
    id: "b4",
    title: "천천히 읽는 기술",
    author: "최민지",
    status: "done",
    progress: 100,
  },
  {
    id: "b5",
    title: "서가의 지도",
    author: "정우진",
    status: "reading",
    progress: 12,
  },
];

function safeLoadBooks() {
  if (typeof window === "undefined") {
    return SAMPLE_BOOKS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return SAMPLE_BOOKS;
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SAMPLE_BOOKS;
  } catch {
    return SAMPLE_BOOKS;
  }
}

function App() {
  const [books, setBooks] = useState(() => safeLoadBooks());
  const [query, setQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchState, setSearchState] = useState("idle");
  const [searchError, setSearchError] = useState("");
  const [form, setForm] = useState({
    title: "",
    author: "",
    status: "reading",
    progress: 0,
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) {
      return books;
    }

    return books.filter((book) => {
      const title = book.title.toLowerCase();
      const author = book.author.toLowerCase();
      return title.includes(keyword) || author.includes(keyword);
    });
  }, [books, query]);

  const readingBooks = filteredBooks.filter((book) => book.status === "reading");
  const doneBooks = filteredBooks.filter((book) => book.status === "done");

  const addBook = (bookToAdd) => {
    setBooks((current) => [
      {
        ...bookToAdd,
        id: bookToAdd.id || `book-${Date.now()}`,
      },
      ...current,
    ]);
  };

  const addManualBook = (event) => {
    event.preventDefault();

    const title = form.title.trim();
    const author = form.author.trim();

    if (!title || !author) {
      return;
    }

    const nextStatus = form.status === "done" ? "done" : "reading";
    const nextProgress =
      nextStatus === "done" ? 100 : Math.max(0, Math.min(99, Number(form.progress) || 0));

    addBook({
      title,
      author,
      status: nextStatus,
      progress: nextProgress,
    });

    setForm({
      title: "",
      author: "",
      status: "reading",
      progress: 0,
    });
  };

  const removeBook = (id) => {
    setBooks((current) => current.filter((book) => book.id !== id));
  };

  const toggleStatus = (id) => {
    setBooks((current) =>
      current.map((book) => {
        if (book.id !== id) {
          return book;
        }

        const nextStatus = book.status === "reading" ? "done" : "reading";
        return {
          ...book,
          status: nextStatus,
          progress: nextStatus === "done" ? 100 : Math.min(book.progress || 0, 99) || 25,
        };
      }),
    );
  };

  const updateProgress = (id, value) => {
    const nextProgress = Math.max(0, Math.min(100, Number(value) || 0));

    setBooks((current) =>
      current.map((book) =>
        book.id === id
          ? {
              ...book,
              progress: nextProgress,
              status: nextProgress >= 100 ? "done" : "reading",
            }
          : book,
      ),
    );
  };

  const handleSearch = async (event) => {
    event.preventDefault();

    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchError("");
      setSearchState("idle");
      return;
    }

    setSearchState("loading");
    setSearchError("");

    try {
      const results = await searchOpenLibraryBooks(trimmed);
      setSearchResults(results);
      setSearchState("success");
    } catch (error) {
      setSearchResults([]);
      setSearchState("error");
      setSearchError(error instanceof Error ? error.message : "도서 검색 중 오류가 발생했습니다.");
    }
  };

  const addSearchResultToLibrary = (book) => {
    addBook({
      title: book.title,
      author: book.authors,
      status: "reading",
      progress: 0,
      source: "openlibrary",
      isbn: book.isbn,
      coverUrl: book.coverUrl,
      firstPublishYear: book.firstPublishYear,
    });
  };

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Reading Community MVP</p>
          <h1>독서 커뮤니티</h1>
          <p className="lead">
            읽는 중인 책과 완독한 책을 한 화면에서 관리하고, Open Library에서 책을 검색해서 내 서재에 바로
            추가할 수 있는 모바일 친화형 독서 보드입니다.
          </p>
        </div>

        <div className="hero-card">
          <span>현재 책 수</span>
          <strong>{books.length}권</strong>
          <small>새로고침해도 localStorage에 저장됩니다.</small>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>책 추가</h2>
          <p>제목과 저자를 입력하고 읽는 상태를 선택하세요.</p>
        </div>

        <form className="book-form" onSubmit={addManualBook}>
          <label>
            <span>책 제목</span>
            <input
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="예: 리액트를 읽는 시간"
            />
          </label>

          <label>
            <span>저자</span>
            <input
              value={form.author}
              onChange={(event) => setForm((current) => ({ ...current, author: event.target.value }))}
              placeholder="예: 홍길동"
            />
          </label>

          <div className="form-row">
            <label>
              <span>상태</span>
              <select
                value={form.status}
                onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
              >
                <option value="reading">읽는 중</option>
                <option value="done">완독</option>
              </select>
            </label>

            <label>
              <span>진행률</span>
              <input
                type="number"
                min="0"
                max="100"
                value={form.status === "done" ? 100 : form.progress}
                onChange={(event) => setForm((current) => ({ ...current, progress: event.target.value }))}
                disabled={form.status === "done"}
              />
            </label>
          </div>

          <button type="submit">책 추가</button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>책 찾기</h2>
          <p>책 제목 또는 저자로 바로 검색합니다.</p>
        </div>

        <input
          className="search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="제목 또는 저자 검색"
        />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Open Library 도서검색</h2>
          <p>검색어를 입력하고 검색 버튼을 누르면 최대 10권을 불러옵니다.</p>
        </div>

        <form className="library-search" onSubmit={handleSearch}>
          <input
            className="search-input"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Open Library 검색어 입력"
          />
          <button type="submit">검색</button>
        </form>

        {searchState === "loading" ? <p className="status-message">검색 중...</p> : null}
        {searchState === "error" ? <p className="status-message error">{searchError}</p> : null}
        {searchState === "success" && searchResults.length === 0 ? (
          <p className="status-message">검색 결과가 없습니다.</p>
        ) : null}

        <div className="search-results">
          {searchResults.map((book) => (
            <article className="search-result-card" key={book.id}>
              {book.coverUrl ? (
                <img className="book-cover" src={book.coverUrl} alt={`${book.title} 표지`} />
              ) : (
                <div className="book-cover placeholder" aria-hidden="true">
                  표지 없음
                </div>
              )}

              <div className="search-result-body">
                <h3>{book.title}</h3>
                <p>저자: {book.authors}</p>
                <p>첫 출간 연도: {book.firstPublishYear}</p>
                <p>ISBN: {book.isbn}</p>
                <button type="button" onClick={() => addSearchResultToLibrary(book)}>
                  내 서재에 추가
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid">
        <article className="panel book-column">
          <div className="panel-head">
            <h2>읽는 중</h2>
            <p>{readingBooks.length}권</p>
          </div>

          <div className="book-list">
            {readingBooks.length === 0 ? (
              <p className="empty-state">조건에 맞는 읽는 중 책이 없습니다.</p>
            ) : (
              readingBooks.map((book) => (
                <article className="book-card" key={book.id}>
                  <div className="book-top">
                    <div>
                      <h3>{book.title}</h3>
                      <p>{book.author}</p>
                    </div>
                    <button className="ghost" onClick={() => removeBook(book.id)} type="button">
                      삭제
                    </button>
                  </div>

                  <div className="progress-wrap">
                    <div className="progress-meta">
                      <span>진행률</span>
                      <strong>{book.progress}%</strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={book.progress}
                      onChange={(event) => updateProgress(book.id, event.target.value)}
                    />
                  </div>

                  <div className="book-actions">
                    <button type="button" onClick={() => toggleStatus(book.id)}>
                      완독으로 이동
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="panel book-column">
          <div className="panel-head">
            <h2>완독</h2>
            <p>{doneBooks.length}권</p>
          </div>

          <div className="book-list">
            {doneBooks.length === 0 ? (
              <p className="empty-state">조건에 맞는 완독 책이 없습니다.</p>
            ) : (
              doneBooks.map((book) => (
                <article className="book-card done" key={book.id}>
                  <div className="book-top">
                    <div>
                      <h3>{book.title}</h3>
                      <p>{book.author}</p>
                    </div>
                    <button className="ghost" onClick={() => removeBook(book.id)} type="button">
                      삭제
                    </button>
                  </div>

                  <div className="progress-wrap">
                    <div className="progress-meta">
                      <span>진행률</span>
                      <strong>{book.progress}%</strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={book.progress}
                      onChange={(event) => updateProgress(book.id, event.target.value)}
                    />
                  </div>

                  <div className="book-actions">
                    <button type="button" onClick={() => toggleStatus(book.id)}>
                      읽는 중으로 이동
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </article>
      </section>
    </main>
  );
}

export default App;
