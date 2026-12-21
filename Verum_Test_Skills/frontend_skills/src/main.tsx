import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

import "./lib/interviewReset";

// 1. Принимаем токен и тему из URL
const params = new URLSearchParams(window.location.search);
const tokenFromUrl = params.get("token");
const themeFromUrl = params.get("theme");
const jobIdFromUrl = params.get("job_id");

if (tokenFromUrl) {
    localStorage.setItem("verum_token", tokenFromUrl);
    // Флаг входа по ссылке с токеном сохраняем ДО очистки URL:
    // после replaceState компонент уже не отличит этот заход от обычного.
    sessionStorage.setItem("verum_test_token_seen", "1");
    params.delete("token");
}
if (themeFromUrl) {
    localStorage.setItem("theme", themeFromUrl);
    params.delete("theme");
}
if (jobIdFromUrl) {
    localStorage.setItem("verum_test_job_id", jobIdFromUrl);
    params.delete("job_id");
}
if (tokenFromUrl || themeFromUrl || jobIdFromUrl) {
    const query = params.toString();
    window.history.replaceState(
        {},
        document.title,
        window.location.pathname + (query ? `?${query}` : ""),
    );
}

// Устаревший job_id чистим здесь, пока заход ещё идентифицируем:
// job_id сохраняется в localStorage ДО replaceState, а флаг входа по ссылке
// с токеном — до очистки URL, поэтому Landing сможет отличить свежий вход
// по ссылке с ?job_id=&token= от захода без параметров.
const jobFromPath = window.location.pathname.match(/^\/v\/([^/?#]+)/);
const tokenArrival = sessionStorage.getItem("verum_test_token_seen") === "1";
if (!jobIdFromUrl && !jobFromPath && !tokenFromUrl && !tokenArrival) {
    localStorage.removeItem("verum_test_job_id");
}
// Флаг живёт только до перезагрузки страницы (sessionStorage).
sessionStorage.removeItem("verum_test_token_seen");

// 2. Подхватываем тему из localStorage (которую сохранил основной сайт)
const savedTheme = localStorage.getItem("theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
