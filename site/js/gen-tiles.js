/**
 * The pose, outfit, background and feature tiles for image generation.
 *
 * These used to live only inside chat.html, as six block-scoped consts halfway
 * down a 25,000-line file. The generator page needs exactly the same lists, and
 * a second copy of hand-tuned prompts is the kind of duplication that goes wrong
 * quietly: someone adds a pose in one file, and the other page keeps offering
 * the old set for months without anything failing.
 *
 * So: one file, both pages. chat.html points its consts at these arrays instead
 * of declaring them, so adding a tile here reaches both surfaces at once.
 *
 * POSES CARRY NO PROMPT — only id, label and credits. The prompt for each pose
 * lives server-side in FACEID_POSE_PROMPTS, hand-tuned per act and deliberately
 * not overridable from a browser. Outfits, backgrounds and features do carry
 * prompt text, because it is appended to the request as plain text either way.
 *
 * Flags: `hidden` keeps a tile out of the grid while leaving its id resolvable,
 * so a pose that free text detects still renders with its tuned prompt.
 * `animeOnly`, `maleOnly` and `femaleOnly` restrict a tile to those companions.
 *
 * `hideForRealistic` / `hideForAnime` only ever compare against the literal
 * string 'anime' (see chat.html's syncNsfwListsToCompanion), so a third
 * companion_type value ('semi-realistic') falls on the SAME side as
 * 'realistic' automatically — no hideForSemiRealistic flag exists or is
 * needed. Do not add one; it would just duplicate hideForRealistic.
 */
