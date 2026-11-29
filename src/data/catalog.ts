import type {
  AccessoryStyle,
  AvatarConfig,
  CheekStyle,
  DrinkType,
  EmoteAction,
  EyeStyle,
  HairStyle,
  MiniGameType,
  MoodType,
  MusicTrackId,
  OpenWhenCategory,
  OutfitStyle,
  PetAccessory,
  PetBreed,
  TimeOfDay,
  WeatherType,
  WishCategory,
} from '../types/cafe';

export type MenuCategory = 'hot' | 'cold' | 'pastry';

export interface DrinkCatalogItem {
  id: DrinkType;
  name: string;
  category: MenuCategory;
  subtitle: string;
  prepSeconds: number;
  priceBeans: number;
  cupColor: string;
  liquidColor: string;
  foamColor: string;
  accentColor: string;
  isIced?: boolean;
  isPastry?: boolean;
  prepSteps: string[];
}

export const DRINKS_CATALOG: DrinkCatalogItem[] = [
  {
    id: 'espresso',
    name: 'Midnight Espresso',
    category: 'hot',
    subtitle: 'Bold single-origin dark roast with golden crema',
    prepSeconds: 3,
    priceBeans: 0,
    cupColor: '#3a231a',
    liquidColor: '#2d1810',
    foamColor: '#c48349',
    accentColor: '#f2a65a',
    prepSteps: ['Tamping roasted espresso...', 'Extracting golden crema under 9 bars...', 'Finishing demitasse cup...'],
  },
  {
    id: 'cappuccino',
    name: 'Velvet Cappuccino',
    category: 'hot',
    subtitle: 'Double shot espresso crowned with silky microfoam & cocoa dust',
    prepSeconds: 4,
    priceBeans: 0,
    cupColor: '#e8d7c5',
    liquidColor: '#6f4228',
    foamColor: '#f7ece0',
    accentColor: '#9c623e',
    prepSteps: ['Grinding dark roast beans...', 'Pulling rich espresso shot...', 'Steaming velvety foam & dusting cocoa...'],
  },
  {
    id: 'latte',
    name: 'Moonlight Oat Latte',
    category: 'hot',
    subtitle: 'Creamy steamed milk poured into a gentle heart swirl',
    prepSeconds: 4,
    priceBeans: 0,
    cupColor: '#d9b99b',
    liquidColor: '#8d5b3e',
    foamColor: '#fff5ea',
    accentColor: '#e08e45',
    prepSteps: ['Warming ceramic mug...', 'Pulling espresso...', 'Pouring steamed latte art heart...'],
  },
  {
    id: 'americano',
    name: 'Starlight Americano',
    category: 'hot',
    subtitle: 'Smooth double espresso lengthened with crisp hot spring water',
    prepSeconds: 3,
    priceBeans: 0,
    cupColor: '#4c3229',
    liquidColor: '#2a160f',
    foamColor: '#a66d3f',
    accentColor: '#d9b99b',
    prepSteps: ['Heating filtered water...', 'Pulling double espresso...', 'Layering rich dark crema...'],
  },
  {
    id: 'vanilla_latte',
    name: 'Madagascar Vanilla Latte',
    category: 'hot',
    subtitle: 'Sweet vanilla bean syrup swirled through espresso and warm foam',
    prepSeconds: 4,
    priceBeans: 0,
    cupColor: '#f4e6d8',
    liquidColor: '#a4704d',
    foamColor: '#fffaf3',
    accentColor: '#f2be79',
    prepSteps: ['Pumping Madagascar vanilla...', 'Pulling smooth espresso...', 'Swirling silky steamed milk...'],
  },
  {
    id: 'hot_chocolate',
    name: 'Spiced Hot Chocolate',
    category: 'hot',
    subtitle: 'Melted Belgian dark chocolate, cinnamon & toasted marshmallow',
    prepSeconds: 5,
    priceBeans: 0,
    cupColor: '#9e4738',
    liquidColor: '#422217',
    foamColor: '#f8eee6',
    accentColor: '#f2a65a',
    prepSteps: ['Melting dark chocolate ganache...', 'Whisking warm cinnamon milk...', 'Topping with toasted marshmallow...'],
  },
  {
    id: 'caramel_macchiato',
    name: 'Caramel Cloud Macchiato',
    category: 'hot',
    subtitle: 'Vanilla steamed milk layered with espresso & warm salted caramel',
    prepSeconds: 5,
    priceBeans: 0,
    cupColor: '#f0decb',
    liquidColor: '#a66232',
    foamColor: '#fff8ef',
    accentColor: '#e08e45',
    prepSteps: ['Frothing vanilla milk clouds...', 'Pouring espresso over foam...', 'Drizzling salted amber caramel...'],
  },
  {
    id: 'matcha_latte',
    name: 'Matcha Mist Latte',
    category: 'hot',
    subtitle: 'Ceremonial Uji matcha whisked into velvety oat foam',
    prepSeconds: 5,
    priceBeans: 0,
    cupColor: '#ebe4d8',
    liquidColor: '#5c8f58',
    foamColor: '#d9edd2',
    accentColor: '#7eb088',
    prepSteps: ['Sifting ceremonial matcha...', 'Bamboo-whisking emerald froth...', 'Folding warm oat microfoam...'],
  },
  {
    id: 'lavender_tea',
    name: 'Honey Lavender Tea',
    category: 'hot',
    subtitle: 'Soothing chamomile & lavender blossoms sweetened with raw honey',
    prepSeconds: 4,
    priceBeans: 0,
    cupColor: '#dfd3e8',
    liquidColor: '#c88c4b',
    foamColor: '#f2d9b6',
    accentColor: '#b38cc9',
    prepSteps: ['Steeping dried lavender buds...', 'Infusing wildflower chamomile...', 'Swirling golden blossom honey...'],
  },
  {
    id: 'strawberry_milkshake',
    name: 'Strawberry Milkshake',
    category: 'cold',
    subtitle: 'Sweet crushed berries blended with vanilla bean ice cream',
    prepSeconds: 6,
    priceBeans: 0,
    cupColor: '#f4d9df',
    liquidColor: '#e7879d',
    foamColor: '#fff7f8',
    accentColor: '#e55c78',
    isIced: true,
    prepSteps: ['Crushing ripe strawberries...', 'Blending with vanilla cream...', 'Swirling whipped cream & berry on top...'],
  },
  {
    id: 'iced_coffee',
    name: 'Amber Iced Coffee',
    category: 'cold',
    subtitle: 'Slow-steeped cold brew over crystal ice with caramel cream',
    prepSeconds: 4,
    priceBeans: 0,
    cupColor: '#c9e0ea',
    liquidColor: '#5d3824',
    foamColor: '#e5cbb1',
    accentColor: '#a8d1e7',
    isIced: true,
    prepSteps: ['Dropping crystal ice cubes...', 'Pouring slow-steeped cold brew...', 'Cascading sweet vanilla cream...'],
  },
  {
    id: 'butter_croissant',
    name: 'Flaky Butter Croissant',
    category: 'pastry',
    subtitle: 'Golden French pastry warmed in the café oven with sea salt butter',
    prepSeconds: 3,
    priceBeans: 0,
    cupColor: '#f5e8da',
    liquidColor: '#d98c45',
    foamColor: '#f2be79',
    accentColor: '#c86d3b',
    isPastry: true,
    prepSteps: ['Selecting a flaky pastry...', 'Toasting golden layers in the oven...', 'Plating warm on porcelain...'],
  },
  {
    id: 'cinnamon_roll',
    name: 'Warm Cinnamon Roll',
    category: 'pastry',
    subtitle: 'Soft spiced brioche swirl glazed with vanilla cream icing',
    prepSeconds: 5,
    priceBeans: 0,
    cupColor: '#f5e8da',
    liquidColor: '#9c5a32',
    foamColor: '#fff8ef',
    accentColor: '#e08e45',
    isPastry: true,
    prepSteps: ['Warming brioche cinnamon swirl...', 'Melting vanilla bean glaze...', 'Dusting sweet Ceylon cinnamon...'],
  },
  {
    id: 'strawberry_shortcake',
    name: 'Midnight Strawberry Cake',
    category: 'pastry',
    subtitle: 'Fluffy sponge slice layered with whipped cream & fresh berries',
    prepSeconds: 6,
    priceBeans: 0,
    cupColor: '#f5e8da',
    liquidColor: '#f7d7d9',
    foamColor: '#ffffff',
    accentColor: '#e55c78',
    isPastry: true,
    prepSteps: ['Slicing chilled vanilla sponge...', 'Piping fresh whipped cream...', 'Crowning with glazed strawberry...'],
  },
];

