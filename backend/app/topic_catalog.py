"""Кластеры тем для генерации вопросов интервью.

Под каждый язык хранится список ещё не раскрытых механизмов с тегами уровней
(J/M/S) и совместимыми библиотеками. Модель выбирает ОДНУ тему из выданного
списка и пишет задание строго под неё. Дедупликация тем — серверная:
в список не попадают уже проверенные темы (covered).

Формат записи: (topic, levels, libs)
- levels: подмножество "JMS" — для каких уровней тема подходит;
- libs: совместимые библиотеки из каталога; пустой кортеж = тема универсальная
  (можно задавать без библиотеки и без требования её API в коде).
"""

from __future__ import annotations

import json
import os
import re
from difflib import SequenceMatcher

# Курируемый каталог (пишется руками). Дополнительные темы, сгенерированные
# скриптом generate_topics.py, лежат в topic_catalog_extra.json и сливаются
# при импорте — так большой сгенерированный объём не конфликтует с ручными правками.
TOPIC_CATALOG: dict[str, list[tuple[str, str, tuple[str, ...]]]] = {
    "kotlin": [
        (
            "Управление состоянием в Compose: remember и mutableStateOf",
            "JMS",
            ("compose",),
        ),
        (
            "rememberSaveable и сохранение состояния при пересоздании",
            "JM",
            ("compose",),
        ),
        ("deriveStateOf и производное состояние Compose", "MS", ("compose",)),
        ("LaunchedEffect и побочные эффекты в Compose", "JMS", ("compose",)),
        ("DisposableEffect и очистка ресурсов в Compose", "JM", ("compose",)),
        ("rememberCoroutineScope и время жизни scope в Compose", "MS", ("compose",)),
        (
            "Recomposition: триггеры, стабильность параметров и скипы",
            "MS",
            ("compose",),
        ),
        (
            "Compose: стабильность параметров и skip-оптимизация recomposition",
            "S",
            ("compose",),
        ),
        ("Modifier: цепочка вызовов и порядок исполнения", "JMS", ("compose",)),
        ("Compose Layout: custom layout и measurement policy", "MS", ("compose",)),
        ("SubcomposeLayout и отложенная подкомпозиция", "S", ("compose",)),
        (
            "LazyColumn: кэширование элементов и rememberLazyListState",
            "JM",
            ("compose",),
        ),
        ("Compose: базовые компоненты и material-дизайн", "J", ("compose",)),
        ("Compose: анимации animate*AsState", "JM", ("compose",)),
        ("Compose: AnimatedVisibility и кроссфейд-переходы", "MS", ("compose",)),
        ("Compose: Canvas и отрисовка", "JM", ("compose",)),
        ("CompositionLocal и передача зависимостей в Compose", "MS", ("compose",)),
        ("Навигация Compose: type-safe routes и аргументы", "JM", ("compose",)),
        (
            "Навигация Compose: bottom bar и восстановление состояния",
            "JM",
            ("compose",),
        ),
        ("Deep links и App Links в Android", "JM", ("compose",)),
        ("Coil: загрузка изображений и состояния AsyncImage", "JM", ("compose",)),
        ("Coil: кэширование изображений в памяти и на диске", "MS", ("compose",)),
        ("Оптимизация лент изображений в Compose", "S", ("compose",)),
        ("Корутины: Dispatchers и выбор контекста", "JMS", ("compose",)),
        ("Корутины: structured concurrency и SupervisorJob", "MS", ("compose",)),
        ("Корутины: отмена задач и cancellation", "MS", ("compose",)),
        ("Корутины: исключения и CoroutineExceptionHandler", "MS", ("compose",)),
        ("Flow: холодные потоки и операторы", "JMS", ("compose",)),
        ("StateFlow и SharedFlow: в чём разница", "JM", ("compose",)),
        ("Flow: backpressure — buffer, conflate, collectLatest", "MS", ("compose",)),
        ("Flow: flowOn и переключение потоков", "JM", ("compose",)),
        ("Room: Flow-запросы и подписки на изменения", "MS", ("compose",)),
        ("Room: транзакции и согласованность данных", "MS", ("compose",)),
        ("Paging 3: lazy-загрузка и пазлы", "MS", ("compose",)),
        ("ViewModel и StateFlow в архитектуре Compose-приложения", "JM", ("compose",)),
        ("Hilt: внедрение зависимостей в Compose", "JM", ("compose",)),
        ("Hilt: области видимости и переиспользование ViewModel", "MS", ("compose",)),
        ("Retrofit: интерсепторы и ретраи", "MS", ("compose",)),
        ("OkHttp: пул соединений и таймауты", "MS", ("compose",)),
        ("Kotlin serialization и модели сетей", "JM", ("compose",)),
        ("WorkManager: отложенные задачи и ограничения Doze", "MS", ("compose",)),
        ("Фоновые задачи и жизненный цикл процесса Android", "MS", ("compose",)),
        ("Runtime-разрешения и запросы у пользователя", "J", ("compose",)),
        (
            "Безопасность: EncryptedSharedPreferences и Keychain-аналоги",
            "MS",
            ("compose",),
        ),
        ("Android View и Compose: AndroidView interop", "MS", ("compose",)),
        ("Фрагменты и Compose: сосуществование в экране", "MS", ("compose",)),
        ("Тестирование Compose UI: testTag и правила", "MS", ("compose",)),
        ("Профилирование Compose-приложения: jank и frame timing", "S", ("compose",)),
        ("Утечки памяти в Compose: захваченные ссылки и context", "S", ("compose",)),
        ("Запуск приложения: baseline profiles и cold start", "S", ("compose",)),
        ("Multi-module структура Android-проекта", "MS", ("compose",)),
        ("Gradle: version catalogs и configuration cache", "MS", ("compose",)),
        ("Kotlin: scope-функции и построение DSL", "J", ("compose",)),
        ("Kotlin: sealed-интерфейсы и исчерпывающий when", "J", ("compose",)),
        ("Kotlin: делегирование и by-делегаты", "JM", ("compose",)),
        ("Kotlin: последовательности и ленивые коллекции", "M", ("compose",)),
        # ── расширение кластера ──
        ("Compose: SideEffect и одноразовые побочные эффекты", "M", ("compose",)),
        ("Compose: LazyVerticalGrid и сложные сетки", "M", ("compose",)),
        ("Compose: animateContentSize и анимации размеров", "M", ("compose",)),
        ("Compose: shared element transition между экранами", "S", ("compose",)),
        ("Compose: WindowSizeClass и адаптивные макеты", "M", ("compose",)),
        ("Compose: Material 3 theming и цветовые системы", "J", ("compose",)),
        ("Compose: Semantics и доступность (TalkBack)", "M", ("compose",)),
        ("Compose: фокус и ввод с аппаратной клавиатуры", "M", ("compose",)),
        ("Compose: TextField и управление вводом", "J", ("compose",)),
        ("Compose: state hoisting и однонаправленный поток данных", "M", ("compose",)),
        ("Android: ViewModel и savedStateHandle", "M", ("compose",)),
        (
            "Android: восстановление состояния после убийства процесса",
            "S",
            ("compose",),
        ),
        ("Android: складные экраны (фолды) и многооконный режим", "M", ("compose",)),
        ("Android: foreground-сервисы и уведомления", "M", ("compose",)),
        ("Android: App Widgets и Glance", "M", ("compose",)),
        ("WorkManager: цепочки задач и ограничения", "M", ("compose",)),
        ("Room: индексы и оптимизация запросов", "M", ("compose",)),
        ("Room: миграции и версионирование схемы", "M", ("compose",)),
        ("Kotlin: Channel и событийные корутины", "M", ("compose",)),
        ("Kotlin: операторы Flow combine и zip", "M", ("compose",)),
        ("Kotlin: стратегии обработки исключений в корутинах", "M", ("compose",)),
        ("Kotlin: inline-функции и reified-параметры типа", "M", ("compose",)),
        ("Kotlin: value-классы и типобезопасность", "J", ("compose",)),
        ("Kotlin: context receivers", "S", ("compose",)),
        ("Kotlin Multiplatform: commonMain и expect/actual", "S", ("compose",)),
        ("Retrofit: suspend-функции и корутины", "J", ("compose",)),
        ("Coil: трансформации изображений и разрешение размеров", "M", ("compose",)),
        ("Media3/ExoPlayer: управление воспроизведением", "M", ("compose",)),
        ("CameraX: обработка потока камеры", "M", ("compose",)),
        ("Google Play Billing: внутриприложенческие покупки", "M", ("compose",)),
        ("Firebase Crashlytics: отслеживание ошибок", "J", ("compose",)),
        ("Firebase Remote Config: флаги функций", "M", ("compose",)),
        ("Turbine: тестирование Flow и корутин", "M", ("compose",)),
        ("AGP: build variants и product flavors", "M", ("compose",)),
        ("R8/ProGuard: минификация и обфускация", "M", ("compose",)),
        ("KSP: аннотационная обработка вместо KAPT", "M", ("compose",)),
        ("Android: Network Security Config", "M", ("compose",)),
        ("Certificate pinning и защита сетевых запросов", "S", ("compose",)),
        ("Профилирование памяти: heap dump и утечки", "S", ("compose",)),
        # ── инциденты для stage 2 (стресс-тест) ──
        (
            "Инцидент: утечка корутин после ухода с экрана Compose",
            "S",
            ("compose",),
            "2",
        ),
        (
            "Инцидент: главный поток заблокирован дисковым IO в Android",
            "S",
            ("compose",),
            "2",
        ),
        (
            "Инцидент: OOM из-за неограниченного кэша изображений Coil",
            "S",
            ("compose",),
            "2",
        ),
        (
            "Инцидент: дедлок транзакций Room при конкурентной записи",
            "S",
            ("compose",),
            "2",
        ),
        (
            "Инцидент: StateFlow рассылает состояния уничтоженному экрану",
            "M",
            ("compose",),
            "2",
        ),
        ("Инцидент: каскадные ретраи Retrofit поклали бэкенд", "S", ("compose",), "2"),
        (
            "Инцидент: ANR из-за блокировки main thread в Compose",
            "M",
            ("compose",),
            "2",
        ),
        (
            "Инцидент: утечка памяти из-за захваченного Context в Compose",
            "S",
            ("compose",),
            "2",
        ),
        # ── Актуальное (2025–2026) ──
        ("Компилятор K2: вывод типов и smart casts", "M", ("compose",)),
        ("Compose Multiplatform: общие экраны Android и iOS", "S", ("compose",)),
        ("Edge-to-edge и WindowInsets в Compose", "M", ("compose",)),
        ("Predictive back и OnBackPressedCallback в Compose", "M", ("compose",)),
        ("Compose Material 3 Adaptive и складные экраны", "M", ("compose",)),
        ("Strong skipping mode в Compose compiler", "S", ("compose",)),
        ("Coil 3: новый API загрузки изображений", "M", ("compose",)),
        ("Room 2.7: верификация запросов на этапе компиляции", "M", ("compose",)),
        ("Navigation 3: типизированные маршруты Compose", "M", ("compose",)),
        ("Android 15/16: поддержка страниц 16 КБ", "S", ("compose",)),
        ("R8 full mode и полная минификация", "M", ("compose",)),
        ("Kotlin 2.x: compiler plugins и KSP2", "M", ("compose",)),
    ],
    "swift": [
        ("SwiftUI: @State и @Binding", "J", ("swiftui",)),
        ("SwiftUI: @StateObject и @ObservedObject", "JM", ("swiftui",)),
        ("SwiftUI: @EnvironmentObject и передача зависимостей", "MS", ("swiftui",)),
        ("SwiftUI: тело view и инвалидация", "JM", ("swiftui",)),
        ("SwiftUI: List и LazyVStack — производительность", "MS", ("swiftui",)),
        ("SwiftUI: NavigationStack и маршрутизация", "JM", ("swiftui",)),
        ("SwiftUI: анимации и withAnimation", "JM", ("swiftui",)),
        ("SwiftUI: кастомные модификаторы", "J", ("swiftui",)),
        ("SwiftUI: PreferenceKey и геометрия", "MS", ("swiftui",)),
        ("SwiftUI: TabView и состояние вкладок", "JM", ("swiftui",)),
        ("UIKit: жизненный цикл контроллеров", "J", ("uikit",)),
        ("UIKit: Auto Layout и ограничения", "J", ("uikit",)),
        ("UIKit: UITableView и diffing данных", "MS", ("uikit",)),
        ("UIKit: UIScrollView и прокрутка", "JM", ("uikit",)),
        ("Combine: Publisher и подписки", "JM", ()),
        ("Combine: AnyCancellable и утечки памяти", "MS", ()),
        ("Swift Concurrency: async/await и задачи", "JM", ()),
        ("Swift Concurrency: акторы и data race", "MS", ()),
        ("Swift Concurrency: MainActor и работа с UI", "MS", ()),
        ("Swift Concurrency: structured concurrency и task groups", "MS", ()),
        ("Swift Concurrency: Sendable и проверка потокобезопасности", "S", ()),
        ("URLSession: кэширование и повтор запросов", "JM", ()),
        ("Core Data: контексты и потоки", "MS", ()),
        ("Swift: семантика значений и COW", "JM", ()),
        ("Swift: optional и обработка ошибок", "J", ()),
        ("Swift: протоколы и расширения", "J", ()),
        ("GCD: очереди и синхронизация", "MS", ()),
        ("ARC: слабые ссылки и циклы удержания", "MS", ()),
        ("Instruments: поиск утечек и профилирование времени", "S", ()),
        ("Жизненный цикл приложения и фоновые задачи", "MS", ()),
        ("Push-уведомления и UNUserNotificationCenter", "JM", ()),
        ("Keychain и безопасное хранение", "MS", ()),
        # ── расширение кластера ──
        ("SwiftUI: ScrollView и позиция прокрутки", "J", ("swiftui",)),
        ("SwiftUI: TextField и фокус ввода", "J", ("swiftui",)),
        ("SwiftUI: sheets и представления поверх экрана", "J", ("swiftui",)),
        ("SwiftUI: TimelineView и обновления по таймеру", "M", ("swiftui",)),
        ("SwiftUI: Canvas и отрисовка", "M", ("swiftui",)),
        ("Swift: property wrappers", "M", ()),
        ("Swift: result builders", "S", ()),
        ("Swift: макросы", "M", ()),
        ("Swift: дженерики и associated types", "M", ()),
        ("Swift: async-последовательности и AsyncStream", "M", ()),
        ("UIKit: collectionView и diffable data source", "M", ("uikit",)),
        ("URLSession: фоновые сессии и загрузки", "M", ()),
        ("Core Data: миграции и lightweight-миграция", "S", ()),
        ("WidgetKit: виджеты и timelines", "M", ()),
        ("App Intents и Siri Shortcuts", "M", ()),
        ("Data race и потокобезопасность в Swift 6", "S", ()),
        # ── инциденты для stage 2 (стресс-тест) ──
        ("Инцидент: retain cycle в подписках Combine", "S", (), "2"),
        ("Инцидент: главный поток подвисает на синхронной сети", "M", (), "2"),
        ("Инцидент: рост памяти из-за декодирования изображений", "M", (), "2"),
        (
            "Инцидент: конкуренция контекстов Core Data и потерянные записи",
            "S",
            (),
            "2",
        ),
        ("Инцидент: блокировка актора и зависание UI", "S", (), "2"),
        ("Инцидент: система убивает приложение из-за memory pressure", "M", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("Swift 6: language mode и строгая конкурентность", "S", ()),
        ("Observation framework и @Observable в SwiftUI", "M", ("swiftui",)),
        ("SwiftUI: ScrollPosition и программная прокрутка", "M", ("swiftui",)),
        ("Swift Testing: новый фреймворк тестирования", "M", ()),
        ("Swift: typed throws и обработка ошибок", "M", ()),
        ("Foundation Models: on-device AI в iOS", "S", ()),
        ("StoreKit 2 и подписки в приложении", "M", ()),
        ("iOS 18: интерактивные виджеты WidgetKit", "M", ()),
        ("SwiftUI: MeshGradient и новые визуальные эффекты", "M", ("swiftui",)),
        ("visionOS: пространственный интерфейс SwiftUI", "S", ("swiftui",)),
        ("Xcode Cloud: CI и автоматизация сборок iOS", "M", ()),
        ("iOS: App Attest и DeviceCheck", "S", ()),
    ],
    "js": [
        ("React: useState и неизменяемость состояния", "J", ("react", "rn")),
        ("React: useEffect и массив зависимостей", "J", ("react", "rn")),
        ("React: cleanup в useEffect и утечки подписок", "M", ("react", "rn")),
        ("React: useMemo и useCallback", "M", ("react",)),
        ("React: ref и доступ к DOM", "J", ("react",)),
        ("React: context и его потребители", "M", ("react",)),
        ("React: useReducer и сложный state", "M", ("react",)),
        ("React: ключи в списках и reconciliation", "M", ("react", "rn")),
        ("React: portal и оверлеи", "M", ("react",)),
        ("React: error boundaries", "M", ("react",)),
        ("React: Suspense и ленивая загрузка", "M", ("react",)),
        ("React: controlled и uncontrolled формы", "J", ("react",)),
        ("React: кастомные хуки", "M", ("react",)),
        ("React: конкурентные возможности React 18", "S", ("react",)),
        ("React: утечки памяти в подписках и таймерах", "S", ("react",)),
        ("TypeScript: дженерики и ограничения", "M", ("react", "next")),
        ("TypeScript: утилитарные типы", "M", ()),
        ("TypeScript: сужение типов и type guards", "J", ()),
        ("TypeScript: декларации и модули", "M", ()),
        ("Next.js: SSR и гидратация", "M", ("next",)),
        ("Next.js: маршрутизация и layouts", "M", ("next",)),
        ("Next.js: server components и кэширование", "S", ("next",)),
        ("Next.js: API routes и middleware", "M", ("next",)),
        ("Vue: реактивность ref и reactive", "J", ("vue",)),
        ("Vue: composables и переиспользование логики", "M", ("vue",)),
        ("Vue: виртуальный DOM и обновления", "M", ("vue",)),
        ("Angular: dependency injection и инъекторы", "M", ("angular",)),
        ("Angular: signals", "M", ("angular",)),
        ("JavaScript: замыкания и область видимости", "J", ()),
        ("JavaScript: event loop и микротаски", "M", ()),
        ("JavaScript: промисы и async/await", "J", ()),
        ("JavaScript: обработка ошибок в асинхронном коде", "M", ()),
        ("JavaScript: деструктуризация и spread-операторы", "J", ()),
        ("React Native: FlatList и производительность списков", "M", ("rn",)),
        ("React Native: навигация и стек экранов", "M", ("rn",)),
        ("React Native: нативные модули и мост", "S", ("rn",)),
        ("React Native: анимации и Reanimated", "M", ("rn",)),
        # ── расширение кластера ──
        ("React: виртуальный DOM и reconciliation", "M", ("react",)),
        ("React: профилирование через DevTools", "M", ("react",)),
        ("React: memo и оптимизация рендера компонентов", "M", ("react",)),
        ("TypeScript: условные типы и infer", "S", ()),
        ("TypeScript: mapped types", "M", ()),
        ("TypeScript: augmentation модулей", "M", ()),
        ("JavaScript: Web Workers и вынос расчётов", "M", ()),
        ("JavaScript: сборка мусора и управление памятью", "S", ()),
        ("JavaScript: Fetch API и AbortController", "J", ()),
        ("Next.js: оптимизация изображений", "J", ("next",)),
        ("Next.js: стриминг и Suspense", "S", ("next",)),
        ("Vue: Pinia и управление состоянием", "M", ("vue",)),
        ("Angular: стратегии change detection", "S", ("angular",)),
        ("React Native: Hermes и оптимизация запуска", "M", ("rn",)),
        # ── инциденты для stage 2 (стресс-тест) ──
        (
            "Инцидент: утечка памяти из-за неочищенных подписок в React",
            "S",
            ("react",),
            "2",
        ),
        ("Инцидент: event loop блокируется синхронным расчётом", "M", (), "2"),
        (
            "Инцидент: шторм ре-рендеров роняет производительность списка",
            "M",
            ("react",),
            "2",
        ),
        ("Инцидент: гидратация Next.js падает на клиенте", "M", ("next",), "2"),
        ("Инцидент: бесконечный цикл в useEffect съедает память", "M", ("react",), "2"),
        ("Инцидент: раздутый бандл и медленный первый рендер", "M", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("React 19: actions и useActionState", "M", ("react",)),
        ("React 19: useOptimistic и transitions", "M", ("react",)),
        ("React Compiler: автоматическая мемоизация", "S", ("react",)),
        ("Next.js 15: Turbopack и новое кэширование", "M", ("next",)),
        ("TypeScript 5.x: const type parameters", "M", ()),
        ("TypeScript: оператор satisfies", "M", ()),
        ("Vite: конфигурация сборки и оптимизация", "M", ()),
        ("Tailwind CSS 4: новая конфигурация", "J", ()),
        ("ECMAScript: декораторы и новые предложения", "M", ()),
        ("Vue 3.5: реактивность и новые API", "M", ("vue",)),
        ("Angular 18+: standalone-компоненты и новый CLI", "M", ("angular",)),
        ("React Native: New Architecture и Fabric", "S", ("rn",)),
        ("JavaScript: Temporal API и работа с датами", "M", ()),
        ("Web: View Transitions API", "M", ()),
    ],
    "node": [
        ("Node.js: event loop и его фазы", "M", ("express", "nestjs")),
        ("Node.js: streams и backpressure", "S", ("express", "nestjs")),
        ("Node.js: buffers и кодировки", "M", ("express", "nestjs")),
        ("Node.js: cluster и worker_threads", "S", ("express", "nestjs")),
        ("Node.js: утечки памяти и профилирование", "S", ("express", "nestjs")),
        ("Node.js: child processes и IPC", "M", ("express", "nestjs")),
        ("Node.js: таймеры и их утечки", "M", ("express", "nestjs")),
        ("Express: middleware и порядок регистрации", "J", ("express",)),
        ("Express: обработка ошибок в middleware", "M", ("express",)),
        ("Express: роутеры и масштабирование приложения", "M", ("express",)),
        ("Express: сессии и cookie", "M", ("express",)),
        ("NestJS: DI и модули", "M", ("nestjs",)),
        ("NestJS: интерсепторы и пайпы", "M", ("nestjs",)),
        ("NestJS: guards и аутентификация", "M", ("nestjs",)),
        ("NestJS: микросервисы и транспорт", "S", ("nestjs",)),
        # ── Актуальное (2025–2026) ──
        ("Node.js 22+: встроенный test runner", "M", ("express", "nestjs")),
        ("Node.js: native fetch и HTTP-клиенты", "M", ("express", "nestjs")),
        ("Node.js: флаги разрешений и безопасность", "M", ()),
        ("Node.js: ESM и современная модульная система", "M", ("express", "nestjs")),
    ],
    "python": [
        (
            "Python: GIL и многопоточность",
            "M",
            ("fastapi", "django", "flask", "pandas"),
        ),
        ("Python: asyncio и event loop", "M", ("fastapi", "django")),
        ("Python: контекстные менеджеры", "J", ()),
        ("Python: генераторы и ленивые вычисления", "M", ()),
        ("Python: декораторы", "J", ("fastapi", "django")),
        ("Python: dataclasses и Pydantic v2", "J", ("fastapi",)),
        ("Python: type hints и статическая типизация", "M", ()),
        ("Python: multiprocessing и пулы процессов", "S", ("pandas",)),
        ("FastAPI: зависимости и DI", "M", ("fastapi",)),
        ("FastAPI: background tasks и фоновая работа", "M", ("fastapi",)),
        ("FastAPI: middleware и порядок обработки", "M", ("fastapi",)),
        ("FastAPI: async-эндпоинты и блокирующий код", "S", ("fastapi",)),
        ("Django: ORM и проблема N+1", "M", ("django",)),
        ("Django: транзакции и select_for_update", "S", ("django",)),
        ("Django: middleware и сигналы", "M", ("django",)),
        ("Django: миграции и работа с данными", "M", ("django",)),
        ("Flask: app context и многопоточность", "M", ("flask",)),
        ("Pandas: векторизация против apply", "M", ("pandas",)),
        ("Pandas: merge, дубликаты и ключи соединения", "M", ("pandas",)),
        ("Pandas: groupby и агрегации", "M", ("pandas",)),
        ("Pandas: память и dtype-оптимизация", "S", ("pandas",)),
        ("PyTorch: autograd и вычисление градиентов", "M", ("pytorch",)),
        ("PyTorch: DataLoader и воркеры", "M", ("pytorch",)),
        ("TensorFlow/Keras: цикл обучения и callbacks", "M", ("tensorflow",)),
        ("Python: упаковка, venv и зависимости", "J", ()),
        # ── расширение кластера ──
        ("Python: дескрипторы и атрибуты", "S", ()),
        ("Python: метаклассы", "S", ()),
        ("Python: contextlib и переиспользуемые менеджеры", "M", ()),
        ("Python: functools и кэширование lru_cache", "M", ()),
        ("Python: itertools и ленивые конвейеры", "M", ()),
        ("Python: профилирование cProfile", "M", ()),
        ("FastAPI: валидация и Pydantic-модели", "J", ("fastapi",)),
        ("FastAPI: WebSocket-соединения", "M", ("fastapi",)),
        ("FastAPI: тестирование TestClient", "M", ("fastapi",)),
        ("Django: select_related и оптимизация запросов", "M", ("django",)),
        ("Django: кэширование и cache framework", "M", ("django",)),
        ("Pandas: оконные функции и rolling", "M", ("pandas",)),
        ("PyTorch: распределённое обучение", "S", ("pytorch",)),
        # ── инциденты для stage 2 (стресс-тест) ──
        ("Инцидент: async-эндпоинт блокирует event loop", "S", ("fastapi",), "2"),
        ("Инцидент: пул соединений SQLAlchemy исчерпан", "S", (), "2"),
        ("Инцидент: pandas съедает всю память на большом merge", "M", ("pandas",), "2"),
        ("Инцидент: дедлок транзакций в Django под нагрузкой", "S", ("django",), "2"),
        ("Инцидент: GIL-конкуренция тормозит многопоточный сервис", "S", (), "2"),
        ("Инцидент: каскад ретраев роняет upstream-сервис", "S", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("Python 3.12: новые f-strings и синтаксис", "M", ()),
        ("Python 3.13: free-threaded режим без GIL", "S", ()),
        ("Python 3.12: параметрические типы PEP 695", "M", ()),
        ("uv: современное управление зависимостями", "M", ()),
        ("Pydantic v2: новый API валидации", "M", ("fastapi",)),
        ("SQLAlchemy 2.x: новый стиль и async", "M", ()),
        ("asyncio: task groups и структурированная конкурентность", "S", ("fastapi",)),
        ("Django 5.x: новые возможности ORM", "M", ("django",)),
        ("PyTorch 2.x: torch.compile и компиляция графов", "M", ("pytorch",)),
        ("Python: memray и профилирование памяти", "M", ()),
        ("FastAPI: lifespan и события приложения", "M", ("fastapi",)),
    ],
    "go": [
        ("Go: горутины и планировщик", "M", ("gin", "fiber")),
        ("Go: каналы и select", "M", ("gin", "fiber")),
        ("Go: sync и мьютексы", "M", ("gin", "fiber")),
        ("Go: context и отмена операций", "M", ("gin", "fiber")),
        ("Go: ошибки и обёртки errors", "J", ("gin", "fiber")),
        ("Go: интерфейсы и неявная реализация", "J", ("gin", "fiber")),
        ("Go: срезы, ёмкость и аллокации", "M", ("gin", "fiber")),
        ("Go: map и конкурентный доступ", "M", ("gin", "fiber")),
        ("Go: обобщения (generics)", "M", ("gin", "fiber")),
        ("Gin: middleware и порядок", "J", ("gin",)),
        ("Gin: binding и валидация запросов", "M", ("gin",)),
        ("Gin: группы маршрутов и масштабирование", "J", ("gin",)),
        ("Fiber: fasthttp и особенности движка", "S", ("fiber",)),
        ("Go: GC и профилирование", "S", ("gin", "fiber")),
        ("Go: тестирование и бенчмарки", "M", ("gin", "fiber")),
        # ── инциденты для stage 2 (стресс-тест) ──
        ("Инцидент: утечка горутин в HTTP-сервере", "S", ("gin",), "2"),
        ("Инцидент: дедлок каналов при отмене контекста", "S", ("gin",), "2"),
        ("Инцидент: конкурентная запись в map роняет процесс", "M", ("gin",), "2"),
        ("Инцидент: GC-давление из-за аллокаций в горячем пути", "S", ("gin",), "2"),
        (
            "Инцидент: пул соединений БД исчерпан под пиковой нагрузкой",
            "M",
            ("gin",),
            "2",
        ),
        # ── Актуальное (2025–2026) ──
        ("Go 1.22+: шаблоны маршрутов net/http", "M", ("gin",)),
        ("Go 1.23: итераторы и range over func", "M", ("gin",)),
        ("Go: slog и структурированное логирование", "M", ("gin",)),
        ("Go: pprof и профилирование CPU", "M", ("gin",)),
        ("Go modules: workspaces и версионирование", "M", ("gin",)),
        ("Go 1.24+: testing/synctest и тесты конкурентности", "S", ("gin",)),
        ("Go: generics в API стандартной библиотеки", "M", ("gin",)),
        ("Go: fuzz-тестирование и benchmarks", "M", ("gin",)),
    ],
    "java": [
        ("JVM: модель памяти и куча", "S", ("spring",)),
        ("JVM: сборщик мусора и паузы GC", "S", ("spring",)),
        ("Java: stream API и коллекторы", "M", ("spring",)),
        ("Java: Optional и работа с null", "J", ("spring",)),
        ("Java: коллекции и fail-fast итераторы", "M", ("spring",)),
        ("Java: конкурентность — synchronized и locks", "S", ("spring",)),
        ("Java: CompletableFuture и асинхронные цепочки", "M", ("spring",)),
        ("Spring: dependency injection и scopes", "M", ("spring",)),
        ("Spring: транзакции и propagation", "S", ("spring",)),
        ("Spring: AOP и прокси", "S", ("spring",)),
        ("Spring: MVC и контроллеры", "J", ("spring",)),
        ("Spring Boot: автоконфигурация", "M", ("spring",)),
        ("Spring Data JPA: N+1 и fetch-стратегии", "M", ("spring",)),
        ("Spring Security: filter chain", "S", ("spring",)),
        ("Java: records и sealed-классы", "J", ("spring",)),
        # ── инциденты для stage 2 (стресс-тест) ──
        ("Инцидент: starvation пула потоков в Spring", "S", ("spring",), "2"),
        ("Инцидент: длинные GC-паузы и деградация latency", "S", ("spring",), "2"),
        (
            "Инцидент: дедлок транзакций JPA при конкурентной записи",
            "S",
            ("spring",),
            "2",
        ),
        (
            "Инцидент: утечка соединений к БД из-за незакрытых ресурсов",
            "M",
            ("spring",),
            "2",
        ),
        (
            "Инцидент: каскадный отказ из-за таймаутов без circuit breaker",
            "S",
            ("spring",),
            "2",
        ),
        # ── Актуальное (2025–2026) ──
        ("Java 21: виртуальные потоки Project Loom", "S", ("spring",)),
        ("Java 21: pattern matching и record patterns", "M", ("spring",)),
        ("Java 22-24: новые возможности после LTS", "M", ("spring",)),
        ("Spring Boot 3.x: GraalVM native image", "S", ("spring",)),
        ("Spring Boot 3.x: observation и новые метрики", "M", ("spring",)),
        ("Java Flight Recorder и profiling с малыми издержками", "S", ("spring",)),
        ("Gradle 8.x: кэш конфигурации и современная сборка", "M", ("spring",)),
        ("JUnit 5: современное тестирование на Java", "M", ("spring",)),
    ],
    "csharp": [
        ("C#: сборщик мусора и поколения", "S", ("aspnet", "unity")),
        ("C#: async/await и машина состояний", "M", ("aspnet", "unity")),
        ("C#: значимые и ссылочные типы", "J", ("aspnet", "unity")),
        ("C#: LINQ и отложенное выполнение", "M", ("aspnet",)),
        ("C#: records и иммутабельность", "J", ("aspnet",)),
        ("ASP.NET Core: DI и времени жизни сервисов", "M", ("aspnet",)),
        ("ASP.NET Core: конвейер middleware", "M", ("aspnet",)),
        ("ASP.NET Core: minimal API", "J", ("aspnet",)),
        ("ASP.NET Core: filters и порядок middleware", "M", ("aspnet",)),
        ("EF Core: tracking и AsNoTracking", "M", ("aspnet",)),
        ("EF Core: миграции и конкурентный доступ", "S", ("aspnet",)),
        ("EF Core: N+1 и Include-загрузки", "M", ("aspnet",)),
        ("C#: потоки и блокировки", "S", ("aspnet",)),
        ("Unity: жизненный цикл и корутины", "M", ("unity",)),
        ("Unity: object pooling", "M", ("unity",)),
        ("Unity: физика и фиксированный timestep", "S", ("unity",)),
        # ── инциденты для stage 2 (стресс-тест) ──
        ("Инцидент: captive dependency в ASP.NET DI", "S", ("aspnet",), "2"),
        ("Инцидент: thread pool starvation в async-коде", "S", ("aspnet",), "2"),
        (
            "Инцидент: конкуренция DbContext и потерянные обновления",
            "S",
            ("aspnet",),
            "2",
        ),
        ("Инцидент: фрагментация кучи и рост поколения Gen2", "S", (), "2"),
        ("Инцидент: блокировка UI корутиной Unity", "M", ("unity",), "2"),
        # ── Актуальное (2025–2026) ──
        (".NET 8/9: новые возможности C# 12 и 13", "M", ("aspnet",)),
        ("C# 12: primary constructors и collection expressions", "M", ("aspnet",)),
        (".NET: Native AOT и быстрая публикация", "S", ("aspnet",)),
        ("EF Core 8/9: производительность и новые API", "M", ("aspnet",)),
        ("Blazor: компоненты и рендеринг в .NET", "M", ("aspnet",)),
        ("Unity 6: новый рендер и возможности LTS", "M", ("unity",)),
        ("C#: каналы и производительные очереди", "S", ("aspnet",)),
        (".NET: диагностика dotnet-counters и метрики", "M", ("aspnet",)),
    ],
    "php": [
        ("PHP: строгая типизация и strict_types", "J", ("laravel", "symfony")),
        ("PHP: трейты и композиция", "M", ("laravel", "symfony")),
        ("PHP: генераторы и yield", "M", ("laravel", "symfony")),
        ("PHP: замыкания и $this", "M", ("laravel", "symfony")),
        ("Laravel: Eloquent и проблема N+1", "M", ("laravel",)),
        ("Laravel: очереди и джобы", "M", ("laravel",)),
        ("Laravel: middleware", "J", ("laravel",)),
        ("Laravel: сервис-контейнер", "S", ("laravel",)),
        ("Symfony: DI-контейнер и autowiring", "M", ("symfony",)),
        ("Symfony: события и listeners", "M", ("symfony",)),
        ("PHP: OPcache и производительность", "S", ("laravel", "symfony")),
        ("PHP: сессии и безопасность", "M", ("laravel", "symfony")),
        # ── инциденты для stage 2 (стресс-тест) ──
        (
            "Инцидент: очередь Laravel переполнена и джобы копятся",
            "M",
            ("laravel",),
            "2",
        ),
        ("Инцидент: N+1 запросы роняют БД под нагрузкой", "M", ("laravel",), "2"),
        ("Инцидент: утечка сессий и рост памяти PHP-FPM", "S", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("PHP 8.3/8.4: новые возможности языка", "M", ("laravel", "symfony")),
        ("Laravel 11/12: новая структура приложения", "M", ("laravel",)),
        ("PHP: attributes и метаданные", "M", ()),
        ("Symfony 7: новые компоненты и контракты", "M", ("symfony",)),
    ],
    "sql": [
        ("SQL: типы JOIN и их семантика", "J", ("postgres", "clickhouse")),
        ("SQL: оконные функции", "M", ("postgres", "clickhouse")),
        ("SQL: CTE и рекурсивные запросы", "M", ("postgres", "clickhouse")),
        ("SQL: агрегации и grouping sets", "M", ("postgres", "clickhouse")),
        ("SQL: NULL и трёхзначная логика", "M", ("postgres", "clickhouse")),
        ("SQL: миграции данных и безопасность", "M", ("postgres",)),
        ("PostgreSQL: индексы и btree", "M", ("postgres",)),
        ("PostgreSQL: планы запросов и EXPLAIN", "S", ("postgres",)),
        ("PostgreSQL: транзакции и уровни изоляции", "S", ("postgres",)),
        ("PostgreSQL: блокировки и дедлоки", "S", ("postgres",)),
        ("PostgreSQL: VACUUM и autovacuum", "S", ("postgres",)),
        ("PostgreSQL: партиционирование", "S", ("postgres",)),
        ("ClickHouse: MergeTree и ORDER BY", "M", ("clickhouse",)),
        ("ClickHouse: денормализация и join-стратегии", "S", ("clickhouse",)),
        # ── инциденты для stage 2 (стресс-тест) ──
        ("Инцидент: шквал блокировок и дедлоки в PostgreSQL", "S", ("postgres",), "2"),
        ("Инцидент: раздувание таблиц и замедление VACUUM", "S", ("postgres",), "2"),
        ("Инцидент: исчерпание соединений пулом приложения", "M", ("postgres",), "2"),
        ("Инцидент: деградация запросов после роста объёма данных", "M", (), "2"),
        (
            "Инцидент: реплика отстаёт и чтение отдаёт устаревшие данные",
            "S",
            ("postgres",),
            "2",
        ),
        # ── Актуальное (2025–2026) ──
        (
            "PostgreSQL 16/17: новые возможности и производительность",
            "M",
            ("postgres",),
        ),
        ("PostgreSQL: логическая репликация", "S", ("postgres",)),
        ("PostgreSQL: материализованные представления и refresh", "S", ("postgres",)),
        ("PostgreSQL: jsonb и полуструктурированные данные", "M", ("postgres",)),
        ("ClickHouse 24+: проекции и новые движки", "M", ("clickhouse",)),
    ],
    "r": [
        ("R: векторы и типы данных", "J", ("tidyverse",)),
        ("R: data frames и dplyr", "J", ("tidyverse",)),
        ("R: join-операции и дубликаты ключей", "M", ("tidyverse",)),
        ("R: group_by и summarise", "M", ("tidyverse",)),
        ("R: purrr и функциональное программирование", "M", ("tidyverse",)),
        ("R: факторы и уровни", "J", ("tidyverse",)),
        ("R: память и работа с большими данными", "S", ("tidyverse",)),
        ("R: ggplot2 и слои визуализации", "M", ("tidyverse",)),
        ("R: воспроизводимость и renv", "M", ("tidyverse",)),
        # ── инциденты для stage 2 (стресс-тест) ──
        ("Инцидент: R съедает память на большом dataset", "M", ("tidyverse",), "2"),
        ("Инцидент: блокировка сессии и долгие пересчёты", "M", ("tidyverse",), "2"),
        # ── Актуальное (2025–2026) ──
        ("Tidyverse 2.0: новое tidy evaluation", "M", ("tidyverse",)),
        ("Quarto: воспроизводимые отчёты на R", "M", ("tidyverse",)),
        ("Shiny: реактивные веб-приложения на R", "M", ("tidyverse",)),
    ],
    "cpp": [
        ("C++: RAII и умные указатели", "M", ()),
        ("C++: семантика перемещения", "M", ()),
        ("C++: шаблоны и метапрограммирование", "M", ()),
        ("C++: конкурентность и атомные операции", "S", ()),
        ("C++: выравнивание и раскладка структур", "S", ()),
        ("C++: исключения и обработка ошибок", "J", ()),
        ("C++: STL-контейнеры и итераторы", "J", ()),
        ("Unreal: акторы и компоненты", "M", ("unreal",)),
        ("Unreal: сборка мусора и UPROPERTY", "S", ("unreal",)),
        ("Unreal: Blueprint и C++ interop", "M", ("unreal",)),
        ("Unreal: конвейер рендеринга", "S", ("unreal",)),
        ("Unreal: GameMode и игровые циклы", "M", ("unreal",)),
        ("Unreal: физика и collision", "M", ("unreal",)),
        ("Unreal: сетевая репликация", "S", ("unreal",)),
        ("Unreal: материалы и шейдеры", "M", ("unreal",)),
        ("Unreal: профилирование и Unreal Insights", "S", ("unreal",)),
        ("Unreal: Input System и геймплей", "J", ("unreal",)),
        ("Инцидент: утечка UObject и рост памяти в Unreal", "S", ("unreal",), "2"),
        (
            "Инцидент: дедлок игрового потока и асинхронной загрузки",
            "S",
            ("unreal",),
            "2",
        ),
    ],
    "gdscript": [
        ("GDScript: узлы и дерево сцен", "J", ("godot",)),
        ("GDScript: сигналы и события", "J", ("godot",)),
        ("GDScript: ресурсы и загрузка", "M", ("godot",)),
        ("GDScript: _process и _physics_process", "M", ("godot",)),
        ("GDScript: типизация и аннотации", "J", ("godot",)),
        ("Godot: экспорт и оптимизация сборки", "M", ("godot",)),
        ("Godot: анимации и AnimationPlayer", "J", ("godot",)),
        ("Godot: физика и raycast", "M", ("godot",)),
        ("GDScript: производительность и object pooling", "M", ("godot",)),
        ("Godot: многопоточность и WorkerThreadPool", "S", ("godot",)),
        ("Инцидент: утечка соединений в Godot-сервере", "S", ("godot",), "2"),
    ],
    "docker": [
        ("Docker: слои и кэширование сборки", "M", ()),
        ("Docker: multi-stage сборки", "M", ()),
        ("Docker: пользователь и безопасность контейнера", "M", ()),
        ("Docker: volumes и bind mounts", "M", ()),
        ("Docker: сети и DNS-разрешение", "M", ()),
        ("Docker: healthcheck и перезапуск", "J", ()),
        ("Docker: оптимизация размера образов", "S", ()),
        ("Docker: build args и секреты сборки", "M", ()),
        ("Docker: docker compose и профили", "J", ()),
        ("Docker: лимиты ресурсов и OOM", "M", ()),
        ("Docker: registry и теги образов", "J", ()),
        ("Docker: entrypoint и cmd", "M", ()),
        ("Docker: переменные окружения и конфиг", "J", ()),
        ("Docker: cgroups и изоляция процессов", "S", ()),
        ("Docker: rootless и security-контекст", "S", ()),
        ("Docker: том с данными и потеря при обновлении", "M", ()),
        ("Инцидент: контейнер в бесконечном перезапуске", "M", (), "2"),
        ("Инцидент: исчерпание файловых дескрипторов контейнером", "S", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("Docker: BuildKit и современные сборки", "M", ()),
        ("Docker Scout: сканирование образов на уязвимости", "M", ()),
        ("Docker: bake и многообразные сборки", "M", ()),
    ],
    "k8s": [
        ("K8s: поды и жизненный цикл", "J", ()),
        ("K8s: deployments и стратегия rollout", "M", ()),
        ("K8s: services и ingress", "M", ()),
        ("K8s: configmaps и secrets", "M", ()),
        ("K8s: requests и limits ресурсов", "M", ()),
        ("K8s: liveness и readiness probes", "M", ()),
        ("K8s: HPA и автоскейлинг", "S", ()),
        ("K8s: RBAC и права доступа", "S", ()),
        ("K8s: network policies", "S", ()),
        ("K8s: statefulsets и хранилище", "S", ()),
        ("K8s: operators и CRD", "S", ()),
        ("K8s: отладка пода в статусе Pending", "M", ()),
        ("K8s: affinity и taints", "S", ()),
        ("K8s: resource quotas и LimitRange", "M", ()),
        ("K8s: DaemonSet и узловые агенты", "M", ()),
        ("K8s: graceful shutdown и preStop hooks", "M", ()),
        ("K8s: secrets и шифрование в etcd", "S", ()),
        ("Инцидент: CrashLoopBackOff после обновления релиза", "M", (), "2"),
        ("Инцидент: evictions из-за нехватки памяти на ноде", "S", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("K8s 1.30+: новые возможности и устаревшие API", "M", ()),
        ("K8s: Pod Disruption Budgets и доступность", "M", ()),
        ("K8s: sidecar-контейнеры и init-контейнеры", "M", ()),
    ],
    "terraform": [
        ("Terraform: state и блокировки", "M", ()),
        ("Terraform: модули и структура", "M", ()),
        ("Terraform: провайдеры и версии", "J", ()),
        ("Terraform: переменные и outputs", "J", ()),
        ("Terraform: workspaces", "M", ()),
        ("Terraform: план и безопасность apply", "M", ()),
        ("Terraform: дрейф конфигурации", "S", ()),
        ("Terraform: remote state и backends", "M", ()),
        ("Terraform: depends_on и циклы зависимостей", "M", ()),
        ("Terraform: import и рефакторинг инфраструктуры", "S", ()),
        ("Terraform: destroy protection", "M", ()),
        ("Terraform: provisioners и антипаттерны", "M", ()),
        ("Terraform: переменные окружения и секреты", "M", ()),
        ("Инцидент: state-лок и параллельный apply", "S", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("OpenTofu: open-source форк Terraform", "M", ()),
        ("Terraform: moved-блоки и переименование ресурсов", "M", ()),
    ],
    "ansible": [
        ("Ansible: inventory и группы хостов", "J", ()),
        ("Ansible: playbooks и задачи", "J", ()),
        ("Ansible: роли и структура", "M", ()),
        ("Ansible: переменные и приоритеты", "M", ()),
        ("Ansible: handlers и триггеры", "M", ()),
        ("Ansible: шаблоны и jinja2", "M", ()),
        ("Ansible: vault и секреты", "S", ()),
        ("Ansible: идемпотентность и модули", "S", ()),
        ("Ansible: async и polling долгих задач", "M", ()),
        ("Ansible: check mode и dry-run", "M", ()),
        ("Ansible: factsystem и кэш фактов", "M", ()),
        ("Инцидент: частичное применение плейбука и рассинхрон", "S", (), "2"),
        # ── Актуальное (2025–2026) ──
        ("Ansible: линтинг и тестирование molecule", "M", ()),
        ("Ansible: collections и переиспользование", "M", ()),
    ],
    "bash": [
        ("Bash: set -euo pipefail и защита ошибок", "M", ()),
        ("Bash: кавычки и word splitting", "M", ()),
        ("Bash: функции и локальные переменные", "J", ()),
        ("Bash: коды выхода и trap", "M", ()),
        ("Bash: пайплайны и сабшеллы", "M", ()),
        ("Bash: массивы и ассоциативные массивы", "M", ()),
        ("Bash: here-documents и подстановки", "M", ()),
        ("Bash: обработка сигналов", "S", ()),
        ("Bash: отладка xtrace", "J", ()),
        ("Bash: переносимые скрипты и shellcheck", "M", ()),
        ("Bash: чтение ввода и read", "J", ()),
        ("Bash: globbing и порядок в путях", "M", ()),
        ("Bash: фоновые задачи и wait", "M", ()),
        (
            "Инцидент: скрипт прервался на середине и оставил частичное состояние",
            "S",
            (),
            "2",
        ),
    ],
}

_LANG_ALIASES = {
    "ts": "js",
    "typescript": "js",
    "javascript": "js",
    "react": "js",
    "reactnative": "js",
    "swiftui": "swift",
    "uikit": "swift",
    "aspnet": "csharp",
    "aspnetcore": "csharp",
    "dotnet": "csharp",
    "spring": "java",
    "compose": "kotlin",
    "laravel": "php",
    "symfony": "php",
    "fastapi": "python",
    "django": "python",
    "flask": "python",
    "pandas": "python",
    "pytorch": "python",
    "tensorflow": "python",
    "postgres": "sql",
    "postgresql": "sql",
    "clickhouse": "sql",
    "tidyverse": "r",
    "gin": "go",
    "fiber": "go",
    "express": "node",
    "nestjs": "node",
    "nodejs": "node",
    "next": "js",
    "nextjs": "js",
}

_LEVEL_LETTER = {"junior": "J", "middle": "M", "senior": "S"}
# Preferred level tag first, fallback second.
_LEVEL_ORDER = {"junior": "JM", "middle": "MS", "senior": "SM"}


def _norm_topic(t: str) -> str:
    t = re.sub(r"[^\w\s#+-]", " ", (t or "").lower())
    return re.sub(r"\s+", " ", t).strip()


def _fields(e):
    """Нормализует запись каталога: (topic, levels, libs, stages).

    Запись может быть 3-элементной (stages по умолчанию "012" — все стадии)
    или 4-элементной. stages — подмножество "012": 0 — prompting,
    1 — ревью кода (поиск дефекта), 2 — стресс-тест (инцидент по логам).
    """
    try:
        topic = str(e[0]).strip()
        levels = str(e[1] or "JMS")
        libs = tuple(str(x) for x in (e[2] or ()))
    except Exception:
        return None
    if not topic:
        return None
    stages = str(e[3]) if len(e) > 3 and e[3] else "012"
    stages = "".join(sorted(ch for ch in stages if ch in "012")) or "012"
    return topic, levels, libs, stages


def _catalog_key(language_id: str) -> str:
    """Первый язык из списка (возможно через запятую), у которого есть кластер."""
    for part in re.split(r"[,/]+", (language_id or "").lower()):
        part = part.strip()
        if not part:
            continue
        key = _LANG_ALIASES.get(part, part)
        if key in TOPIC_CATALOG:
            return key
    return ""


def topics_for(
    language_id: str,
    library_id: str | None,
    level: str,
    covered: list[str],
    limit: int = 28,
    offset: int = 0,
    stage: int | None = None,
) -> list[dict]:
    """Нераскрытые темы под язык/библиотеку/уровень/стадию.

    Возвращает список {"topic": str, "generic": bool, "stages": str}.
    generic=True — тема не привязана к библиотеке (для неё не требуется её API
    в коде). stage — фильтрует темы по тегу стадии ("0"/"1"/"2").
    """
    key = _catalog_key(language_id)
    if not key:
        return []
    lib = (library_id or "").strip().lower()
    entries = [f for f in (_fields(e) for e in TOPIC_CATALOG.get(key, [])) if f]
    if stage is not None:
        entries = [e for e in entries if str(stage) in e[3]]
    specific = [e for e in entries if lib and lib in e[2]]
    generic = [e for e in entries if not e[2]]
    pool = (specific + generic) if lib else list(entries)

    order = _LEVEL_ORDER.get((level or "").lower(), "MS")

    def _pref(e) -> tuple[int, int]:
        lv = e[1]
        if order[0] in lv:
            lvl_rank = 0
        elif len(order) > 1 and order[1] in lv:
            lvl_rank = 1
        else:
            lvl_rank = 2
        # Темы, созданные специально для текущей стадии (например, инциденты
        # stage 2), идут впереди общих механизмов с дефолтным тегом "012"
        dedicated = 0 if (stage is not None and e[3] == str(stage)) else 1
        return (dedicated, lvl_rank)

    pool = sorted(pool, key=_pref)

    cov = {_norm_topic(c) for c in (covered or []) if c}
    pool = [e for e in pool if _norm_topic(e[0]) not in cov]

    n = len(pool)
    if n == 0:
        return []
    start = offset % n
    return [
        {
            "topic": pool[(start + i) % n][0],
            "generic": not pool[(start + i) % n][2],
            "stages": pool[(start + i) % n][3],
        }
        for i in range(min(limit, n))
    ]


def _topic_tokens(t: str) -> set[str]:
    return {w for w in re.findall(r"[a-zа-я0-9#+]{3,}", _norm_topic(t))}


def match_topic(text: str, allowed: list[dict], relaxed: bool = False) -> dict | None:
    """Сопоставляет тему модели с выданным списком; возвращает каноническую запись.

    Точное совпадение → нечёткое (SequenceMatcher ≥ 0.8 или пересечение токенов
    ≥ 0.7). Модель часто парфит формулировку («Состояние Compose: remember,
    mutableStateOf» вместо «Управление состоянием в Compose: remember и
    mutableStateOf») — прежний порог 0.8 брактовал такие ответы и гнал 503.

    relaxed=True (последняя попытка генерации): принимается ближайший кандидат
    с пересечением токенов ≥ 0.35 или SequenceMatcher ≥ 0.5. Тема при этом
    пишется КАНОНИЧЕСКИ (текст из списка), поэтому дедупликация сохранена.
    """
    t = _norm_topic(text)
    if not t:
        return None
    for e in allowed or []:
        if _norm_topic(e["topic"]) == t:
            return e
    toks = _topic_tokens(t)
    best, best_ratio = None, 0.0
    best_overlap, best_ov_entry = 0.0, None
    for e in allowed or []:
        cn = _norm_topic(e["topic"])
        r = SequenceMatcher(None, t, cn).ratio()
        if r > best_ratio:
            best_ratio, best = r, e
        et = _topic_tokens(cn)
        if toks and et:
            ov = len(toks & et) / min(len(toks), len(et))
            if ov > best_overlap:
                best_overlap, best_ov_entry = ov, e
    if best_ratio >= 0.8:
        return best
    if best_ov_entry is not None and best_overlap >= 0.7:
        return best_ov_entry
    if relaxed:
        if best_ov_entry is not None and best_overlap >= 0.35:
            return best_ov_entry
        if best_ratio >= 0.5:
            return best
    return None


_EXTRA_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "topic_catalog_extra.json"
)


def _load_extra_catalog(path: str = _EXTRA_PATH) -> None:
    """Сливает дополнительные темы из topic_catalog_extra.json в TOPIC_CATALOG.

    Формат: {"kotlin": [["тема", "S", ["compose"]], ...]}. Дубликаты
    (нормализованное совпадение) пропускаются. Файл создаёт generate_topics.py.
    """
    if not os.path.exists(path):
        return
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"⚠️ topic_catalog_extra.json не загружен: {e}")
        return
    added = 0
    for lang, entries in (data or {}).items():
        base = TOPIC_CATALOG.setdefault(str(lang), [])
        existing = {_norm_topic(f[0]) for f in (_fields(e) for e in base) if f}
        for e in entries or []:
            f = _fields(e)
            if not f:
                continue
            topic, levels, libs, stages = f
            if _norm_topic(topic) in existing:
                continue
            base.append((topic, levels, libs, stages))
            existing.add(_norm_topic(topic))
            added += 1
    if added:
        print(f"ℹ️ topic_catalog: объединено {added} дополнительных тем")


_load_extra_catalog()
