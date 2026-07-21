import { useCallback, useEffect, useRef, useState } from "react";

const noop = () => {};

const useFetch = (
	fetcher,
	{
		initialData = null,
		enabled = true,
		deps = [],
		onSuccess = noop,
		onError = noop,
	} = {},
) => {
	const [data, setData] = useState(initialData);
	const [loading, setLoading] = useState(Boolean(enabled));
	const [error, setError] = useState(null);
	const mountedRef = useRef(false);
	const successHandlerRef = useRef(onSuccess);
	const errorHandlerRef = useRef(onError);

	useEffect(() => {
		successHandlerRef.current = onSuccess;
	}, [onSuccess]);

	useEffect(() => {
		errorHandlerRef.current = onError;
	}, [onError]);

	const execute = useCallback(async () => {
		if (typeof fetcher !== "function") {
			return null;
		}

		setLoading(true);
		setError(null);

		try {
			const result = await fetcher();
			if (!mountedRef.current) {
				return result;
			}

			setData(result);
			successHandlerRef.current(result);
			return result;
		} catch (nextError) {
			if (mountedRef.current) {
				setError(nextError);
				errorHandlerRef.current(nextError);
			}
			return null;
		} finally {
			if (mountedRef.current) {
				setLoading(false);
			}
		}
	}, [fetcher]);

	useEffect(() => {
		mountedRef.current = true;

		return () => {
			mountedRef.current = false;
		};
	}, []);

	useEffect(() => {
		if (!enabled) {
			setLoading(false);
			return;
		}

		execute();
	}, [enabled, execute, ...deps]);

	return {
		data,
		setData,
		loading,
		error,
		refetch: execute,
	};
};

export { useFetch };