export interface SpotifyPreset {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  emoji: string;
}

export const SPOTIFY_PRESETS: SpotifyPreset[] = [
  {
    id: 'sp_lofi_girl',
    title: 'Lofi Girl — Beats to Relax',
    subtitle: 'Classic midnight rainy window beats',
    url: 'https://open.spotify.com/playlist/0vvXsWCC9xrXsKd4FyS8kM',
    emoji: '🎧',
  },
  {
    id: 'sp_lofi_beats',
    title: 'Spotify Lo-Fi Beats',
    subtitle: 'Soft instrumental chill & warm keys',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    emoji: '🌧️',
  },
  {
    id: 'sp_jazz_vibes',
    title: 'Jazz Vibes',
    subtitle: 'Smooth espresso bar jazz-hop groove',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX0SM0LYsmbMT',
    emoji: '🎷',
  },
  {
    id: 'sp_jazz_classics',
    title: 'Jazz Classics',
    subtitle: 'Timeless late-night candlelit jazz',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXbITWG1ZJKYt',
    emoji: '🕯️',
  },
  {
    id: 'sp_deep_focus',
    title: 'Deep Focus',
    subtitle: 'Dreamy atmospheric ambient soundscape',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ',
    emoji: '🌙',
  },
];

export interface WeatherPreset {
  id: WeatherType;
  label: string;
  emoji: string;
  description: string;
  rainScale: number;
}

export const WEATHER_PRESETS: WeatherPreset[] = [
  {
    id: 'gentle_rain',
    label: 'Gentle Rain',
    emoji: '🌧️',
    description: 'Soft steady raindrops against the café glass',
    rainScale: 1,
  },
  {
    id: 'thunderstorm',
    label: 'Thunderstorm',
    emoji: '⛈️',
    description: 'Heavy midnight downpour with distant warm thunder & flashes',
    rainScale: 1.55,
  },
  {
    id: 'wind',
    label: 'Breezy Night',
    emoji: '🍃',
    description: 'Soft autumn gusts carrying drifting leaves across the terrace',
    rainScale: 0.15,
  },
  {
    id: 'snowfall',
    label: 'Midnight Snow',
    emoji: '❄️',
    description: 'Quiet drifting snowflakes beyond the warm windows',
    rainScale: 0,
  },
  {
    id: 'starry_clear',
    label: 'Starry Clear',
    emoji: '🌠',
    description: 'Clear midnight sky with twinkling stars & shooting stars',
    rainScale: 0,
  },
  {
    id: 'cozy_fog',
    label: 'Harbour Mist',
    emoji: '🌫️',
    description: 'Dreamy drifting fog & soft drizzle around the terrace lights',
    rainScale: 0.35,
  },
];

