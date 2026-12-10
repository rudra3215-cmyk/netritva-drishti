/**
 * SAMPLE news storylines. Invented for the demo, stored with is_sample = true.
 * No real private person is named. Outlets are invented. No story is about a
 * named official, party or community. Nothing here encodes caste or religion.
 *
 * Each storyline produces items across the last 30 nights following a curve,
 * so that ranking shows believable rising and falling issues.
 */
import type { Topic } from "@/lib/campaign";

export type Curve = "rising" | "steady" | "falling" | "late_spike" | "low";

export type Storyline = {
  key: string;
  campaign: "up-2027" | "uk-2027";
  seat: number | null; // null = statewide
  topic: Topic;
  curve: Curve;
  peak: number; // items on the busiest night
  relevance: number; // 0..1 place-name match strength
  title: string;
  title_hi: string;
  summary: string;
  headlines: { lang: "hi" | "en"; title: string; body: string }[];
  posts?: string[]; // short public posts, Hindi
  field?: string[]; // field worker reports, Hindi
  answer: string; // suggested line for "answer today" (used by the mock drafter later)
};

export const OUTLETS_HI = ["Lok Awaaz", "Pradesh Darpan", "Nagar Samachar", "Janvani Express", "Gram Sandesh"];
export const OUTLETS_EN = ["The Provincial Times", "City Ledger", "Northern Dispatch"];

