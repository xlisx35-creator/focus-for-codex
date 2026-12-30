# Focus Desktop for Codex

[English](#english) · [Русский](#русский) · [MIT](LICENSE)

## English

Keep the next task in sight while you switch between Codex chats. Drag a task higher to give it priority. Click ↗ to return to the conversation where you left off.

| Dark | Light |
|:---:|:---:|
| ![Dark mode with sample tasks](preview-dark.png) | ![Light mode with sample tasks](preview-light.png) |

**[Download for Windows](../../releases/download/v0.1.4/Focus-Setup-0.1.4-x64.exe)** · [Mac Apple Silicon](../../releases/download/v0.1.4/Focus-Mac-Preview-0.1.4-arm64.zip) · [Mac Intel](../../releases/download/v0.1.4/Focus-Mac-Preview-0.1.4-x64.zip)

The interface is in Russian. Both Mac builds are previews built on Windows and untested on macOS. The binaries are unsigned. macOS may block launch.

### Get started

1. Run the Windows installer or unzip the Mac app and move it to Applications.
2. Click "Подключить" to connect your local Codex installation. Open a fresh chat.
3. Say "Add a task to Focus to record the demo". Ask "What's in Focus?" to see this chat's tasks. Say "Take the next task from Focus" to start work.

Each chat gets its own queue. You can also add tasks by hand, pin the widget above windows and review completed work. The rings show remaining usage and reset dates when local Codex logs provide them. Hover for details.

### Local data

The widget stores tasks in tasks.sqlite under Focus Desktop in %APPDATA% or ~/Library/Application Support. It reads local chat metadata and usage events. Tasks requested through Codex enter the chat context. The widget has no backend. The commands use CODEX_THREAD_ID to filter by chat. Other programs running as your user can access local files.

Connecting adds a short section to AGENTS.md in CODEX_HOME or ~/.codex and writes FOCUS.md and a local helper beside the database. Disconnect in settings before moving or uninstalling the app. Codex may ask for permission to run commands.

### Build and contribute

Use Node.js 24 and npm. Run npm ci, npm test and npm start. Windows tests use PowerShell 7. Build with npm run win on Windows or npm run mac on macOS. Output goes to dist. The optional mac-preview.py script expects the Electron cache directory with both Darwin archives.

Fork the repository and open a pull request with a short explanation and test steps. The maintainer reviews and merges changes manually. The MIT license allows modification, redistribution and commercial use with the license notice.

## Русский

Фокус держит задачи из разных чатов Codex перед глазами. Перетащи задачу выше, чтобы поменять приоритет. Нажми ↗, чтобы вернуться в нужную переписку.

**[Скачать для Windows](../../releases/download/v0.1.4/Focus-Setup-0.1.4-x64.exe)** · [Mac с чипом Apple](../../releases/download/v0.1.4/Focus-Mac-Preview-0.1.4-arm64.zip) · [Mac Intel](../../releases/download/v0.1.4/Focus-Mac-Preview-0.1.4-x64.zip)

Обе сборки Mac предварительные. Их собрали на Windows, запуск на macOS ещё не проверяли. У сборок нет подписи издателя. macOS может заблокировать запуск.

### Как начать

1. Запусти установщик Windows или распакуй архив Mac и перенеси приложение в "Программы".
2. Нажми "Подключить" и открой новый чат в установленном Codex.
3. Напиши "Добавь в Фокус записать демо". Спроси "Что в Фокусе?", чтобы увидеть дела этого чата. Для запуска скажи "Возьми следующую задачу из Фокуса".

У каждого чата свой список. Можно добавлять дела вручную, закреплять окно поверх других и просматривать выполненное. Кружки показывают остаток лимитов и ближайший сброс, когда эти данные есть в локальных журналах Codex. Наведи мышь для подробностей.

### Где хранятся данные

Задачи лежат в tasks.sqlite в папке Focus Desktop внутри %APPDATA% на Windows или ~/Library/Application Support на Mac. Виджет читает локальный список чатов и события расхода лимитов. Запрошенные через Codex задачи попадают в контекст чата. Программа работает без собственного сервера. Команды выбирают задачи по CODEX_THREAD_ID. Другие программы с правами текущего пользователя могут читать локальные файлы.

При подключении Фокус добавляет короткий блок в AGENTS.md в CODEX_HOME или ~/.codex. Рядом с базой он создаёт FOCUS.md и скрипт для команд. Перед переносом или удалением отключи интеграцию в настройках. Codex может запросить доступ к локальным командам.

### Сборка и участие

Установи Node.js 24 и выполни npm ci, npm test и npm start. Для тестов Windows нужен PowerShell 7. Команда npm run win собирает установщик на Windows, npm run mac создаёт DMG на Mac. Результат появится в dist.

Для предложения изменений сделай форк и открой pull request. Опиши результат и шаги проверки. Владелец проверяет и объединяет изменения вручную. Лицензия MIT разрешает изменять, распространять и продавать программу с сохранением текста лицензии.
