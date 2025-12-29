/**
 * Weather JavaScript
 * Weather system for the HexGrinder application
 * Terrain-specific and generic weather tables with seasonal variations
 * Version: 1.0
 * Last Updated: December 26, 2025
 */

// =====================
// WEATHER STATE
// =====================
let weatherOpen = false;
let weatherHistory = [];
let currentSeason = 'spring';

// Animation state
let weatherRolling = false;
const WEATHER_MIST_DURATION = 1000;  // ms for mist animation
const WEATHER_REVEAL_DURATION = 700; // ms for reveal animation
const WEATHER_COOLDOWN = 300;        // ms after reveal completes

// =====================
// WEATHER DATA BY TERRAIN AND SEASON
// =====================

/**
 * Weather tables for each terrain type, organized by season
 * Each entry includes description and optional effects
 */
const WEATHER_TABLES = {
    plains: {
        spring: [
            { weather: 'Clear skies', description: 'A pleasant day with gentle breezes carrying the scent of wildflowers.' },
            { weather: 'Light rain', description: 'Soft spring showers nurture the tall grasses. Visibility slightly reduced.' },
            { weather: 'Overcast', description: 'Gray clouds blanket the sky, but the air is warm and humid.' },
            { weather: 'Thunderstorm', description: 'Dark clouds roll across the open plains. Lightning strikes in the distance.' },
            { weather: 'Morning fog', description: 'Thick mist clings to the ground until midday, obscuring the horizon.' },
            { weather: 'Windy', description: 'Strong gusts bend the tall grasses in waves. Ranged attacks at disadvantage.' },
            { weather: 'Drizzle', description: 'A light, persistent drizzle soaks through clothing slowly.' },
            { weather: 'Rainbow', description: 'After brief showers, a vibrant rainbow arcs across the endless sky.' }
        ],
        summer: [
            { weather: 'Scorching heat', description: 'The sun beats down mercilessly. Constitution saves against exhaustion.' },
            { weather: 'Clear and hot', description: 'Brilliant blue skies and oppressive heat shimmer on the horizon.' },
            { weather: 'Dust devil', description: 'Swirling columns of dust dance across the dry plains.' },
            { weather: 'Dry thunderstorm', description: 'Lightning without rain. Risk of grass fires.' },
            { weather: 'Hazy', description: 'Heat haze distorts distant objects. Perception checks at disadvantage.' },
            { weather: 'Warm breeze', description: 'A pleasant wind provides relief from the summer heat.' },
            { weather: 'Sudden downpour', description: 'Brief but intense rain brings welcome relief and flash flooding.' },
            { weather: 'Sweltering night', description: 'The heat persists even after sunset. Difficult to rest.' }
        ],
        fall: [
            { weather: 'Crisp and clear', description: 'Cool, refreshing air under cloudless skies. Perfect travel weather.' },
            { weather: 'Frost', description: 'Morning frost coats the browning grasses. Ice crunches underfoot.' },
            { weather: 'Overcast', description: 'Heavy gray clouds promise rain but hold it back for now.' },
            { weather: 'Cold rain', description: 'Chilling rain soaks through layers. Risk of hypothermia.' },
            { weather: 'Harvest winds', description: 'Strong, cold winds from the north signal winter approaches.' },
            { weather: 'Mist', description: 'Low-lying mist fills the valleys between rolling hills.' },
            { weather: 'Indian summer', description: 'An unexpected warm spell brings back summer conditions.' },
            { weather: 'First snow', description: 'Light flurries dust the plains, melting by midday.' }
        ],
        winter: [
            { weather: 'Blizzard', description: 'Howling winds and blinding snow. Travel nearly impossible.' },
            { weather: 'Deep snow', description: 'Snow drifts slow movement to half speed across the plains.' },
            { weather: 'Bitter cold', description: 'Dangerously cold temperatures. Constitution saves each hour.' },
            { weather: 'Clear but freezing', description: 'Brilliant sunshine provides no warmth on the frozen plains.' },
            { weather: 'Ice storm', description: 'Freezing rain coats everything in treacherous ice.' },
            { weather: 'Gray and cold', description: 'Overcast skies and persistent cold. Snow threatens.' },
            { weather: 'Thaw', description: 'Unexpected warmth turns snow to slush. Difficult terrain.' },
            { weather: 'Wind chill', description: 'Cutting winds make temperatures feel far colder.' }
        ]
    },
    forest: {
        spring: [
            { weather: 'Dappled sunlight', description: 'Warm light filters through budding leaves. Birds sing everywhere.' },
            { weather: 'Spring rain', description: 'Gentle rain patters on the canopy. The forest floor stays mostly dry.' },
            { weather: 'Fog', description: 'Morning mist drifts between the trees, creating an ethereal atmosphere.' },
            { weather: 'Pollen haze', description: 'Thick pollen fills the air. Constitution saves against sneezing fits.' },
            { weather: 'Warm and humid', description: 'The forest traps moisture, making the air thick and warm.' },
            { weather: 'Thundershowers', description: 'Brief intense storms shake the canopy, followed by steam rising from the floor.' },
            { weather: 'Overcast', description: 'The canopy filters what little light comes through the clouds.' },
            { weather: 'Cool breeze', description: 'Refreshing wind rustles the new leaves overhead.' }
        ],
        summer: [
            { weather: 'Hot and still', description: 'No wind penetrates the thick canopy. The air is oppressively humid.' },
            { weather: 'Afternoon storms', description: 'Daily thunderstorms bring temporary relief from the heat.' },
            { weather: 'Dense canopy shade', description: 'The thick summer foliage blocks most of the harsh sun.' },
            { weather: 'Muggy', description: 'Suffocating humidity makes exertion exhausting.' },
            { weather: 'Insect swarms', description: 'Clouds of biting insects fill the stagnant air.' },
            { weather: 'Filtered sunlight', description: 'Golden light streams through gaps in the leaves.' },
            { weather: 'Forest fire smoke', description: 'Distant fires fill the air with smoke. Visibility reduced.' },
            { weather: 'Cool morning', description: 'Brief respite from the heat before the day warms.' }
        ],
        fall: [
            { weather: 'Falling leaves', description: 'A constant rain of colorful leaves drifts down. Beautiful but noisy underfoot.' },
            { weather: 'Cool and crisp', description: 'Perfect autumn weather beneath the changing canopy.' },
            { weather: 'Misty', description: 'Persistent fog clings to the forest floor throughout the day.' },
            { weather: 'Drizzle', description: 'Light rain makes fallen leaves slippery. Dexterity checks to move quietly.' },
            { weather: 'Overcast', description: 'Gray skies visible through the thinning canopy.' },
            { weather: 'Windy', description: 'Strong gusts strip the remaining leaves from the branches.' },
            { weather: 'Frost', description: 'White frost coats the fallen leaves and bare branches.' },
            { weather: 'Cold rain', description: 'Chilling autumn rain penetrates the thinning foliage.' }
        ],
        winter: [
            { weather: 'Snow-laden branches', description: 'Heavy snow bends branches low, occasionally dumping on passersby.' },
            { weather: 'Still and cold', description: 'The silent forest lies frozen and seemingly lifeless.' },
            { weather: 'Freezing fog', description: 'Ice crystals form on everything as fog freezes on contact.' },
            { weather: 'Light snow', description: 'Gentle snowfall drifts between bare branches.' },
            { weather: 'Bitter wind', description: 'Cold wind howls through the leafless trees.' },
            { weather: 'Ice-covered', description: 'Freezing rain has coated everything in a layer of ice.' },
            { weather: 'Gray and gloomy', description: 'Low clouds and bare trees create a somber atmosphere.' },
            { weather: 'Deep snow', description: 'Drifts pile high against trees. Movement severely restricted.' }
        ]
    },
    hills: {
        spring: [
            { weather: 'Variable', description: 'Sun and clouds alternate as weather systems move across the hills.' },
            { weather: 'Valley fog', description: 'Fog fills the valleys while hilltops bask in sunlight.' },
            { weather: 'Rain showers', description: 'Scattered showers sweep across the hillsides.' },
            { weather: 'Windy', description: 'Strong winds on exposed hilltops, calm in the valleys.' },
            { weather: 'Clear', description: 'Excellent visibility from the hilltops. Can see for miles.' },
            { weather: 'Thunderstorms', description: 'Storms build among the hills. Lightning strikes the highest points.' },
            { weather: 'Overcast', description: 'Low clouds obscure the hilltops in gray mist.' },
            { weather: 'Cool and breezy', description: 'Pleasant spring weather with refreshing winds.' }
        ],
        summer: [
            { weather: 'Hot in valleys', description: 'Heat pools in sheltered valleys while hilltops remain cooler.' },
            { weather: 'Afternoon storms', description: 'Reliable afternoon thunderstorms build over the high ground.' },
            { weather: 'Hazy', description: 'Summer haze reduces visibility across the rolling landscape.' },
            { weather: 'Clear and warm', description: 'Beautiful summer day with excellent visibility.' },
            { weather: 'Dry and dusty', description: 'Parched hillsides kick up dust with every step.' },
            { weather: 'Hot wind', description: 'Dry, scorching winds sweep across the exposed hills.' },
            { weather: 'Humid', description: 'Oppressive humidity makes climbing difficult.' },
            { weather: 'Evening coolness', description: 'Heat breaks as the sun sets behind the hills.' }
        ],
        fall: [
            { weather: 'Crisp and clear', description: 'Cool autumn air provides stunning long-distance views.' },
            { weather: 'Frost in valleys', description: 'Cold air pools in valleys, leaving hilltops warmer.' },
            { weather: 'Windy', description: 'Strong autumn winds scour the exposed hillsides.' },
            { weather: 'Cold rain', description: 'Chilling rain makes the rocky slopes treacherous.' },
            { weather: 'Overcast', description: 'Heavy clouds seem close enough to touch on the hilltops.' },
            { weather: 'Fog', description: 'Dense fog reduces visibility to mere yards.' },
            { weather: 'Mixed sun and clouds', description: 'Rapidly changing conditions as weather fronts pass.' },
            { weather: 'Early snow', description: 'First snow dusts the highest hilltops.' }
        ],
        winter: [
            { weather: 'Snow squalls', description: 'Brief intense snow showers sweep across the hills.' },
            { weather: 'Bitter wind', description: 'Exposed hilltops suffer brutal wind chill.' },
            { weather: 'Clear and frigid', description: 'Crystal clear views but dangerously cold.' },
            { weather: 'Icy slopes', description: 'Frozen precipitation makes hillsides treacherous.' },
            { weather: 'Deep drifts', description: 'Wind piles snow deep in valleys and on lee slopes.' },
            { weather: 'Blizzard', description: 'Whiteout conditions make navigation nearly impossible.' },
            { weather: 'Freezing rain', description: 'Ice coats everything, making travel extremely dangerous.' },
            { weather: 'Gray and cold', description: 'Persistent cold under heavy overcast skies.' }
        ]
    },
    mountains: {
        spring: [
            { weather: 'Snow melt', description: 'Rushing water from melting snow makes streams dangerous to cross.' },
            { weather: 'Avalanche conditions', description: 'Warming temperatures make slopes unstable. Travel with extreme caution.' },
            { weather: 'Clear peaks', description: 'Stunning views from the high places on rare clear days.' },
            { weather: 'Sudden storms', description: 'Weather changes rapidly at high altitude. Seek shelter immediately.' },
            { weather: 'Cold and windy', description: 'Spring arrives late to the mountains. Winter still rules the peaks.' },
            { weather: 'Valley warmth', description: 'Lower elevations warm while peaks remain frozen.' },
            { weather: 'Fog banks', description: 'Clouds engulf the mountainsides, reducing visibility to nothing.' },
            { weather: 'Afternoon thunder', description: 'Dangerous lightning storms form quickly in the afternoon.' }
        ],
        summer: [
            { weather: 'Daily storms', description: 'Reliable afternoon thunderstorms. Start early, shelter by midday.' },
            { weather: 'Clear mornings', description: 'Beautiful clear conditions before the clouds build.' },
            { weather: 'Cool altitude', description: 'Relief from lowland heat at the higher elevations.' },
            { weather: 'Lightning danger', description: 'Constant threat of lightning strikes on exposed peaks.' },
            { weather: 'High winds', description: 'Fierce winds batter the ridgelines and exposed faces.' },
            { weather: 'Sudden hail', description: 'Hailstorms strike without warning, dealing bludgeoning damage.' },
            { weather: 'Flash floods', description: 'Steep canyons channel sudden rain into deadly torrents.' },
            { weather: 'Rockfall', description: 'Freeze-thaw cycles loosen rocks. Falling stone hazard.' }
        ],
        fall: [
            { weather: 'Early snow', description: 'Snow returns to the peaks while valleys remain mild.' },
            { weather: 'Crisp and clear', description: 'Best hiking weather with stable conditions and clear views.' },
            { weather: 'Bitter cold nights', description: 'Temperatures plummet after sunset. Shelter essential.' },
            { weather: 'High winds', description: 'Strong autumn winds sweep the exposed ridges.' },
            { weather: 'First major storms', description: 'Winter storms begin lashing the high country.' },
            { weather: 'Mixed precipitation', description: 'Rain in valleys, snow on peaks. Treacherous transitions.' },
            { weather: 'Fog and frost', description: 'Freezing fog coats everything in rime ice.' },
            { weather: 'Calm and cold', description: 'Still, cold air settles into the valleys and passes.' }
        ],
        winter: [
            { weather: 'Extreme blizzard', description: 'Life-threatening conditions. Stay in shelter.' },
            { weather: 'Deep powder', description: 'Fresh snow buries trails. Post-holing through waist-deep drifts.' },
            { weather: 'Clear and deadly', description: 'Beautiful clear skies but extreme cold. Frostbite in minutes.' },
            { weather: 'Avalanche danger', description: 'High avalanche risk on all slopes. Travel on ridges only.' },
            { weather: 'Whiteout', description: 'Blowing snow eliminates all visibility and landmarks.' },
            { weather: 'Ice storms', description: 'Freezing rain creates impassable conditions.' },
            { weather: 'Bitter wind', description: 'Wind chill makes temperatures feel 30 degrees colder.' },
            { weather: 'Brief clearing', description: 'A short break in the storms reveals the frozen peaks.' }
        ]
    },
    swamp: {
        spring: [
            { weather: 'Heavy rain', description: 'Spring rains raise water levels throughout the marsh.' },
            { weather: 'Fog', description: 'Thick mist rises from the warming waters, obscuring everything.' },
            { weather: 'Muggy', description: 'Warm, humid air hangs heavy over the swamp.' },
            { weather: 'Insect hatches', description: 'Clouds of mosquitoes and biting flies emerge. Constitution saves.' },
            { weather: 'Overcast', description: 'Gray skies match the dreary landscape.' },
            { weather: 'Thunderstorms', description: 'Lightning illuminates the murky waters and twisted trees.' },
            { weather: 'Mild and damp', description: 'Cool, damp conditions persist throughout the day.' },
            { weather: 'Patchy sun', description: 'Occasional breaks in the clouds bring brief warmth.' }
        ],
        summer: [
            { weather: 'Oppressive heat', description: 'Stifling humidity makes every step exhausting. Frequent rests required.' },
            { weather: 'Daily storms', description: 'Afternoon thunderstorms add more water to the already sodden ground.' },
            { weather: 'Insect plague', description: 'Biting insects are inescapable. Constitution saves against disease.' },
            { weather: 'Fetid air', description: 'The stench of decay is overwhelming. Wisdom saves against nausea.' },
            { weather: 'Steam', description: 'Mist rises constantly from the warm water, limiting visibility.' },
            { weather: 'Stagnant', description: 'No wind brings relief. The air is thick and still.' },
            { weather: 'Flash flooding', description: 'Sudden storms cause water levels to rise rapidly.' },
            { weather: 'Sweltering night', description: 'No relief from the heat even after dark.' }
        ],
        fall: [
            { weather: 'Cooling', description: 'Temperatures drop but humidity remains high.' },
            { weather: 'Fog', description: 'Morning fog lingers until midday as temperatures fluctuate.' },
            { weather: 'Overcast', description: 'Gray skies and brown vegetation create a gloomy scene.' },
            { weather: 'Cold rain', description: 'Chilling rain adds misery to the already damp conditions.' },
            { weather: 'First frost', description: 'Light frost kills off the worst of the insects.' },
            { weather: 'Clearer air', description: 'Reduced humidity makes breathing easier.' },
            { weather: 'Wind', description: 'Autumn winds rustle the dying reeds and cattails.' },
            { weather: 'Drizzle', description: 'Persistent light rain adds to the general misery.' }
        ],
        winter: [
            { weather: 'Frozen surface', description: 'Ice forms on standing water but may not support weight.' },
            { weather: 'Cold fog', description: 'Freezing mist obscures the frozen landscape.' },
            { weather: 'Snow', description: 'Snow covers the ice but hides dangerous thin spots.' },
            { weather: 'Gray and grim', description: 'Overcast skies and bare, dead vegetation.' },
            { weather: 'Ice storm', description: 'Freezing rain makes the footing even more treacherous.' },
            { weather: 'Bitter cold', description: 'The damp cold cuts through clothing quickly.' },
            { weather: 'Thaw', description: 'Brief warming makes ice dangerously unstable.' },
            { weather: 'Clear and cold', description: 'Rare clear skies but bitterly cold temperatures.' }
        ]
    },
    desert: {
        spring: [
            { weather: 'Warm days', description: 'Pleasant daytime temperatures before the summer heat arrives.' },
            { weather: 'Cool nights', description: 'Temperature drops dramatically after sunset.' },
            { weather: 'Wildflower bloom', description: 'Brief rains have triggered a carpet of desert flowers.' },
            { weather: 'Dust storms', description: 'Spring winds kick up blinding sandstorms. Seek shelter.' },
            { weather: 'Clear', description: 'Crystal clear skies and excellent visibility.' },
            { weather: 'Brief rain', description: 'Rare spring showers bring the desert briefly to life.' },
            { weather: 'Windy', description: 'Strong winds carry sand that scours exposed skin.' },
            { weather: 'Variable', description: 'Weather changes quickly between warm sun and cool winds.' }
        ],
        summer: [
            { weather: 'Extreme heat', description: 'Deadly temperatures. Constitution saves against exhaustion each hour.' },
            { weather: 'Heat shimmer', description: 'Waves of heat distort the horizon. Mirages appear everywhere.' },
            { weather: 'Scorching sun', description: 'Unrelenting sun burns exposed skin. Seek shade urgently.' },
            { weather: 'Dust devil', description: 'Whirling columns of hot sand dance across the dunes.' },
            { weather: 'Dry lightning', description: 'Lightning without rain. Risk of fires.' },
            { weather: 'Brief monsoon', description: 'Sudden violent storm brings flash flooding to washes.' },
            { weather: 'Suffocating heat', description: 'The air itself feels like it burns the lungs.' },
            { weather: 'Hot wind', description: 'Wind provides no relief, just moves the heat around.' }
        ],
        fall: [
            { weather: 'Cooling', description: 'Daytime temperatures become more bearable.' },
            { weather: 'Clear', description: 'Perfect visibility across the stark landscape.' },
            { weather: 'Cold nights', description: 'Freezing temperatures at night, warm during the day.' },
            { weather: 'Dust storms', description: 'Autumn winds bring renewed sandstorm activity.' },
            { weather: 'Pleasant', description: 'Ideal conditions for desert travel.' },
            { weather: 'Dry and calm', description: 'Still, dry air and comfortable temperatures.' },
            { weather: 'Brief showers', description: 'Rare autumn rains soak into the thirsty ground.' },
            { weather: 'Hazy', description: 'Dust in the air reduces visibility and tints everything orange.' }
        ],
        winter: [
            { weather: 'Cold nights', description: 'Freezing temperatures after dark. Ice forms in shaded areas.' },
            { weather: 'Mild days', description: 'Comfortable daytime temperatures in the winter sun.' },
            { weather: 'Frost', description: 'Morning frost coats the desert floor, melting quickly.' },
            { weather: 'Clear and cold', description: 'Beautiful clear skies but cold temperatures.' },
            { weather: 'Wind chill', description: 'Cold wind makes temperatures feel much worse.' },
            { weather: 'Rare snow', description: 'Light snow dusts the desert, creating a surreal scene.' },
            { weather: 'Overcast', description: 'Gray skies and cold temperatures.' },
            { weather: 'Winter storm', description: 'Rare winter storm brings cold rain or snow.' }
        ]
    },
    water: {
        spring: [
            { weather: 'Choppy seas', description: 'Moderate waves make for uncomfortable travel.' },
            { weather: 'Fog', description: 'Dense fog banks roll across the water. Navigation checks at disadvantage.' },
            { weather: 'Clear and calm', description: 'Perfect conditions for water travel.' },
            { weather: 'Spring squalls', description: 'Brief intense storms appear without warning.' },
            { weather: 'Light rain', description: 'Gentle rain patters on the water surface.' },
            { weather: 'Gusty', description: 'Variable winds make sailing unpredictable.' },
            { weather: 'Overcast', description: 'Gray skies but calm waters.' },
            { weather: 'Warm breeze', description: 'Pleasant sailing weather with steady winds.' }
        ],
        summer: [
            { weather: 'Becalmed', description: 'No wind at all. Rowing or waiting required.' },
            { weather: 'Glassy calm', description: 'Mirror-like water surface reflects the burning sun.' },
            { weather: 'Afternoon storms', description: 'Reliable afternoon thunderstorms build over the water.' },
            { weather: 'Hot and humid', description: 'The water provides no relief from the oppressive heat.' },
            { weather: 'Steady trade winds', description: 'Reliable winds make for easy sailing.' },
            { weather: 'Hazy', description: 'Humid haze reduces visibility on the horizon.' },
            { weather: 'Waterspout', description: 'A spinning column of water appears in the distance.' },
            { weather: 'Clear', description: 'Perfect visibility and pleasant conditions.' }
        ],
        fall: [
            { weather: 'Building seas', description: 'Waves grow larger as autumn storms approach.' },
            { weather: 'Cool and breezy', description: 'Refreshing sailing conditions with steady winds.' },
            { weather: 'Gale', description: 'Strong winds and high waves. Seek harbor.' },
            { weather: 'Overcast', description: 'Heavy gray clouds and a strong swell.' },
            { weather: 'Fog', description: 'Cool air over warm water creates thick fog banks.' },
            { weather: 'Cold rain', description: 'Chilling rain and rough seas.' },
            { weather: 'Clearing', description: 'Brief clear spells between passing storms.' },
            { weather: 'First frost', description: 'Ice forms on deck and rigging overnight.' }
        ],
        winter: [
            { weather: 'Storm', description: 'Dangerous seas with high waves and strong winds.' },
            { weather: 'Freezing spray', description: 'Ice accumulates on everything. Dangerous overloading.' },
            { weather: 'Clear and cold', description: 'Good visibility but bitter cold.' },
            { weather: 'Ice forming', description: 'Pack ice may impede navigation.' },
            { weather: 'Gray and rough', description: 'Heavy overcast and persistent swells.' },
            { weather: 'Snow squalls', description: 'Brief intense snow reduces visibility to nothing.' },
            { weather: 'Gale', description: 'Fierce winds make the water a churning nightmare.' },
            { weather: 'Brief calm', description: 'Rare calm spells between winter storms.' }
        ]
    },
    tundra: {
        spring: [
            { weather: 'Thaw', description: 'Melting snow creates a sea of mud and standing water.' },
            { weather: 'Cold rain', description: 'Chilling rain soaks through everything.' },
            { weather: 'Wind', description: 'Cold winds sweep across the flat, treeless expanse.' },
            { weather: 'Overcast', description: 'Gray skies stretch to every horizon.' },
            { weather: 'Fog', description: 'Low fog drifts across the soggy ground.' },
            { weather: 'Snow flurries', description: 'Winter refuses to release its grip entirely.' },
            { weather: 'Clear but cold', description: 'Brief clear spells reveal the vast emptiness.' },
            { weather: 'Mosquitoes', description: 'Massive swarms emerge from the meltwater. Constitution saves.' }
        ],
        summer: [
            { weather: 'Midnight sun', description: 'The sun never sets. Difficult to rest.' },
            { weather: 'Cool and pleasant', description: 'Brief warm period with comfortable temperatures.' },
            { weather: 'Insect clouds', description: 'Biting insects are unavoidable and maddening.' },
            { weather: 'Rain', description: 'Light but persistent rain from low clouds.' },
            { weather: 'Fog', description: 'Mist rises from countless ponds and streams.' },
            { weather: 'Clear', description: 'Endless views across the flat landscape.' },
            { weather: 'Thunderstorms', description: 'Brief storms cross the open tundra.' },
            { weather: 'Cold snap', description: 'Sudden return to near-freezing temperatures.' }
        ],
        fall: [
            { weather: 'First snow', description: 'Snow returns early to the high latitudes.' },
            { weather: 'Bitter wind', description: 'Fierce cold winds herald the approaching winter.' },
            { weather: 'Frost', description: 'Hard frost every night transforms the landscape.' },
            { weather: 'Gray', description: 'Low clouds and short days create perpetual twilight.' },
            { weather: 'Sleet', description: 'Miserable mix of rain and snow.' },
            { weather: 'Clear and cold', description: 'Stunning aurora displays in the cold, clear nights.' },
            { weather: 'Building snow', description: 'Snow begins to accumulate permanently.' },
            { weather: 'Storm', description: 'Early winter storms bring heavy snow and wind.' }
        ],
        winter: [
            { weather: 'Polar night', description: 'The sun never rises. Only stars and aurora.' },
            { weather: 'Extreme cold', description: 'Temperatures far below zero. Exposed flesh freezes in minutes.' },
            { weather: 'Blizzard', description: 'Whiteout conditions make travel suicidal.' },
            { weather: 'Clear and deadly', description: 'Stars blaze overhead but cold kills quickly.' },
            { weather: 'Wind chill', description: 'Wind makes temperatures feel impossibly cold.' },
            { weather: 'Ice fog', description: 'Breath and body heat create a personal fog bank.' },
            { weather: 'Snow', description: 'Constant light snow adds to the endless white.' },
            { weather: 'Brief calm', description: 'A rare still, cold moment before the next storm.' }
        ]
    },
    jungle: {
        spring: [
            { weather: 'Wet season', description: 'Daily torrential rains flood the forest floor.' },
            { weather: 'Humid', description: 'Oppressive humidity makes every action exhausting.' },
            { weather: 'Thunderstorms', description: 'Violent storms shake the canopy and flood streams.' },
            { weather: 'Fog', description: 'Morning mist clings to the dripping vegetation.' },
            { weather: 'Overcast', description: 'Thick clouds trap the heat and moisture.' },
            { weather: 'Brief sun', description: 'Steaming sunshine between rain showers.' },
            { weather: 'Flooding', description: 'Rising waters force travel to higher ground.' },
            { weather: 'Warm rain', description: 'Constant warm rain from above and dripping from leaves.' }
        ],
        summer: [
            { weather: 'Monsoon', description: 'Endless rain makes rivers of every path. Visibility minimal.' },
            { weather: 'Steam', description: 'The jungle steams constantly. Visibility and endurance impaired.' },
            { weather: 'Flash floods', description: 'Sudden torrents sweep away anything in their path.' },
            { weather: 'Oppressive heat', description: 'Heat and humidity combine for dangerous conditions.' },
            { weather: 'Thunder', description: 'Constant rumbling as storms pass overhead.' },
            { weather: 'Insect swarms', description: 'Biting insects take advantage of the wet conditions.' },
            { weather: 'Leeches', description: 'The wet conditions bring out blood-sucking leeches everywhere.' },
            { weather: 'Mudslides', description: 'Saturated slopes give way without warning.' }
        ],
        fall: [
            { weather: 'Dry season begins', description: 'Rain becomes less frequent but humidity remains high.' },
            { weather: 'Clearing', description: 'More frequent breaks in the clouds and rain.' },
            { weather: 'Warm and damp', description: 'Still humid but no longer constantly raining.' },
            { weather: 'Light showers', description: 'Brief afternoon showers replace the monsoon rains.' },
            { weather: 'Fog', description: 'Cool mornings bring heavy fog to the understory.' },
            { weather: 'Pleasant', description: 'The most comfortable time in the jungle.' },
            { weather: 'Drying', description: 'Paths become passable as the mud begins to dry.' },
            { weather: 'Overcast', description: 'Cloud cover persists but rain is rare.' }
        ],
        winter: [
            { weather: 'Dry season', description: 'Little to no rain. Streams shrink and waterholes become precious.' },
            { weather: 'Cool nights', description: 'Temperatures drop at night but days remain warm.' },
            { weather: 'Clear', description: 'Rare clear skies reveal the jungle canopy.' },
            { weather: 'Dust', description: 'Dry conditions create dusty conditions in clearings.' },
            { weather: 'Warm', description: 'Comfortable daytime temperatures without oppressive humidity.' },
            { weather: 'Fire danger', description: 'Dry conditions create risk of forest fires.' },
            { weather: 'Light fog', description: 'Cool mornings create light mist in the canopy.' },
            { weather: 'Comfortable', description: 'The most pleasant conditions for jungle travel.' }
        ]
    },
    wasteland: {
        spring: [
            { weather: 'Dust storms', description: 'Howling winds carry toxic dust. Constitution saves.' },
            { weather: 'Ash rain', description: 'Gray precipitation falls from polluted skies.' },
            { weather: 'Gray skies', description: 'Permanent overcast from atmospheric contamination.' },
            { weather: 'Acid rain', description: 'Corrosive precipitation damages exposed equipment.' },
            { weather: 'Cold wind', description: 'Bitter winds carry the chill of death across the wastes.' },
            { weather: 'Radiation storm', description: 'Glowing clouds bring dangerous radiation. Seek shelter immediately.' },
            { weather: 'Clear but eerie', description: 'Rare clear skies reveal the devastation in stark detail.' },
            { weather: 'Fog', description: 'Chemical fog reduces visibility and burns the lungs.' }
        ],
        summer: [
            { weather: 'Scorching', description: 'Extreme heat in the barren, shadeless waste.' },
            { weather: 'Dust devil', description: 'Spinning columns of debris and ash.' },
            { weather: 'Heat shimmer', description: 'Warped visions of the ruined landscape.' },
            { weather: 'Sulfurous', description: 'Yellow haze and the stench of brimstone.' },
            { weather: 'Dry lightning', description: 'Lightning from polluted clouds strikes the blasted ground.' },
            { weather: 'Ashfall', description: 'Fine ash drifts down like gray snow.' },
            { weather: 'Toxic wind', description: 'Hot wind carries poisonous particles.' },
            { weather: 'Heatwave', description: 'Temperatures soar to deadly levels.' }
        ],
        fall: [
            { weather: 'Cold', description: 'Temperature drops rapidly as nuclear winter approaches.' },
            { weather: 'Gray', description: 'Perpetual overcast and failing light.' },
            { weather: 'Ash storms', description: 'High winds carry the remnants of destruction.' },
            { weather: 'Sleet', description: 'Freezing precipitation mixed with ash and toxins.' },
            { weather: 'Fog', description: 'Chemical fog blankets the ruined landscape.' },
            { weather: 'Eerie calm', description: 'Unsettling stillness in the dead lands.' },
            { weather: 'Wind', description: 'Cold wind howls through the ruins.' },
            { weather: 'First snow', description: 'Gray snow begins to cover the destruction.' }
        ],
        winter: [
            { weather: 'Nuclear winter', description: 'Endless cold under ash-darkened skies.' },
            { weather: 'Black snow', description: 'Snow mixed with ash and soot falls constantly.' },
            { weather: 'Bitter cold', description: 'Life-threatening temperatures in the dead world.' },
            { weather: 'Radiation storm', description: 'Glowing clouds bring deadly radiation.' },
            { weather: 'Ice storm', description: 'Freezing rain coats the ruins in treacherous ice.' },
            { weather: 'Blizzard', description: 'Ash-laden snow creates deadly whiteout conditions.' },
            { weather: 'Dead calm', description: 'Eerie stillness as the cold saps all life.' },
            { weather: 'Faint sun', description: 'Weak sunlight barely penetrates the permanent haze.' }
        ]
    }
};

