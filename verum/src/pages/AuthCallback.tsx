import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setToken } from "@/api";

const API_URL = import.meta.env.VITE_API_URL || "https://api.verumskills.ru";

export default function AuthCallback() {
    const [params] = useSearchParams();
    const navigate = useNavigate();

    useEffect(() => {
        // OAuth-редирект приходит с одноразовым кодом (JWT больше не
        // передаётся в URL — он утекал бы в историю браузера и логи).
        const code = params.get("code");

        if (!code) {
            console.error("❌ Код авторизации не найден в URL!");
            navigate("/login", { replace: true });
            return;
        }

        (async () => {
            try {
                const res = await fetch(`${API_URL}/api/auth/exchange-code`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ code }),
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                setToken(data.access_token);
                navigate("/dashboard", { replace: true });
            } catch (e) {
                console.error("❌ Не удалось обменять код на токен:", e);
                navigate("/login", { replace: true });
            }
        })();
    }, [params, navigate]);

    return (
        <div className="min-h-screen flex items-center justify-center text-xl text-ink">
            Авторизация...
        </div>
    );
}