export const TIME_OF_DAY_OPTIONS: Array<{
  id: TimeOfDay;
  label: string;
  emoji: string;
  skyTop: number;
  skyBottom: number;
  tintOverlay: number;
  tintAlpha: number;
}> = [
  { id: 'sunrise', label: 'Sunrise', emoji: '🌅', skyTop: 0x2c2348, skyBottom: 0xd98468, tintOverlay: 0xffb38a, tintAlpha: 0.08 },
  { id: 'morning', label: 'Morning', emoji: '☀️', skyTop: 0x4573a8, skyBottom: 0x9ec6e8, tintOverlay: 0xfff5e0, tintAlpha: 0.05 },
  { id: 'afternoon', label: 'Afternoon', emoji: '🌤️', skyTop: 0x3a6499, skyBottom: 0x7ba7d4, tintOverlay: 0xffecd1, tintAlpha: 0.04 },
  { id: 'sunset', label: 'Sunset', emoji: '🌇', skyTop: 0x1d1c42, skyBottom: 0xc86352, tintOverlay: 0xff8a65, tintAlpha: 0.12 },
  { id: 'evening', label: 'Evening', emoji: '🌆', skyTop: 0x101836, skyBottom: 0x2a325c, tintOverlay: 0x1a244d, tintAlpha: 0.08 },
  { id: 'midnight', label: 'Midnight', emoji: '🌙', skyTop: 0x080c19, skyBottom: 0x132044, tintOverlay: 0x091024, tintAlpha: 0.02 },
];

