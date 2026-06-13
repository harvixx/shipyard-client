import { useState, useCallback } from "react";

export function useAsync(asyncFunction) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...params) => {
    setLoading(true);
    setError(null);
    try {
      const response = await asyncFunction(...params);
      setData(response);
      return response;
    } catch (err) {
      const message = err.response?.data?.message || err.message || "An unexpected error occurred";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [asyncFunction]);

  return { loading, data, error, execute, setData };
}
