import axios, { AxiosError, AxiosResponse } from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: false,
  validateStatus: () => true, // Не выкидываем ошибку на статус-коде, обработаем сами
});

// Интерсептор для логирования запросов
api.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, config.data);
    return config;
  },
  (error) => {
    console.error('[API] Request Error:', error);
    return Promise.reject(error);
  }
);

// Интерсептор для логирования ответов и обработки ошибок
api.interceptors.response.use(
  (response: AxiosResponse) => {
    console.log(`[API] Response ${response.status} from ${response.config.url}`, response.data);

    // Проверяем, что ответ успешен
    if (response.status >= 200 && response.status < 300) {
      return response;
    }

    // Обработка ошибочных статус-кодов
    const errorData = response.data as any;
    const errorMessage = errorData?.message || errorData?.error || `HTTP ${response.status}`;
    const error = new Error(errorMessage);
    (error as any).status = response.status;
    (error as any).response = response;
    throw error;
  },
  (error) => {
    console.error('[API] Response Error:', error);
    const message = error.response?.data?.message || error.message || 'Network error';
    return Promise.reject(new Error(message));
  }
);

export default api;
