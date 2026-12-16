import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { chatApi, authApi } from "@/api";
import {
    MessageSquare,
    Sun,
    Moon,
    ShieldCheck,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

export function Nav() {
    const { user, theme } = useAppStore();
    const [unreadCount, setUnreadCount] = useState(0);
    const isAnimatingRef = useRef(false);
    const [hidden, setHidden] = useState(false);
    const [profile, setProfile] = useState<any>(null);
    const lastY = useRef(0);
    const location = useLocation();

    /* Хедер: прячется при скролле вниз, выезжает при скролле вверх */
    useEffect(() => {
        const onScroll = () => {
            const y = window.scrollY;
            if (y > 260 && y > lastY.current + 6) setHidden(true);
            else if (y < lastY.current - 6 || y <= 140) setHidden(false);
            lastY.current = y;
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    /* В zustand после логина лежит урезанный user (без avatar_url) —
       догружаем полный профиль из /api/auth/me и слушаем его обновления */
    useEffect(() => {
        if (!user) {
            setProfile(null);
            return;
        }
        let alive = true;
        const load = () => {
            const api = authApi as any;
            const fn = api.getMe || api.me || api.getProfile || api.profile;
            if (typeof fn !== "function") return;
            fn.call(api)
                .then((res: any) => {
                    const data = res?.data?.user ?? res?.data ?? res;
                    if (alive && data) setProfile(data);
                })
                .catch(() => {});
        };
        load();
        const onUpdate = () => load();
        window.addEventListener("verum-profile-updated", onUpdate);
        return () => {
            alive = false;
            window.removeEventListener("verum-profile-updated", onUpdate);
        };
    }, [user]);

    useEffect(() => {
        if (!user) {
            setUnreadCount(0);
            return;
        }
        const fetchUnread = async () => {
            if (document.visibilityState !== "visible") return;
            try {
                const res = await chatApi.getConversations();
                const total = res.data.reduce(
                    (sum: number, c: any) => sum + (c.unread || 0),
                    0,
                );
                setUnreadCount(total);
            } catch (e) {}
        };
        fetchUnread();
        const interval = setInterval(fetchUnread, 15000);
        const onVis = () => {
            if (document.visibilityState === "visible") fetchUnread();
        };
        document.addEventListener("visibilitychange", onVis);
        return () => {
            clearInterval(interval);
            document.removeEventListener("visibilitychange", onVis);
        };
    }, [user]);

    const toggleTheme = (e?: React.MouseEvent) => {
        if (isAnimatingRef.current) return;
        isAnimatingRef.current = true;
        const newTheme = theme === "dark" ? "light" : "dark";
        const applyTheme = () => {
            document.documentElement.setAttribute("data-theme", newTheme);
            localStorage.setItem("theme", newTheme);
            const setTheme = useAppStore.getState().setTheme;
            if (setTheme) setTheme(newTheme);
        };
        const isViewTransitionSupported =
            typeof document.startViewTransition === "function" &&
            CSS.supports("selector(::view-transition-new(root))");
        if (!isViewTransitionSupported || !e) {
            applyTheme();
            isAnimatingRef.current = false;
            return;
        }
        const x =
            e.clientX ||
            (e as any).touches?.[0]?.clientX ||
            window.innerWidth / 2;
        const y =
            e.clientY ||
            (e as any).touches?.[0]?.clientY ||
            window.innerHeight / 2;
        const endRadius =
            Math.hypot(
                Math.max(x, window.innerWidth - x),
                Math.max(y, window.innerHeight - y),
            ) * 1.05;
        try {
            document.documentElement.classList.add("theme-transitioning");
            const transition = document.startViewTransition(() => {
                applyTheme();
            });
            transition.ready
                .then(() => {
                    const clipPath = [
                        `circle(0px at ${x}px ${y}px)`,
                        `circle(${endRadius}px at ${x}px ${y}px)`,
                    ];
                    const animation = document.documentElement.animate(
                        { clipPath },
                        {
                            duration: 600,
                            easing: "ease-in-out",
                            pseudoElement: "::view-transition-new(root)",
                        },
                    );
                    animation.onfinish = () => {
                        isAnimatingRef.current = false;
                    };
                })
                .catch(() => {
                    isAnimatingRef.current = false;
                });
            transition.finished.finally(() => {
                document.documentElement.classList.remove("theme-transitioning");
                isAnimatingRef.current = false;
            });
        } catch {
            applyTheme();
            isAnimatingRef.current = false;
        }
    };

    const avatarUrl = profile?.avatar_url || (user as any)?.avatar_url || "";
    const initials = String(
        profile?.full_name ||
            (user as any)?.full_name ||
            (user as any)?.email ||
            "??",
    )
        .substring(0, 2)
        .toUpperCase();

    return (
        <>
            <header
                className={`fixed top-0 left-0 right-0 z-40 border-b border-line bg-bg shadow-sm rounded-b-[14px] transition-transform duration-300 will-change-transform ${
                    hidden ? "-translate-y-full" : "translate-y-0"
                }`}
            >
                <div className="w-full px-2 sm:px-4 md:px-8 h-14 md:h-16 flex items-center gap-2 justify-between gap-2">
                    {/* ЛЕВАЯ СТОРОНА: Бургер и Лого */}
                    <div className="flex items-center gap-4">
                        <Link
                         to="/"
                         title="Верум — на главную"
                         className="flex items-center gap-2 font-heading font-bold text-[21px] md:text-[23px] tracking-tight flex items-center group hover:opacity-90 transition-opacity"
                     >
                         <img src="/favicon-192x192.png" alt="" className="w-7 h-7 md:w-8 md:h-8 object-contain drop-shadow" />Верум<span className="text-accent transition-transform duration-200 group-hover:translate-x-0.5">.</span>
                     </Link>
                    </div>
                    {/* ПРАВАЯ СТОРОНА */}
                    <div className="flex items-center gap-2 sm:gap-4 md:gap-5">
                        <button
                            onClick={toggleTheme}
                            className="hidden sm:inline-flex relative h-7 w-12 items-center rounded-full transition-colors duration-300 focus:outline-none border border-line-2 bg-surface-2"
                            title="Переключить тему"
                        >
                            <span className="sr-only">Переключить тему</span>
                            <span
                                className={`absolute left-1.5 transition-opacity duration-300 ${theme === "dark" ? "opacity-100" : "opacity-0"}`}
                            >
                                <Moon size={12} className="text-ink-4" />
                            </span>
                            <span
                                className={`absolute right-1.5 transition-opacity duration-300 ${theme === "dark" ? "opacity-0" : "opacity-100"}`}
                            >
                                <Sun size={12} className="text-ink-4" />
                            </span>
                            <span
                                className={`inline-block h-5 w-5 transform rounded-full shadow-sm ring-0 transition-transform duration-300 ease-in-out ${
                                    theme === "dark"
                                        ? "translate-x-6 bg-accent"
                                        : "translate-x-1 bg-white"
                                }`}
                            />
                        </button>
                        <button
                            onClick={toggleTheme}
                            className="sm:hidden p-2 text-ink-2 hover:text-accent transition-colors flex items-center justify-center"
                            title="Переключить тему"
                        >
                            {theme === "dark" ? <Moon size={20} /> : <Sun size={20} />}
                        </button>
                        <div className="w-px h-6 bg-line hidden sm:block"></div>
                        {user ? (
                            <div className="flex items-center gap-2">
                                {user?.role === "admin" && (
                                    <Link
                                        to="/admin"
                                        className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20 text-sm font-semibold hover:bg-red-500/20 transition-colors"
                                        title="Панель модератора"
                                    >
                                        <ShieldCheck size={18} />
                                        <span className="hidden md:inline">
                                            Модерация
                                        </span>
                                    </Link>
                                )}
                                <Link
                                    to="/messages"
                                    className="relative flex items-center justify-center gap-1.5 p-2 md:px-3 md:py-2 rounded-lg text-sm font-medium text-ink-2 hover:text-accent hover:bg-surface-2 transition-colors"
                                    title="Сообщения"
                                >
                                    <MessageSquare
                                        size={20}
                                        className="md:w-[18px] md:h-[18px]"
                                    />
                                    {unreadCount > 0 && (
                                        <span className="absolute top-1.5 right-1.5 md:top-2 md:right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-surface"></span>
                                    )}
                                    <span className="hidden lg:inline">
                                        Сообщения
                                    </span>
                                </Link>
                                {/* Аватарка → личный кабинет */}
                                <Link
                                    to="/dashboard"
                                    title="Личный кабинет"
                                    className="flex items-center justify-center w-9 h-9 shrink-0 rounded-full overflow-hidden border border-line bg-accent hover:border-accent/60 transition-colors shadow-sm"
                                >
                                    {avatarUrl ? (
                                        <img
                                            src={avatarUrl}
                                            alt=""
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <span className="text-[12px] font-bold text-white">
                                            {initials}
                                        </span>
                                    )}
                                </Link>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link
                                    to="/login"
                                    className="px-2 md:px-4 py-2 text-sm font-medium hover:text-accent transition-colors text-center"
                                >
                                    Войти
                                </Link>
                                <Link
                                    to="/register"
                                    className="px-3 py-2 md:px-4 rounded-lg bg-accent text-white text-sm font-medium hover:bg-accent-2 transition-colors shadow-sm text-center"
                                >
                                    Регистрация
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </header>
            {/* Спейсер под fixed-хедером */}
            <div className="h-14 md:h-16" aria-hidden="true" />
        </>
    );
}
