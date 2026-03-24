export const getQueryString = (queryParamsObj: object | null) => {
  if (!queryParamsObj) return '';

  const queryParams: string[] = [];
  for (const [key, value] of Object.entries(queryParamsObj)) {
    if (value !== undefined && value !== null && String(value).length > 0) {
      queryParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  return queryParams.length > 0 ? `?${queryParams.join('&')}` : '';
};
