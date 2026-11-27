(function (root) {
  'use strict';

  var cells = [];
  for (var r = -3; r <= 3; r++) {
    for (var q = -3; q <= 3; q++) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > 3) continue;
      cells.push({ q: q, r: r, id: q + ',' + r });
    }
  }

  // The map is an original Whitechapel-inspired layout, not a scan of the game board.
  var buildingKeys = ['1,-3', '0,1', '2,1', '-1,3', '1,2', '1,0'];
  var exitKeys = ['-3,0', '3,0', '0,-3', '0,3'];
  var lampKeys = ['-1,0', '2,-1', '-3,1', '3,-1', '-2,3', '3,-3'];
  var darkLampKeys = ['0,-2', '-1,1'];
  var holeKeys = ['-2,1', '1,1'];
  var blockedExitKeys = ['0,-3', '0,3'];
  cells.forEach(function (c, i) {
    c.terrain = buildingKeys.indexOf(c.id) >= 0 ? 'building' : 'street';
    c.exit = exitKeys.indexOf(c.id) >= 0;
    c.lamp = lampKeys.indexOf(c.id) >= 0;
    c.hole = holeKeys.indexOf(c.id) >= 0;
    c.blocked = blockedExitKeys.indexOf(c.id) >= 0;
    c.x = 250 + c.q * 49 + c.r * 24.5;
    c.y = 248 + c.r * 42.5;
    c.index = i;
  });

  var characters = [
    { id: 'holmes', short: 'هولمز', name: 'شرلوک هولمز', en: 'Sherlock Holmes', mark: 'SH', color: '#d6b46c', move: 3, ability: 'کارت سرنخ', about: 'پس از حرکت، یک کارت سرنخ می‌کشد؛ در نقش جک، این کارت هویت پوششی تازه‌ای برای بازی ذهنی فراهم می‌کند.' },
    { id: 'watson', short: 'واتسون', name: 'دکتر واتسون', en: 'Dr. Watson', mark: 'W', color: '#95b3c1', move: 3, ability: 'چراغ‌قوه', about: 'پس از حرکت، جهت چراغ‌قوه را انتخاب می‌کند؛ خانه‌های خیابان در خط مستقیم روشن می‌شوند تا اولین مانع.' },
    { id: 'smith', short: 'اسمیت', name: 'جان اسمیت', en: 'John Smith', mark: 'JS', color: '#db9363', move: 3, ability: 'روشن‌کردن چراغ', about: 'یک چراغ خاموش را به یکی از محل‌های چراغ روشن منتقل می‌کند؛ این کار پیش یا پس از حرکت ممکن است.' },
    { id: 'lestrade', short: 'لسترِید', name: 'بازرس لسترِید', en: 'Inspector Lestrade', mark: 'L', color: '#8cb589', move: 3, ability: 'حصار پلیس', about: 'یکی از حصارهای پلیس را جابه‌جا می‌کند؛ یک خروجی آزاد و خروجی دیگری بسته می‌شود.' },
    { id: 'stealthy', short: 'استلسی', name: 'خانم استلسی', en: 'Miss Stealthy', mark: 'MS', color: '#b999c9', move: 4, ability: 'عبور از موانع', about: 'می‌تواند هنگام حرکت از ساختمان‌ها، چراغ‌ها و باغ‌ها عبور کند؛ اما باید حرکت را روی خیابان تمام کند.' },
    { id: 'goodley', short: 'گودلی', name: 'گودلی', en: 'Sergeant Goodley', mark: 'G', color: '#b95e50', move: 3, ability: 'سوت کمک', about: 'پس از حرکت، سه گام حرکتی بین شخصیت‌های دیگر تقسیم می‌کند تا آن‌ها به گودلی نزدیک‌تر شوند.' },
    { id: 'gull', short: 'گال', name: 'سر ویلیام گال', en: 'Sir William Gull', mark: 'WG', color: '#bb7f72', move: 3, ability: 'تعویض مکان', about: 'به‌جای حرکت معمول می‌تواند جای خود را با هر شخصیت دیگری عوض کند.' },
    { id: 'bert', short: 'برت', name: 'جرمی برت', en: 'Jeremy Bert', mark: 'JB', color: '#b9a36c', move: 3, ability: 'دریچهٔ فاضلاب', about: 'پس از حرکت، یک دریچهٔ باز را با دریچهٔ باز دیگری جابه‌جا می‌کند.' }
  ];

  var starts = ['-3,0', '-2,2', '-1,-1', '0,0', '1,-2', '2,0', '0,2', '3,-2'];
  var exposed = ['holmes', 'watson', 'smith', 'lestrade'];
  var directions = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

  root.MrJackBoard = {
    cells: cells,
    characters: characters,
    starts: starts,
    exposed: exposed,
    darkLamps: darkLampKeys,
    directions: directions,
    byId: function (id) { return cells.find(function (c) { return c.id === id; }); },
    adjacent: function (id) {
      var c = this.byId(id);
      if (!c) return [];
      return directions.map(function (d) { return (c.q + d[0]) + ',' + (c.r + d[1]); }).filter(function (key) { return !!root.MrJackBoard.byId(key); });
    }
  };
})(typeof window!=="undefined"?window:globalThis);
