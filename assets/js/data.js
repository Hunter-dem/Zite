export const modes = [
  {
    name: "штурм",
    desc: "захват и удержание квартала. 12 минут на сектор",
    players: "6 / 6",
    status: "open"
  },
  {
    name: "зачистка",
    desc: "уничтожить весь контакт. без подкрепления",
    players: "4 / 5",
    status: "open"
  },
  {
    name: "отступление",
    desc: "конвой уходит в зону эвакуации под огнём",
    players: "8 / 12",
    status: "busy"
  },
  {
    name: "ночная вылазка",
    desc: "без освещения. враг слышит тебя ближе",
    players: "закрыто",
    status: "locked"
  }
];

export const ops = [
  {
    code: "op-114",
    tag: "фронт",
    title: "северный коридор",
    desc: "прорыв линии обороны на трассе n-7",
    progress: 72,
    left: "3 дня 4 часа",
    reward: "480 xp"
  },
  {
    code: "op-119",
    tag: "скрытно",
    title: "зачистка складов",
    desc: "убрать снабжение противника до рассвета",
    progress: 41,
    left: "5 дней",
    reward: "620 xp"
  },
  {
    code: "op-126",
    tag: "под огнём",
    title: "кольцо эвакуации",
    desc: "вывести группу из окружённого района",
    progress: 88,
    left: "18 часов",
    reward: "900 xp"
  }
];

export const squad = [
  { name: "hunter", role: "штурм", dead: false },
  { name: "vega", role: "снайпер", dead: false },
  { name: "rax", role: "медик", dead: true },
  { name: "kestrel", role: "инженер", dead: false },
  { name: "дух", role: "разведка", dead: false }
];

export const loadout = [
  { type: "основное", name: "ak-74m", tier: "tier ii" },
  { type: "вторичное", name: "mp-443", tier: "tier i" },
  { type: "броня", name: "павший страж", tier: "tier iii" },
  { type: "шлем", name: "шкив-мк2", tier: "tier ii" },
  { type: "граната", name: "rgd-5", tier: "tier i" },
  { type: "аптечка", name: "полевой набор", tier: "tier i" }
];

export const stats = [
  { label: "точность", value: 78 },
  { label: "скорость", value: 64 },
  { label: "выживаемость", value: 91, hot: true },
  { label: "скрытность", value: 42 }
];

export const intel = [
  "перехват: противник стягивает силы к северному заводу. окно для удара узкое, но реальное.",
  "радио: в секторе n-7 одновременно видят два отряда, и оба уверены что другой это ты.",
  "аналитика: за последние двое суток три точки обороны пали без единого выстрела.",
  "перехват: в эфире появились позывные, которых нет в наших списках. кто-то вышел на связь первым."
];

export const intelLog = [
  "uplink <b>established</b>",
  "hostile <em>movement</em> detected n-7",
  "sector n-7 <b>pressure high</b>",
  "backup path <b>sync ok</b>",
  "weather <em>rain</em> visibility 40%",
  "frequency switch <b>ok</b>"
];
