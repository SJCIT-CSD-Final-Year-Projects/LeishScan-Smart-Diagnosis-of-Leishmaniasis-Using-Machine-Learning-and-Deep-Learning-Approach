import { useState, useCallback } from 'react';

const API_URL = '/predict'; // Proxied through Vite to Python server on port 5000

export function usePrediction() {
  const [state, setState] = useState({
    status: 'idle', // idle | loading | success | error
    result: null,
    error: null,
  });

  const predict = useCallback(async (file, patientName, patientAge) => {
    setState({ status: 'loading', result: null, error: null });

    try {
      const formData = new FormData();
      formData.append('image', file);
      if (patientName) {
        formData.append('patient_name', patientName);
      }
      if (patientAge) {
        formData.append('patient_age', patientAge);
      }

      // If user is logged in, include their email so the prediction is saved to history
      try {
        const userData = JSON.parse(localStorage.getItem('leishscan-user') || '{}');
        if (userData.loggedIn && userData.email) {
          formData.append('user_email', userData.email);
        }
      } catch {
        // Ignore localStorage parse errors
      }

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error (${response.status})`);
      }

      const data = await response.json();

      const result = {
        prediction: data.prediction,
        confidence: data.confidence,
        timestamp: data.timestamp || new Date().toISOString(),
      };

      setState({ status: 'success', result, error: null });
      return result;
    } catch (err) {
      let errorMsg = 'Failed to connect to prediction server. ';

      if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        errorMsg += 'Make sure the Python server is running (py predict_server.py).';
      } else {
        errorMsg = err.message;
      }

      setState({ status: 'error', result: null, error: errorMsg });
      throw new Error(errorMsg);
    }
  }, []);

  const reset = useCallback(() => {
    setState({ status: 'idle', result: null, error: null });
  }, []);

  return {
    ...state,
    predict,
    reset,
    isLoading: state.status === 'loading',
    isSuccess: state.status === 'success',
    isError: state.status === 'error',
  };
}