export interface GiftItem {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export const VIRTUAL_GIFTS: GiftItem[] = [
  { id: 'gift_rose', name: 'Velvet Rose', emoji: '🌹', description: 'A midnight rose for your table' },
  { id: 'gift_scarf', name: 'Warm Knit Scarf', emoji: '🧣', description: 'Wrapped in warmth across the miles' },
  { id: 'gift_vinyl', name: 'Rainy Day Vinyl', emoji: '💿', description: 'Our favorite late-night soundtrack' },
  { id: 'gift_chocolate', name: 'Truffle Box', emoji: '🍫', description: 'Sweet dark chocolate bites' },
  { id: 'gift_stars', name: 'Jar of Starlight', emoji: '✨', description: 'Little wishes saved for us' },
  { id: 'gift_bear', name: 'Pocket Teddy', emoji: '🧸', description: 'To hug whenever I am asleep' },
  { id: 'gift_book', name: 'Poetry Paperback', emoji: '📖', description: 'Dog-eared pages for quiet nights' },
  { id: 'gift_plushie', name: 'Miso Cat Plush', emoji: '🐱', description: 'A soft little companion for your shelf' },
];

export const QUICK_MESSAGES: string[] = [
  'I miss you so much',
  'Come sit by the window with me',
  'Let’s play a game!',
  'Coffee?',
  'Sending hugs 🫂',
  'Goodnight, my favorite person',
  'I love you ♡',
  'Look at the stars outside',
];

export interface SpecialActionDef {
  id: EmoteAction;
  label: string;
  emoji: string;
  toastText: string;
  accent: string;
  requiresProximity?: boolean;
}

export const SPECIAL_ACTIONS: SpecialActionDef[] = [
  { id: 'hug', label: 'Hug', emoji: '🫂', toastText: 'sent you a warm hug', accent: '#f2a65a', requiresProximity: true },
  { id: 'hold_hands', label: 'Hold Hands', emoji: '🤝', toastText: 'held your hand gently', accent: '#f2be79', requiresProximity: true },
  { id: 'kiss', label: 'Kiss', emoji: '💋', toastText: 'gave you a sweet kiss', accent: '#e57c85', requiresProximity: true },
  { id: 'blow_kiss', label: 'Blow Kiss', emoji: '😘', toastText: 'blew a kiss across the café', accent: '#f28ca6' },
  { id: 'wave', label: 'Wave', emoji: '👋', toastText: 'waved hello across the café', accent: '#7eb088' },
  { id: 'dance', label: 'Dance', emoji: '💃', toastText: 'danced to the midnight rhythm with you', accent: '#f2a65a', requiresProximity: true },
  { id: 'high_five', label: 'High-Five', emoji: '🙌', toastText: 'gave you a high-five!', accent: '#ffd875', requiresProximity: true },
  { id: 'sit_together', label: 'Sit Together', emoji: '🪑', toastText: 'came to sit right beside you', accent: '#d9b99b' },
  { id: 'shoulder_to_shoulder', label: 'Lean Close', emoji: '💞', toastText: 'leaned shoulder-to-shoulder with you', accent: '#e57c85', requiresProximity: true },
  { id: 'laugh', label: 'Laugh', emoji: '😂', toastText: 'laughed happily', accent: '#ffd875' },
  { id: 'cry', label: 'Tear Up', emoji: '🥹', toastText: 'got softly emotional', accent: '#85b3e8' },
  { id: 'sleep', label: 'Sleepy', emoji: '😴', toastText: 'dozed off cozily', accent: '#b38cc9' },
  { id: 'coffee', label: 'Coffee', emoji: '☕', toastText: 'raised a steaming cup to you', accent: '#d9b99b' },
  { id: 'heart', label: 'Heart', emoji: '💕', toastText: 'sent a glowing heart', accent: '#f28ca6' },
];

export const MOOD_OPTIONS: Array<{ id: MoodType; label: string; emoji: string; color: string }> = [
  { id: 'happy', label: 'Happy', emoji: '😊', color: '#ffd875' },
  { id: 'relaxed', label: 'Relaxed', emoji: '😌', color: '#7eb088' },
  { id: 'missing_you', label: 'Missing You', emoji: '🥺', color: '#f28ca6' },
  { id: 'excited', label: 'Excited', emoji: '✨', color: '#f2a65a' },
  { id: 'need_company', label: 'Need Company', emoji: '🫂', color: '#d9b99b' },
  { id: 'tired', label: 'Tired', emoji: '🥱', color: '#85b3e8' },
  { id: 'stressed', label: 'Stressed', emoji: '😮‍💨', color: '#e57c85' },
  { id: 'not_great', label: 'Not Feeling Great', emoji: '🌧️', color: '#9cc4f2' },
];

export const OPEN_WHEN_CATEGORIES: Array<{ id: OpenWhenCategory; label: string; emoji: string }> = [
  { id: 'miss_me', label: 'Open when you miss me', emoji: '💌' },
  { id: 'sad', label: 'Open when you’re sad', emoji: '🌧️' },
  { id: 'cant_sleep', label: 'Open when you cannot sleep', emoji: '🌙' },
  { id: 'bad_day', label: 'Open when you’ve had a bad day', emoji: '☕' },
  { id: 'motivation', label: 'Open when you need motivation', emoji: '✨' },
  { id: 'happy', label: 'Open when you’re happy', emoji: '🌻' },
  { id: 'birthday', label: 'Open on your birthday', emoji: '🎂' },
  { id: 'meet_again', label: 'Open when we meet again', emoji: '🚂' },
];

export const STARGAZING_PROMPTS: string[] = [
  'Where would we go if we could travel anywhere together tomorrow?',
  'What is your favorite quiet memory with me so far?',
  'What should we do first when we meet next between Sangli and Pune?',
  'What is one dream experience you want us to share under the stars?',
  'If we named a constellation after us tonight, what shape would it be?',
];

export interface CookingRecipeDef {
  id: string;
  name: string;
  emoji: string;
  ingredients: string[];
  steps: string[];
  rewardCoins: number;
  unlockCost: number;
}

export const COOKING_RECIPES: CookingRecipeDef[] = [
  {
    id: 'pizza',
    name: 'Midnight Woodfired Pizza',
    emoji: '🍕',
    ingredients: ['Dough', 'Tomato Sauce', 'Mozzarella', 'Basil'],
    steps: ['Stretch Dough', 'Spread Sauce & Cheese', 'Bake in Oven', 'Slice & Serve'],
    rewardCoins: 20,
    unlockCost: 0,
  },
  {
    id: 'pasta',
    name: 'Creamy Garlic Pasta',
    emoji: '🍝',
    ingredients: ['Penne', 'Garlic Cream', 'Parmesan', 'Herbs'],
    steps: ['Boil Pasta', 'Simmer Garlic Sauce', 'Toss Together', 'Plate Warm'],
    rewardCoins: 20,
    unlockCost: 0,
  },
  {
    id: 'pancakes',
    name: 'Honey Butter Pancakes',
    emoji: '🥞',
    ingredients: ['Flour', 'Milk & Egg', 'Maple Honey', 'Berries'],
    steps: ['Whisk Batter', 'Flip on Griddle', 'Stack High', 'Drizzle & Serve'],
    rewardCoins: 18,
    unlockCost: 0,
  },
  {
    id: 'burgers',
    name: 'Brioche Café Burgers',
    emoji: '🍔',
    ingredients: ['Brioche Bun', 'Patty', 'Cheddar', 'Crispy Lettuce'],
    steps: ['Toast Buns', 'Sear Patty', 'Melt Cheese', 'Assemble & Serve'],
    rewardCoins: 22,
    unlockCost: 25,
  },
  {
    id: 'cookies',
    name: 'Sea Salt Choco Cookies',
    emoji: '🍪',
    ingredients: ['Brown Butter', 'Choco Chips', 'Dough', 'Sea Salt'],
    steps: ['Cream Butter', 'Fold Chocolate', 'Bake Golden', 'Cool & Share'],
    rewardCoins: 18,
    unlockCost: 20,
  },
  {
    id: 'sandwiches',
    name: 'Toasted Club Sandwiches',
    emoji: '🥪',
    ingredients: ['Sourdough', 'Pesto', 'Tomato', 'Avocado'],
    steps: ['Spread Pesto', 'Layer Slices', 'Grill Golden', 'Cut & Plate'],
    rewardCoins: 18,
    unlockCost: 20,
  },
  {
    id: 'cupcakes',
    name: 'Strawberry Velvet Cupcakes',
    emoji: '🧁',
    ingredients: ['Vanilla Sponge', 'Berry Puree', 'Frosting', 'Sprinkles'],
    steps: ['Mix Sponge', 'Bake Cupcakes', 'Pipe Swirl Frosting', 'Decorate & Serve'],
    rewardCoins: 25,
    unlockCost: 30,
  },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
  rewardCoins: number;
  hidden?: boolean;
}

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  { id: 'first_coffee', title: 'First Coffee Together', description: 'Order and enjoy a drink at The Midnight Café', emoji: '☕', rewardCoins: 15 },
  { id: 'first_midnight_visit', title: 'First Midnight Visit', description: 'Step inside your private two-person café', emoji: '🌙', rewardCoins: 15 },
  { id: 'first_game_won', title: 'First Game Won', description: 'Win any game in the Midnight Arcade', emoji: '🏆', rewardCoins: 20 },
  { id: 'ten_games_played', title: 'Arcade Regulars', description: 'Play 10 mini-game sessions together', emoji: '🕹️', rewardCoins: 35 },
  { id: 'first_letter', title: 'First Letter Sent', description: 'Send a heartfelt Open When letter', emoji: '💌', rewardCoins: 20 },
  { id: 'first_memory', title: 'First Memory Added', description: 'Pin your first photograph to the Memories Wall', emoji: '📸', rewardCoins: 20 },
  { id: 'first_stargaze', title: 'First Stargazing Session', description: 'Watch the starry terrace sky together', emoji: '🌠', rewardCoins: 20 },
  { id: 'first_movie_night', title: 'First Movie Night', description: 'Start a synchronized movie in the Private Movie Room', emoji: '🎬', rewardCoins: 25 },
  { id: 'first_expansion', title: 'First Café Expansion', description: 'Unlock a new secret wing or expansion in your café', emoji: '🗝️', rewardCoins: 30 },
  { id: 'first_virtual_trip', title: 'Sangli ↔ Pune Express', description: 'Complete a virtual train journey between Sangli and Pune', emoji: '🚂', rewardCoins: 25 },
  { id: 'rainy_soulmates', title: 'Rainy Window Soulmates', description: 'Sit together by the rainy window corner', emoji: '🌧️', rewardCoins: 25, hidden: true },
  { id: 'master_chefs', title: 'Midnight Master Chefs', description: 'Cook a full recipe together in Cook Together', emoji: '👩‍🍳', rewardCoins: 30, hidden: true },
];

