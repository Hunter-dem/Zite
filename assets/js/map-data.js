export const region = {
  name: "дореан",
  subtitle: "центральный фронт",
  terrain:
    "M 60 96 L 150 58 L 258 44 L 372 52 L 470 40 L 578 56 L 668 50 L 748 74 L 806 122 L 838 196 L 826 282 L 848 362 L 830 446 L 792 512 L 742 566 L 660 604 L 566 622 L 470 614 L 380 640 L 292 624 L 210 596 L 146 552 L 108 492 L 84 420 L 106 348 L 74 282 L 52 210 L 58 150 Z",
  rivers: [
    "M 300 30 C 320 120 290 180 330 240 C 370 300 340 360 380 420 C 410 470 400 540 430 620",
    "M 120 300 C 200 292 260 320 330 300 C 400 280 470 300 540 282 C 610 266 690 290 760 270",
    "M 600 60 C 620 130 590 190 620 250 C 650 310 630 380 660 440 C 680 490 670 550 690 596"
  ]
};

export const sides = {
  north: { name: "северный союз", short: "north", color: "#c9b37a" },
  south: { name: "южный фронт", short: "south", color: "#c0573a" }
};

export const towns = [
  { name: "каринь", x: 300, y: 128, size: 3, side: "north" },
  { name: "ольша", x: 420, y: 150, size: 2, side: "north" },
  { name: "вельда", x: 232, y: 206, size: 2, side: "north" },
  { name: "тирва", x: 520, y: 132, size: 1, side: "north" },
  { name: "гребень", x: 620, y: 186, size: 1, side: "north" },
  { name: "мосты", x: 190, y: 296, size: 2, side: "north" },
  { name: "рудня", x: 372, y: 268, size: 1, side: "north" },
  { name: "берга", x: 566, y: 258, size: 3, side: "north" },
  { name: "соляной", x: 700, y: 300, size: 1, side: "north" },
  { name: "скеля", x: 268, y: 386, size: 1, side: "south" },
  { name: "затон", x: 452, y: 356, size: 1, side: "south" },
  { name: "угли", x: 612, y: 360, size: 2, side: "south" },
  { name: "край", x: 736, y: 404, size: 1, side: "south" },
  { name: "низов", x: 230, y: 470, size: 2, side: "south" },
  { name: "заря", x: 402, y: 448, size: 3, side: "south" },
  { name: "копань", x: 548, y: 470, size: 2, side: "south" },
  { name: "степь", x: 660, y: 512, size: 1, side: "south" },
  { name: "вышки", x: 320, y: 540, size: 1, side: "south" },
  { name: "кузня", x: 470, y: 548, size: 2, side: "south" },
  { name: "тишь", x: 600, y: 590, size: 1, side: "south" }
];

export const front = [
  "M 150 352 C 230 330 300 360 372 336 C 440 314 500 340 570 316 C 640 294 700 320 790 296",
  "M 152 372 C 236 350 306 380 378 356 C 446 334 506 360 576 336 C 646 314 704 340 792 316"
];

export const brigades = [
  { id: "1-br", x: 196, y: 172, side: "north", label: "1-я" },
  { id: "4-br", x: 400, y: 300, side: "north", label: "4-я" },
  { id: "9-br", x: 592, y: 288, side: "north", label: "9-я" },
  { id: "2-br", x: 442, y: 404, side: "south", label: "2-я" },
  { id: "6-br", x: 512, y: 512, side: "south", label: "6-я" },
  { id: "8-br", x: 236, y: 356, side: "south", label: "8-я" }
];

export const stats = [
  { label: "квадраты", value: "1 240" },
  { label: "города", value: "20" },
  { label: "бригады", value: "6" },
  { label: "фронт", value: "412 км" }
];
