/* More text: 100+ text styles (single fonts and font pairs, from the free fonts in fonts.css and fonts2.css)
   and 500+ ready texts for albums, in groups. Click a style = add it; click a ready text = add it in the chosen style,
   or, when a text is selected on the sheet, put the words into that text. */
const Texts = (() => {
  FONTS.push('Italiana', 'Abril Fatface', 'DM Serif Display', 'Gilda Display', 'Yeseva One', 'Forum', 'Antic Didone', 'Bellefair', 'Cormorant Upright',
    'Alegreya Sans', 'Quicksand', 'Poiret One', 'Tenor Sans', 'Jost', 'Outfit', 'Julius Sans One', 'Syne', 'Comfortaa', 'Anton', 'Archivo Black', 'Righteous',
    'Fredoka', 'Balsamiq Sans', 'Amatic SC', 'Caveat', 'Satisfy', 'Kaushan Script', 'Yellowtail', 'Allison', 'Ephesis', 'Imperial Script', 'Corinthia', 'Ballet',
    'Petit Formal Script', 'Birthstone', 'Homemade Apple', 'Mr Dafoe', 'Lobster', 'Courgette', 'Bonheur Royale', 'Arizonia', 'WindSong', 'Hurricane', 'Lavishly Yours', 'Playball', 'Sail');
  const GOLD = '#b8893b', INK = '#2b2b2b', cat = {}, P = (k, cg, o) => { TEXT_PRESETS[k] = o; cat[k] = cg; };
  Object.keys(TEXT_PRESETS).forEach(k => { cat[k] = /^kn/.test(k) ? 'kn' : ['caps', 'modern', 'classic'].includes(k) ? 'sans' : ['serif', 'para', 'deco'].includes(k) ? 'serif' : k === 'bold' || k === 'outline' ? 'bold' : 'script'; });

  /* scripts: every script font, dark or gold in turn */
  const WORDS = ['Forever', 'Our Story', 'Sweet Memories', 'Happily Ever After', 'Together', 'With Love', 'Just Married', 'Love Story', 'Blessed', 'Beautiful', 'Our Day', 'Dreamy',
    'Pure Love', 'Cherished', 'Moments', 'Always', 'Soulmates', 'Little Joy', 'Our Forever', 'Lovebirds', 'Hello Love', 'Celebrate', 'Sweet Day', 'Joy', 'You & Me'];
  [['Satisfy', .07], ['Kaushan Script', .065], ['Yellowtail', .07], ['Allison', .1], ['Ephesis', .085], ['Imperial Script', .08], ['Corinthia', .1, 700], ['Ballet', .06], ['Petit Formal Script', .055],
    ['Birthstone', .075], ['Homemade Apple', .05], ['Mr Dafoe', .075], ['Lobster', .065], ['Courgette', .055], ['Bonheur Royale', .08], ['Arizonia', .075], ['WindSong', .06], ['Hurricane', .09],
    ['Lavishly Yours', .085], ['Playball', .065], ['Sail', .065], ['Caveat', .07, 700], ['Great Vibes', .08], ['Alex Brush', .075], ['Sacramento', .085], ['Dancing Script', .065, 700],
    ['Italianno', .1], ['Monsieur La Doulaise', .085], ['Rouge Script', .08], ['Herr Von Muellerhoff', .09], ['Parisienne', .07], ['Pinyon Script', .07]]
    .forEach(([font, size, weight], i) => P('sc' + i, 'script', { label: font, font, size, weight, color: i % 3 === 1 ? GOLD : i % 3 === 2 ? '#7a4a3a' : INK, text: WORDS[i % WORDS.length] }));
  /* serif */
  [['Italiana', .05, 400, 0, .12, true, 'Elegant'], ['Abril Fatface', .07, 400, 0, 0, false, 'Nature'], ['DM Serif Display', .065, 400, 0, 0, false, 'Our Story'], ['DM Serif Display', .06, 400, 1, 0, false, 'Love Story'],
    ['Gilda Display', .045, 400, 0, .15, true, 'The Wedding'], ['Yeseva One', .06, 400, 0, 0, false, 'Thingos'], ['Forum', .045, 400, 0, .25, true, 'Celebration'], ['Antic Didone', .05, 400, 0, .1, true, 'Luxena'],
    ['Bellefair', .05, 400, 0, .08, false, 'Forever Yours'], ['Cormorant Upright', .06, 600, 0, 0, false, 'Montega'], ['Cormorant Garamond', .07, 300, 1, 0, false, 'Pure Love'], ['Cormorant Garamond', .04, 600, 0, .3, true, 'Mr & Mrs'],
    ['Playfair Display', .07, 700, 0, 0, false, 'Best Day'], ['Playfair Display', .035, 400, 0, .3, true, 'Save the date'], ['Bodoni Moda', .055, 400, 1, 0, false, 'Romance'], ['Prata', .05, 400, 0, .05, false, 'Our Wedding'],
    ['Libre Baskerville', .04, 400, 1, 0, false, 'Once upon a time'], ['Cinzel', .045, 400, 0, .2, true, 'Shubha Vivaha'], ['Italiana', .09, 400, 0, .02, true, 'Love'], ['Abril Fatface', .045, 400, 0, .2, true, 'Strong']]
    .forEach(([font, size, weight, italic, spacing, upper, text], i) => P('sf' + i, 'serif', { label: font + (italic ? ' italic' : upper ? ' caps' : ''), font, size, weight, italic: !!italic, spacing, upper, color: i % 4 === 3 ? GOLD : INK, text }));
  /* sans */
  [['Raleway', .045, 300, .3, 'Cinnamon'], ['Montserrat', .05, 400, .1, 'Paprika'], ['Quicksand', .05, 500, .1, 'Ginger'], ['Poiret One', .05, 400, .2, 'Dolce Vita'], ['Tenor Sans', .04, 400, .35, 'Thyme'],
    ['Jost', .045, 300, .15, 'Tarragon'], ['Outfit', .04, 300, .3, 'Outfit'], ['Julius Sans One', .04, 400, .25, 'Rosemary'], ['Alegreya Sans', .05, 400, .15, 'Nature'], ['Syne', .05, 700, .05, 'Mirador'],
    ['Comfortaa', .045, 400, .1, 'Sweet Home'], ['Josefin Sans', .04, 300, .4, 'Coriander'], ['Poppins', .045, 600, .05, 'Family'], ['Jost', .025, 400, .6, 'The Big Day'], ['Montserrat', .022, 500, .7, 'Our Wedding Story'], ['Raleway', .06, 200, .1, 'Oregano']]
    .forEach(([font, size, weight, spacing, text], i) => P('sn' + i, 'sans', { label: font, font, size, weight, spacing, upper: true, color: i % 5 === 4 ? GOLD : '#333333', text }));
  /* bold */
  [['Anton', .11, 400, .02, 'LOVE', '@dark'], ['Archivo Black', .08, 400, .02, 'HELVETICA', '#222222'], ['Righteous', .07, 400, .03, 'Party', '@accent'], ['Oswald', .09, 700, .04, 'STRONG', '#222222'],
    ['Bebas Neue', .14, 400, .08, 'FOREVER', '#ffffff'], ['Abril Fatface', .1, 400, 0, 'Wow!', '@accent']]
    .forEach(([font, size, weight, spacing, text, color], i) => P('bd' + i, 'bold', { label: font, font, size, weight, spacing, upper: i !== 2 && i !== 5, color, shadow: color === '#ffffff', text }));
  /* fun */
  [['Fredoka', .08, 700, '#f6c85f', 'enjoy'], ['Balsamiq Sans', .06, 700, '#222222', 'reference'], ['Amatic SC', .08, 700, '#222222', 'Aracne'], ['Caveat', .07, 700, '#d94f70', 'Yay!'],
    ['Lobster', .07, 400, '#e07a3f', 'Fun time'], ['Comfortaa', .06, 700, '#4f9dd9', 'little star'], ['Fredoka', .06, 500, '#8fbf6a', 'hello baby'], ['Balsamiq Sans', .05, 400, '#7a5cc8', 'best friends']]
    .forEach(([font, size, weight, color, text], i) => P('fn' + i, 'fun', { label: font, font, size, weight, color, text }));
  /* Kannada */
  [['Noto Sans Kannada', .05, 700, '#333333', 'ಮದುವೆ ಸಂಭ್ರಮ'], ['Baloo Tamma 2', .065, 800, GOLD, 'ಶುಭ ವಿವಾಹ'], ['Akaya Kanadaka', .06, 400, '#8c1c13', 'ಹುಟ್ಟುಹಬ್ಬದ ಶುಭಾಶಯಗಳು'], ['Noto Serif Kannada', .04, 400, '#444444', 'ನಮ್ಮ ಪ್ರೀತಿಯ ಕಥೆ']]
    .forEach(([font, size, weight, color, text], i) => P('knx' + i, 'kn', { label: 'ಕನ್ನಡ ' + (i + 4), font, size, weight, color, text }));

  /* font pairs: two texts that go together (they move as one) */
  const PAIRS = [
    [['Anton', .12, 400, 0, true, INK, 'Love'], ['Allison', .1, 400, 0, false, INK, 'beautiful'], .55, .12],
    [['Fredoka', .09, 700, 0, false, '#f6c85f', 'enjoy'], ['Hurricane', .08, 400, 0, false, INK, 'every Moment'], .7, .15],
    [['Italiana', .06, 400, .15, true, INK, 'Forever'], ['Great Vibes', .06, 400, 0, false, GOLD, 'and always'], .8, 0],
    [['Playfair Display', .07, 400, 0, false, INK, 'Our Story'], ['Montserrat', .018, 400, .6, true, '#555555', 'Chapter one'], 1.1, 0],
    [['Bodoni Moda', .06, 700, .05, true, INK, 'Mr & Mrs'], ['Imperial Script', .07, 400, 0, false, GOLD, 'Forever'], .75, 0],
    [['Corinthia', .1, 700, 0, false, '#c0587a', 'Happy'], ['Bebas Neue', .08, 400, .15, true, INK, 'Birthday'], .7, 0],
    [['Tenor Sans', .03, 400, .5, true, INK, 'Just'], ['Ballet', .07, 400, 0, false, GOLD, 'Married'], .9, 0],
    [['Petit Formal Script', .05, 400, 0, false, INK, 'Save the'], ['Abril Fatface', .1, 400, .05, true, INK, 'Date'], .9, 0],
    [['Yellowtail', .08, 400, 0, false, '#5d7a4a', 'Together'], ['Jost', .016, 400, .5, true, '#555555', 'is our favourite place'], 1, 0],
    [['Cinzel', .05, 700, .2, true, INK, 'Love Story'], ['Sacramento', .06, 400, 0, false, GOLD, 'since forever'], .85, 0],
    [['Caveat', .07, 700, 0, false, '#d94f70', 'Little'], ['Righteous', .07, 400, .1, true, '#4f9dd9', 'Prince'], .85, 0],
    [['Arizonia', .08, 400, 0, false, GOLD, 'Blessed'], ['Julius Sans One', .02, 400, .6, true, INK, 'New beginnings'], 1, 0],
    [['Kaushan Script', .07, 400, 0, false, '#8c1c13', 'Shubha'], ['Cinzel Decorative', .06, 700, .1, true, GOLD, 'Vivaha'], .85, 0],
    [['WindSong', .06, 400, 0, false, INK, 'Pre wedding'], ['Syne', .03, 700, .5, true, INK, 'Diaries'], 1.15, 0],
    [['DM Serif Display', .08, 400, 0, false, '#3a2a20', 'Thank You'], ['Outfit', .018, 300, .5, true, '#555555', 'for being part of our day'], 1.05, 0],
    [['Abril Fatface', .09, 400, 0, false, '#3a2a20', 'Sweet'], ['Allison', .1, 400, 0, false, GOLD, 'Memories'], .55, .18],
  ];
  PAIRS.forEach((pr, i) => {
    const [a, b, dy, dx] = pr, sub = (s, j) => { const [font, size, weight, spacing, upper, color, text] = s; TEXT_PRESETS['pq' + i + j] = { label: font, font, size, weight, spacing, upper, color, text }; cat['pq' + i + j] = 'hide'; };
    sub(a, 'a'); sub(b, 'b'); P('pr' + i, 'pair', { label: a[0] + ' + ' + b[0], font: a[0], size: a[1], weight: a[2], color: a[5], text: a[6] + '\n' + b[6], pair: ['pq' + i + 'a', 'pq' + i + 'b', dy, dx] });
  });

  /* ---------- 500+ ready texts ---------- */
  const T = {
    wedding: ['Happily Ever After', 'Just Married', 'Mr & Mrs', 'The Wedding', 'Our Wedding Day', 'Forever & Always', 'Two hearts, one love', 'The Big Day', 'I Do', 'We Do', 'Better Together', 'Love Wins',
      'Tied the knot', 'Hitched', 'The beginning of forever', 'Today, tomorrow, always', 'A love story', 'Our forever starts today', 'Bride & Groom', 'Here comes the bride', 'Mr & Mrs Forever',
      'Wedding Bells', 'Our happily ever after', 'Love, laughter and happily ever after', 'Two souls, one heart', 'Made for each other', 'The best day ever', 'Forever begins now', 'And so the adventure begins',
      'Married & loving it', 'Celebrating love', 'Wedding Vows', 'Under the mandap', 'Seven vows, one life', 'Saat Phere', 'Our wedding story', 'With this ring', 'Always & Forever', 'Soulmates', 'Destined',
      'The knot is tied', 'Eternal love', 'Endless love', 'A day to remember', 'Our wedding album'],
    prewed: ['Pre Wedding', 'Pre wedding diaries', 'Before forever', 'Love is in the air', 'Our love story', 'You & Me', 'Just us', 'Hand in hand', 'Falling for you', 'Together is my favourite place',
      'Countdown to forever', 'Almost married', 'Soon to be Mr & Mrs', 'Save the date', 'Love bird', 'Lovebirds', 'Our little world', 'Partners in crime', 'Better with you', 'Adventure awaits',
      'You are my sunshine', 'My person', 'Meant to be', 'You stole my heart', 'Head over heels', 'Crazy in love', 'My forever', 'Every love story is beautiful', 'Ours is my favourite', 'Two of us',
      'Pinky promise', 'Chasing sunsets', 'Golden hour love', 'Love in every frame', 'Hold my hand', 'Walk with me', 'Wild about you', 'Love you more', 'Love you to the moon and back', 'Heart to heart'],
    engage: ['Engaged', 'She said yes', 'He asked, she said yes', 'Ring ceremony', 'Put a ring on it', 'Engagement Day', 'Promise of forever', 'The proposal', 'Officially engaged', 'Yes to forever',
      'Ring bearer', 'Our engagement', 'Bride to be', 'Groom to be', 'Sealed with a ring', 'One step closer', 'Love & promises', 'Nischitartha', 'Our ring story', 'A promise to keep',
      'Forever starts with yes', 'Happily engaged', 'Engagement vibes', 'Rings & things', 'The sparkle begins', 'Locked in love', 'Engaged & excited', 'Just engaged', 'Two rings, one love', 'Hearts entwined'],
    love: ['Love', 'With Love', 'Love is a beautiful thing', 'Love you always', 'Pure Love', 'Forever Yours', 'Always Yours', 'Only you', 'You are my world', 'My heart is yours', 'All of me loves all of you',
      'Love never fails', 'Love grows here', 'Love makes a family', 'Love is patient, love is kind', 'Home is wherever you are', 'You make my heart smile', 'Love in bloom', 'Sweetheart', 'Darling',
      'My love', 'True love', 'Endless love', 'Love forever', 'Love story', 'Love always wins', 'Loved beyond words', 'I choose you', 'Still falling for you', 'Hug me', 'XOXO', 'Be mine',
      'You complete me', 'Infinite love', 'Love you a latte', 'My one and only', 'Love you more each day', 'Kiss me', 'Heartbeat', 'Amour'],
    birthday: ['Happy Birthday', 'Make a wish', 'Birthday Girl', 'Birthday Boy', 'Party time', "Let's celebrate", 'Cheers to you', 'Another year awesome', 'Born to shine', 'Hello 30', 'Sweet Sixteen', 'Happy 1st Birthday',
      'One year young', 'Cake time', 'Birthday vibes', 'Best day ever', "It's my party", 'Celebrate you', 'Level up', 'Forever young', 'Birthday wishes', 'Hip hip hooray', 'Shine bright', 'Blow the candles',
      'Happy Bday', 'Birthday Bash', 'Little star turns one', 'Party animal', 'Wishes come true', 'Fabulous at fifty', 'Happy 25th', 'Golden birthday', 'Birthday queen', 'Birthday king', 'You are loved',
      'Smile, it is your day', 'Count your blessings', 'Gift of life', 'Another trip around the sun', 'Celebrate every moment'],
    baby: ['Little Star', 'Hello Baby', 'Welcome little one', 'Baby Love', 'Our little one', 'Tiny toes', 'Little miracle', 'Sweet baby', 'Oh baby', 'Little prince', 'Little princess', 'Baby on board',
      'Twinkle twinkle', 'Bundle of joy', 'Baby steps', 'New arrival', 'Our greatest blessing', 'Dream big little one', 'Little feet, big love', 'Babies are bits of stardust', 'Naming Ceremony',
      'Namakarana', 'Half Birthday', '6 months of you', 'Cradle ceremony', 'Tottilu Shastra', 'Baby shower', 'Seemantha', 'Oh boy', 'Oh girl', 'Little munchkin', 'Cutie pie', 'Sunshine baby', 'Hello world',
      'Born to be loved', 'Mommy & me', 'Daddy & me', 'Our little sunshine', 'Tiny human', 'Love at first sight'],
    family: ['Family', 'Family Forever', 'Our Family', 'Home Sweet Home', 'Family is everything', 'Together we are family', 'Bless our home', 'Where life begins', 'Our roots', 'Generations',
      'The family that laughs together', 'Family time', 'Our tribe', 'Love you mom', 'Love you dad', 'Grandparents', 'Brothers', 'Sisters', 'Best friends forever', 'Siblings', 'Family first',
      'Cousins forever', 'Mom & Dad', 'Our happy place', 'Family is a gift', 'Home is where love is', 'Blessed family', 'Family memories', 'Together forever', 'Family reunion', 'Gratitude', 'Thank you',
      'With gratitude', 'Thanks for coming', 'Our guests', 'Friends & Family', 'Squad', 'Crew', 'Gang', 'Good times'],
    haldi: ['Haldi', 'Haldi Ceremony', 'Colours of joy', 'Haldi hai', 'Yellow vibes', 'Haldi diaries', 'Mehendi', 'Mehendi Night', 'Mehendi hai rachne wali', 'Sangeet', 'Sangeet Night', "Let's dance",
      'Dance floor', 'Baraat', 'Dhol baaje', 'Shaadi', 'Shubh Vivah', 'Vidaai', 'Reception', 'Reception Night', 'Golden Night', 'The After Party', 'Cocktail Night', 'Muhurtham', 'Kalyana', 'Mangalya Dharanam',
      'Kanyadaan', 'Varmala', 'Jaimala', 'Phere', 'Sindoor', 'Mangalsutra', 'Kashi Yatra', 'Arathi', 'Devara Samaradhane', 'Chappara Pooje', 'Naandi', 'Bale Shastra', 'Gauri Pooja', 'Griha Pravesha'],
    quotes: ['Enjoy every moment', 'Collect moments, not things', 'Life is beautiful', 'Live, laugh, love', 'Good vibes only', 'Make memories', 'Memories last forever', 'Sweet memories', 'Precious moments',
      'Cherish every moment', 'Smile more', 'Today is a good day', 'Dream big', 'Stay wild', 'Happiness is homemade', 'The best is yet to come', 'Every moment matters', 'Moments to remember',
      'Captured moments', 'Frozen in time', 'Little moments, big memories', 'Choose joy', 'Be happy', 'Stay golden', 'Sunshine & smiles', 'Grateful heart', 'Blessed beyond measure', 'Hello sunshine',
      'Begin again', 'Simply beautiful', 'Live your story', 'Happiness looks good on you', 'All you need is love', 'Find joy in little things', 'Moments like these', 'Here & now', 'Then & now',
      'Our journey', 'Story of us', 'Picture perfect'],
    titles: ['Our Story', 'Love Story', 'Chapter One', 'The Beginning', 'Once upon a time', 'The End', 'To be continued', 'Prologue', 'Our Journey', 'The Album', 'Memories', 'Celebration',
      'The Celebration', 'Highlights', 'Candid', 'Portraits', 'The Couple', 'The Bride', 'The Groom', 'The Family', 'The Rituals', 'The Venue', 'The Details', 'Getting Ready', 'First Look', 'The Ceremony',
      'The Party', 'Behind the scenes', 'Moments', 'Gallery', 'Album', 'Index', 'Thank you', 'Fin', 'Forever', 'Est. 2026', 'Since 2026', 'Day One', 'Part One', 'Part Two'],
    anniv: ['Happy Anniversary', 'Years of love', '1 year down, forever to go', '10 years of us', 'Silver Jubilee', 'Golden Jubilee', '25 years together', '50 years of love', 'Still in love', 'Love grows stronger',
      'Cheers to us', 'Our anniversary', 'Still the one', 'Every year with you', 'Through the years', 'Then, now, forever', 'Growing old together', 'My favourite person', 'Still choosing you', 'Love that lasts',
      'Forever my valentine', 'Year after year', 'Celebrating us', 'Happy 1st Anniversary', 'Paper anniversary', 'Our love journey', 'A lifetime of love', 'Hand in hand, year after year', 'Ever after, together', 'Still crazy about you'],
    friends: ['Best Friends', 'BFF', 'Friends forever', 'Squad goals', 'Good friends, good times', 'Friendship', 'Partners in crime', 'Besties', 'Road trip', 'Wanderlust', 'Travel diaries', 'Adventure time',
      'Beach vibes', 'Mountain calling', 'Weekend getaway', 'Holiday mode', 'Hello summer', 'Sunset lovers', 'Coffee & friends', 'Memories made here', 'Ride or die', 'Bros', 'Girls trip', 'College days',
      'School memories', 'Reunion', 'Graduation', 'Class of 2026', 'Proud of you', 'Cheers', 'Fun times', 'Laugh out loud'],
    kannada: ['ಶುಭ ವಿವಾಹ', 'ಮದುವೆ ಸಂಭ್ರಮ', 'ನಮ್ಮ ಮದುವೆ', 'ಸವಿ ನೆನಪುಗಳು', 'ನಮ್ಮ ಪ್ರೀತಿಯ ಕಥೆ', 'ಎಂದೆಂದಿಗೂ ನಿನ್ನವಳು', 'ಎಂದೆಂದಿಗೂ ನಿನ್ನವನು', 'ಜೊತೆಯಾಗಿ', 'ನಮ್ಮ ಸಂಭ್ರಮ', 'ಶುಭ ಸಮಾರಂಭ',
      'ಹುಟ್ಟುಹಬ್ಬದ ಶುಭಾಶಯಗಳು', 'ಪುಟ್ಟ ನಕ್ಷತ್ರ', 'ನಾಮಕರಣ', 'ತೊಟ್ಟಿಲು ಶಾಸ್ತ್ರ', 'ಸೀಮಂತ', 'ಅರಿಶಿನ ಶಾಸ್ತ್ರ', 'ಮೆಹೆಂದಿ', 'ಆರತಕ್ಷತೆ', 'ಮಾಂಗಲ್ಯ ಧಾರಣೆ', 'ಕನ್ಯಾದಾನ', 'ಸಪ್ತಪದಿ',
      'ಗೃಹ ಪ್ರವೇಶ', 'ನಿಶ್ಚಿತಾರ್ಥ', 'ಕುಟುಂಬ', 'ನಮ್ಮ ಕುಟುಂಬ', 'ಅಪ್ಪ ಅಮ್ಮ', 'ಪ್ರೀತಿ', 'ಒಲವು', 'ಸಂತಸದ ಕ್ಷಣಗಳು', 'ಧನ್ಯವಾದಗಳು', 'ಸ್ವಾಗತ', 'ಶುಭ ಹಾರೈಕೆಗಳು', 'ಹೊಸ ಬದುಕು',
      'ನನ್ನ ಜೀವ', 'ನೀನೇ ನನ್ನ ಪ್ರಪಂಚ', 'ಎರಡು ಮನಸ್ಸು ಒಂದು ಹೃದಯ', 'ಮುದ್ದು ಮಗು', 'ಅಜ್ಜ ಅಜ್ಜಿ', 'ಗೆಳೆತನ', 'ಸುಂದರ ಕ್ಷಣ'],
    pairs: ['Forever\nand always', 'Our Story\nchapter one', 'Mr & Mrs\nforever', 'Happy\nbirthday', 'Just\nmarried', 'Save the\ndate', 'Together\nis our favourite place', 'Love Story\nsince forever',
      'Little\nprince', 'Little\nprincess', 'Blessed\nnew beginnings', 'Pre wedding\ndiaries', 'Thank you\nfor being part of our day', 'Sweet\nmemories', 'Love\nis a beautiful thing', 'enjoy\nevery moment',
      'Two hearts\none love', 'Hello\nbaby', 'Make a\nwish', 'The\nwedding', 'Our\nfamily', 'With\nlove', 'Happily\never after', 'You &\nme', 'Shubha\nvivaha'],
  };
  const TCAT = () => [['wedding', 'Wedding'], ['prewed', 'Pre wedding'], ['engage', 'Engagement'], ['love', 'Love'], ['birthday', 'Birthday'], ['baby', 'Baby'], ['family', 'Family'], ['haldi', L('Shastra / Haldi', 'Rituals / Haldi')],
    ['anniv', 'Anniversary'], ['friends', L('Friends / trip', 'Friends / travel')], ['quotes', 'Quotes'], ['titles', 'Titles'], ['kannada', 'ಕನ್ನಡ'], ['pairs', L('2 line', '2 lines')]];
  const DEF = { wedding: 'script', prewed: 'sc2', engage: 'sc13', love: 'sign', birthday: 'fn3', baby: 'fn5', family: 'sf3', haldi: 'sc1', quotes: 'serif', anniv: 'sc4', friends: 'fn1', titles: 'sf0', kannada: 'kn', pairs: 'sf2' };
  const COUNT = Object.values(T).reduce((s, l) => s + l.length, 0);
  const SCAT = () => [['', L('Ella', 'All')], ['script', 'Script'], ['serif', 'Serif'], ['sans', 'Sans'], ['bold', 'Bold'], ['fun', 'Fun'], ['pair', L('Jodi font', 'Font pairs')], ['kn', 'ಕನ್ನಡ']];
  const shown = () => Object.keys(TEXT_PRESETS).filter(k => cat[k] !== 'hide');

  /* add a style (a pair = two texts that move together) */
  function add(key, words) {
    const p = TEXT_PRESETS[key], { W, H } = S.size; if (!p) return;
    if (!p.pair) { const it = makeText(key, W * .75, H * .4, H, words); if (it.w > W * .46) { it.size *= W * .46 / it.w; const c = fitText(it); it.x = c - it.w / 2; } addToSheet(it); return; }
    const [ka, kb, dy, dx] = p.pair, ws = (words || '').split('\n'), a = makeText(ka, W * .75, H * .36, H, ws[0] || undefined), b = makeText(kb, W * .75, 0, H, ws.length > 1 ? ws.slice(1).join(' ') : words ? '' : undefined);
    const fit = it => { if (it.w > W * .44) { it.size *= W * .44 / it.w; fitText(it); } }; fit(a); fit(b);
    a.x = W * .75 - a.w / 2 - dx * a.w; b.x = W * .75 - b.w / 2 + dx * a.w; b.y = a.y + a.h * dy; const g = uid(); a.grp = g; b.grp = g;
    const sp = curSp(); if (!sp) return toast('Modalu photos upload maadi athava + New sheet');
    snap(true); a.user = b.user = true; sp.items.push(a, b); S.sel = a.id; S.cur = sp.sid; renderAll();
  }
  /* ready words: into the selected text, or a new text in the chosen style */
  function words(text, group) {
    const it = selItem(), sp = curSp();
    if (it && it.kind === 'text' && sp) { snap(true); const c = fitText(it); it.text = text; fitText(it); it.x = c - it.w / 2; renderAll(); return; }
    let key = S.tstyle && TEXT_PRESETS[S.tstyle] ? S.tstyle : DEF[group] || 'script';
    if (/[\u0C80-\u0CFF]/.test(text) && !/^kn/.test(key)) key = 'kn';
    if (text.includes('\n') && !TEXT_PRESETS[key].pair) key = 'pr' + (text.length % PAIRS.length);
    add(key, text);
  }
  const btn = (k, p) => `<button data-tpre="${k}" class="${S.tstyle === k ? 'on' : ''}" title="${p.label}" style="font-family:'${p.font}';font-weight:${p.weight || 400};font-style:${p.italic ? 'italic' : 'normal'};letter-spacing:${(p.spacing || 0)}em;${p.upper ? 'text-transform:uppercase;' : ''}${p.fillOpacity === 0 ? 'color:transparent;-webkit-text-stroke:1px #444;' : ''}${/^#f/i.test(p.color) ? 'color:' + p.color + ';text-shadow:0 0 1px #0006;' : ''}">${p.pair ? p.text.split('\n').map((t, i) => `<span style="${i ? `font-family:'${TEXT_PRESETS[p.pair[1]].font}';display:block;font-size:.8em` : ''}">${t}</span>`).join('') : p.text.split('\n')[0]}</button>`;
  function panel(body) {
    const tab = S.txTab || 'styles', sc = S.tcat || '', tc = S.twcat || 'wedding', q = (S.tq || '').toLowerCase();
    const seg = `<div class="seg etabs"><button data-ttab="styles" class="${tab === 'styles' ? 'on' : ''}">${L('Styles', 'Styles')} (${shown().length})</button><button data-ttab="words" class="${tab === 'words' ? 'on' : ''}">${L('Trending texts', 'Trending texts')} (${COUNT})</button></div>`;
    if (tab === 'styles') body.innerHTML = seg + `<p class="hint">${L('Style click maadi = sheet-ge text. Aa style "Trending texts" click maadidaaga kooda barutte.', 'Click a style to add it. Trending texts are then added in that style too.')}</p>
      <div class="echips">${SCAT().map(([k, n]) => `<button class="fchip${sc === k ? ' on' : ''}" data-tcat="${k}">${n}</button>`).join('')}</div>
      <div class="presets">${shown().filter(k => !sc || cat[k] === sc).map(k => btn(k, TEXT_PRESETS[k])).join('')}</div>`;
    else {
      const list = q ? Object.entries(T).flatMap(([g, l]) => l.filter(t => t.toLowerCase().includes(q)).map(t => [g, t])) : T[tc].map(t => [tc, t]);
      body.innerHTML = seg + `<p class="hint">${L('Click = sheet-ge text. Sheet-alli text select maadi click maadidre aa text badalagutte.', 'Click to add. With a text selected on the sheet, its words change instead.')}</p>
        <input class="tq" data-tq placeholder="${L('Hudukiri… (love, birthday)', 'Search… (love, birthday)')}" value="${(S.tq || '').replace(/"/g, '&quot;')}">
        <div class="echips">${TCAT().map(([k, n]) => `<button class="fchip${!q && tc === k ? ' on' : ''}" data-twcat="${k}">${n} (${T[k].length})</button>`).join('')}</div>
        <div class="twords">${list.map(([g, t]) => `<button data-tw="${encodeURIComponent(t)}" data-twg="${g}">${t.replace(/\n/g, ' · ')}</button>`).join('') || `<p class="hint">${L('Sikkilla', 'Nothing found')}</p>`}</div>`;
    }
    body.querySelectorAll('[data-ttab]').forEach(b => b.onclick = () => { S.txTab = b.dataset.ttab; panel(body); });
    body.querySelectorAll('[data-tcat]').forEach(b => b.onclick = () => { S.tcat = b.dataset.tcat; panel(body); });
    body.querySelectorAll('[data-twcat]').forEach(b => b.onclick = () => { S.twcat = b.dataset.twcat; S.tq = ''; panel(body); });
    body.querySelectorAll('[data-tpre]').forEach(b => b.onclick = () => { S.tstyle = b.dataset.tpre; add(b.dataset.tpre); });
    body.querySelectorAll('[data-tw]').forEach(b => b.onclick = () => words(decodeURIComponent(b.dataset.tw), b.dataset.twg));
    const s = body.querySelector('[data-tq]'); if (s) s.oninput = () => { S.tq = s.value; const at = s.selectionStart; panel(body); const n = body.querySelector('[data-tq]'); n.focus(); n.setSelectionRange(at, at); };
  }
  return { panel, add, words, T, COUNT };
})();