export const STORYLINES: Storyline[] = [
  // ---------------- Uttar Pradesh ----------------
  {
    key: "up-exam-reexam",
    campaign: "up-2027",
    seat: null,
    topic: "jobs_exams",
    curve: "rising",
    peak: 9,
    relevance: 0.6,
    title: "Re-exam date still not announced after recruitment paper leak",
    title_hi: "पेपर लीक के बाद भर्ती परीक्षा की नई तारीख का इंतज़ार",
    summary:
      "Candidates are asking for a fixed re-exam date and refund of travel costs. Coverage has grown each night this week, with coaching hubs in Lucknow and Prayagraj most vocal.",
    headlines: [
      { lang: "hi", title: "भर्ती परीक्षा रद्द होने के बाद अभ्यर्थी नई तारीख की मांग पर अड़े", body: "पेपर लीक की खबर के बाद रद्द हुई परीक्षा के अभ्यर्थियों ने कहा कि तैयारी पर महीनों का खर्च हुआ है और अब तक नई तारीख घोषित नहीं हुई।" },
      { lang: "hi", title: "कोचिंग हब में अभ्यर्थियों का धरना, दोबारा परीक्षा जल्द कराने की मांग", body: "अभ्यर्थियों ने शांतिपूर्ण धरना देकर परीक्षा कैलेंडर जारी करने और यात्रा खर्च लौटाने की मांग की।" },
      { lang: "en", title: "Aspirants wait for re-exam date weeks after paper leak", body: "Candidates say they cannot plan coaching fees or jobs until a date is fixed. Several groups are planning a signature campaign." },
      { lang: "hi", title: "पेपर लीक: अभ्यर्थियों ने कहा, परीक्षा केंद्र दूर न हों", body: "दोबारा परीक्षा में केंद्र गृह जनपद के पास रखने की मांग भी उठी।" },
      { lang: "en", title: "Recruitment re-exam: students want centres near home district", body: "Student groups also asked for free bus travel on exam day, as some states have offered before." },
    ],
    posts: ["री-एग्जाम की डेट कब आएगी? छह महीने की तैयारी बेकार न जाए।", "हमारे गांव से 14 बच्चे इस परीक्षा में बैठे थे, सब इंतज़ार में हैं।"],
    answer: "Commit publicly to a fixed exam calendar and free bus travel on exam day for candidates.",
  },
  {
    key: "up-veg-prices",
    campaign: "up-2027",
    seat: null,
    topic: "prices",
    curve: "steady",
    peak: 5,
    relevance: 0.5,
    title: "Vegetable prices stay high in city mandis",
    title_hi: "शहरी मंडियों में सब्ज़ियों के दाम ऊंचे",
    summary: "Tomato and onion prices are steady at a high level. Coverage is constant, not growing.",
    headlines: [
      { lang: "hi", title: "टमाटर-प्याज़ के दाम में राहत नहीं, रसोई का बजट बिगड़ा", body: "मंडी में थोक भाव स्थिर हैं पर खुदरा में दाम ऊंचे बने हुए हैं।" },
      { lang: "en", title: "Kitchen budgets squeezed as onion prices hold", body: "Traders blame transport costs; households say prices have not eased for a month." },
      { lang: "hi", title: "सब्ज़ी मंडी: हरी सब्ज़ियों के दाम दोगुने", body: "ठंड में आवक कम होने से हरी सब्ज़ियां महंगी हैं।" },
    ],
    answer: "Speak about household budgets; avoid numbers that cannot be sourced.",
  },
  {
    key: "up-322-paddy",
    campaign: "up-2027",
    seat: 322,
    topic: "farmers_crops",
    curve: "rising",
    peak: 7,
    relevance: 0.8,
    title: "Paddy procurement centres slow to weigh, farmers wait for days",
    title_hi: "धान क्रय केंद्रों पर तौल में देरी, किसान कई दिन से इंतज़ार में",
    summary:
      "Farmers near Gorakhpur say weighing at procurement centres takes days and payment is late. Field teams confirmed queues at two centres.",
    headlines: [
      { lang: "hi", title: "गोरखपुर: धान क्रय केंद्र पर तीन दिन से ट्रॉली खड़ी, तौल नहीं", body: "किसानों का कहना है कि बोरे की कमी बताकर तौल रोकी जा रही है।" },
      { lang: "hi", title: "धान बेचने आए किसान ठंड में रात गुज़ारने को मजबूर", body: "क्रय केंद्र पर अलाव और पानी की व्यवस्था नहीं है।" },
      { lang: "en", title: "Gorakhpur paddy farmers report payment delays after sale", body: "Several farmers say payment for paddy sold three weeks ago has not reached their accounts." },
      { lang: "hi", title: "गोरखपुर शहर से सटे केंद्रों पर टोकन व्यवस्था पर सवाल", body: "किसानों ने ऑनलाइन टोकन के बाद भी लंबी कतार की शिकायत की।" },
    ],
    posts: ["धान केंद्र पर आज भी तौल नहीं हुई। बोरा नहीं है, यही जवाब।"],
    field: ["क्रय केंद्र पर लगभग 40 ट्रॉलियां कतार में हैं, किसान दो दिन से रुके हैं।", "भुगतान में देरी की शिकायत 6 किसानों ने बूथ बैठक में की।"],
    answer: "Visit the two busiest centres today; set up tea, water and a help desk for farmers in the queue.",
  },
  {
    key: "up-322-streetlights",
    campaign: "up-2027",
    seat: 322,
    topic: "womens_safety",
    curve: "steady",
    peak: 3,
    relevance: 0.9,
    title: "Streetlights out on Golghar stretch, women commuters worried",
    title_hi: "गोलघर क्षेत्र में स्ट्रीटलाइट बंद, महिलाओं को परेशानी",
    summary: "Residents report a dark stretch near Golghar after 8 pm. Steady, local coverage.",
    headlines: [
      { lang: "hi", title: "गोलघर में कई दिन से स्ट्रीटलाइट बंद, शाम को निकलना मुश्किल", body: "छात्राओं और कामकाजी महिलाओं ने रोशनी की मांग की।" },
      { lang: "en", title: "Dark stretch near Golghar raises safety worries", body: "Residents say complaints to the helpline have not been acted on." },
    ],
    field: ["गोलघर रोड पर लगभग 12 खंभों की लाइट बंद है।"],
    answer: "Log the complaint publicly and follow up with the ward office; post a photo when lights return.",
  },
  {
    key: "up-390-doctor",
    campaign: "up-2027",
    seat: 390,
    topic: "health",
    curve: "rising",
    peak: 8,
    relevance: 0.9,
    title: "Urban health centre in Sigra without a doctor for two weeks",
    title_hi: "सिगरा के शहरी स्वास्थ्य केंद्र में दो हफ्ते से डॉक्टर नहीं",
    summary:
      "Patients are being sent to the district hospital. Coverage is rising and a field report confirms the OPD is run by a pharmacist.",
    headlines: [
      { lang: "hi", title: "सिगरा: स्वास्थ्य केंद्र पर डॉक्टर नहीं, मरीज़ लौटाए जा रहे", body: "ओपीडी में फार्मासिस्ट ही दवा दे रहे हैं, गंभीर मरीज़ों को रेफर किया जा रहा है।" },
      { lang: "en", title: "Varanasi Cantt health centre runs without doctor", body: "Mothers bringing children for check-ups say they were sent to the district hospital." },
      { lang: "hi", title: "वाराणसी कैंट क्षेत्र में स्वास्थ्य केंद्र की बदहाली पर लोगों में नाराज़गी", body: "स्थानीय लोगों ने स्थायी डॉक्टर की तैनाती की मांग की।" },
      { lang: "hi", title: "नदेसर के मरीज़ों को भी सिगरा केंद्र से निराशा", body: "बुज़ुर्ग मरीज़ों ने कहा कि ज़िला अस्पताल जाना महंगा पड़ता है।" },
    ],
    posts: ["सिगरा वाले हेल्थ सेंटर पर आज भी डॉक्टर नहीं थे। बच्चे को लेकर लौटना पड़ा।"],
    field: ["स्वास्थ्य केंद्र पर आज ओपीडी फार्मासिस्ट चला रहे थे, लगभग 30 मरीज़ लौटे।"],
    answer: "Hold a free health camp near the centre this week and ask publicly for a permanent doctor.",
  },
  {
    key: "up-390-roads",
    campaign: "up-2027",
    seat: 390,
    topic: "roads",
    curve: "falling",
    peak: 5,
    relevance: 0.7,
    title: "Dug-up road near Mahmoorganj being repaired",
    title_hi: "महमूरगंज में खुदी सड़क की मरम्मत शुरू",
    summary: "Complaints about a road dug for pipe work peaked two weeks ago; repairs have started and coverage is falling.",
    headlines: [
      { lang: "hi", title: "महमूरगंज: पाइपलाइन के लिए खुदी सड़क से जाम", body: "दुकानदारों ने कहा कि ग्राहक नहीं आ रहे।" },
      { lang: "hi", title: "महमूरगंज में सड़क मरम्मत का काम शुरू", body: "लोगों ने राहत की सांस ली, पर धूल की शिकायत बनी है।" },
      { lang: "en", title: "Mahmoorganj road repair begins after weeks of complaints", body: "Shopkeepers say business should recover once the road is resurfaced." },
    ],
    answer: "No action needed; watch for the resurfacing date.",
  },
  {
    key: "up-174-rollcamp",
    campaign: "up-2027",
    seat: 174,
    topic: "voter_roll",
    curve: "rising",
    peak: 5,
    relevance: 0.9,
    title: "Voter roll correction camps at booths this weekend",
    title_hi: "इस सप्ताहांत बूथों पर मतदाता सूची सुधार शिविर",
    summary: "Special camps for new names and corrections are coming up. Young first-time voters in Hazratganj and Aminabad are asking how to apply.",
    headlines: [
      { lang: "hi", title: "लखनऊ मध्य: बूथों पर सूची सुधार के लिए विशेष शिविर", body: "नए मतदाता फॉर्म 6 और सुधार के लिए फॉर्म 8 भर सकेंगे।" },
      { lang: "en", title: "First-time voters urged to check names before camp deadline", body: "Officials said booth level officers will sit at polling stations on Saturday and Sunday." },
      { lang: "hi", title: "हज़रतगंज और अमीनाबाद में नए मतदाताओं में जागरूकता", body: "कॉलेज छात्रों ने ऑनलाइन आवेदन में दिक्कत की बात कही।" },
    ],
    field: ["बूथ 112 पर पिछली बार 40 से ज़्यादा लोगों के नाम में गलती थी, इस बार शिविर में मदद चाहिए।"],
    answer: "Put a help desk at the 20 busiest booths during the camp to help first-time voters fill Form 6.",
  },
  {
    key: "up-174-water",
    campaign: "up-2027",
    seat: 174,
    topic: "water",
    curve: "falling",
    peak: 6,
    relevance: 0.8,
    title: "Aminabad water supply back after pipe burst",
    title_hi: "पाइप फटने के बाद अमीनाबाद में पानी की आपूर्ति बहाल",
    summary: "A burst main cut water for three days. Supply is back; coverage is falling.",
    headlines: [
      { lang: "hi", title: "अमीनाबाद में पाइप फटा, तीन दिन से पानी नहीं", body: "लोग टैंकर के भरोसे हैं।" },
      { lang: "hi", title: "अमीनाबाद में पानी की आपूर्ति बहाल", body: "जल संस्थान ने कहा कि मरम्मत पूरी हो गई है।" },
      { lang: "en", title: "Water supply restored in Aminabad", body: "Residents say pressure is still low in upper floors." },
    ],
    answer: "No action needed; thank residents for patience if asked.",
  },
  {
    key: "up-174-parking",
    campaign: "up-2027",
    seat: 174,
    topic: "local_works",
    curve: "low",
    peak: 2,
    relevance: 0.9,
    title: "Hazratganj traders ask for parking plan",
    title_hi: "हज़रतगंज के व्यापारियों ने पार्किंग योजना मांगी",
    summary: "A small, steady issue among traders.",
    headlines: [
      { lang: "hi", title: "हज़रतगंज में पार्किंग की समस्या, व्यापारी परेशान", body: "शाम को जाम से ग्राहक कम आते हैं।" },
      { lang: "en", title: "Hazratganj traders want a parking plan before wedding season", body: "Traders' body to meet city officials next week." },
    ],
    answer: "Meet the traders' body; listen and note their proposal.",
  },
  {
    key: "up-322-power",
    campaign: "up-2027",
    seat: 322,
    topic: "electricity",
    curve: "low",
    peak: 2,
    relevance: 0.8,
    title: "Evening power cuts in Rustampur",
    title_hi: "रुस्तमपुर में शाम को बिजली कटौती",
    summary: "Occasional, low-volume complaints.",
    headlines: [
      { lang: "hi", title: "रुस्तमपुर में शाम को घंटों बिजली गुल", body: "बच्चों की पढ़ाई पर असर।" },
      { lang: "en", title: "Rustampur residents report evening outages", body: "Power office says a transformer is being replaced." },
    ],
    answer: "Watch only.",
  },

  // ---------------- Uttarakhand ----------------
  {
    key: "uk-exam-reexam",
    campaign: "uk-2027",
    seat: null,
    topic: "jobs_exams",
    curve: "rising",
    peak: 6,
    relevance: 0.6,
    title: "Hill youth wait for recruitment re-exam schedule",
    title_hi: "पहाड़ के युवा भर्ती परीक्षा के नए कार्यक्रम के इंतज़ार में",
    summary: "Aspirants in Dehradun and Haldwani coaching hubs want a fixed date after a cancelled exam. Rising each night.",
    headlines: [
      { lang: "hi", title: "रद्द परीक्षा के बाद युवाओं ने मांगी नई तिथि", body: "देहरादून में अभ्यर्थियों ने ज्ञापन सौंपकर परीक्षा कैलेंडर जारी करने की मांग की।" },
      { lang: "en", title: "Dehradun aspirants seek exam calendar", body: "Students from hill districts say repeated travel to the city is costly." },
      { lang: "hi", title: "हल्द्वानी: कोचिंग छात्रों ने कहा, तारीख तय हो तो तैयारी करें", body: "छात्रों ने किराये और खर्च की चिंता जताई।" },
    ],
    posts: ["पहाड़ से देहरादून आकर तैयारी करना सस्ता नहीं है। तारीख बताओ।"],
    answer: "Commit to a published exam calendar and exam centres in hill districts.",
  },
  {
    key: "uk-migration",
    campaign: "uk-2027",
    seat: null,
    topic: "migration",
    curve: "steady",
    peak: 3,
    relevance: 0.5,
    title: "Hill villages keep emptying as young people leave for work",
    title_hi: "रोज़गार के लिए पलायन से पहाड़ के गांव खाली",
    summary: "A long-running, steady theme in hill districts.",
    headlines: [
      { lang: "hi", title: "पलायन: गांव में अब कुछ ही परिवार बचे", body: "युवा रोज़गार के लिए मैदानी शहरों में चले गए।" },
      { lang: "en", title: "Ghost villages: hill hamlets lose their young", body: "Villagers say a local job scheme would bring families back." },
    ],
    answer: "Use local jobs and homestay support as the theme in hill seats.",
  },
  {
    key: "uk-59-road",
    campaign: "uk-2027",
    seat: 59,
    topic: "roads",
    curve: "late_spike",
    peak: 7,
    relevance: 0.9,
    title: "Damaged road near Kathgodam still not repaired",
    title_hi: "काठगोदाम के पास क्षतिग्रस्त सड़क अब तक ठीक नहीं",
    summary: "A stretch damaged by a slip is now causing daily jams. Coverage jumped in the last two nights after a school bus got stuck.",
    headlines: [
      { lang: "hi", title: "काठगोदाम: टूटी सड़क पर स्कूल बस फंसी, बच्चे पैदल निकले", body: "अभिभावकों ने सड़क की तुरंत मरम्मत की मांग की।" },
      { lang: "en", title: "School bus stuck on damaged Kathgodam road", body: "No one was hurt; parents demanded urgent repair." },
      { lang: "hi", title: "हल्द्वानी-काठगोदाम मार्ग पर रोज़ जाम", body: "व्यापारियों ने कहा कि सड़क से कारोबार पर असर।" },
    ],
    posts: ["आज फिर काठगोदाम वाली सड़क पर 40 मिनट जाम।"],
    field: ["टूटी सड़क पर आज सुबह स्कूल बस फंसी, लगभग 50 मीटर हिस्सा खराब है।"],
    answer: "Visit the stretch with parents today and press for a repair date in writing.",
  },
  {
    key: "uk-59-traffic",
    campaign: "uk-2027",
    seat: 59,
    topic: "tourism_pilgrimage",
    curve: "rising",
    peak: 4,
    relevance: 0.8,
    title: "Weekend tourist traffic chokes Haldwani",
    title_hi: "सप्ताहांत पर पर्यटकों के वाहनों से हल्द्वानी में जाम",
    summary: "Weekend traffic to the hills is rising with the holiday season.",
    headlines: [
      { lang: "hi", title: "पहाड़ जाने वाले पर्यटकों से हल्द्वानी में लंबा जाम", body: "स्थानीय लोग घंटों फंसे रहे।" },
      { lang: "en", title: "Holiday rush: Haldwani residents stuck in weekend jams", body: "Traders want a bypass plan and better signals." },
    ],
    answer: "Propose weekend traffic volunteers at the three worst junctions.",
  },
  {
    key: "uk-20-water",
    campaign: "uk-2027",
    seat: 20,
    topic: "water",
    curve: "rising",
    peak: 5,
    relevance: 0.9,
    title: "Water supply cut for days in parts of Rajpur Road",
    title_hi: "राजपुर रोड के कई इलाकों में दिनों से पानी नहीं",
    summary: "Residents of Jakhan and Rajpur report low or no supply. Rising, field-confirmed.",
    headlines: [
      { lang: "hi", title: "जाखन में तीन दिन से पानी नहीं, लोग टैंकर पर निर्भर", body: "जल संस्थान ने मोटर खराब होने की बात कही।" },
      { lang: "en", title: "Rajpur Road colonies face water shortage", body: "Residents say tankers come irregularly." },
      { lang: "hi", title: "डालनवाला में भी पानी का दबाव कम", body: "ऊपरी मंज़िलों तक पानी नहीं पहुंच रहा।" },
    ],
    field: ["जाखन की दो गलियों में तीन दिन से पानी नहीं आया, टैंकर भी देर से आया।"],
    answer: "Arrange a water tanker for Jakhan today and post the schedule.",
  },
  {
    key: "uk-20-trees",
    campaign: "uk-2027",
    seat: 20,
    topic: "environment_land",
    curve: "falling",
    peak: 5,
    relevance: 0.8,
    title: "Residents protest tree felling for road widening",
    title_hi: "सड़क चौड़ीकरण के लिए पेड़ कटान का विरोध",
    summary: "A protest two weeks ago drew coverage; it has faded since.",
    headlines: [
      { lang: "hi", title: "राजपुर रोड पर पेड़ कटान के विरोध में नागरिक जुटे", body: "लोगों ने पेड़ों से लिपटकर विरोध जताया।" },
      { lang: "en", title: "Citizens rally to save trees on Rajpur Road", body: "Organisers asked for a public hearing on the widening plan." },
    ],
    answer: "Watch only; support a public hearing if asked.",
  },
  {
    key: "uk-31-power",
    campaign: "uk-2027",
    seat: 31,
    topic: "electricity",
    curve: "rising",
    peak: 5,
    relevance: 0.9,
    title: "Long power cuts in Roorkee hit small factories",
    title_hi: "रुड़की में लंबी बिजली कटौती से छोटे कारखाने प्रभावित",
    summary: "Small units and students complain of 4 to 6 hour cuts. Rising this week.",
    headlines: [
      { lang: "hi", title: "रुड़की में घंटों बिजली गुल, छोटे उद्योगों का काम ठप", body: "कारखाना मालिकों ने कहा कि जनरेटर का खर्च बढ़ गया।" },
      { lang: "en", title: "Roorkee units lose shifts to power cuts", body: "Workers sent home early as outages stretch to six hours." },
      { lang: "hi", title: "रामनगर रुड़की में छात्रों की पढ़ाई पर असर", body: "परीक्षा के समय बिजली कटौती से परेशानी।" },
    ],
    field: ["सिविल लाइंस में आज भी 5 घंटे बिजली नहीं रही।"],
    answer: "Meet small factory owners and ask for a published load-shedding schedule.",
  },
  {
    key: "uk-31-cane",
    campaign: "uk-2027",
    seat: 31,
    topic: "farmers_crops",
    curve: "steady",
    peak: 3,
    relevance: 0.7,
    title: "Sugarcane farmers wait for pending payments",
    title_hi: "गन्ना किसानों को बकाया भुगतान का इंतज़ार",
    summary: "Steady complaints about delayed cane payments near Roorkee.",
    headlines: [
      { lang: "hi", title: "गन्ना भुगतान में देरी, किसान नाराज़", body: "किसानों ने समय पर भुगतान की मांग की।" },
      { lang: "en", title: "Cane growers near Roorkee await dues", body: "Farmers say delays push them to borrow for the next crop." },
    ],
    answer: "Hold a farmers' meeting and collect payment slips to show the delay.",
  },
];