export interface CafeExpansionDef {
  id: string;
  name: string;
  description: string;
  costCoins: number;
  emoji: string;
}

export const CAFE_EXPANSIONS: CafeExpansionDef[] = [
  { id: 'secret_library', name: 'Secret Library Wing', description: 'Unlock the quiet East book nook & shared reading notes', costCoins: 35, emoji: '📚' },
  { id: 'secret_garden', name: 'Secret Moonlight Garden', description: 'Unlock blossoms, fountain & fireflies off the terrace', costCoins: 45, emoji: '🌿' },
  { id: 'movie_room', name: 'Private Movie Room', description: 'Unlock the velvet cinema room with synchronized playback', costCoins: 50, emoji: '🎬' },
  { id: 'rooftop_upgrade', name: 'Golden Rooftop Canopy', description: 'Extra hanging terrace lanterns & cozy awning glow', costCoins: 30, emoji: '🏮' },
  { id: 'railway_decor', name: 'Sangli–Pune Railway Keepsakes', description: 'Vintage brass clock & express memorabilia', costCoins: 25, emoji: '🚂' },
];

export interface DailyPromptSet {
  question: string;
  challenge: string;
  starter: string;
}

export const DAILY_PROMPTS: DailyPromptSet[] = [
  {
    question: 'What was the quietest, happiest moment of your day today?',
    challenge: 'Share a tiny photo or describe one thing near you right now that reminded you of us.',
    starter: 'If we could open that café terrace door into any city tonight, where would we walk out into?',
  },
  {
    question: 'What song felt like the soundtrack to your week so far?',
    challenge: 'Order your partner’s favorite virtual drink at the coffee counter and add a sweet note.',
    starter: 'Describe a rainy Sunday morning we will spend together someday in detail.',
  },
  {
    question: 'What is a favorite memory of us that still makes you smile out of nowhere?',
    challenge: 'Sit together by the rainy window for a minute and type three words you appreciate about each other.',
    starter: 'What new ritual should we add to our long-distance evenings?',
  },
  {
    question: 'When did you miss me the most today?',
    challenge: 'Upload a candid or cozy snapshot to the Memories Wall with a little caption.',
    starter: 'If our relationship were a cozy indie game, what would our two-player special move be?',
  },
  {
    question: 'What is something small I do that always makes you feel loved?',
    challenge: 'Play a round of any mini-game together tonight—loser owes the winner a voice cassette!',
    starter: 'What book, movie, or cozy café drink feels most like our vibe?',
  },
  {
    question: 'If we were sitting in this real café across from each other right now, what would you say first?',
    challenge: 'Send a surprise virtual gift in chat and write why you chose it.',
    starter: 'Pick one midnight snack we’d share on the terrace under the stars.',
  },
  {
    question: 'What are you most excited for the next time we’re together between Sangli and Pune?',
    challenge: 'Add one custom question about us to Couple Trivia!',
    starter: 'Tell each other one dream or goal for the next six months.',
  },
  {
    question: 'What smell or sound immediately comforts you on a tiring night?',
    challenge: 'Send a warm hug & a kiss in the café and swap your favorite goodnight wish.',
    starter: 'Design our dream cozy apartment corner together—what goes in it?',
  },
];

export interface DefaultTriviaPrompt {
  question: string;
  options: string[];
  correctIndex: number | null;
  category: string;
}