/**
 * Generic weather table applicable to most terrain types
 */
const GENERIC_WEATHER = {
    spring: [
        { weather: 'Clear', description: 'Beautiful clear skies with mild temperatures.' },
        { weather: 'Light rain', description: 'Gentle spring showers. Light precipitation throughout the day.' },
        { weather: 'Overcast', description: 'Gray clouds cover the sky but no rain falls.' },
        { weather: 'Windy', description: 'Strong winds make ranged attacks difficult.' },
        { weather: 'Fog', description: 'Morning fog limits visibility to 100 feet.' },
        { weather: 'Thunderstorm', description: 'Heavy rain and lightning. Seek shelter.' },
        { weather: 'Warm', description: 'Unseasonably warm weather arrives.' },
        { weather: 'Cool', description: 'A cold front brings chilly temperatures.' }
    ],
    summer: [
        { weather: 'Hot', description: 'Sweltering heat. Constitution saves against exhaustion in heavy armor.' },
        { weather: 'Clear', description: 'Sunny and warm with clear skies.' },
        { weather: 'Humid', description: 'Oppressive humidity makes exertion difficult.' },
        { weather: 'Afternoon storms', description: 'Clear mornings give way to afternoon thunderstorms.' },
        { weather: 'Drought', description: 'No rain and extreme heat. Water sources may be depleted.' },
        { weather: 'Hazy', description: 'Heat haze distorts distant objects.' },
        { weather: 'Breezy', description: 'Light wind provides some relief from the heat.' },
        { weather: 'Scorching', description: 'Extreme heat. Stay in shade or suffer exhaustion.' }
    ],
    fall: [
        { weather: 'Clear', description: 'Crisp, cool air and clear skies. Perfect travel weather.' },
        { weather: 'Overcast', description: 'Heavy gray clouds but no precipitation.' },
        { weather: 'Cold rain', description: 'Chilling rain soaks through clothing.' },
        { weather: 'Frost', description: 'Morning frost coats the ground. Cold at night.' },
        { weather: 'Windy', description: 'Strong autumn winds strip leaves from trees.' },
        { weather: 'Fog', description: 'Dense fog limits visibility significantly.' },
        { weather: 'Mild', description: 'Pleasant temperatures and calm conditions.' },
        { weather: 'First snow', description: 'Early snowfall signals approaching winter.' }
    ],
    winter: [
        { weather: 'Snow', description: 'Steady snowfall accumulates on the ground.' },
        { weather: 'Blizzard', description: 'Heavy snow and high winds. Travel dangerous or impossible.' },
        { weather: 'Clear and cold', description: 'Sunny but bitterly cold. Frostbite risk.' },
        { weather: 'Freezing rain', description: 'Ice coats everything. Extremely slippery.' },
        { weather: 'Overcast', description: 'Gray skies and persistent cold.' },
        { weather: 'Bitter wind', description: 'Wind chill makes temperatures feel much colder.' },
        { weather: 'Thaw', description: 'Brief warming melts snow and creates mud.' },
        { weather: 'Deep freeze', description: 'Extreme cold. Constitution saves to avoid frostbite.' }
    ]
};

