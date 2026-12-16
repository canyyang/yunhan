import axios from 'axios'

// 创建 Axios 实例，设置基础配置
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://canyyang.xyz:7001',
  timeout: 10000, // 请求超时时间
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token'); // 或从 cookies 获取
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器，统一处理响应数据
axiosInstance.interceptors.response.use(
  (response) => {
    if (response.data.code === 401) {
      window.location.href = '/login'
      console.log('response', response)
    }
    return response.data; // 返回响应数据
  },
  (error) => {
    // 统一处理错误
    console.error('请求错误：', error);
    return Promise.reject(error);
  }
);

export default axiosInstance;