export const DEFAULT_TRIVIA_QUESTIONS: DefaultTriviaPrompt[] = [
  {
    question: 'On a rainy midnight date, which café drink would I pick first?',
    options: ['Velvet Cappuccino', 'Spiced Hot Chocolate', 'Midnight Espresso', 'Amber Iced Coffee'],
    correctIndex: null,
    category: 'Tastes',
  },
  {
    question: 'Where in The Midnight Café do I like sitting with you the most?',
    options: ['By the Rainy Window', 'Outdoor Starry Terrace', 'Warm Fireplace Table', 'Secret Library'],
    correctIndex: null,
    category: 'Atmosphere',
  },
  {
    question: 'What is my ideal late-night comfort activity together?',
    options: ['Deep talk until 2 AM', 'Playing arcade games', 'Movie night & popcorn', 'Stargazing on the terrace'],
    correctIndex: null,
    category: 'Us',
  },
  {
    question: 'Which keepsake gift from the café feels most like me?',
    options: ['Velvet Rose 🌹', 'Rainy Day Vinyl 💿', 'Jar of Starlight ✨', 'Pocket Teddy 🧸'],
    correctIndex: null,
    category: 'Vibes',
  },
  {
    question: 'What’s the first thing we’ll do when the train arrives between Sangli & Pune?',
    options: ['Long tight hug', 'Grab real coffee together', 'Go on a midnight walk', 'All of the above!'],
    correctIndex: null,
    category: 'Distance',
  },
];

export interface UnlockableItem {
  id: string;
  name: string;
  category: 'wall' | 'table' | 'accessory' | 'music' | 'wallpaper' | 'floor';
  description: string;
  costBeans: number;
  previewEmoji: string;
}

export const UNLOCKABLE_ITEMS: UnlockableItem[] = [
  { id: 'decor_warm_candles', name: 'Warm Beeswax Candles', category: 'wall', description: 'Soft golden candlelight along the café sills', costBeans: 0, previewEmoji: '🕯️' },
  { id: 'decor_fairy_lights', name: 'Golden Fairy Lights', category: 'wall', description: 'Twinkling warm string bulbs across the beams and terrace', costBeans: 25, previewEmoji: '✨' },
  { id: 'decor_fireplace_cat', name: 'Hearth Cozy Cushion', category: 'wall', description: 'Extra fireside warmth beside the hearth', costBeans: 20, previewEmoji: '🔥' },
  { id: 'decor_extra_plants', name: 'Hanging Ivy & Monstera', category: 'wall', description: 'Lush botanical greenery framing the rainy windows', costBeans: 20, previewEmoji: '🪴' },
  { id: 'table_brass_candle', name: 'Brass Table Candle', category: 'table', description: 'Classic warm flicker on every café table', costBeans: 0, previewEmoji: '🕯️' },
  { id: 'table_rose_vase', name: 'Crimson Rose Vase', category: 'table', description: 'Fresh roses in a tiny ceramic pitcher', costBeans: 15, previewEmoji: '🌹' },
  { id: 'table_croissant_plate', name: 'Pastry & Croissant Plate', category: 'table', description: 'Warm butter croissants ready to share', costBeans: 25, previewEmoji: '🥐' },
  { id: 'table_amber_lamp', name: 'Tiffany Amber Lamp', category: 'table', description: 'Stained-glass warm glow on the wood grain', costBeans: 35, previewEmoji: '🏮' },
  { id: 'wall_brick', name: 'Classic Café Brick', category: 'wallpaper', description: 'Warm exposed brick & wood wainscoting', costBeans: 0, previewEmoji: '🧱' },
  { id: 'wall_sage', name: 'Sage Botanical Plaster', category: 'wallpaper', description: 'Soft muted olive walls with cream trim', costBeans: 25, previewEmoji: '🌿' },
  { id: 'wall_midnight', name: 'Midnight Velvet Panel', category: 'wallpaper', description: 'Deep indigo wainscoting with gold molding', costBeans: 30, previewEmoji: '🌌' },
  { id: 'floor_oak', name: 'Warm Heritage Oak', category: 'floor', description: 'Classic staggered espresso planks', costBeans: 0, previewEmoji: '🪵' },
  { id: 'floor_checker', name: 'Vintage Bistro Tile', category: 'floor', description: 'Cream & walnut checkerboard café tiles', costBeans: 25, previewEmoji: '🏁' },
  { id: 'acc_none', name: 'No Accessory', category: 'accessory', description: 'Classic clean silhouette', costBeans: 0, previewEmoji: '✨' },
  { id: 'acc_glasses', name: 'Round Reading Glasses', category: 'accessory', description: 'Cozy bookish spectacles', costBeans: 0, previewEmoji: '👓' },
  { id: 'acc_sunglasses', name: 'Midnight Shades', category: 'accessory', description: 'Cool tinted terrace frames', costBeans: 0, previewEmoji: '🕶️' },
  { id: 'acc_beret', name: 'Painter’s Beret', category: 'accessory', description: 'Velvet autumn café beret', costBeans: 0, previewEmoji: '🎨' },
  { id: 'acc_beanie', name: 'Ribbed Knit Beanie', category: 'accessory', description: 'Warm wool beanie for terrace nights', costBeans: 0, previewEmoji: '🧶' },
  { id: 'acc_scarf', name: 'Plaid Winter Scarf', category: 'accessory', description: 'Snuggly scarf tucked around the collar', costBeans: 0, previewEmoji: '🧣' },
  { id: 'acc_cat_ears', name: 'Cozy Cat Ear Headband', category: 'accessory', description: 'Playful pixel kitty ears', costBeans: 0, previewEmoji: '🐱' },
  { id: 'acc_headphones', name: 'Lo-Fi Studio Headphones', category: 'accessory', description: 'Always tuned to midnight beats', costBeans: 0, previewEmoji: '🎧' },
  { id: 'acc_hair_bow', name: 'Velvet Hair Ribbon', category: 'accessory', description: 'Sweet satin bow tucked in your hair', costBeans: 0, previewEmoji: '🎀' },
  { id: 'acc_crown', name: 'Starlight Crown', category: 'accessory', description: 'Golden midnight tiara for two', costBeans: 20, previewEmoji: '👑' },
  { id: 'track_midnight', name: 'Midnight Rain (Lo-Fi)', category: 'music', description: 'Warm Rhodes chords & raindrop keys', costBeans: 0, previewEmoji: '🌧️' },
  { id: 'track_waltz', name: 'Espresso Waltz', category: 'music', description: 'Gentle jazz-chord café groove', costBeans: 15, previewEmoji: '☕' },
  { id: 'track_terrace', name: 'Terrace Stars', category: 'music', description: 'Dreamy late-night balcony chords', costBeans: 20, previewEmoji: '🌙' },
];