// =====================
// WEATHER FUNCTIONS
// =====================

/**
 * Toggle the weather panel open/closed
 */
function toggleWeather() {
    const tab = document.getElementById('weatherTab');
    weatherOpen = !weatherOpen;
    if (weatherOpen) {
        tab.classList.add('open');
    } else {
        tab.classList.remove('open');
    }
}

/**
 * Set the current season
 * @param {string} season - 'spring', 'summer', 'fall', or 'winter'
 */
function setSeason(season) {
    currentSeason = season;

    // Update button states
    document.querySelectorAll('.season-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`.season-btn[data-season="${season}"]`).classList.add('active');

    // Update season display
    const seasonDisplay = document.getElementById('currentSeasonDisplay');
    if (seasonDisplay) {
        const seasonNames = { spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter' };
        const seasonIcons = { spring: '🌱', summer: '☀️', fall: '🍂', winter: '❄️' };
        seasonDisplay.textContent = `${seasonIcons[season]} ${seasonNames[season]}`;
    }
}

/**
 * Get the current hex's terrain type
 * @returns {string|null} Terrain type or null if no hex selected
 */
function getCurrentHexTerrain() {
    // Access the global hexgrinder state
    if (typeof currentPosition !== 'undefined' && currentPosition &&
        typeof hexes !== 'undefined' && typeof hexKey !== 'undefined') {
        const hex = hexes.get(hexKey(currentPosition.q, currentPosition.r));
        if (hex && hex.terrain) {
            return hex.terrain;
        }
    }
    return null;
}

/**
 * Roll weather for a specific terrain type
 * @param {string} terrain - The terrain type
 * @param {string} season - The season
 * @returns {object} Weather result with weather and description
 */
function rollTerrainWeather(terrain, season) {
    const terrainTable = WEATHER_TABLES[terrain];
    if (!terrainTable || !terrainTable[season]) {
        // Fall back to generic weather
        return rollGenericWeather(season);
    }

    const weatherList = terrainTable[season];
    const index = Math.floor(Math.random() * weatherList.length);
    return weatherList[index];
}

/**
 * Roll generic weather
 * @param {string} season - The season
 * @returns {object} Weather result with weather and description
 */
function rollGenericWeather(season) {
    const weatherList = GENERIC_WEATHER[season];
    const index = Math.floor(Math.random() * weatherList.length);
    return weatherList[index];
}

/**
 * Disable/enable all weather buttons
 * @param {boolean} disabled - Whether to disable buttons
 */
function setWeatherButtonsDisabled(disabled) {
    const buttons = document.querySelectorAll('.weather-roll-btn');
    buttons.forEach(btn => {
        if (disabled) {
            btn.classList.add('disabled');
        } else {
            btn.classList.remove('disabled');
        }
    });
}

/**
 * Animate weather roll with misty reveal
 * @param {function} rollFn - Function that returns the weather result
 * @param {function} historyFn - Function to add result to history
 */
function animatedWeatherRoll(rollFn, historyFn) {
    // Prevent rolling if already rolling
    if (weatherRolling) {
        console.log('Weather roll blocked - cooldown active');
        return;
    }

    weatherRolling = true;
    setWeatherButtonsDisabled(true);

    const clickedBtn = event?.target?.closest('.weather-roll-btn');
    const resultBox = document.getElementById('weatherResultBox');
    const resultValue = document.getElementById('weatherResultValue');
    const resultDescription = document.getElementById('weatherResultDescription');
    const resultDetails = document.getElementById('weatherResultDetails');

    // Start misting animation
    if (clickedBtn) {
        clickedBtn.classList.add('rolling');
    }
    resultBox.style.display = 'block';
    resultBox.classList.remove('revealing');
    resultBox.classList.add('misting');
    resultValue.classList.remove('revealed');
    resultValue.textContent = '...';
    resultDescription.classList.remove('revealed');
    resultDescription.textContent = '';
    resultDetails.textContent = '';

    // After mist builds, reveal the weather
    setTimeout(() => {
        // Get the actual result
        const result = rollFn();

        // Display result
        displayWeatherResult(result);

        // Add to history
        if (historyFn) {
            historyFn(result);
        }

        // Transition from misting to revealing
        resultBox.classList.remove('misting');
        resultBox.classList.add('revealing');
        resultValue.classList.add('revealed');
        resultDescription.classList.add('revealed');

        if (clickedBtn) {
            clickedBtn.classList.remove('rolling');
        }

        // Clean up classes after reveal animation
        setTimeout(() => {
            resultBox.classList.remove('revealing');
            resultValue.classList.remove('revealed');
            resultDescription.classList.remove('revealed');
        }, WEATHER_REVEAL_DURATION);

        // Re-enable buttons after cooldown
        setTimeout(() => {
            weatherRolling = false;
            setWeatherButtonsDisabled(false);
        }, WEATHER_COOLDOWN);

    }, WEATHER_MIST_DURATION);
}

/**
 * Roll weather for the current hex with animation
 */
function rollCurrentHexWeather() {
    animatedWeatherRoll(
        () => {
            const terrain = getCurrentHexTerrain();

            if (!terrain) {
                return {
                    weather: 'No hex selected',
                    description: 'Start an expedition and move to a hex to roll terrain-specific weather.',
                    terrain: null,
                    season: currentSeason,
                    isGeneric: false
                };
            }

            const result = rollTerrainWeather(terrain, currentSeason);
            const terrainData = TERRAIN_TYPES[terrain];

            return {
                weather: result.weather,
                description: result.description,
                terrain: terrain,
                terrainName: terrainData ? terrainData.name : terrain,
                terrainIcon: terrainData ? terrainData.icon : '?',
                season: currentSeason,
                isGeneric: false
            };
        },
        (result) => {
            if (result.terrain) {
                addToWeatherHistory(result);
            }
        }
    );
}

/**
 * Roll generic weather (not terrain-specific) with animation
 */
function rollGenericWeatherButton() {
    animatedWeatherRoll(
        () => {
            const result = rollGenericWeather(currentSeason);
            return {
                weather: result.weather,
                description: result.description,
                terrain: null,
                season: currentSeason,
                isGeneric: true
            };
        },
        addToWeatherHistory
    );
}

/**
 * Display weather result in the UI
 * @param {object} result - Weather result object
 */
function displayWeatherResult(result) {
    const resultBox = document.getElementById('weatherResultBox');
    const weatherValue = document.getElementById('weatherResultValue');
    const weatherDescription = document.getElementById('weatherResultDescription');
    const weatherDetails = document.getElementById('weatherResultDetails');

    resultBox.style.display = 'block';
    weatherValue.textContent = result.weather;
    weatherDescription.textContent = result.description;

    const seasonNames = { spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter' };
    const seasonIcons = { spring: '🌱', summer: '☀️', fall: '🍂', winter: '❄️' };

    if (result.isGeneric) {
        weatherDetails.textContent = `${seasonIcons[result.season]} ${seasonNames[result.season]} - Generic`;
    } else if (result.terrain) {
        weatherDetails.textContent = `${seasonIcons[result.season]} ${seasonNames[result.season]} - ${result.terrainIcon} ${result.terrainName}`;
    } else {
        weatherDetails.textContent = `${seasonIcons[result.season]} ${seasonNames[result.season]}`;
    }
}

/**
 * Add result to weather history
 * @param {object} result - Weather result to add
 */
function addToWeatherHistory(result) {
    weatherHistory.unshift({
        ...result,
        timestamp: new Date()
    });

    // Keep only last 20 entries
    if (weatherHistory.length > 20) {
        weatherHistory = weatherHistory.slice(0, 20);
    }

    renderWeatherHistory();
}

/**
 * Render the weather history list
 */
function renderWeatherHistory() {
    const historyEl = document.getElementById('weatherHistory');

    if (weatherHistory.length === 0) {
        historyEl.innerHTML = '<div class="empty-state">No weather rolled yet</div>';
        return;
    }

    const seasonIcons = { spring: '🌱', summer: '☀️', fall: '🍂', winter: '❄️' };

    historyEl.innerHTML = weatherHistory.map(entry => {
        let locationText = entry.isGeneric ? 'Generic' : (entry.terrainIcon ? `${entry.terrainIcon} ${entry.terrainName}` : 'Unknown');
        return `
            <div class="weather-history-entry">
                <div class="weather-history-header">
                    <span class="weather-history-name">${entry.weather}</span>
                    <span class="weather-history-meta">${seasonIcons[entry.season]} ${locationText}</span>
                </div>
                <div class="weather-history-desc">${entry.description}</div>
            </div>
        `;
    }).join('');
}

/**
 * Clear all weather history
 */
function clearWeatherHistory() {
    if (weatherHistory.length === 0) return;

    if (confirm('Clear all weather history?')) {
        weatherHistory = [];
        renderWeatherHistory();
        document.getElementById('weatherResultBox').style.display = 'none';
    }
}

// =====================
// INITIALIZATION
// =====================

/**
 * Initialize weather when DOM is ready
 */
function initializeWeather() {
    console.log('Weather system initialized successfully');

    // Set initial season display
    setSeason('spring');
}

// Auto-initialize when included in a page with DOMContentLoaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeWeather);
} else {
    // DOM already loaded
    initializeWeather();
}
