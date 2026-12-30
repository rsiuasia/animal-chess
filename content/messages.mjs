// Every sentence the game itself says, in both languages. Approved text: do not change it.
// a, b = animal names; x, y = their strengths; n = an animal name. English animal names are passed in lower case.
const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const zh = {
own: (b) => '這是你自己的獸穴，要走到' + (b ? '紅' : '藍') + '色的獸穴喔！', ratIn: '老鼠在草地上，不能吃水裡的老鼠。', jumps: (n) => n + '可以直接跳過小河，點對岸看看！',
swim: '只有老鼠會游泳，繞過小河走吧！', far: '一次只能走一步：上、下、左、右。', eleRat: '大象不能吃老鼠喔！', ratOut: '老鼠剛從水裡上岸，不能吃岸上的動物。',
weak: (a, x, b, y) => b + '是 ' + y + '，比' + a + ' ' + x + ' 厲害，換個走法吧！', no: '這裡不能走，試試發亮的格子。',
take: (a, x, b, y, trap) => a + '吃掉' + b + '了！' + (trap ? '在陷阱裡，力量是 0。' : x + (x === y ? ' 和 ' + y + ' 一樣大，也可以吃。' : x === 1 && y === 8 ? ' 可以贏 8！' : ' 比 ' + y + ' 大。')), jump: (n) => '咻！' + n + '跳過小河了！', inTrap: (n) => '小心！' + n + '在陷阱裡沒有力量了。',
turnB: '藍隊，換你了！', turnO: '紅隊，換你了！', think: '走得好！換琪琪想一想。', win: (b, den, n) => (b ? '藍隊贏了！' : '紅隊贏了！') + (den ? n + '走進獸穴了。' : '對方的動物都被吃掉了。'), pickB: '先點一隻藍隊的動物，藍隊是圓形的。', pickO: '先點一隻紅隊的動物，紅隊是方形的。', draw: '平手！同樣的走法出現三次了。', undo: '換個走法試試看。', good: '很好！繼續走。', colon: '：',
them: (two) => (two ? '紅隊' : '琪琪'), cell: (what, c, y, go) => what + '，第 ' + c + ' 行，第 ' + y + ' 列' + (go ? '，可以走這裡' : ''), piece: (b, n, r) => (b ? '藍隊' : '紅隊') + n + ' ' + r, river: '小河', den: '獸穴', square: '格子',
ask: '哪一隻比較厲害？點點看！', yes: (a, x, b, y) => '答對了！' + a + ' ' + x + ' 比' + b + ' ' + y + ' 厲害。', look: '看看數字，哪一個比較大？',
who: '大象看起來好厲害，誰可以吃掉牠？', ratYes: '答對了！勇敢的小老鼠可以吃掉大象，大象不能吃老鼠。', small: (a, x) => a + '是 ' + x + '，比 8 小。試試最小的動物！',
stuck: (b) => (b ? '紅隊' : '藍隊') + '沒有路可以走了。' + (b ? '藍隊' : '紅隊') + '贏了！',
};
export const en = {
own: (b) => 'That is your own den. Go to the ' + (b ? 'red' : 'blue') + ' den.', ratIn: 'The rat cannot catch from the grass into the water.', jumps: (n) => 'The ' + n + ' jumps right over the river. Tap the other side.',
swim: 'Only the rat can swim. Find a way around the river.', far: 'One step only: up, down, left or right.', eleRat: 'The elephant cannot catch the rat!', ratOut: 'The rat cannot catch while it climbs out of the water.',
weak: (a, x, b, y) => up(b) + ' ' + y + ' is stronger than ' + a + ' ' + x + '. Try another way.', no: 'That move does not work. Try a glowing square.',
take: (a, x, b, y, trap) => up(a) + ' ' + x + ' catches ' + b + ' ' + (trap ? '0, stuck in the trap!' : y + '!'), jump: (n) => 'Whoosh! The ' + n + ' jumps over the river.', inTrap: (n) => 'Careful! In a trap the ' + n + ' has no strength.',
turnB: 'Blue, your turn.', turnO: 'Red, your turn.', think: 'Good move. Now KiKi thinks.', win: (b, den, n) => (b ? 'Blue wins! ' : 'Red wins. ') + (den ? 'The ' + n + ' is in the den.' : 'Every animal is caught.'), pickB: 'Tap a blue animal first. The blue ones are round.', pickO: 'Tap a red animal first. The red ones are square.', draw: 'It is a draw! The same moves came back three times.', undo: 'Try a different move.', good: 'Good! Keep going.', colon: ': ',
them: (two) => (two ? 'Red' : 'KiKi'), cell: (what, c, y, go) => what + ', column ' + c + ', row ' + y + (go ? ', can go here' : ''), piece: (b, n, r) => (b ? 'Blue ' : 'Red ') + n + ' ' + r, river: 'River', den: 'Den', square: 'Square',
ask: 'Which animal is stronger? Tap it.', yes: (a, x, b, y) => 'Yes! ' + up(a) + ' ' + x + ' beats ' + b + ' ' + y + '.', look: 'Look at the numbers. Which one is bigger?',
who: 'The elephant looks too strong. Who can catch it?', ratYes: 'Yes! The brave little rat beats the elephant. The elephant cannot catch the rat.', small: (a, x) => up(a) + ' ' + x + ' is smaller than 8. Try the smallest animal!',
stuck: (b) => (b ? 'Red' : 'Blue') + ' cannot move. ' + (b ? 'Blue' : 'Red') + ' wins!',
};