export const SKIN_TONES = [
  '#fce2d2', '#f7d7c4', '#f0c2a0', '#e3ad84', '#d89b72',
  '#c48157', '#b3714b', '#8f5637', '#7b482f', '#522e1d',
];

export const HAIR_COLORS = [
  '#1b120e', '#231712', '#4a2b1d', '#704129', '#8c5332', '#c88c4b',
  '#e2bf85', '#9e3a34', '#c85a6f', '#263859', '#524175', '#e2dad3',
];

export const OUTFIT_COLORS = [
  '#b85d3b', '#4d6f5d', '#344c7a', '#8c4452', '#c98845', '#6e4e6e',
  '#584439', '#d49d7a', '#29354d', '#7c3932', '#547a73', '#d8c3ab',
];

export const BOTTOM_COLORS = ['#1d294d', '#2f2522', '#483b33', '#2d4039', '#3a2b42', '#171821', '#694f3d', '#3e4d63'];
export const EYE_COLORS = ['#1b110d', '#3d2419', '#4a6b53', '#34588c', '#6e4d82', '#9c6230'];
export const ACCESSORY_COLORS = ['#c8534b', '#e08e45', '#3b618c', '#4d735e', '#8e456e', '#d9a452', '#2b2421', '#f0dfd1'];

export const EYE_STYLES: { id: EyeStyle; label: string }[] = [
  { id: 'bright', label: 'Bright' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'sleepy', label: 'Cozy' },
  { id: 'wink', label: 'Wink' },
];

export const CHEEK_STYLES: { id: CheekStyle; label: string }[] = [
  { id: 'rosy', label: 'Rosy Blush' },
  { id: 'freckles', label: 'Freckles' },
  { id: 'none', label: 'Clean' },
];

export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'soft_waves', label: 'Soft Waves' },
  { id: 'short_crop', label: 'Short Crop' },
  { id: 'messy_bun', label: 'Cozy Bun' },
  { id: 'bob_cut', label: 'Classic Bob' },
  { id: 'curly_fluff', label: 'Curly Fluff' },
  { id: 'long_straight', label: 'Long & Sleek' },
  { id: 'side_part', label: 'Side Swept' },
  { id: 'twin_tails', label: 'Twin Tails' },
  { id: 'ponytail', label: 'Ponytail' },
];

export const OUTFIT_STYLES: { id: OutfitStyle; label: string }[] = [
  { id: 'knit_sweater', label: 'Knit Sweater' },
  { id: 'cardigan', label: 'Warm Cardigan' },
  { id: 'hoodie', label: 'Oversized Hoodie' },
  { id: 'barista_apron', label: 'Café Apron' },
  { id: 'turtleneck', label: 'Turtleneck' },
  { id: 'denim_jacket', label: 'Denim Jacket' },
  { id: 'flannel', label: 'Cozy Flannel' },
  { id: 'blazer_vest', label: 'Preppy Vest' },
];

export const ACCESSORY_OPTIONS: { id: AccessoryStyle; unlockId: string; label: string }[] = [
  { id: 'none', unlockId: 'acc_none', label: 'None' },
  { id: 'glasses', unlockId: 'acc_glasses', label: 'Glasses' },
  { id: 'sunglasses', unlockId: 'acc_sunglasses', label: 'Shades' },
  { id: 'beret', unlockId: 'acc_beret', label: 'Beret' },
  { id: 'beanie', unlockId: 'acc_beanie', label: 'Beanie' },
  { id: 'scarf', unlockId: 'acc_scarf', label: 'Scarf' },
  { id: 'cat_ears', unlockId: 'acc_cat_ears', label: 'Cat Ears' },
  { id: 'headphones', unlockId: 'acc_headphones', label: 'Headphones' },
  { id: 'hair_bow', unlockId: 'acc_hair_bow', label: 'Hair Bow' },
  { id: 'crown', unlockId: 'acc_crown', label: 'Crown' },
];

export const MUSIC_TRACKS: { id: MusicTrackId; title: string; file: string; subtitle: string }[] = [
  { id: 'track_midnight', title: 'Midnight Rain', file: '/audio/music-midnight.wav', subtitle: 'Soft Rhodes & rain' },
  { id: 'track_waltz', title: 'Espresso Waltz', file: '/audio/music-waltz.wav', subtitle: 'Warm café chords' },
  { id: 'track_terrace', title: 'Terrace Stars', file: '/audio/music-terrace.wav', subtitle: 'Dreamy night sky' },
];

export const DEFAULT_AVATAR: AvatarConfig = {
  skinTone: '#f0c2a0',
  hairStyle: 'soft_waves',
  hairColor: '#3b2318',
  outfitStyle: 'knit_sweater',
  outfitColor: '#b85d3b',
  bottomColor: '#1d294d',
  accessory: 'none',
  eyeColor: '#1b110d',
  eyeStyle: 'bright',
  cheekStyle: 'rosy',
  accessoryColor: '#c8534b',
};

