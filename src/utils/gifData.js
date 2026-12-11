// Yüksek kaliteli, güvenilir ve popüler tepki GIF'leri
const GIFS = {
  hug: [
    'https://media.giphy.com/media/od5H3PmEG5EVq/giphy.gif',
    'https://media.giphy.com/media/lrr9rHuoJOE0w/giphy.gif',
    'https://media.giphy.com/media/u9BxQbM5bxvwY/giphy.gif',
    'https://media.giphy.com/media/wnsgren9NtITS/giphy.gif'
  ],
  slap: [
    'https://media.giphy.com/media/Gf3AUz3eBNbTW/giphy.gif',
    'https://media.giphy.com/media/jLeyZWgtwWP2U/giphy.gif',
    'https://media.giphy.com/media/Zau0yrl15jDvg8mybK/giphy.gif',
    'https://media.giphy.com/media/tXGgHju4xH8Eodfcxe/giphy.gif'
  ],
  kiss: [
    'https://media.giphy.com/media/FqBTvSNjNzeZG/giphy.gif',
    'https://media.giphy.com/media/bGm9FuBCGg4SY/giphy.gif',
    'https://media.giphy.com/media/bm2O3nXTcKJeU/giphy.gif'
  ],
  pat: [
    'https://media.giphy.com/media/ARSp9T7wwxNcs/giphy.gif',
    'https://media.giphy.com/media/ye7OTQgwmVuNTY22s3/giphy.gif',
    'https://media.giphy.com/media/L2z7dnOduq5ow/giphy.gif'
  ],
  dance: [
    'https://media.giphy.com/media/blSTtZehjAZ8I/giphy.gif',
    'https://media.giphy.com/media/mKMGLhoD8L4yc/giphy.gif',
    'https://media.giphy.com/media/kuVNVEJaMFvzs8FvZx/giphy.gif'
  ],
  highfive: [
    'https://media.giphy.com/media/26ufgSwMRqauQWqL6/giphy.gif',
    'https://media.giphy.com/media/pHb82xtBPfqEg/giphy.gif'
  ],
  cry: [
    'https://media.giphy.com/media/d2lcHJTG5Tscg/giphy.gif',
    'https://media.giphy.com/media/ROF8OQvDmxytW/giphy.gif'
  ],
  tea: [
    'https://media.giphy.com/media/3o85xGocUH8RYoDKKs/giphy.gif',
    'https://media.giphy.com/media/kUFlw7XRvY308G0Uby/giphy.gif'
  ]
};

function getRandomGif(type) {
  const list = GIFS[type];
  if (!list || list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}

module.exports = {
  GIFS,
  getRandomGif
};
