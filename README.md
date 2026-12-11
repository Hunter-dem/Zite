# offset archive

![hero](preview-desktop.png)

![карта](preview-map.png)

личный сайт карты структур игровых бинарей. тёмный стиль с анимацией, карта нод,
разбор слоёв памяти и границ работы.

## что внутри

```
index.html            разметка
assets/css/base.css   переменные и базовый типографический стиль
assets/css/layout.css сетка шапки героя секций и подвала
assets/css/map.css    карта нод и панель полей
assets/js/main.js     шапка бургер прокрутка кнопки ревил и счётчики
assets/js/background.js  частицы и звёзды на canvas
assets/js/map.js      граф нод выбор ноды и подсветка связей
assets/js/sections.js рендер слоёв памяти
assets/js/data.js     данные нод слоёв и шагов
assets/js/utils.js    мелкие помощники
```

сборки нет это статика, Vercel отдаёт её как есть.

## локальный запуск

```powershell
node .tmp\serve.js 5179
```

открыть http://127.0.0.1:5179

## деплой на Vercel через GitHub

1. создать пустой репозиторий на github, без README
2. в папке проекта выполнить

```powershell
git remote add origin https://github.com/<логин>/<репа>.git
git push -u origin main
```

3. на vercel нажать add new project, импортировать репу из github
4. framework preset выбрать other, build command оставить пустым, output directory тоже
5. deploy. каждый следующий пуш в main обновляет сайт сам

## принципы

без готового каталога адресов под текущий патч. разбирается анатомия структуры,
а не список чисел.
