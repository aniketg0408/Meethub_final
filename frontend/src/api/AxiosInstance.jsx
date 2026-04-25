import axios from "axios";

const API = axios.create({
baseURL: "https://license-system-v6ht.onrender.com",
// baseURL: "https://sj7sxs2n-4000.inc1.devtunnels.ms",

headers: {
    "Content-Type": "application/json",
},
});

API.interceptors.request.use((config) => {
const token = localStorage.getItem("token");
if (token) {
    config.headers.Authorization = `Bearer ${token}`;
}
return config;
});

export default API;