export const MINI_GAMES_META: {
  id: MiniGameType;
  title: string;
  subtitle: string;
  emoji: string;
  rewardBeans: number;
}[] = [
  { id: 'tic_tac_toe', title: 'Latte Tic-Tac-Toe', subtitle: 'Classic 3×3 tabletop duel with espresso & moon markers', emoji: '☕', rewardBeans: 10 },
  { id: 'connect_four', title: 'Connect Four', subtitle: 'Drop caramel & dark-roast tokens into the mahogany board', emoji: '🟠', rewardBeans: 15 },
  { id: 'rock_paper_scissors', title: 'Rock Paper Scissors', subtitle: 'Secret simultaneous picks & best-of-5 café rounds', emoji: '✌️', rewardBeans: 10 },
  { id: 'word_guess', title: 'Midnight Word Guess', subtitle: 'Guess cozy hidden words or set custom words for each other', emoji: '🔤', rewardBeans: 15 },
  { id: 'memory_match', title: 'Memory Matching', subtitle: 'Flip matching café cards turn-by-turn across the table', emoji: '🃏', rewardBeans: 15 },
  { id: 'couple_trivia', title: 'Couple Trivia', subtitle: 'Answer questions about each other & add custom questions', emoji: '💛', rewardBeans: 20 },
  { id: 'bowling', title: 'Midnight Bowling', subtitle: 'Aim & power-roll down the candlelit oak lane', emoji: '🎳', rewardBeans: 18 },
  { id: 'rhythm_battle', title: 'Rhythm Battle', subtitle: 'Tap falling lo-fi notes on beat & beat your partner’s combo', emoji: '🎵', rewardBeans: 20 },
  { id: 'cook_together', title: 'Cook Together', subtitle: 'Cooperate in the café kitchen across 7 unlockable recipes', emoji: '👩‍🍳', rewardBeans: 25 },
  { id: 'fishing', title: 'Moonlit Pond Fishing', subtitle: 'Cast your line in the garden pond & catch rare night fish', emoji: '🎣', rewardBeans: 18 },
  { id: 'kart_racing', title: 'Espresso Kart Racing', subtitle: '3-lap miniature rooftop track sprint with boost pads', emoji: '🏎️', rewardBeans: 20 },
  { id: 'claw_machine', title: 'Cozy Claw Machine', subtitle: 'Time the claw drop to win adorable plushies for your shelf', emoji: '🧸', rewardBeans: 15 },
  { id: 'pictionary', title: 'Café Pictionary', subtitle: 'Draw secret prompts live on canvas while your partner guesses', emoji: '🎨', rewardBeans: 18 },
  { id: 'dots_and_boxes', title: 'Dots & Boxes', subtitle: 'Claim edges & close boxes in classic tabletop strategy', emoji: '🟦', rewardBeans: 15 },
  { id: 'battleship', title: 'Starlight Battleship', subtitle: 'Place secret ships & fire coordinated salvos across the 6×6 sea', emoji: '🚢', rewardBeans: 20 },
];

export const PET_BREEDS: Array<{ id: PetBreed; label: string; furColor: string; accentColor: string }> = [
  { id: 'ginger_tabby', label: 'Ginger Tabby', furColor: '#e08a43', accentColor: '#c86d3b' },
  { id: 'tuxedo', label: 'Tuxedo Cat', furColor: '#242733', accentColor: '#f5e8da' },
  { id: 'calico', label: 'Calico', furColor: '#f5e8da', accentColor: '#d97a45' },
  { id: 'snow_ragdoll', label: 'Snow Ragdoll', furColor: '#efe7df', accentColor: '#9c8b7e' },
  { id: 'midnight_void', label: 'Midnight Void', furColor: '#191a24', accentColor: '#f2a65a' },
];

export const PET_ACCESSORIES: Array<{ id: PetAccessory; label: string; emoji: string }> = [
  { id: 'none', label: 'None', emoji: '✨' },
  { id: 'red_ribbon', label: 'Velvet Ribbon', emoji: '🎀' },
  { id: 'tiny_bell', label: 'Brass Bell', emoji: '🔔' },
  { id: 'knit_scarf', label: 'Knit Scarf', emoji: '🧣' },
  { id: 'flower_crown', label: 'Flower Crown', emoji: '🌸' },
];

export const WISH_CATEGORIES: Array<{ id: WishCategory; label: string; emoji: string; color: string }> = [
  { id: 'places', label: 'Places to Visit', emoji: '🗺️', color: '#f6e4b8' },
  { id: 'restaurants', label: 'Restaurants to Try', emoji: '🍜', color: '#f7d6cb' },
  { id: 'dates', label: 'Future Dates', emoji: '🕯️', color: '#ead8f2' },
  { id: 'activities', label: 'Activities to Do', emoji: '🎡', color: '#d5eadb' },
  { id: 'travel', label: 'Travel Ideas', emoji: '🚂', color: '#d4e6f7' },
  { id: 'buy', label: 'Things to Buy', emoji: '🛍️', color: '#fbe6c8' },
  { id: 'goals', label: 'Personal Goals', emoji: '🌟', color: '#f4ebc8' },
];

export const SANGLI_PUNE_ROUTE = {
  cityA: { name: 'Sangli, Maharashtra', short: 'Sangli', x: 160, y: 260 },
  cityB: { name: 'Pune, Maharashtra', short: 'Pune', x: 560, y: 120 },
  distanceKm: 235,
  railDurationText: '~5 hr Sahyadri rail',
};
