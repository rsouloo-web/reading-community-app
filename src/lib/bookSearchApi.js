const OPEN_LIBRARY_SEARCH_URL = "https://openlibrary.org/search.json";

function normalizeAuthorNames(authors) {
  if (!Array.isArray(authors) || authors.length === 0) {
    return "저자 정보 없음";
  }

  return authors.join(", ");
}

function normalizeIsbn(isbnList) {
  if (!Array.isArray(isbnList) || isbnList.length === 0) {
    return "ISBN 없음";
  }

  return isbnList[0];
}

export async function searchOpenLibraryBooks(query) {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) {
    return [];
  }

  const url = new URL(OPEN_LIBRARY_SEARCH_URL);
  url.searchParams.set("q", trimmedQuery);
  url.searchParams.set("limit", "10");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Open Library 검색에 실패했습니다.");
  }

  const data = await response.json();
  const docs = Array.isArray(data?.docs) ? data.docs : [];

  return docs.map((doc, index) => {
    const coverId = typeof doc.cover_i === "number" ? doc.cover_i : null;

    return {
      id: `${doc.key || trimmedQuery}-${index}`,
      title: doc.title || "제목 없음",
      authors: normalizeAuthorNames(doc.author_name),
      firstPublishYear: doc.first_publish_year || "연도 정보 없음",
      isbn: normalizeIsbn(doc.isbn),
      coverId,
      coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null,
    };
  });
}
