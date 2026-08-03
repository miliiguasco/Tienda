export function parsePaginatedResponse(data, pageSize = 12) {
  if (Array.isArray(data?.results)) {
    const totalCount = data.count ?? data.results.length;
    return {
      results: data.results,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
      next: data.next,
      previous: data.previous,
    };
  }

  if (Array.isArray(data)) {
    return {
      results: data,
      totalCount: data.length,
      totalPages: 1,
      next: null,
      previous: null,
    };
  }

  return {
    results: [],
    totalCount: 0,
    totalPages: 1,
    next: null,
    previous: null,
  };
}

export async function fetchAllPaginated(fetchPage, pageSize = 100) {
  const first = await fetchPage(1);
  const parsed = parsePaginatedResponse(first, pageSize);
  if (parsed.totalPages <= 1) {
    return parsed.results;
  }

  const all = [...parsed.results];
  for (let page = 2; page <= parsed.totalPages; page += 1) {
    const data = await fetchPage(page);
    all.push(...parsePaginatedResponse(data, pageSize).results);
  }
  return all;
}