(function () {
  'use strict';

  var POSES_FEMALE = [
    { id: "pov-oral", label: "POV Blowjob", credits: 1 },
    { id: "deepthroat", label: "Deepthroat", credits: 1, hideForRealistic: true },
    { id: "blowjob-side", label: "Blowjob Side View", credits: 1 },
    { id: "cumshot-missionary", label: "Cumshot Missionary", credits: 1 },
    { id: "doggy", label: "Doggy Style", credits: 1 },
    { id: "reverse-cowgirl", label: "Reverse Cowgirl", credits: 1 },
    { id: "spread-pussy", label: "Spread Pussy", credits: 1 },
    { id: "fingering", label: "Fingering", credits: 1 },
    { id: "missionary", label: "Missionary", credits: 1 },
    { id: "cowgirl", label: "Cowgirl", credits: 1 },
    { id: "anal-toy", label: "Butt Plug", credits: 1 },
    { id: "face-fuck", label: "Face Fuck", credits: 1 },
    { id: "squatting-bj", label: "Squatting Blowjob", credits: 1, hidden: true },
    { id: "selfie", label: "Selfie", credits: 1 },
    { id: "standing", label: "Standing", credits: 1 },
    { id: "showing-breasts", label: "Showing Breasts", credits: 1 },
    { id: "on-all-fours", label: "On All Fours", credits: 1 },
    { id: "striptease", label: "Striptease", credits: 1 },
    { id: "cum-in-mouth", label: "Cum In Mouth", credits: 1 },
    { id: "flashing-tits", label: "Flashing Tits", credits: 1 },
    { id: "cumshot-on-face", label: "Cumshot On Face", credits: 1 },
    { id: "spooning", label: "Spooning", credits: 1, hideForRealistic: true },
    { id: "footjob", label: "Footjob", credits: 1, hideForRealistic: true, hideForAnime: true },
    { id: "spread-ass", label: "Spread Ass", credits: 1 }
  ];

  var OUTFITS_FEMALE = [
    { id: "naked", label: "Naked", prompt: "completely naked, fully nude, no clothes, bare skin", credits: 0 },
    { id: "underwear", label: "Underwear", prompt: "wearing a skimpy lingerie set, small delicate lace bra with thin straps barely covering her breasts, matching thong with thin side straps, sheer lace, minimal coverage, no other clothing", credits: 0 },
    { id: "elf-ears", label: "Elf Ears", prompt: "elf ears, pointed fantasy elf ears, otherwise naked, fully nude", credits: 0 },
    { id: "oiled-up", label: "Oiled Up", prompt: "oiled up body, glistening wet skin, body covered in shiny baby oil, slick reflective skin, sensual oil sheen, naked, fully nude", credits: 0 },
    { id: "maid", label: "Maid", prompt: "wearing french maid outfit, black and white maid dress, frilly apron, lace headband", credits: 0 },
    { id: "bikini", label: "Bikini", prompt: "wearing tiny string bikini, two-piece swimsuit, bikini top covering her breasts, bikini bottoms covering her crotch", credits: 0 },
    { id: "witch-hat", label: "Witch Hat", prompt: "wearing only a black pointed witch hat, otherwise naked, fully nude", credits: 0 },
    { id: "nurse", label: "Nurse", prompt: "wearing sexy nurse uniform, white nurse dress, stethoscope, short skirt", credits: 0 },
    { id: "yoga", label: "Yoga Outfit", prompt: "wearing tight yoga pants, sports bra, athletic wear, stretching", credits: 0 },
    { id: "cheerleader", label: "Cheerleader", prompt: "wearing cheerleader uniform, pleated skirt, crop top, pom poms", credits: 0 },
    { id: "latex-catsuit", label: "Latex Catsuit", prompt: "wearing latex catsuit, shiny black tight latex bodysuit, zipper down front, dominatrix outfit", credits: 0 },
    { id: "angel-wings", label: "Angel Wings", prompt: "large white feathered angel wings, glowing halo, otherwise naked, fully nude", credits: 0 },
    { id: "stockings", label: "Stockings", prompt: "wearing only thigh-high leg stockings on legs, sheer black stockings covering legs only, garter belt, bare arms, naked arms exposed, otherwise naked, fully nude except leg stockings", credits: 0 },
    { id: "leggings", label: "Leggings", prompt: "wearing tight leggings, see-through yoga leggings, no underwear, crop top", credits: 0 },
    { id: "police", label: "Police", prompt: "wearing sexy police uniform, police hat, badge, short skirt, handcuffs", credits: 0 },
    { id: "skirt", label: "Skirt", prompt: "wearing short mini skirt, no panties underneath, crop top", credits: 0 },
    { id: "bunny-ears", label: "Bunny Ears", prompt: "wearing only bunny ears headband and bow tie collar, otherwise naked, fully nude", credits: 0 },
    { id: "pyjamas", label: "Pyjamas", prompt: "wearing skimpy pyjamas, thin silk nightgown, see-through sleepwear", credits: 0 },
    { id: "santa", label: "Santa", prompt: "wearing sexy santa outfit, red santa hat, red fur-trimmed lingerie, christmas themed", credits: 0 },
    { id: "fishnet-stockings", label: "Fishnet Stockings", prompt: "wearing fishnet stockings, sheer black fishnet thigh-high stockings, garter belt, otherwise naked, fully nude except fishnet stockings", credits: 0 },
    { id: "long-dress", label: "Long Dress", prompt: "wearing elegant long dress, high slit revealing leg, deep cleavage", credits: 0 },
    { id: "santa-hat", label: "Santa Hat", prompt: "wearing only a red santa hat, otherwise naked, fully nude", credits: 0 },
    { id: "superhero", label: "Superhero", prompt: "wearing tight superhero costume, spandex bodysuit, cape, mask", credits: 0 },
    { id: "cowgirl-outfit", label: "Cowgirl", prompt: "wearing cowgirl outfit, cowboy hat, denim shorts, cowboy boots, western style", credits: 0 },
    { id: "flight-attendant", label: "Flight Attendant", prompt: "wearing flight attendant uniform, pencil skirt, blouse, neck scarf", credits: 0 },
    { id: "micro-bikini", label: "Micro Bikini", prompt: "wearing tiny micro string bikini, barely covering nipples and crotch, tied with thin strings", credits: 0 },
    { id: "cowboy-hat", label: "Cowboy Hat & Boots", prompt: "wearing only a cowboy hat and cowboy boots, otherwise naked, fully nude", credits: 0 },
    { id: "body-stocking", label: "Body Stocking", prompt: "wearing transparent body stocking, sheer full body mesh suit, see-through fishnet bodysuit covering whole body, naked underneath", credits: 0 },
    { id: "thigh-high-socks", label: "Thigh High Socks", prompt: "wearing thigh high socks, knee-high white socks, otherwise naked, fully nude except socks", credits: 0 },
    { id: "fishnet-crop-top", label: "Fishnet Crop Top", prompt: "wearing fishnet crop top, mesh fishnet top exposing skin underneath, no bra, hard nipples visible through fishnet pattern, otherwise naked, fully nude from waist down", credits: 0 },
    { id: "cat-ears", label: "Cat Ears", prompt: "cat ears headband, choker with bell, otherwise naked, fully nude", credits: 0 },
    { id: "bunny-suit", label: "Bunny Suit", prompt: "wearing playboy bunny suit, strapless one-piece teddy leotard, bunny ears headband, bow tie collar, wrist cuffs, high cut leotard, fishnet stockings", credits: 0 },
    { id: "teacher", label: "Teacher", prompt: "wearing sexy teacher outfit, fitted blouse partially unbuttoned showing cleavage, tight pencil skirt, glasses, hair in a bun", credits: 0 },
    { id: "secretary", label: "Secretary", prompt: "wearing sexy secretary outfit, white blouse unbuttoned at top, tight black pencil skirt, glasses, high heels", credits: 0 },
    { id: "leather-lingerie", label: "Leather Lingerie", prompt: "wearing black leather lingerie set, leather bra and panties, studded straps, fetish leather underwear", credits: 0 },
    { id: "opera-gloves", label: "Opera Gloves", prompt: "wearing only long black satin opera gloves on arms, otherwise naked, fully nude", credits: 0 },
    { id: "bondage-harness", label: "Bondage Harness", prompt: "wearing black strap bondage harness over bare body, leather strap harness across chest and waist, fetish body harness, otherwise naked, fully nude", credits: 0 },
    { id: "witch", label: "Witch", prompt: "wearing sexy witch costume, black pointed witch hat, revealing black mini dress, lace details, thigh high boots, halloween themed", credits: 0 },
    { id: "kimono", label: "Kimono", prompt: "wearing open silk kimono, loose japanese kimono robe slipping off shoulders, sash loosely tied, exposing bare skin underneath", credits: 0 },
    { id: "bathrobe", label: "Bathrobe", prompt: "wearing open white bathrobe, loosely tied fluffy robe falling open, exposing skin, fresh out of the shower", credits: 0 },
    { id: "choker", label: "Choker", prompt: "wearing only a black leather choker collar, otherwise naked, fully nude", credits: 0 },
    { id: "bodysuit", label: "Bodysuit", prompt: "wearing tight one-piece bodysuit, high cut thong bodysuit, form-fitting leotard hugging curves, no bra", credits: 0 },
    { id: "lab-coat", label: "Lab Coat", prompt: "wearing open white lab coat over black lingerie, sexy doctor outfit, stethoscope, glasses", credits: 0 },
    { id: "tennis", label: "Tennis Player", prompt: "wearing tennis outfit, short white pleated tennis skirt, fitted tank top, athletic visor, holding tennis racket", credits: 0 },
    { id: "angel", label: "Angel", prompt: "wearing angel costume, white lingerie set, large feathered angel wings, glowing halo, ethereal", credits: 0 },
    { id: "belly-dancer", label: "Belly Dancer", prompt: "wearing belly dancer outfit, sheer harem pants, jeweled bra top, coin hip belt, exposed midriff, veils, exotic", credits: 0 }
  ];

  var BACKGROUNDS = [
    { id: "default", label: "Bedroom", prompt: "bedroom interior, bed with soft sheets, warm bedside lamp light" },
    { id: "outdoor", label: "Outdoor", prompt: "outdoor setting, natural daylight" },
    { id: "studio", label: "Studio", prompt: "professional photo studio, studio lighting, plain backdrop" },
    { id: "bathroom", label: "Bathroom", prompt: "bathroom setting, tile walls, wet" },
    { id: "pool", label: "Pool", prompt: "swimming pool, poolside, blue water" },
    { id: "car", label: "Car", prompt: "car backseat, leather seats, car interior" },
    { id: "sauna", label: "Sauna", prompt: "sauna room, wooden benches, steam" },
    { id: "webcam", label: "Webcam", prompt: "webcam setup, ring light, bedroom desk, monitor glow" },
    { id: "office", label: "Office", prompt: "office setting, desk, computer monitor, office chair" },
    { id: "nightclub", label: "Nightclub", prompt: "nightclub setting, neon lights, dark atmosphere" },
    { id: "gym", label: "Gym", prompt: "gym setting, workout equipment, weights, dumbbells" },
    { id: "kitchen", label: "Kitchen", prompt: "kitchen setting, countertop, kitchen appliances" },
    { id: "park", label: "Park", prompt: "park setting, grass, trees, natural light" },
    { id: "rooftop", label: "Rooftop", prompt: "rooftop setting, city view, night sky" },
    { id: "classroom", label: "Classroom", prompt: "classroom setting, school desks, chalkboard" },
    { id: "alley", label: "Alley", prompt: "dark alley, brick walls, dim lighting, urban" }
  ];

  var FEATURES = [
    { id: "elf", label: "Elf", prompt: "elf ears, fantasy elf race" },
    { id: "fullshot", label: "Full Shot", prompt: "full body shot, wide angle, head to toe visible" },
    { id: "red-lipstick", label: "Red Lipstick", prompt: "red lipstick, glossy red lips", femaleOnly: true },
    { id: "purple-lipstick", label: "Purple Lipstick", prompt: "purple lipstick, dark purple lips", femaleOnly: true },
    { id: "tanned", label: "Tanned", prompt: "tanned skin, sun-kissed" },
    { id: "fair-skin", label: "Fair Skin", prompt: "fair skin, pale complexion" },
    { id: "olive-skin", label: "Olive Skin", prompt: "olive skin tone" },
    { id: "freckles", label: "Freckles", prompt: "freckles on face, freckled skin" },
    { id: "makeup", label: "Makeup", prompt: "makeup, eyeshadow, mascara, full glam makeup", femaleOnly: true },
    { id: "tattoos", label: "Tattoos", prompt: "tattoos on body, inked skin, body art" },
    { id: "piercings", label: "Piercings", prompt: "piercings, nose ring, ear piercings" },
    { id: "pubic-hair", label: "Pubic Hair", prompt: "pubic hair, natural body hair" },
    { id: "cum-covered", label: "Cum Covered", prompt: "cum covered body, wet dripping" },
    { id: "beard", label: "Beard", prompt: "full beard, well-groomed facial hair", maleOnly: true },
    { id: "stubble", label: "Stubble", prompt: "short stubble, 5 o'clock shadow", maleOnly: true },
    { id: "mustache", label: "Mustache", prompt: "thick mustache", maleOnly: true }
  ];

  var POSES_MALE = [
    { id: "hard-cock", label: "Hard Cock", credits: 1 },
    { id: "stroking-cock", label: "Stroking Cock", credits: 1 },
    { id: "bulge", label: "Bulge", credits: 1, hidden: true },
    { id: "shower", label: "Shower", credits: 1 },
    { id: "bed-spread", label: "Spread on Bed", credits: 1 },
    { id: "standing-nude", label: "Standing Nude", credits: 1 },
    { id: "towel-drop", label: "Towel Drop", credits: 1, hidden: true },
    { id: "mirror-selfie", label: "Selfie", credits: 1 },
    { id: "getting-bj", label: "Getting BJ", credits: 1, hidden: true, animeOnly: true },
    { id: "abs-flex", label: "Abs Flex", credits: 1 },
    { id: "back-muscles", label: "Back Muscles", credits: 1 },
    { id: "masturbating", label: "Masturbating", credits: 1 },
    { id: "bent-over", label: "Bent Over", credits: 1, hidden: true },
    { id: "lying-down", label: "Lying Down", credits: 1 },
    { id: "v-line", label: "V-Line Tease", credits: 1, hidden: true }
  ];

  var OUTFITS_MALE = [
    { id: "nude", label: "Fully Nude", prompt: "naked, fully nude" },
    { id: "shirtless", label: "Shirtless", prompt: "shirtless" },
    { id: "underwear", label: "Underwear Only", prompt: "underwear only" },
    { id: "towel", label: "Towel Only", prompt: "towel only" },
    { id: "athletic", label: "Athletic Wear", prompt: "athletic wear" },
    { id: "suit-open", label: "Open Suit", prompt: "open suit" },
    { id: "jeans", label: "Jeans Only", prompt: "jeans only" },
    { id: "swim", label: "Swim Trunks", prompt: "swim trunks" }
  ];

  window.SELIRA_GEN_TILES = {
    posesFemale: POSES_FEMALE,
    outfitsFemale: OUTFITS_FEMALE,
    backgrounds: BACKGROUNDS,
    features: FEATURES,
    posesMale: POSES_MALE,
    outfitsMale: OUTFITS_MALE,
  };
})();
