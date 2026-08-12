// SEO content domain logic.
//
// Implements the storage and filtering logic for bilingual (EN/SW) articles,
// FAQ items, and regional directories, plus the region-slug filters over the
// existing hospitals and ambulances maps. Also owns the seed data for the
// 3 patient guides and 8 regional directory entries that back the Phelp Health
// Resource Center and the auto-generated regional landing pages.

import Map "mo:core/Map";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Text "mo:core/Text";
import Order "mo:core/Order";

import Common "../types/common";
import SeoTypes "../types/seo-content";
import HospitalizationTypes "../types/hospitalization";
import AmbulanceTypes "../types/ambulance";

module {
  public type Article = SeoTypes.Article;
  public type FaqItem = SeoTypes.FaqItem;
  public type RegionalDirectory = SeoTypes.RegionalDirectory;
  public type ArticleCategory = SeoTypes.ArticleCategory;
  public type Hospital = HospitalizationTypes.Hospital;
  public type Ambulance = AmbulanceTypes.Ambulance;

  /// List all published articles, newest-first by createdAt.
  public func listArticles(
    articles : Map.Map<SeoTypes.ArticleId, Article>,
  ) : [Article] {
    articles.values().toArray().sort(func(a : Article, b : Article) : Order.Order {
      // newest-first: descending by createdAt
      Nat.compare(b.createdAt, a.createdAt);
    });
  };

  /// Fetch a single article by its URL slug. Returns null when no article
  /// matches (the frontend renders a 404).
  public func getArticleBySlug(
    articles : Map.Map<SeoTypes.ArticleId, Article>,
    slug : Text,
  ) : ?Article {
    articles.values().find(func(a : Article) : Bool { a.slug == slug });
  };

  /// List all FAQ items across all articles. De-duplicated and flattened
  /// so the FAQPage JSON-LD schema can be generated from a single call.
  /// De-duplication is by the English question text (the canonical key).
  public func listFaqs(
    articles : Map.Map<SeoTypes.ArticleId, Article>,
  ) : [FaqItem] {
    let seen = Map.empty<Text, FaqItem>();
    for (article in articles.values()) {
      for (faq in article.faqItems.vals()) {
        if (seen.get(faq.question.en) == null) {
          seen.add(faq.question.en, faq);
        };
      };
    };
    seen.values().toArray();
  };

  /// List FAQ items filtered by article category. Used by category-specific
  /// landing pages (e.g. /resources/sha-funding#faq). De-duplicated by the
  /// English question text.
  public func listFaqsByCategory(
    articles : Map.Map<SeoTypes.ArticleId, Article>,
    category : ArticleCategory,
  ) : [FaqItem] {
    let seen = Map.empty<Text, FaqItem>();
    for (article in articles.values()) {
      if (article.category == category) {
        for (faq in article.faqItems.vals()) {
          if (seen.get(faq.question.en) == null) {
            seen.add(faq.question.en, faq);
          };
        };
      };
    };
    seen.values().toArray();
  };

  /// List all configured regional directories. Drives the auto-generated
  /// regional landing pages (/hospitals/<region-slug>, /ambulance/<region-slug>).
  public func listRegions(
    regions : Map.Map<Text, RegionalDirectory>,
  ) : [RegionalDirectory] {
    regions.values().toArray();
  };

  /// Filter hospitals by region slug, leveraging the existing hospitals map.
  /// Matches on the Hospital.region Text field against the supplied slug.
  public func listHospitalsByRegion(
    hospitals : Map.Map<Common.HospitalId, Hospital>,
    regionSlug : Text,
  ) : [Hospital] {
    hospitals.values().filter(func(h : Hospital) : Bool { h.region == regionSlug }).toArray();
  };

  /// Filter ambulances by region slug, leveraging the existing ambulances map.
  /// Matches on the Ambulance.homeRegion Text field against the supplied slug.
  public func listAmbulancesByRegion(
    ambulances : Map.Map<Common.AmbulanceId, Ambulance>,
    regionSlug : Text,
  ) : [Ambulance] {
    ambulances.values().filter(func(a : Ambulance) : Bool { a.homeRegion == regionSlug }).toArray();
  };

  // ---------------------------------------------------------------------------
  // Seed data — 3 patient guides + 8 regional directory entries.
  // Called lazily by the mixin on first query (M0014 workaround).
  // ---------------------------------------------------------------------------

  /// Seed the 3 patient guides into the articles map. Idempotent: skips any
  /// slug that already exists so re-seeding after an upgrade is safe.
  public func seedArticles(
    articles : Map.Map<SeoTypes.ArticleId, Article>,
    nextId : { var next : Nat },
  ) {
    let now : Common.Timestamp = 0; // placeholder; mixin overrides with Time.now()
    let guides : [Article] = [
      {
        id = 0;
        slug = "how-to-use-sha-level-4-5-hospitals-kenya";
        title = {
          en = "Step-by-Step Guide: How to Use SHA at Level 4 & 5 Hospitals in Kenya";
          sw = "Mwongozo wa Hatua kwa Hatua: Jinsi ya Kutumia SHA katika Hospitali za Ngazi ya 4 na 5 nchini Kenya";
        };
        summary = {
          en = "Register for SHA, verify your member number, and access covered care at Level 4 and 5 hospitals across Kenya. This guide walks through registration, eligibility, and what to do at the hospital.";
          sw = "Jiandikishe kwa SHA, thibitisha nambari yako ya uanachama, na upate matibabu yaliyofunikwa katika hospitali za Ngazi ya 4 na 5 nchini Kenya. Mwongozo huu unaelezea usajili, ustahili, na cha kufanya hospitalini.";
        };
        body = {
          en = "The Social Health Authority (SHA) replaces NHIF and covers Kenyans at Level 4 and 5 hospitals nationwide. Follow these steps: (1) Register for SHA at any SHA office, hospital, or online via the SHA portal. (2) Receive your member number and verify it on the Phelp Health app. (3) At a Level 4 or 5 hospital, present your member number at admission. (4) The hospital verifies eligibility with SHA and bills covered services directly. (5) For services outside the baseline cover, use Phelp Shield or crowdfunding to gap-fund the unpaid balance. Always carry your member number and a valid ID.";
          sw = "Mamlaka ya Afya ya Kijamii (SHA) inachukua nafasi ya NHIF na inafunika Wakenya katika hospitali za Ngazi ya 4 na 5 nchini nzima. Fuata hatua hizi: (1) Jiandikishe kwa SHA katika ofisi yoyote ya SHA, hospitali, au mtandaoni kupitia tovuti ya SHA. (2) Pokea nambari yako ya uanachama na uithibitishe kwenye programu ya Phelp Health. (3) Katika hospitali ya Ngazi ya 4 au 5, wasilisha nambari yako ya uanachama wakati wa kuandikishwa. (4) Hospitali inathibitisha ustahili na SHA na kutoa bili ya huduma zilizofunikwa moja kwa moja. (5) Kwa huduma nje ya bima ya msingi, tumia Phelp Shield au uchangishaji wa fedha kujaza salio lisilolipwa. Daima beba nambari yako ya uanachama na kitambulisho halali.";
        };
        category = #shaFunding;
        faqItems = [
          {
            question = {
              en = "How do I register for SHA in Kenya?";
              sw = "Ninajiandikishaaje kwa SHA nchini Kenya?";
            };
            answer = {
              en = "Visit any SHA office, an accredited hospital, or the SHA online portal with your national ID or passport. Registration is free and you receive a member number immediately.";
              sw = "Tembelea ofisi yoyote ya SHA, hospitali iliyothibitishwa, au tovuti ya SHA mtandaoni pamoja na kitambulisho chako cha kitaifa au pasipoti. Usajili ni wa bure na unapata nambari ya uanachama mara moja.";
            };
          },
          {
            question = {
              en = "What is the SHA baseline cover at Level 4 and 5 hospitals?";
              sw = "Bima ya msingi ya SHA katika hospitali za Ngazi ya 4 na 5 ni ipi?";
            };
            answer = {
              en = "The SHA baseline cover includes inpatient and outpatient services, maternity, emergency care, and selected surgeries at Level 4 and 5 hospitals, billed directly to SHA after eligibility verification.";
              sw = "Bima ya msingi ya SHA inajumuisha huduma za wagonjwa wa kulazwa na wa nje, uzazi, huduma ya dharura, na upasuaji uliochaguliwa katika hospitali za Ngazi ya 4 na 5, ambazo hulipwa moja kwa moja kwa SHA baada ya uthibitisho wa ustahili.";
            };
          },
          {
            question = {
              en = "How do I pay a hospital bill not covered by SHA in Kenya?";
              sw = "Ninavalipiaje bili ya hospitali isiyo funikwa na SHA nchini Kenya?";
            };
            answer = {
              en = "For the uncovered balance, use Phelp Shield gap-funding, start a medical crowdfunding campaign on Phelp Health, or pay via M-Pesa, Airtel Money, or card. Phelp Shield covers urgent gaps while crowdfunding raises community support.";
              sw = "Kwa salio lisilofunikwa, tumia Phelp Shield kujaza pengo, anzisha kampeni ya uchangishaji wa matibabu kwenye Phelp Health, au lipa kupitia M-Pesa, Airtel Money, au kadi. Phelp Shield hufunika mapengo ya dharura wakati uchangishaji hukusanya msaada wa jamii.";
            };
          },
        ];
        relatedSlugs = ["phelp-shield-crowdfunding-unpaid-hospital-bills"];
        createdAt = now;
        updatedAt = now;
      },
      {
        id = 0;
        slug = "medical-emergency-ambulance-dispatch-kwale-coast";
        title = {
          en = "What to Do in a Medical Emergency: Fast Ambulance Dispatch in Kwale & Coast Region";
          sw = "Cha Kufanya Katika Dharura ya Matibabu: Upelelezi wa Haraka wa Ambulansi Kwale na Mkoa wa Pwani";
        };
        summary = {
          en = "A step-by-step guide to requesting an ambulance in Kwale, Diani, and the Coast Region, with live tracking, ETA, and pre-admission notification to the destination hospital.";
          sw = "Mwongozo wa hatua kwa hatua wa kuomba ambulansi Kwale, Diani, na Mkoa wa Pwani, pamoja na ufuatiliaji wa moja kwa moja, muda wa kufika, na arifa ya kuandikishwa mapema kwa hospitali ya lengo.";
        };
        body = {
          en = "In a medical emergency in Kwale, Diani, or anywhere in the Coast Region, act fast: (1) Open the Phelp Health app and tap 'Emergency Ambulance'. (2) Confirm your pickup location or drop a pin. (3) The app broadcasts your request to all available ambulances within the nearby radius simultaneously. (4) The first ambulance to accept within 60 seconds is assigned; if none accepts, the system auto-assigns the nearest available unit. (5) Track the ambulance live on the map with ETA, driver name, and registration plate. (6) The destination hospital receives a pre-admission notification with your vitals so the emergency room is ready when you arrive. Always keep your phone charged and location services on.";
          sw = "Katika dharura ya matibabu Kwale, Diani, au popote Mkoa wa Pwani, fanya haraka: (1) Fungua programu ya Phelp Health na uguse 'Ambulansi ya Dharura'. (2) Thibitisha eneo lako la kuchukuliwa au weka alama. (3) Programu inatangaza ombi lako kwa ambulansi zote zinazopatikana ndani ya eneo la karibu kwa wakati mmoja. (4) Ambulansi ya kwanza kukubali ndani ya sekunde 60 inekaguliwa; ikiwa hakuna inayokubali, mfumo unakagua moja ya karibu inayopatikana. (5) Fuata ambulansi moja kwa moja kwenye ramani pamoja na muda wa kufika, jina la dereva, na sahani ya usajili. (6) Hospitali ya lengo inapokea arifa ya kuandikishwa mapema pamoja na viashiria vyako vya afya ili dharura iwe tayari unapofika. Daima weka simu yako imelipishwa na uwashe huduma za eneo.";
        };
        category = #hospitalEmergency;
        faqItems = [
          {
            question = {
              en = "How do I request an emergency ambulance near me in Kenya?";
              sw = "Ninaombaaje ambulansi ya dharura karibu nami nchini Kenya?";
            };
            answer = {
              en = "Open the Phelp Health app, tap 'Emergency Ambulance', and confirm your pickup location. The request broadcasts to all nearby available ambulances; the first to accept within 60 seconds is assigned, or the nearest unit is auto-assigned.";
              sw = "Fungua programu ya Phelp Health, gusa 'Ambulansi ya Dharura', na uthibitishe eneo lako la kuchukuliwa. Ombi linatangazwa kwa ambulansi zote za karibu zinazopatikana; ya kwanza kukubali ndani ya sekunde 60 inekaguliwa, au kitengo cha karibu kinakaguliwa kiotomatiki.";
            };
          },
          {
            question = {
              en = "Which regions does Phelp Health ambulance dispatch cover?";
              sw = "Phelp Health inafunika maeneo gani ya upelelezi wa ambulansi?";
            };
            answer = {
              en = "Phelp Health ambulance dispatch covers Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru, and the wider Coast Region, with live tracking and pre-admission notification to destination hospitals.";
              sw = "Upelelezi wa ambulansi wa Phelp Health unafunika Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru, na Mkoa wa Pwani kwa ujumla, pamoja na ufuatiliaji wa moja kwa moja na arifa ya kuandikishwa mapema kwa hospitali za lengo.";
            };
          },
          {
            question = {
              en = "Can I talk to a doctor online while waiting for an ambulance?";
              sw = "Ninaweza kuzungumza na daktari mtandaoni wakati nisubiri ambulansi?";
            };
            answer = {
              en = "Yes. While the ambulance is en route, you can start an online doctor consultation through the Phelp Health telemedicine feature for instant medical advice and triage.";
              sw = "Ndiyo. Wakati ambulansi iko njiani, unaweza kuanza mashauriano ya daktari mtandaoni kupitia kipengele cha telemedicine cha Phelp Health kwa ushauri wa haraka wa matibabu na upimaji.";
            };
          },
        ];
        relatedSlugs = ["how-to-use-sha-level-4-5-hospitals-kenya"];
        createdAt = now;
        updatedAt = now;
      },
      {
        id = 0;
        slug = "phelp-shield-crowdfunding-unpaid-hospital-bills";
        title = {
          en = "How Phelp Shield & Crowdfunding Helps Cover Unpaid Hospital Bills";
          sw = "Jinsi Phelp Shield na Uchangishaji wa Fedha Unavyosaidia Kulipia Bili za Hospitali Zisizolipwa";
        };
        summary = {
          en = "When SHA cover falls short, Phelp Shield gap-funding and medical crowdfunding on Phelp Health help Kenyan families settle unpaid hospital bills quickly.";
          sw = "Wakati bima ya SHA haifanikiwi, Phelp Shield kujaza pengo na uchangishaji wa matibabu kwenye Phelp Health husaidia familia za Kenya kulipia bili za hospitali zisizolipwa haraka.";
        };
        body = {
          en = "Hospital bills can exceed SHA cover, leaving families with unpaid balances. Phelp Health offers two complementary solutions: (1) Phelp Shield — a gap-funding product that covers urgent unpaid balances so the patient is not detained in hospital. Apply in-app; approval is fast for verified members. (2) Medical Crowdfunding — start a campaign on Phelp Health, share the link via WhatsApp and social media, and receive contributions from family, friends, and the community. Contributions are tracked transparently and disbursed to the hospital. Together, Phelp Shield and crowdfunding ensure no Kenyan is denied care because of an unpaid bill.";
          sw = "Bili za hospitali zinaweza kuzidi bima ya SHA, zikiacha familia na salio lisilolipwa. Phelp Health inatoa suluhisho mbili zinazoundana: (1) Phelp Shield — bidhaa ya kujaza pengo inayofunika salio lisilolipwa la dharura ili mgonjwa asizuiwe hospitalini. Omba kwenye programu; uidhinishaji ni wa haraka kwa wanachama waliiothibitishwa. (2) Uchangishaji wa Matibabu — anzisha kampeni kwenye Phelp Health, shiriki kiungo kupitia WhatsApp na mitandao ya kijamii, na pokea michango kutoka kwa familia, marafiki, na jamii. Michango inafuatiliwa kwa uwazi na kulipwa kwa hospitali. Pamoja, Phelp Shield na uchangishaji huhakikisha hakuna Mkenya anayekataliwa matibabu kwa sababu ya bili isiylolipwa.";
        };
        category = #shaFunding;
        faqItems = [
          {
            question = {
              en = "What is medical crowdfunding in Kenya?";
              sw = "Uchangishaji wa matibabu nchini Kenya ni nini?";
            };
            answer = {
              en = "Medical crowdfunding on Phelp Health lets you raise money from family, friends, and the community to pay hospital bills not covered by SHA. Create a campaign, share the link, and contributions are disbursed directly to the hospital.";
              sw = "Uchangishaji wa matibabu kwenye Phelp Health hukuruhusu kukusanya fedha kutoka kwa familia, marafiki, na jamii kulipia bili za hospitali zisizofunikwa na SHA. Unda kampeni, shiriki kiungo, na michango inalipwa moja kwa moja kwa hospitali.";
            };
          },
          {
            question = {
              en = "How does Phelp Shield gap-funding work?";
              sw = "Phelp Shield ya kujaza pengo inafanyaje kazi?";
            };
            answer = {
              en = "Phelp Shield covers urgent unpaid hospital balances for verified members. Apply in the Phelp Health app; once approved, the gap amount is paid to the hospital so the patient can be discharged without delay.";
              sw = "Phelp Shield inafunika salio lisilolipwa la dharura la hospitali kwa wanachama waliiothibitishwa. Omba kwenye programu ya Phelp Health; mara ikipitishwa, kiasi cha pengo kinakatwa kwa hospitali ili mgonjwa atolewe bila kuchelewa.";
            };
          },
          {
            question = {
              en = "Can I buy prescription medicine online in Kenya?";
              sw = "Ninaweza kununua dawa za kupewa mtandaoni nchini Kenya?";
            };
            answer = {
              en = "Yes. Use the Phelp Health pharmacy feature to find nearby pharmacies, compare prices, and order prescription medicine for pickup or delivery across Nairobi, Mombasa, Kwale, and the Coast Region.";
              sw = "Ndiyo. Tumia kipengele cha duka la dawa cha Phelp Health kupata maduka ya karibu, kulinganisha bei, na kuagiza dawa za kupewa kwa kuchukua au kujifungua Nairobi, Mombasa, Kwale, na Mkoa wa Pwani.";
            };
          },
        ];
        relatedSlugs = ["how-to-use-sha-level-4-5-hospitals-kenya"];
        createdAt = now;
        updatedAt = now;
      },
    ];
    for (guide in guides.vals()) {
      // Skip if an article with this slug already exists (idempotent re-seed).
      let existing = getArticleBySlug(articles, guide.slug);
      if (existing == null) {
        let id = nextId.next;
        nextId.next += 1;
        articles.add(id, { guide with id = id });
      };
    };
  };

  /// Seed the 8 regional directory entries into the regions map. Idempotent:
  /// skips any slug that already exists so re-seeding after an upgrade is safe.
  /// Coordinates are latE7/lngE7 (degrees × 1e7) as Int.
  public func seedRegions(regions : Map.Map<Text, RegionalDirectory>) {
    let entries : [RegionalDirectory] = [
      {
        slug = "nairobi";
        displayName = { en = "Nairobi"; sw = "Nairobi" };
        geoPoint = { latE7 = -12866700; lngE7 = 36823000 };
        description = {
          en = "Hospitals, ambulances, pharmacies, and telemedicine in Nairobi, Kenya's capital and largest healthcare hub.";
          sw = "Hospitali, ambulansi, maduka ya dawa, na telemedicine Nairobi, mji mkuu na kituo kikuu cha afya nchini Kenya.";
        };
      },
      {
        slug = "mombasa";
        displayName = { en = "Mombasa"; sw = "Mombasa" };
        geoPoint = { latE7 = -4063500; lngE7 = 39667200 };
        description = {
          en = "Healthcare access in Mombasa: hospitals, 24/7 emergency ambulance dispatch, pharmacies, and online doctor consultations.";
          sw = "Ufikiaji wa afya Mombasa: hospitali, upelelezi wa ambulansi wa dharura wa masaa 24/7, maduka ya dawa, na mashauriano ya daktari mtandaoni.";
        };
      },
      {
        slug = "kwale";
        displayName = { en = "Kwale"; sw = "Kwale" };
        geoPoint = { latE7 = -4173500; lngE7 = 39453000 };
        description = {
          en = "Best hospitals and emergency ambulance services in Kwale, with SHA integration and medical crowdfunding for unpaid bills.";
          sw = "Hospitali bora na huduma ya ambulansi ya dharura Kwale, pamoja na ujumuishaji wa SHA na uchangishaji wa matibabu kwa bili zisizolipwa.";
        };
      },
      {
        slug = "diani";
        displayName = { en = "Diani"; sw = "Diani" };
        geoPoint = { latE7 = -4267800; lngE7 = 39586000 };
        description = {
          en = "Hospitals, pharmacies, and fast ambulance dispatch in Diani Beach, serving the South Coast tourist corridor.";
          sw = "Hospitali, maduka ya dawa, na upelelezi wa haraka wa ambulansi Diani Beach, ukihudumia njia ya watalii ya South Coast.";
        };
      },
      {
        slug = "kilifi";
        displayName = { en = "Kilifi"; sw = "Kilifi" };
        geoPoint = { latE7 = -3315800; lngE7 = 39853000 };
        description = {
          en = "Healthcare in Kilifi: regional hospitals, ambulance dispatch, pharmacies, and telemedicine for the Kilifi county community.";
          sw = "Afya Kilifi: hospitali za mkoa, upelelezi wa ambulansi, maduka ya dawa, na telemedicine kwa jamii ya kaunti ya Kilifi.";
        };
      },
      {
        slug = "kisumu";
        displayName = { en = "Kisumu"; sw = "Kisumu" };
        geoPoint = { latE7 = -92000; lngE7 = 34750000 };
        description = {
          en = "Hospitals, emergency ambulance, and SHA-covered care in Kisumu, serving the Lake Victoria region of Kenya.";
          sw = "Hospitali, ambulansi ya dharura, na huduma inayofunikwa na SHA Kisumu, ikihudumia mkoa wa Ziwa Victoria nchini Kenya.";
        };
      },
      {
        slug = "nakuru";
        displayName = { en = "Nakuru"; sw = "Nakuru" };
        geoPoint = { latE7 = -285600; lngE7 = 36672000 };
        description = {
          en = "Healthcare access in Nakuru: hospitals, pharmacies, ambulance dispatch, and online doctor consultations in the Rift Valley.";
          sw = "Ufikiaji wa afya Nakuru: hospitali, maduka ya dawa, upelelezi wa ambulansi, na mashauriano ya daktari mtandaoni Bonde la Ufa.";
        };
      },
      {
        slug = "coast-region";
        displayName = { en = "Coast Region"; sw = "Mkoa wa Pwani" };
        geoPoint = { latE7 = -3830000; lngE7 = 39550000 };
        description = {
          en = "Emergency ambulance dispatch, hospitals, and pharmacies across Kenya's Coast Region — Mombasa, Kwale, Diani, Kilifi, and beyond.";
          sw = "Upelelezi wa ambulansi ya dharura, hospitali, na maduka ya dawa katika Mkoa wa Pwani wa Kenya — Mombasa, Kwale, Diani, Kilifi, na zaidi.";
        };
      },
    ];
    for (entry in entries.vals()) {
      if (regions.get(entry.slug) == null) {
        regions.add(entry.slug, entry);
      };
    };
  };
};