/** Items expected on night n (0 = 30 nights ago, 29 = last night) before noise. */
export function curveValue(curve: Curve, n: number, peak: number): number {
  const t = n / 29;
  switch (curve) {
    case "rising":
      return n < 20 ? peak * 0.2 : peak * (0.2 + 0.8 * ((n - 20) / 9) ** 1.4);
    case "steady":
      return peak * 0.7;
    case "falling":
      // peaked around night 14, fading since
      return n < 14 ? peak * (0.2 + 0.8 * (n / 14)) : peak * Math.max(0.1, 1 - (n - 14) / 14);
    case "late_spike":
      return n >= 28 ? peak : n >= 22 ? peak * 0.25 : peak * 0.1;
    case "low":
      return peak * 0.4 * (0.8 + 0.4 * t);
  }
}

/** Extra sentences so copies of one story from different outlets are not identical text. */
export const DETAILS_HI = [
  "स्थानीय लोगों ने शिकायत दर्ज कराई है।",
  "मामले पर प्रशासन की प्रतिक्रिया का इंतज़ार है।",
  "लोगों का कहना है कि समस्या कई दिनों से बनी हुई है।",
  "कुछ लोगों ने सोशल मीडिया पर भी तस्वीरें साझा कीं।",
  "व्यापारियों और राहगीरों ने भी परेशानी बताई।",
  "बुज़ुर्गों को सबसे ज़्यादा दिक्कत हो रही है।",
];
export const DETAILS_EN = [
  "Residents say they have filed complaints.",
  "Officials have not yet responded.",
  "Locals say the problem has lasted several days.",
  "Some residents shared photos online.",
  "Shopkeepers and commuters also reported trouble.",
];
