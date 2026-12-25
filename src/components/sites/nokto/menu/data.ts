import { site } from "../site";

export type MenuTag = "spicy" | "filling";
export type MenuItem = { name: string; subtitle?: string; description?: string; price: number; image?: string; tags?: readonly MenuTag[]; en: { name: string; description?: string } };
/** `short` is the filter chip's label when the heading is a playful name ("Sục sôi" → "Lẩu"). */
export type MenuCategory = { id: string; name: string; anchor?: string; short?: string; tagline?: string; items: MenuItem[] };
export type MenuGroupId = "an_choi" | "premium";
/** A tab of the menu: the list shows one group at a time, the flip book (the-hot/menuPages.ts) one book per group. */
export type MenuGroup = { id: MenuGroupId; label: string; summary: string; categories: MenuCategory[] };
export type MenuContent = { label: string; headline: string; editorial: string; groups: MenuGroup[]; pairings: string; footnote: string };

// Prices in VND from The Hot’s supplied menu, including VAT.
// "Món ăn chơi": the menu pages posted on Facebook in September 2026.
// "Premium": the owner's menu PDF (Canva, created 2026-09-06), pages 12–22 and 24. Names follow the print; this text
// version fixes only clear typos (English spelling, missing spaces, a mistranslated name, two dishes printed twice)
// and writes "mực một nắng" the same way everywhere. English names are the printed ones, for visitors.
const anChoi: MenuGroup = {
  id: "an_choi",
  label: "Món ăn chơi",
  summary: "Mồi lai rai, salad, bia",
  categories: [
    {
      id: "mon-moi",
      name: "Món mới",
      tagline: "Gọi vài món, lai rai trong lúc chờ đủ hội.",
      items: [
        { name: "Bánh mì bơ tỏi", en: { name: "Garlic butter bread" }, price: 39000 },
        { name: "Khoai lang kén", en: { name: "Crispy sweet potato croquettes" }, price: 39000 },
        { name: "Bắp sốt bơ cay", tags: ["spicy"], en: { name: "Corn in spicy butter sauce" }, price: 69000 },
        { name: "Đậu hũ lướt ván", en: { name: "Lightly fried tofu" }, price: 59000 },
        { name: "Khoai lang kén lắc phô mai", en: { name: "Crispy sweet potato croquettes with cheese seasoning" }, price: 45000 },
        { name: "Da ếch rang muối", en: { name: "Crispy frog skin with seasoned salt" }, price: 59000 },
      ],
    },
    {
      id: "salad",
      name: "Salad",
      tagline: "Thêm chút rau xanh cho cả bàn.",
      items: [
        { name: "Salad dầu giấm", en: { name: "Salad with vinaigrette" }, price: 59000 },
        { name: "Salad cải kale", en: { name: "Kale salad" }, price: 99000 },
        { name: "Khổ qua chà bông", en: { name: "Bitter melon with pork floss" }, price: 49000 },
      ],
    },
    {
      id: "ga",
      name: "Gà",
      tagline: "Sụn gà và lòng mề, chọn món hợp gu.",
      items: [
        { name: "Sụn gà rang muối", en: { name: "Crispy chicken cartilage with seasoned salt" }, price: 99000 },
        { name: "Lòng mề gà xào hành", en: { name: "Stir-fried chicken offal with onions" }, price: 79000 },
      ],
    },
    {
      id: "muc",
      name: "Mực",
      tagline: "Mực trứng, răng mực. Chọn bơ cay, mắm hay sate?",
      items: [
        { name: "Răng mực sốt bơ cay", tags: ["spicy"], en: { name: "Squid beaks in spicy butter sauce" }, price: 99000 },
        { name: "Răng mực chiên mắm", en: { name: "Fried squid beaks with fish sauce" }, price: 89000 },
        { name: "Răng mực sate", tags: ["spicy"], en: { name: "Squid beaks with chili paste" }, price: 89000 },
        { name: "Mực xào sate", tags: ["spicy"], en: { name: "Stir-fried squid with chili paste" }, price: 99000 },
        { name: "Mực trứng chiên mắm", en: { name: "Fried egg-bearing squid with fish sauce" }, price: 99000 },
        { name: "Mực trứng xào sate", tags: ["spicy"], en: { name: "Stir-fried egg-bearing squid with chili paste" }, price: 99000 },
      ],
    },
    {
      id: "heo",
      name: "Heo",
      tagline: "Trộn thính, xào cải chua hay chiên mắm?",
      items: [
        { name: "Ba chỉ heo trộn thính", en: { name: "Pork belly tossed with toasted rice powder" }, price: 99000 },
        { name: "Bao tử heo xào cải chua", en: { name: "Stir-fried pork stomach with pickled mustard greens" }, price: 99000 },
        { name: "Bao tử heo chiên mắm", en: { name: "Fried pork stomach with fish sauce" }, price: 99000 },
      ],
    },
    {
      id: "bo",
      name: "Bò",
      tagline: "Gỏi bò Thái Lan hoặc cải thìa xào bò sốt nấm.",
      items: [
        { name: "Gỏi bò Thái Lan", en: { name: "Thai-style beef salad" }, price: 99000 },
        { name: "Cải thìa xào bò sốt nấm", en: { name: "Stir-fried bok choy and beef in mushroom sauce" }, price: 99000 },
      ],
    },
    {
      id: "com-mi",
      name: "Cơm & mì",
      tagline: "Hội đang đói? Thêm cơm, mì hoặc miến.",
      items: [
        { name: "Mì trộn tứ vị", tags: ["filling"], en: { name: "Mixed noodles with four flavors" }, price: 99000 },
        { name: "Cơm chiên tóp mỡ", tags: ["filling"], en: { name: "Fried rice with pork cracklings" }, price: 89000 },
        { name: "Miến xào sốt XO", tags: ["filling"], en: { name: "Stir-fried glass noodles with XO sauce" }, price: 99000 },
        { name: "Cơm chiên muối é", tags: ["filling"], en: { name: "Fried rice with lemon basil salt" }, price: 89000 },
      ],
    },
    {
      id: "bia-cider",
      name: "Bia & cider",
      tagline: site.beerOffer,
      items: [
        { name: "Heineken", en: { name: "Heineken" }, price: 23000 },
        { name: "Heineken Silver", en: { name: "Heineken Silver" }, price: 23000 },
        { name: "Tiger Crystal", en: { name: "Tiger Crystal" }, price: 20000 },
        { name: "Larue Smooth", en: { name: "Larue Smooth" }, price: 20000 },
        { name: "Tiger Silver", en: { name: "Tiger Silver" }, price: 19000 },
        { name: "Strongbow Dâu", en: { name: "Strongbow Strawberry" }, price: 32000 },
        { name: "Strongbow Táo", en: { name: "Strongbow Apple" }, price: 32000 },
        { name: "Strongbow Nho đen", en: { name: "Strongbow Blackcurrant" }, price: 32000 },
      ],
    },
  ],
};

const premium: MenuGroup = {
  id: "premium",
  label: "Premium",
  summary: "Combo, lẩu, mẹt, rượu",
  categories: [
    {
      id: "combo",
      name: "Combo",
      anchor: "combo",
      tagline: "Chốt kèo cho cả hội: món nhậu kèm bia Tiger, cho 4 hoặc 6 người.",
      items: [
        {
          name: "Kèo nhập cuộc", en: { name: "Kickoff set for 4", description: "Set for 4: spicy and sour mixed pork rolls, stir-fried corn with freshwater shrimp, Northwest Vietnamese grilled pork jowl, and 6 Tiger beers." },
          subtitle: "Combo for 4",
          description: "Combo 4 người: nem chả trộn chua cay, bắp xào tép đồng, nọng heo nướng Tây Bắc và 6 bia Tiger.",
          price: 693000,
        },
        {
          name: "Kèo tụ hội", en: { name: "Get-together set for 4", description: "Set for 4: mango salad with dried triggerfish, lightly sun-dried squid with green peppercorns, shaking beef, and 6 Tiger beers." },
          subtitle: "Combo for 4",
          description: "Combo 4 người: gỏi xoài cá khô bò, mực một nắng cháy tiêu xanh, bò lúc lắc và 6 bia Tiger.",
          price: 756000,
        },
        {
          name: "Kèo tới bến", en: { name: "Feast set for 4", description: "Set for 4: assorted pork rolls with fermented pork, beef with pickled eggplant, Trieu Khuc pork cracklings, and 6 Tiger beers." },
          subtitle: "Combo for 4",
          description: "Combo 4 người: nem chả tré, bò kéo pháo, tóp mỡ Triều Khúc và 6 bia Tiger.",
          price: 756000,
        },
        {
          name: "Lật kèo 1", en: { name: "Sharing set 1 for 6", description: "Set for 6: pork ear salad with Vietnamese coriander, dried squid tossed with sweet potato, fried chicken cartilage with fish sauce, lightly sun-dried squid with green peppercorns, five-spice grilled pork jowl, and 8 Tiger beers." },
          subtitle: "Combo for 6",
          description:
            "Combo 6 người: gỏi tai heo bóp rau răm, mực khô lắc khoai lang, sụn gà chiên mắm, mực một nắng cháy tiêu xanh, nọng heo nướng ngũ vị và 8 bia Tiger.",
          price: 1159000,
        },
        {
          name: "Lật kèo 2", en: { name: "Sharing set 2 for 6", description: "Set for 6: lime-dressed rare beef salad with pickled eggplant, Trieu Khuc pork cracklings, shaking beef, fried chicken feet with fish sauce, Northwest Vietnamese grilled pork jowl, and 8 Tiger beers." },
          subtitle: "Combo for 6",
          description:
            "Combo 6 người: gỏi bò tái chanh bóp cà pháo, tóp mỡ Triều Khúc, bò lúc lắc, chân gà chiên mắm, nọng heo nướng Tây Bắc và 8 bia Tiger.",
          price: 1159000,
        },
      ],
    },
    {
      id: "mon-an-khai-vi",
      name: "Món ăn khai vị",
      short: "Khai vị",
      tagline: "Gỏi, trộn, bóp mở màn cho cả bàn.",
      items: [
        { name: "Gỏi rau má trộn tép đồng", en: { name: "Pennywort salad with freshwater shrimp" }, subtitle: "Pennywort Salad With Freshwater Shrimp", price: 122000 },
        { name: "Gỏi xoài cá khô bò", en: { name: "Mango salad with dried triggerfish" }, subtitle: "Dried Triggerfish & Mango Salad", price: 122000 },
        { name: "Gỏi bò tái chanh bóp cà pháo", en: { name: "Lime-dressed rare beef salad with pickled eggplant" }, subtitle: "Rare Beef Salad With Lime & Pickled Eggplant", price: 175000 },
        { name: "Khoai tây chiên lắc phô mai", en: { name: "Fries with cheese seasoning" }, subtitle: "French Fries With Cheese Powder", price: 97000 },
        { name: "Chân gà lắc cóc xoài", en: { name: "Chicken feet with ambarella and mango" }, subtitle: "Chicken Feet With Ambarella and Mango", price: 97000 },
        { name: "Xà lách trộn trái cây Đà Lạt", en: { name: "Da Lat fruit and lettuce salad" }, subtitle: "Dalat Fruit Salad", price: 122000 },
        { name: "Nem chả trộn chua cay kiểu Huế", tags: ["spicy"], en: { name: "Hue-style spicy and sour mixed pork rolls" }, subtitle: "Hue Style Spicy & Sour Mixed Pork Rolls", price: 149000 },
        { name: "Tai heo bóp gỏi rau răm", en: { name: "Pork ear salad with Vietnamese coriander" }, subtitle: "Pig Ear Salad With Vietnamese Coriander", price: 162000 },
        { name: "Bao tử bóp rau răm", en: { name: "Pork stomach salad with Vietnamese coriander" }, subtitle: "Pork Stomach Salad With Vietnamese Coriander", price: 162000 },
        { name: "Trứng bách thảo tôm khô củ kiệu", en: { name: "Century egg with dried shrimp and pickled scallion bulbs" }, subtitle: "Century Egg With Dried Shrimp and Pickled Leeks", price: 162000 },
        { name: "Chả cá cầu vồng", en: { name: "Rainbow fish cakes" }, subtitle: "Rainbow Fish Cakes", price: 225000 },
        { name: "Gỏi đu đủ ba khía Thái Lan", en: { name: "Thai green papaya salad with salted crab" }, subtitle: "Thai Papaya Salad With Salted Crab", price: 188000 },
        { name: "Gỏi xà lách xoong trộn bò", en: { name: "Watercress and beef salad" }, subtitle: "Watercress and Beef Salad", price: 177000 },
      ],
    },
    {
      id: "moi-ben-lai-rai",
      name: "Mồi bén lai rai",
      short: "Mồi bén",
      tagline: "Hàu, nghêu, mực, cá để nhâm nhi cùng bia lạnh.",
      items: [
        { name: "Cá bò khô nướng", en: { name: "Grilled dried triggerfish" }, subtitle: "Grilled Dried Triggerfish", price: 146000 },
        { name: "Hàu nướng mỡ hành", en: { name: "Grilled oysters with scallion oil" }, subtitle: "Grilled Oysters With Scallion Oil", price: 213000 },
        { name: "Mực khô nướng", en: { name: "Grilled dried squid" }, subtitle: "Grilled Dried Squid", price: 227000 },
        { name: "Hàu nướng phô mai", en: { name: "Grilled oysters with cheese" }, subtitle: "Grilled Oysters With Cheese", price: 227000 },
        { name: "Nem chả tré", en: { name: "Assorted pork rolls with fermented pork" }, subtitle: "Fermented Pork Roll", price: 188000 },
        { name: "Nghêu hấp sả", en: { name: "Clams steamed with lemongrass" }, subtitle: "Steamed Clams With Lemongrass", price: 188000 },
        { name: "Nghêu hấp Thái", en: { name: "Thai-style steamed clams" }, subtitle: "Thai Steamed Clams", price: 188000 },
        { name: "Chả cá thác lác um măng cay", tags: ["spicy"], en: { name: "Spicy braised clown knifefish cakes with bamboo shoots" }, subtitle: "Spicy Braised Clown Knifefish Cake With Bamboo Shoots", price: 213000 },
        { name: "Cá lóc nướng Hoả Diệm Sơn", en: { name: "Flaming Mountain grilled snakehead" }, subtitle: "Snakehead Fish Grilled Flaming Mountain Style", price: 380000 },
        { name: "Mực khô lắc mắm khoai lang", en: { name: "Dried squid and sweet potato tossed in fish sauce" }, subtitle: "Grilled Dried Squid With Sweet Potato Fish Sauce", price: 188000 },
        { name: "Mực một nắng cháy tỏi", en: { name: "Lightly sun-dried squid with crispy garlic" }, subtitle: "Sun-dried Squid With Crispy Garlic", price: 213000 },
        { name: "Mực một nắng cháy tiêu xanh", en: { name: "Lightly sun-dried squid with green peppercorns" }, subtitle: "Grilled Dried Squid With Green Peppercorns", price: 213000 },
        { name: "Mực cơm chiên mắm", en: { name: "Fried small squid with fish sauce" }, subtitle: "Fried Small Squid With Fish Sauce", price: 252000 },
        { name: "Cá diêu hồng chiên giòn sốt Thái", en: { name: "Crispy red tilapia with Thai-style sauce" }, subtitle: "Crispy Red Tilapia With Thai Sauce", price: 252000 },
      ],
    },
    {
      id: "cac-mon-met",
      name: "Các món mẹt",
      short: "Mẹt",
      tagline: "Mỗi mẹt năm món, bày chung một mâm cho cả hội.",
      items: [
        {
          name: "Mẹt gà rực lửa", en: { name: "Chicken sharing platter", description: "Chicken wings with lime leaves, chicken giblet soup with immature eggs, five-spice grilled chicken, upland sticky rice, and chicken steamed with lime leaves." },
          description: "Cánh gà rang lá chanh, canh lòng gà trứng non, gà nướng ngũ vị, xôi nếp nương, gà hấp lá chanh.",
          price: 580000,
        },
        {
          name: "Mẹt núi rừng Tây Bắc", en: { name: "Northwest Vietnamese sharing platter", description: "Grilled pork skirt with Northwest Vietnamese dipping seasoning, chicken giblet soup with immature eggs, chicken steamed with local pepper, Northwest Vietnamese grilled frog, and upland sticky rice." },
          description: "Diềm heo nướng chẩm chéo, canh lòng gà trứng non, gà hấp mắc khén, ếch nướng Tây Bắc, xôi nếp nương.",
          price: 708000,
        },
        {
          name: "Mẹt The Hot", en: { name: "The Hot sharing platter", description: "Gac sticky rice with mushrooms, five-spice grilled chicken, field frog with lime leaves, steamed offal, and pork jowl grilled with Clausena leaves." },
          description: "Xôi gấc nấu nấm, gà nướng ngũ vị, ếch đồng rang lá chanh, nội trường hấp, nọng heo nướng lá mắc mật.",
          price: 708000,
        },
      ],
    },
    {
      id: "chuyen-nha-heo",
      name: "Chuyện nhà heo",
      short: "Heo",
      tagline: "Hội mê heo có đủ: tóp mỡ, nọng, diềm, ba chỉ, sườn.",
      items: [
        { name: "Tóp mỡ Triều Khúc", en: { name: "Trieu Khuc pork cracklings" }, subtitle: "Crackling Trieu Khuc Style", price: 162000 },
        { name: "Phèo non xào dưa cải chua", en: { name: "Stir-fried pork intestines with pickled mustard greens" }, subtitle: "Stir-fried Pork Intestines With Pickled Mustard Greens", price: 162000 },
        { name: "Diềm heo cháy tỏi lá chanh", en: { name: "Pork skirt with crispy garlic and lime leaves" }, subtitle: "Pork Skirt With Crispy Garlic & Kaffir Lime Leaves", price: 188000 },
        { name: "Nọng heo nướng Tây Bắc", en: { name: "Northwest Vietnamese grilled pork jowl" }, subtitle: "Northwest Grilled Pork Jowl", price: 198000 },
        { name: "Ba chỉ một nắng cuốn lá mơ", en: { name: "Lightly sun-dried pork belly with skunkvine leaves" }, subtitle: "Grilled Dried Pork Belly With Skunkvine Leaves", price: 188000 },
        { name: "Nọng heo nướng ngũ vị", en: { name: "Five-spice grilled pork jowl" }, subtitle: "Five-spice Grilled Pork Jowl", price: 213000 },
        { name: "Ba chỉ cháy cạnh tiêu xanh", en: { name: "Crispy pork belly with green peppercorns" }, subtitle: "Crispy Pork Belly With Green Pepper", price: 188000 },
        { name: "Sườn nướng cao bồi", en: { name: "Cowboy-style grilled pork ribs" }, subtitle: "Western-style Grilled Pork Ribs", price: 278000 },
        { name: "Sườn heo nấu kiểu Thái", en: { name: "Thai-style pork ribs" }, subtitle: "Thai Style Pork Ribs", price: 290000 },
        { name: "Diềm heo nướng Tây Bắc kèm kim chi", en: { name: "Northwest Vietnamese grilled pork skirt with kimchi" }, subtitle: "Northwest Grilled Pork Skirt With Kimchi", price: 213000 },
      ],
    },
    {
      id: "chuyen-nha-bo",
      name: "Chuyện nhà bò",
      short: "Bò",
      tagline: "Từ bò lúc lắc tới bò nướng phiến đá khói lửa.",
      items: [
        { name: "Lá sách bò tê cay", tags: ["spicy"], en: { name: "Numbing and spicy beef tripe" }, subtitle: "Spicy Beef Tripe", price: 213000 },
        { name: "Bò tương bần", en: { name: "Beef with fermented soybean sauce" }, subtitle: "Beef With Fermented Bean Sauce", price: 252000 },
        { name: "Bò kéo pháo", en: { name: "Beef with pickled eggplant" }, subtitle: "Beef & Pickled Eggplant", price: 252000 },
        { name: "Bò lúc lắc", en: { name: "Shaking beef" }, subtitle: "Shaking Beef", price: 252000 },
        { name: "Bò cuộn lá lốt", en: { name: "Grilled beef wrapped in wild betel leaves" }, subtitle: "Grilled Beef Wrapped in Betel Leaves", price: 248000 },
        { name: "Gân bò xào sa tế", tags: ["spicy"], en: { name: "Stir-fried beef tendon with chili paste" }, subtitle: "Stir-fried Beef Tendon With Satay Sauce", price: 204000 },
        { name: "Bắp bò ngâm tương", en: { name: "Soy-marinated beef shank" }, subtitle: "Soy-marinated Beef Shank", price: 293000 },
        { name: "Bò thượng hạng nướng ngũ vị", en: { name: "Five-spice grilled prime beef" }, subtitle: "Five-spice Grilled Prime Beef", price: 406000 },
        { name: "Bò nướng phiến đá khói lửa", en: { name: "Beef grilled on a hot stone" }, subtitle: "Hot Stone Grilled Beef", price: 444000 },
      ],
    },
    {
      id: "chuyen-nha-ga",
      name: "Chuyện nhà gà",
      short: "Gà",
      tagline: "Gà tre mắm nhĩ, chân, sụn, cánh. Chiên mắm hay rang muối?",
      items: [
        { name: "Gà tre mắm nhĩ", en: { name: "Bantam chicken with fish sauce" }, subtitle: "Free-range Chicken With Fish Sauce", price: 278000 },
        { name: "Chân gà chiên mắm", en: { name: "Fried chicken feet with fish sauce" }, subtitle: "Fried Chicken Feet With Fish Sauce", price: 137000 },
        { name: "Sụn gà chiên mắm", en: { name: "Fried chicken cartilage with fish sauce" }, subtitle: "Fried Chicken Cartilage With Fish Sauce", price: 149000 },
        { name: "Gà nướng ngũ vị kèm xôi gấc", en: { name: "Five-spice grilled chicken with gac sticky rice" }, subtitle: "Five-spice Grilled Chicken With Sticky Rice", price: 278000 },
        { name: "Cánh gà rang muối lá chanh", en: { name: "Chicken wings with seasoned salt and lime leaves" }, subtitle: "Roasted Chicken Wings With Salt & Kaffir Lime Leaves", price: 162000 },
        { name: "Cánh gà chiên mắm", en: { name: "Fried chicken wings with fish sauce" }, subtitle: "Fried Chicken Wings With Fish Sauce", price: 162000 },
        { name: "Gà xào Kung Pao", en: { name: "Kung Pao chicken" }, subtitle: "Kung Pao Chicken", price: 255000 },
      ],
    },
    {
      id: "chuyen-nha-tom",
      name: "Chuyện nhà tôm",
      short: "Tôm",
      tagline: "Tôm sú cháy tỏi, nướng muối ớt hay nổ cốm rang?",
      items: [
        { name: "Tôm sú cháy kim chi", en: { name: "Wok-tossed tiger prawns with kimchi" }, subtitle: "Wok-tossed Tiger Prawns With Kimchi", price: 278000 },
        { name: "Tôm sốt Thái", en: { name: "Shrimp in Thai-style sauce" }, subtitle: "Thai Style Shrimp", price: 200000 },
        { name: "Tôm sú nướng muối ớt", tags: ["spicy"], en: { name: "Grilled tiger prawns with chili salt" }, subtitle: "Grilled Prawns With Chili Salt", price: 252000 },
        { name: "Tôm sú nổ cốm rang", en: { name: "Tiger prawns with toasted young rice" }, subtitle: "Firecracker Prawns With Roasted Young Rice", price: 278000 },
        { name: "Tôm sú xào sốt bơ cay", tags: ["spicy"], en: { name: "Stir-fried tiger prawns in spicy butter sauce" }, subtitle: "Stir-fried Prawns With Spicy Butter Sauce", price: 278000 },
        { name: "Tôm sú cháy tỏi", en: { name: "Tiger prawns with crispy garlic" }, subtitle: "Prawns With Crispy Garlic", price: 278000 },
      ],
    },
    {
      id: "chuyen-nha-ech",
      name: "Chuyện nhà ếch",
      short: "Ếch",
      tagline: "Ếch xào sả ớt hoặc rang lá chanh.",
      items: [
        { name: "Ếch xào sả ớt", tags: ["spicy"], en: { name: "Stir-fried frog with lemongrass and chili" }, subtitle: "Stir-fried Frog With Lemongrass & Chili", price: 188000 },
        { name: "Ếch rang lá chanh", en: { name: "Frog with lime leaves" }, subtitle: "Roasted Frog With Kaffir Lime Leaves", price: 188000 },
      ],
    },
    {
      id: "suc-soi",
      name: "Sục sôi",
      short: "Lẩu",
      tagline: "Lẩu sôi giữa bàn cho đêm Đà Lạt se lạnh.",
      items: [
        { name: "Lẩu bắp bò riêu tôm", tags: ["filling"], en: { name: "Beef shank hot pot with shrimp broth" }, subtitle: "Beef Shank & Shrimp Paste Hotpot", price: 380000 },
        { name: "Lẩu gà tiềm đại bổ", tags: ["filling"], en: { name: "Herbal chicken hot pot" }, subtitle: "Nutritious Herbal Chicken Hotpot", price: 508000 },
        { name: "Lẩu ếch măng cay", tags: ["spicy", "filling"], en: { name: "Spicy frog and bamboo shoot hot pot" }, subtitle: "Spicy Bamboo Shoot Frog Hotpot", price: 213000 },
        { name: "Lẩu hải sản Tom Yum", tags: ["filling"], en: { name: "Tom Yum seafood hot pot" }, subtitle: "Tom Yum Seafood Hotpot", price: 380000 },
      ],
    },
    {
      id: "hoi-suc",
      name: "Hồi sức",
      short: "Canh",
      tagline: "Thố tiềm và canh bầu cho ấm bụng.",
      items: [
        { name: "Thố tiềm tam sung sung", en: { name: "Chicken offal stew with three herbs" }, subtitle: "Braised Chicken Offal Pot With Triple Herbs", price: 508000 },
        { name: "Canh bầu nấu tôm", en: { name: "Gourd soup with shrimp" }, subtitle: "Gourd Soup With Shrimp", price: 188000 },
        { name: "Canh bầu nấu nghêu", en: { name: "Gourd soup with clams" }, subtitle: "Gourd Soup With Clams", price: 188000 },
      ],
    },
    {
      id: "ben-bi",
      name: "Bền bỉ",
      short: "Cơm, mì, cháo",
      tagline: "Ăn no cơm chiên, mì xào, cháo rồi chơi tiếp.",
      items: [
        { name: "Mì xào hải sản", tags: ["filling"], en: { name: "Stir-fried seafood noodles" }, subtitle: "Stir-fried Seafood Noodles", price: 200000 },
        { name: "Mì xào bò", tags: ["filling"], en: { name: "Stir-fried beef noodles" }, subtitle: "Stir-fried Beef Noodles", price: 188000 },
        { name: "Cơm chiên cá mặn", tags: ["filling"], en: { name: "Salted fish fried rice" }, subtitle: "Salted Fish Fried Rice", price: 188000 },
        { name: "Cơm chiên dưa bò", tags: ["filling"], en: { name: "Beef and pickled mustard greens fried rice" }, subtitle: "Beef & Pickled Mustard Greens Fried Rice", price: 188000 },
        { name: "Cơm chiên Hải Hoàng Bào", tags: ["filling"], en: { name: "Imperial seafood fried rice" }, subtitle: "Imperial Seafood Fried Rice", price: 213000 },
        { name: "Cháo bò băm", tags: ["filling"], en: { name: "Minced beef rice porridge" }, subtitle: "Minced Beef Porridge", price: 162000 },
        { name: "Cháo hải sản", tags: ["filling"], en: { name: "Seafood rice porridge" }, subtitle: "Seafood Porridge", price: 188000 },
        { name: "Cơm chiên Bát Bửu", tags: ["filling"], en: { name: "Eight-treasure fried rice" }, subtitle: "Eight-treasure Fried Rice", price: 236000 },
      ],
    },
    {
      id: "tai-sinh",
      name: "Tái sinh",
      short: "Rau & đậu",
      tagline: "Rau xào tỏi, đậu khuôn và bắp xào tép đồng.",
      items: [
        { name: "Bắp xào tép đồng", en: { name: "Stir-fried corn with freshwater shrimp" }, subtitle: "Stir-fried Corn With Freshwater Shrimp", price: 162000 },
        { name: "Rau rừng xào tỏi", en: { name: "Wild greens stir-fried with garlic" }, subtitle: "Stir-fried Forest Vegetables With Garlic", price: 84000 },
        { name: "Rau muống xào tỏi", en: { name: "Water spinach stir-fried with garlic" }, subtitle: "Stir-fried Morning Glory With Garlic", price: 84000 },
        { name: "Đọt su su xào tỏi", en: { name: "Chayote shoots stir-fried with garlic" }, subtitle: "Stir-fried Chayote Shoots With Garlic", price: 84000 },
        { name: "Đậu khuôn chiên", en: { name: "Fried tofu" }, subtitle: "Fried Tofu", price: 84000 },
        { name: "Đậu khuôn mỡ hành", en: { name: "Tofu with scallion oil" }, subtitle: "Tofu With Scallion Oil", price: 84000 },
        { name: "Đậu khuôn cháy sả", en: { name: "Fried tofu with lemongrass" }, subtitle: "Fried Tofu With Lemongrass", price: 84000 },
      ],
    },
    {
      id: "chua-say",
      name: "Chưa say",
      short: "Rượu & vang",
      tagline: "Tháp Sapporo, rượu, vang Pháp và rượu trái cây.",
      items: [
        { name: "Tháp Sapporo", en: { name: "Sapporo beer tower" }, subtitle: "Sapporo Beer Tower", price: 638000 },
        { name: "Soju Chamisul", en: { name: "Chamisul soju" }, price: 182000 },
        { name: "Vodka Cheers", en: { name: "Cheers vodka" }, price: 898000 },
        { name: "Gin Cheers", en: { name: "Cheers gin" }, price: 1125000 },
        { name: "Jim Beam", en: { name: "Jim Beam" }, price: 1125000 },
        { name: "Jose Cuervo Tequila", en: { name: "Jose Cuervo tequila" }, price: 1534000 },
        { name: "Jagermeister", en: { name: "Jagermeister" }, price: 1125000 },
        { name: "Rivage", en: { name: "Rivage", description: "Grenache – Tempranillo" }, subtitle: "France", description: "Grenache – Tempranillo", price: 670000 },
        { name: "Chateau du Pin", en: { name: "Chateau du Pin", description: "Cab. Franc – Cab. Sauvignon – Merlot" }, subtitle: "France", description: "Cab. Franc – Cab. Sauvignon – Merlot", price: 759000 },
        { name: "Rim-mơ The Hot", en: { name: "The Hot apricot wine" }, subtitle: "Vietnamese Apricot Wine", price: 55000 },
        { name: "Áp-pồ Meow Meow", en: { name: "Wild hawthorn wine" }, subtitle: "Vietnamese Wild Hawthorn Wine", price: 55000 },
      ],
    },
    {
      id: "thap-chill-tu-do",
      name: "Tháp chill tự do",
      short: "Tháp chill",
      tagline: "Tháp cocktail cho cả bàn.",
      items: [
        { name: "Bomb Peach", en: { name: "Bomb Peach", description: "Cheers vodka, Cointreau, pomelo syrup, peach syrup, pineapple juice, and soda." }, description: "Vodka Cheers, Cointreau, syrup bưởi, syrup đào, nước ép thơm, soda.", price: 897000 },
        { name: "Jager Bomb Tower", en: { name: "Jager Bomb Tower", description: "Cheers vodka, Bacardi rum, blue curaçao, and pineapple juice." }, description: "Vodka Cheers, rum Bacardi, Blue Curacao, nước ép thơm.", price: 1010000 },
      ],
    },
  ],
};

export const menu: MenuContent = {
  label: "MENU NHẬU · THE HOT",
  headline: "Mồi bén. Bia lạnh.",
  editorial: "Từ món lai rai đến món ăn no, gọi theo gu của cả bàn.",
  groups: [anChoi, premium],
  pairings: site.beerOffer,
  footnote: "Giá VNĐ, đã gồm VAT. Nhắn The Hot để hỏi món đang có và ưu đãi hôm bạn ghé.",
};

/** The two tabs, shared by the list and the flip book. */
export const menuGroups: readonly MenuGroup[] = menu.groups;
