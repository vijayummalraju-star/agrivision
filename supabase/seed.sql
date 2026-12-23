-- Verified disease reference library (educational seed data)
-- Sources are named authorities only; no fabricated DOIs or URLs.

BEGIN;

MERGE INTO public.diseases AS d
USING (
  VALUES
(
  'Early blight',
  'Alternaria solani',
  ARRAY['tomato', 'potato'],
  'Dark brown spots with concentric rings on older leaves; yellowing and defoliation; fruit lesions near stem end on tomato.',
  'Rotate solanaceous crops; remove infected debris; improve airflow; stake plants; avoid overhead irrigation.',
  'Consult local extension for allowed fungicides; follow label and pre-harvest intervals; prefer protectant sprays before severe infection.',
  'Use disease-free seed and transplants; mulch; balanced fertilization avoiding excess nitrogen.',
  '[{"authority":"USDA National Institute of Food and Agriculture (NIFA) Extension","note":"Solanaceae foliar blight management guides"},{"authority":"CABI Invasive Species Compendium","note":"Alternaria solani host and symptom descriptions"}]'::jsonb,
  true
),
(
  'Late blight',
  'Phytophthora infestans',
  ARRAY['tomato', 'potato'],
  'Water-soaked lesions expanding rapidly; white sporulation on leaf undersides in humid weather; tuber brownish firm rot.',
  'Destroy cull piles and volunteers; wide rotation; ventilate greenhouses; eliminate nearby infected volunteers.',
  'Use locally registered systemic or contact fungicides only per extension recommendations; rotate FRAC groups.',
  'Plant certified seed potatoes; monitor weather-based blight risk; remove infected plants early.',
  '[{"authority":"FAO Plant Production and Protection Division","note":"Phytophthora infestans global importance"},{"authority":"USDA ARS","note":"Late blight biology summaries"}]'::jsonb,
  true
),
(
  'Bacterial leaf blight',
  'Xanthomonas oryzae pv. oryzae',
  ARRAY['rice'],
  'Angular water-soaked lesions turning grayish-white with wavy margins on leaves; infected seedlings may wilt.',
  'Use resistant varieties; balanced nitrogen; avoid field operations when foliage is wet; rogue infected plants.',
  'Seed treatment and copper-based protectants where locally approved; follow national pesticide regulations.',
  'Certified disease-free seed; field sanitation; avoid excess nitrogen; maintain proper water depth.',
  '[{"authority":"International Rice Research Institute (IRRI)","note":"Xanthomonas oryzae management field guides"},{"authority":"ICAR - Indian Institute of Rice Research","note":"Rice bacterial blight extension materials"}]'::jsonb,
  true
),
(
  'Rice blast',
  'Magnaporthe oryzae',
  ARRAY['rice'],
  'Diamond-shaped lesions with gray centers and brown margins on leaves; neck and panicle rot in severe cases.',
  'Adjust planting density and nitrogen; alternate wetting and drying where appropriate; remove weed hosts.',
  'Apply fungicides at recommended growth stages per local labels; integrate with resistant cultivars.',
  'Plant resistant or tolerant varieties; avoid excessive nitrogen; monitor at tillering and booting stages.',
  '[{"authority":"FAO Rice Knowledge Bank","note":"Blast identification and IPM"},{"authority":"CABI Crop Protection Compendium","note":"Magnaporthe oryzae"}]'::jsonb,
  true
),
(
  'Leaf rust',
  'Puccinia triticina',
  ARRAY['wheat'],
  'Small orange-brown pustules on leaves; yellowing and premature senescence; reduced grain fill.',
  'Grow resistant cultivars; destroy volunteer wheat; avoid late planting in high-risk zones.',
  'Foliar fungicides at flag leaf emergence when economic thresholds are met; follow national wheat IPM guidelines.',
  'Monitor pustule levels in field; use certified seed; balance fertility.',
  '[{"authority":"USDA ARS Cereal Disease Laboratory","note":"Wheat leaf rust factsheets"},{"authority":"ICAR - Indian Institute of Wheat and Barley Research","note":"Rust management in wheat"}]'::jsonb,
  true
),
(
  'Stripe rust',
  'Puccinia striiformis f. sp. tritici',
  ARRAY['wheat'],
  'Yellow-orange stripes of pustules parallel to leaf veins; severe infection reduces yield significantly.',
  'Resistant varieties; timely sowing; remove volunteer wheat and grass hosts.',
  'Apply fungicides when local advisory indicates epidemic risk; rotate active ingredients.',
  'Scout early in cool moist seasons; use clean seed; avoid susceptible varieties in endemic areas.',
  '[{"authority":"USDA NIFA","note":"Stripe rust extension publications"},{"authority":"FAO Wheat rust toolkit summaries","note":"Puccinia striiformis monitoring"}]'::jsonb,
  true
),
(
  'Northern corn leaf blight',
  'Exserohilum turcicum',
  ARRAY['maize'],
  'Long elliptical gray-green lesions on leaves; lesions may coalesce; worse in continuous maize.',
  'Crop rotation with non-hosts; tillage to bury residue where appropriate; tolerant hybrids.',
  'Fungicide application at VT-R1 if severity threatens yield; adhere to local maize IPM labels.',
  'Plant resistant hybrids; scout lower canopy after pollination; manage residue.',
  '[{"authority":"USDA NIFA Extension","note":"Maize foliar disease identification"},{"authority":"CABI Crop Protection Compendium","note":"Exserohilum turcicum"}]'::jsonb,
  true
),
(
  'Maize streak virus',
  'Maize streak virus (MSV)',
  ARRAY['maize'],
  'Fine yellow streaks along veins on younger leaves; stunting and poor ear development; leaflets may show chlorotic mosaic.',
  'Control leafhopper vectors by removing grassy weeds; plant early; use tolerant hybrids.',
  'Insecticide seed treatments or foliar sprays for leafhoppers only where registered and economical.',
  'Use MSV-tolerant hybrids; avoid late planting in endemic areas; rogue infected plants.',
  '[{"authority":"FAO Maize production guides","note":"Virus disease overview in Africa and Asia"},{"authority":"CABI Invasive Species Compendium","note":"Maize streak virus"}]'::jsonb,
  true
),
(
  'Cotton leaf curl disease',
  'Cotton leaf curl virus (CLCuV) complex',
  ARRAY['cotton'],
  'Upward curling and thickening of young leaves; swollen veins; stunted plants and reduced bolls.',
  'Remove infected plants; control whitefly populations; avoid neighboring infected hosts.',
  'Whitefly management per integrated pest management; insecticides only per local cotton advisories.',
  'Plant resistant varieties where available; use virus-free planting material; reflective mulches in nurseries.',
  '[{"authority":"ICAR - Central Institute for Cotton Research","note":"CLCuD extension bulletins"},{"authority":"CABI Crop Protection Compendium","note":"Cotton leaf curl disease complex"}]'::jsonb,
  true
),
(
  'Alternaria leaf spot of cotton',
  'Alternaria macrospora',
  ARRAY['cotton'],
  'Circular dark lesions on leaves often with concentric rings; defoliation in humid seasons.',
  'Crop rotation; balanced potassium nutrition; avoid dense planting.',
  'Protectant fungicides when wet weather favors disease; follow label restrictions on cotton.',
  'Destroy crop residues; scout during squaring and boll development.',
  '[{"authority":"ICAR - Central Institute for Cotton Research","note":"Alternaria on cotton"},{"authority":"USDA NIFA","note":"Cotton disease compendium excerpts"}]'::jsonb,
  true
),
(
  'Late blight of potato',
  'Phytophthora infestans',
  ARRAY['potato'],
  'Same pathogen as tomato late blight; tubers show brown marbled rot under skin.',
  'Hill soil to protect tubers; harvest in dry conditions; store only sound tubers.',
  'Foliar fungicide programs during conducive weather; tuber treatments per national potato protocols.',
  'Certified seed tubers; eliminate cull piles; wide rotation.',
  '[{"authority":"FAO Potato crop guidelines","note":"Phytophthora infestans"},{"authority":"USDA ARS","note":"Potato late blight management"}]'::jsonb,
  true
),
(
  'Potato scab',
  'Streptomyces scabies',
  ARRAY['potato'],
  'Superficial rough corky lesions on tuber surface; cosmetic/market quality loss; foliage usually healthy.',
  'Maintain soil pH near 5.2-5.5 where feasible; adequate irrigation during tuber initiation; rotation.',
  'Soil treatments rarely needed; consult extension for registered soil amendments in severe cases.',
  'Use scab-free seed; avoid fresh manure; consistent soil moisture during 2-5 weeks after emergence.',
  '[{"authority":"USDA NIFA Extension","note":"Common scab of potato"},{"authority":"CABI Crop Protection Compendium","note":"Streptomyces scabies"}]'::jsonb,
  true
),
(
  'Anthracnose on chili',
  'Colletotrichum spp.',
  ARRAY['chili'],
  'Sunken dark lesions on fruit and leaves; fruit may drop; pinkish spore masses in humid conditions.',
  'Remove infected fruit; improve drainage; avoid wounding fruit; wider plant spacing.',
  'Fungicide sprays at flowering and fruit set per local chili IPM schedules.',
  'Use clean seed; mulch; harvest promptly; destroy crop residues.',
  '[{"authority":"ICAR - Indian Institute of Horticultural Research","note":"Chili anthracnose management"},{"authority":"CABI Crop Protection Compendium","note":"Colletotrichum capsici on Capsicum"}]'::jsonb,
  true
),
(
  'Chili leaf curl virus',
  'Chilli leaf curl virus (ChiLCV)',
  ARRAY['chili'],
  'Downward leaf curling, chlorosis, stunted growth; reduced fruit set.',
  'Rogue infected plants; manage whitefly vectors; avoid planting near infected tomato/chili fields.',
  'Insecticides for whitefly only within local IPM thresholds.',
  'Resistant hybrids where available; nursery net protection; balanced nutrition.',
  '[{"authority":"ICAR - IIHR","note":"Virus diseases of Capsicum"},{"authority":"CABI Invasive Species Compendium","note":"Chilli leaf curl virus"}]'::jsonb,
  true
),
(
  'Powdery mildew of mango',
  'Oidium mangiferae',
  ARRAY['mango'],
  'White powdery growth on inflorescences, leaves and young fruit; flower blast and fruit drop in severe cases.',
  'Prune for airflow; remove severely infected panicles; balanced irrigation.',
  'Sulfur or other registered fungicides at pre-flowering stages per horticulture department guidance.',
  'Monitor during flowering; sanitation; avoid excessive nitrogen before bloom.',
  '[{"authority":"ICAR - Central Institute for Subtropical Horticulture","note":"Mango powdery mildew"},{"authority":"FAO Horticulture crop health notes","note":"Mango floral diseases"}]'::jsonb,
  true
),
(
  'Anthracnose of mango',
  'Colletotrichum gloeosporioides',
  ARRAY['mango'],
  'Dark sunken lesions on fruit, leaves and twigs; blossom blight; post-harvest fruit rot.',
  'Prune dead wood; bag young fruit where practiced; harvest at proper maturity.',
  'Pre-bloom and post-harvest fungicide programs per national mango export standards where applicable.',
  'Orchard sanitation; avoid overhead irrigation during flowering; post-harvest hot water treatment where recommended.',
  '[{"authority":"FAO Post-harvest mango guides","note":"Colletotrichum fruit rot"},{"authority":"CABI Crop Protection Compendium","note":"Mango anthracnose"}]'::jsonb,
  true
),
(
  'Sigatoka leaf spot',
  'Mycosphaerella musicola / M. fijiensis',
  ARRAY['banana'],
  'Yellow streaks maturing into brown lesions with yellow halos; premature leaf death reduces yield.',
  'Improve drainage; remove severely infected leaves; maintain optimal plant density.',
  'Label-approved fungicides in commercial banana systems; follow export grove standards.',
  'Use tissue-culture plants; monitor leaf spot index; balanced fertilization especially potassium.',
  '[{"authority":"FAO Banana production manual","note":"Black and yellow Sigatoka"},{"authority":"CABI Crop Protection Compendium","note":"Mycosphaerella leaf spot of banana"}]'::jsonb,
  true
),
(
  'Banana bunchy top',
  'Banana bunchy top virus (BBTV)',
  ARRAY['banana'],
  'Dark green streaks on leaves and midrib; leaves upright stiff and bunched; plants stunted, no fruit.',
  'Rogue infected mats; control aphid vector (Pentalonia nigronervosa); avoid planting material from infected areas.',
  'Insecticides rarely sufficient alone; focus on clean planting material programs.',
  'Use virus-indexed planting material; national quarantine rules for suckers; community rouging campaigns.',
  '[{"authority":"FAO Plant Production and Protection","note":"Banana bunchy top disease"},{"authority":"CABI Invasive Species Compendium","note":"BBTV"}]'::jsonb,
  true
),
(
  'Late leaf spot',
  'Cercosporidium personatum',
  ARRAY['groundnut'],
  'Dark brown to black spots on older leaves; defoliation; reduced pod filling.',
  'Two-year rotation with cereals; deep plow residues; avoid dense planting.',
  'Protectant fungicides at first symptoms in high-rainfall areas per groundnut IPM packages.',
  'Resistant varieties; early planting; weed control reducing humidity.',
  '[{"authority":"ICAR - Directorate of Groundnut Research","note":"Foliar diseases of groundnut"},{"authority":"CABI Crop Protection Compendium","note":"Cercosporidium personatum on Arachis"}]'::jsonb,
  true
),
(
  'Groundnut rust',
  'Puccinia arachidis',
  ARRAY['groundnut'],
  'Small orange-brown pustules on leaves; leaves yellow and drop; rapid spread in humid weather.',
  'Early planting; avoid late-season crop; destroy volunteers.',
  'Fungicide sprays when rust appears before pod formation; follow national groundnut advisories.',
  'Monitor after heavy dew or rain; use moderately resistant cultivars; field sanitation.',
  '[{"authority":"ICAR - Directorate of Groundnut Research","note":"Rust epidemiology and control"},{"authority":"FAO Legume crop protection summaries","note":"Puccinia arachidis"}]'::jsonb,
  true
),
(
  'Tomato mosaic virus',
  'Tomato mosaic virus (ToMV)',
  ARRAY['tomato'],
  'Mottled light and dark green foliage; leaf distortion; reduced fruit size; symptoms worse in cool weather.',
  'Remove infected plants; disinfect tools; avoid handling plants when wet; resistant cultivars.',
  'No direct chemical cure; vector and sanitation management only.',
  'Use virus-indexed seed; exclude tobacco; hand washing between plants in greenhouses.',
  '[{"authority":"USDA NIFA Extension","note":"Tomato virus identification"},{"authority":"CABI Crop Protection Compendium","note":"Tomato mosaic virus"}]'::jsonb,
  true
),
(
  'Rice sheath blight',
  'Rhizoctonia solani',
  ARRAY['rice'],
  'Oval grayish-green lesions on leaf sheaths near waterline; sclerotia on infected tissue; panicle blanking.',
  'Moderate nitrogen; avoid excessive tillering density; drain fields briefly where system allows.',
  'Fungicide at maximum tillering when recommended by local rice IPM.',
  'Crop rotation; deep plowing of sclerotia; avoid lodging.',
  '[{"authority":"IRRI Rice Knowledge Bank","note":"Sheath blight"},{"authority":"FAO Rice pest and disease compendium","note":"Rhizoctonia solani"}]'::jsonb,
  true
),
(
  'Red rot of sugarcane',
  'Colletotrichum falcatum',
  ARRAY['sugarcane'],
  'Third or fourth leaf withers from the tip along the margins; split canes show reddened internal tissue with crosswise white patches; canes dry up.',
  'Remove and destroy affected clumps early; rotate the field with rice for a season and other crops afterwards; do not keep a ratoon from an infected crop.',
  'Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Plant healthy setts from a disease-free nursery; use resistant varieties recommended locally; avoid waterlogging.',
  '[{"authority": "Tamil Nadu Agricultural University (TNAU) Agritech Portal", "note": "Sugarcane red rot symptoms and management"}]'::jsonb,
  true
),
(
  'Sugarcane smut',
  'Sporisorium scitamineum',
  ARRAY['sugarcane'],
  'Central shoot turns into a long black dusty whip, covered at first by a thin white membrane; plants are stunted with thin canes.',
  'Cover the whip with a bag before cutting so that spores do not spread, then remove and destroy the whole clump; avoid ratooning infected fields.',
  'Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Use healthy or heat-treated setts from a trusted nursery; plant resistant varieties.',
  '[{"authority": "Tamil Nadu Agricultural University (TNAU) Agritech Portal", "note": "Sugarcane smut symptoms and management"}]'::jsonb,
  true
),
(
  'Early shoot borer of sugarcane',
  'Chilo infuscatellus',
  ARRAY['sugarcane'],
  'Central shoot dries (dead heart) in crops one to three months old; it pulls out easily and has a bad smell; small bore holes near the base.',
  'Spread trash mulch along the ridges; intercrop with a legume such as green gram; remove and destroy shoots with dead hearts.',
  'Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Plant early in the season; use varieties that tolerate the borer; inspect young crops regularly.',
  '[{"authority": "Tamil Nadu Agricultural University (TNAU) Agritech Portal", "note": "Sugarcane early shoot borer"}]'::jsonb,
  true
),
(
  'Fall armyworm',
  'Spodoptera frugiperda',
  ARRAY['maize'],
  'Small see-through patches on young leaves; later ragged holes and wet sawdust-like droppings in the whorl; cobs may be bored.',
  'Check the whorls regularly from emergence; crush egg masses and larvae by hand on small plots; conserve natural enemies.',
  'Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Plant early and at the same time as neighbours; avoid staggered planting; use pheromone traps to watch for moths.',
  '[{"authority": "Food and Agriculture Organization (FAO)", "note": "Fall armyworm guidance for integrated management in maize"}]'::jsonb,
  true
),
(
  'Brown planthopper',
  'Nilaparvata lugens',
  ARRAY['rice'],
  'Plants turn yellow, then brown and dry in round patches (hopperburn) that spread; small brown insects gather at the base of the tillers.',
  'Drain the field for three to four days early in an infestation; avoid excess nitrogen; protect spiders and other natural enemies.',
  'Unneeded insecticide sprays can cause outbreaks by killing natural enemies. Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Grow resistant varieties; do not plant rice crops one after another; inspect the base of plants from tillering to flowering.',
  '[{"authority": "CABI PlantwisePlus", "note": "Rice pests: brown planthopper"}, {"authority": "Pacific Pests, Pathogens and Weeds (Lucidcentral)", "note": "Rice brown planthopper fact sheet"}]'::jsonb,
  true
),
(
  'Yellow stem borer of rice',
  'Scirpophaga incertulas',
  ARRAY['rice'],
  'Central shoot dries (dead heart) in young plants; in older plants the panicle turns white with empty grains (white ear).',
  'Work the soil soon after harvest to destroy larvae and pupae in the stubble; remove egg masses in the nursery; protect egg parasitoids.',
  'Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Plant at the same time as neighbours; use tolerant varieties; avoid excess nitrogen.',
  '[{"authority": "Philippine Rice Research Institute (PhilRice)", "note": "Stem borer fact sheet"}, {"authority": "CABI PlantwisePlus", "note": "Rice pests: stem borers"}]'::jsonb,
  true
),
(
  'Tomato fruit borer',
  'Helicoverpa armigera',
  ARRAY['tomato'],
  'Young larvae feed on tender leaves; older larvae make round holes in the fruit and feed with part of the body outside.',
  'Collect and destroy damaged fruit and larvae; plant marigold rows as a trap crop; use pheromone traps to watch for moths.',
  'Biological products exist for this pest. Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Time marigold so that it is in bud when tomato flowers; inspect flowers and fruit weekly; destroy crop residues.',
  '[{"authority": "Tamil Nadu Agricultural University (TNAU) Agritech Portal", "note": "Tomato fruit borer, organic plant protection"}]'::jsonb,
  true
),
(
  'Pink bollworm',
  'Pectinophora gossypiella',
  ARRAY['cotton'],
  'Flowers stay closed like a rosette; buds and young bolls drop; opened bolls show stained lint and seeds joined in pairs.',
  'Pick and destroy rosette flowers and damaged bolls; use pheromone traps to watch for moths; end the crop on time and remove stalks.',
  'Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Sow at the same time as neighbours with short-duration varieties recommended locally; do not keep a ratoon crop; keep cotton stalks and seed out of the field.',
  '[{"authority": "ICAR - Central Institute for Cotton Research (CICR)", "note": "Pink bollworm management strategies"}, {"authority": "Tamil Nadu Agricultural University (TNAU) Agritech Portal", "note": "Cotton pink bollworm"}]'::jsonb,
  true
),
(
  'Chilli thrips',
  'Scirtothrips dorsalis',
  ARRAY['chili'],
  'Leaves curl upward, crinkle and stay small; plants are stunted; flowers and young fruit may drop.',
  'Avoid growing chilli after sorghum or mixed with onion; sprinkle water over seedlings; remove badly affected shoots.',
  'Ask the local agricultural extension office whether treatment is needed and which products are approved; follow the product label.',
  'Inspect the underside of young leaves often, especially in dry weather; grow healthy seedlings under a net.',
  '[{"authority": "Tamil Nadu Agricultural University (TNAU) Agritech Portal", "note": "Chilli thrips"}]'::jsonb,
  true
),
(
  'Zinc deficiency of rice (Khaira)',
  NULL,
  ARRAY['rice'],
  'Rusty-brown spots or patches on older leaves two to four weeks after planting; stunted plants with few tillers; uneven growth.',
  'Test the soil; let the field drain for a while where the system allows; add organic matter.',
  'Zinc fertiliser corrects the shortage; ask the local extension office for the right product and amount based on a soil test.',
  'Test the soil before planting, especially where the soil is alkaline or always flooded; choose tolerant varieties.',
  '[{"authority": "Indian Council of Agricultural Research (ICAR)", "note": "Indian Farming articles on zinc deficiency in rice"}]'::jsonb,
  true
),
(
  'Iron deficiency of groundnut',
  NULL,
  ARRAY['groundnut'],
  'Youngest leaves turn yellow while their veins stay green; in severe cases the leaves become papery white and dry.',
  'Improve drainage and avoid over-watering; add organic matter; test the soil pH.',
  'Iron fertiliser or a leaf spray may be advised; ask the local extension office for the product and amount.',
  'Choose tolerant varieties on alkaline or chalky soils; avoid waterlogging.',
  '[{"authority": "ICRISAT", "note": "Iron deficiency chlorosis in groundnut"}]'::jsonb,
  true
),
(
  'Blossom-end rot of tomato',
  NULL,
  ARRAY['tomato'],
  'Small brown patch at the bottom end of the fruit that grows, darkens and becomes sunken and leathery; it is not an infection.',
  'Water deeply and regularly; mulch to keep moisture even; remove affected fruit.',
  'Fungicides do not help because this is not a disease. Ask the local extension office about correcting soil pH or calcium after a soil test.',
  'Avoid swings between dry and wet soil; avoid excess nitrogen; test soil pH and calcium.',
  '[{"authority": "University of California Agriculture and Natural Resources (UC ANR)", "note": "Blossom end rot"}, {"authority": "University of Maryland Extension", "note": "Blossom end rot of vegetables"}]'::jsonb,
  true
),
(
  'Nitrogen deficiency',
  NULL,
  ARRAY['maize', 'wheat', 'rice'],
  'Older, lower leaves turn pale green and then yellow first; in maize the yellowing forms a V from the leaf tip along the midrib; growth is thin and slow.',
  'Test the soil; add compost or manure; rotate with legumes; check that roots are not waterlogged or too dry.',
  'Nitrogen fertiliser may be advised; ask the local extension office for the amount based on a soil test and the crop stage.',
  'Plan nutrition from a soil test; split applications as advised locally to reduce losses.',
  '[{"authority": "Tamil Nadu Agricultural University (TNAU) Agritech Portal", "note": "Maize nitrogen deficiency"}, {"authority": "Department of Primary Industries and Regional Development, Western Australia", "note": "Diagnosing nitrogen deficiency in wheat"}]'::jsonb,
  true
)
) AS v (
  common_name, scientific_name, crops_affected, symptoms,
  management_cultural, management_chemical, prevention, sources, verified
)
ON lower(d.common_name) = lower(v.common_name)
WHEN MATCHED THEN
  UPDATE SET
    scientific_name = v.scientific_name,
    crops_affected = v.crops_affected,
    symptoms = v.symptoms,
    management_cultural = v.management_cultural,
    management_chemical = v.management_chemical,
    prevention = v.prevention,
    sources = v.sources,
    verified = v.verified
WHEN NOT MATCHED THEN
  INSERT (
    common_name, scientific_name, crops_affected, symptoms,
    management_cultural, management_chemical, prevention, sources, verified
  )
  VALUES (
    v.common_name, v.scientific_name, v.crops_affected, v.symptoms,
    v.management_cultural, v.management_chemical, v.prevention, v.sources, v.verified
  );

-- Category follows the kind of organism named in scientific_name.
-- Phytophthora is an oomycete (water mould), not a true fungus.
UPDATE public.diseases SET category = 'viral'
WHERE category IS NULL
  AND scientific_name ILIKE '%virus%';

UPDATE public.diseases SET category = 'bacterial'
WHERE category IS NULL
  AND (scientific_name ILIKE 'Xanthomonas%' OR scientific_name ILIKE 'Streptomyces%');

UPDATE public.diseases SET category = 'oomycete'
WHERE category IS NULL
  AND scientific_name ILIKE 'Phytophthora%';

UPDATE public.diseases SET category = 'fungal'
WHERE category IS NULL
  AND (
    scientific_name ILIKE 'Alternaria%'
    OR scientific_name ILIKE 'Magnaporthe%'
    OR scientific_name ILIKE 'Puccinia%'
    OR scientific_name ILIKE 'Exserohilum%'
    OR scientific_name ILIKE 'Colletotrichum%'
    OR scientific_name ILIKE 'Oidium%'
    OR scientific_name ILIKE 'Mycosphaerella%'
    OR scientific_name ILIKE 'Cercosporidium%'
    OR scientific_name ILIKE 'Rhizoctonia%'
    OR scientific_name ILIKE 'Sporisorium%'
  );

UPDATE public.diseases SET category = 'pest'
WHERE category IS NULL
  AND common_name IN (
    'Early shoot borer of sugarcane',
    'Fall armyworm',
    'Brown planthopper',
    'Yellow stem borer of rice',
    'Tomato fruit borer',
    'Pink bollworm',
    'Chilli thrips'
  );

UPDATE public.diseases SET category = 'nutrient'
WHERE category IS NULL
  AND common_name IN (
    'Zinc deficiency of rice (Khaira)',
    'Iron deficiency of groundnut',
    'Blossom-end rot of tomato',
    'Nitrogen deficiency'
  );

-- Telugu and Hindi text. Machine-assisted drafts that a native speaker and an
-- agronomist have not reviewed yet; the app says so and offers the English text.
-- Chemical guidance is left in English on purpose.
UPDATE public.diseases AS d
SET translations = v.translations
FROM (
  VALUES
('Early blight', $json${"te": {"common_name": "ముందు వచ్చే ఆకు మాడు తెగులు", "symptoms": "పాత ఆకులపై వలయాకార గీతలతో ముదురు గోధుమ మచ్చలు; ఆకులు పసుపు రంగుకు మారి రాలడం; టమాటాలో కాయ తొడిమ దగ్గర మచ్చలు.", "management_cultural": "టమాటా కుటుంబ పంటలను ఇతర పంటలతో మార్చి వేయండి; తెగులు సోకిన మొక్కల అవశేషాలను తీసివేయండి; గాలి బాగా ఆడేలా చూడండి; మొక్కలకు ఊతం ఇవ్వండి; పై నుండి నీరు చల్లడం మానండి.", "prevention": "తెగులు లేని విత్తనం, నారు వాడండి; మల్చింగ్ చేయండి; నత్రజని ఎక్కువ కాకుండా సమతుల్య పోషణ ఇవ్వండి."}, "hi": {"common_name": "अगेती झुलसा", "symptoms": "पुरानी पत्तियों पर गोल छल्लों वाले गहरे भूरे धब्बे; पत्तियाँ पीली होकर गिरना; टमाटर में डंठल के पास फल पर धब्बे।", "management_cultural": "टमाटर कुल की फसलों को दूसरी फसलों से बदलकर लगाएँ; रोगग्रस्त अवशेष हटाएँ; हवा का आना-जाना सुधारें; पौधों को सहारा दें; ऊपर से सिंचाई न करें।", "prevention": "रोगमुक्त बीज और पौध लगाएँ; मल्च बिछाएँ; अधिक नाइट्रोजन से बचते हुए संतुलित पोषण दें।"}}$json$::jsonb),
('Late blight', $json${"te": {"common_name": "ఆలస్యంగా వచ్చే ఆకు మాడు తెగులు", "symptoms": "వేగంగా పెరిగే నీటితో తడిసినట్లున్న మచ్చలు; తేమ వాతావరణంలో ఆకుల అడుగున తెల్లని బూజు; దుంపల్లో గట్టి గోధుమ రంగు కుళ్లు.", "management_cultural": "పారవేసిన దుంపల కుప్పలను, తానుగా మొలిచిన మొక్కలను నాశనం చేయండి; ఎక్కువ కాలం పంట మార్పిడి చేయండి; గ్రీన్‌హౌస్‌లో గాలి ఆడనివ్వండి; దగ్గరలోని తెగులు సోకిన మొక్కలను తీసివేయండి.", "prevention": "ధృవీకరించిన విత్తన దుంపలు నాటండి; వాతావరణాన్ని బట్టి తెగులు ముప్పును గమనించండి; తెగులు సోకిన మొక్కలను త్వరగా తీసివేయండి."}, "hi": {"common_name": "पछेती झुलसा", "symptoms": "तेज़ी से बढ़ते पानी-भरे धब्बे; नम मौसम में पत्तियों की निचली सतह पर सफ़ेद फफूंद; कंदों में सख्त भूरी सड़न।", "management_cultural": "फेंके हुए कंदों के ढेर और अपने-आप उगे पौधे नष्ट करें; लंबा फसल चक्र अपनाएँ; ग्रीनहाउस में हवा आने दें; आसपास के रोगग्रस्त पौधे हटाएँ।", "prevention": "प्रमाणित बीज आलू लगाएँ; मौसम के अनुसार झुलसा के जोखिम पर नज़र रखें; रोगग्रस्त पौधे जल्दी हटाएँ।"}}$json$::jsonb),
('Bacterial leaf blight', $json${"te": {"common_name": "బాక్టీరియా ఆకు ఎండు తెగులు", "symptoms": "ఆకులపై నీటితో తడిసినట్లున్న మచ్చలు అలల అంచులతో బూడిద-తెలుపు రంగుకు మారడం; తెగులు సోకిన నారు వాడిపోవచ్చు.", "management_cultural": "తట్టుకునే రకాలు వాడండి; నత్రజని సమతుల్యంగా ఇవ్వండి; ఆకులు తడిగా ఉన్నప్పుడు పొలంలో పని చేయవద్దు; తెగులు సోకిన మొక్కలను పీకేయండి.", "prevention": "ధృవీకరించిన తెగులు లేని విత్తనం వాడండి; పొలాన్ని శుభ్రంగా ఉంచండి; నత్రజని ఎక్కువ వేయవద్దు; నీటి లోతు సరిగా ఉంచండి."}, "hi": {"common_name": "जीवाणु पत्ती झुलसा", "symptoms": "पत्तियों पर पानी-भरे धब्बे जो लहरदार किनारों के साथ धूसर-सफ़ेद हो जाते हैं; रोगग्रस्त पौध मुरझा सकती है।", "management_cultural": "प्रतिरोधी किस्में लगाएँ; नाइट्रोजन संतुलित दें; पत्तियाँ गीली हों तब खेत में काम न करें; रोगग्रस्त पौधे उखाड़ दें।", "prevention": "प्रमाणित रोगमुक्त बीज लें; खेत साफ रखें; अधिक नाइट्रोजन न दें; पानी की गहराई सही रखें।"}}$json$::jsonb),
('Rice blast', $json${"te": {"common_name": "వరి అగ్గి తెగులు", "symptoms": "ఆకులపై బూడిద రంగు మధ్యభాగం, గోధుమ అంచులతో నూలుకండె ఆకారపు మచ్చలు; తీవ్రమైతే మెడ, కంకి కుళ్లడం.", "management_cultural": "మొక్కల సాంద్రత, నత్రజనిని సరిచేయండి; అనువైన చోట పొలాన్ని తడి-పొడిగా మార్చండి; తెగులుకు ఆశ్రయమిచ్చే కలుపు తీయండి.", "prevention": "తట్టుకునే రకాలు నాటండి; నత్రజని ఎక్కువ వేయవద్దు; పిలకలు, పొట్ట దశల్లో గమనించండి."}, "hi": {"common_name": "धान का झोंका (ब्लास्ट) रोग", "symptoms": "पत्तियों पर धूसर बीच और भूरे किनारों वाले आँख के आकार के धब्बे; गंभीर स्थिति में गर्दन और बाली की सड़न।", "management_cultural": "पौधों की दूरी और नाइट्रोजन ठीक रखें; जहाँ उचित हो खेत को बारी-बारी से गीला और सूखा रखें; रोग को आश्रय देने वाले खरपतवार हटाएँ।", "prevention": "प्रतिरोधी या सहनशील किस्में लगाएँ; अधिक नाइट्रोजन न दें; कल्ले और गाभा अवस्था में निगरानी करें।"}}$json$::jsonb),
('Leaf rust', $json${"te": {"common_name": "గోధుమ ఆకు తుప్పు తెగులు", "symptoms": "ఆకులపై చిన్న నారింజ-గోధుమ పొక్కులు; ఆకులు పసుపు రంగుకు మారి ముందే ఎండిపోవడం; గింజ సరిగా నిండకపోవడం.", "management_cultural": "తట్టుకునే రకాలు పెంచండి; తానుగా మొలిచిన గోధుమ మొక్కలను నాశనం చేయండి; ముప్పు ఎక్కువ ఉన్న ప్రాంతాల్లో ఆలస్యంగా విత్తవద్దు.", "prevention": "పొలంలో పొక్కుల స్థాయిని గమనించండి; ధృవీకరించిన విత్తనం వాడండి; సమతుల్య పోషణ ఇవ్వండి."}, "hi": {"common_name": "गेहूँ का पत्ती रतुआ (भूरा रतुआ)", "symptoms": "पत्तियों पर छोटे नारंगी-भूरे फफोले; पत्तियाँ पीली होकर समय से पहले सूखना; दाना कम भरना।", "management_cultural": "प्रतिरोधी किस्में उगाएँ; अपने-आप उगे गेहूँ को नष्ट करें; अधिक जोखिम वाले क्षेत्रों में देर से बुवाई न करें।", "prevention": "खेत में फफोलों के स्तर पर नज़र रखें; प्रमाणित बीज लें; संतुलित उर्वरता रखें।"}}$json$::jsonb),
('Stripe rust', $json${"te": {"common_name": "గోధుమ చారల తుప్పు తెగులు", "symptoms": "ఆకు ఈనెలకు సమాంతరంగా పసుపు-నారింజ పొక్కుల చారలు; తీవ్రమైతే దిగుబడి బాగా తగ్గుతుంది.", "management_cultural": "తట్టుకునే రకాలు; సకాలంలో విత్తడం; తానుగా మొలిచిన గోధుమ, గడ్డి జాతి ఆశ్రయ మొక్కలను తీసివేయండి.", "prevention": "చల్లని తేమ కాలంలో ముందుగానే పరిశీలించండి; శుభ్రమైన విత్తనం వాడండి; తెగులు ఎప్పుడూ ఉండే ప్రాంతాల్లో తట్టుకోలేని రకాలు వేయవద్దు."}, "hi": {"common_name": "गेहूँ का पीला रतुआ (धारीदार रतुआ)", "symptoms": "पत्ती की नसों के समानांतर पीले-नारंगी फफोलों की धारियाँ; गंभीर संक्रमण से उपज काफी घटती है।", "management_cultural": "प्रतिरोधी किस्में; समय पर बुवाई; अपने-आप उगे गेहूँ और घास वाले आश्रयी पौधे हटाएँ।", "prevention": "ठंडे नम मौसम में जल्दी निरीक्षण करें; साफ बीज लें; जहाँ रोग हमेशा रहता है वहाँ संवेदनशील किस्में न लगाएँ।"}}$json$::jsonb),
('Northern corn leaf blight', $json${"te": {"common_name": "మొక్కజొన్న ఆకు ఎండు తెగులు", "symptoms": "ఆకులపై పొడవైన దీర్ఘవృత్తాకార బూడిద-ఆకుపచ్చ మచ్చలు; అవి కలిసిపోవచ్చు; వరుసగా మొక్కజొన్న వేస్తే ఎక్కువవుతుంది.", "management_cultural": "ఈ తెగులు సోకని పంటలతో మార్పిడి చేయండి; అనువైన చోట అవశేషాలను దున్ని కప్పండి; తట్టుకునే హైబ్రిడ్లు వాడండి.", "prevention": "తట్టుకునే హైబ్రిడ్లు నాటండి; పరాగ సంపర్కం తర్వాత కింది ఆకులను పరిశీలించండి; అవశేషాలను సరిగా తొలగించండి."}, "hi": {"common_name": "मक्का का उत्तरी पत्ती झुलसा", "symptoms": "पत्तियों पर लंबे अंडाकार धूसर-हरे धब्बे; धब्बे आपस में मिल सकते हैं; लगातार मक्का लगाने पर अधिक।", "management_cultural": "ऐसी फसलों से चक्र अपनाएँ जिन्हें यह रोग नहीं लगता; जहाँ उचित हो जुताई से अवशेष दबाएँ; सहनशील संकर लगाएँ।", "prevention": "प्रतिरोधी संकर लगाएँ; परागण के बाद निचली पत्तियाँ देखें; अवशेषों का सही प्रबंध करें।"}}$json$::jsonb),
('Maize streak virus', $json${"te": {"common_name": "మొక్కజొన్న చారల వైరస్ తెగులు", "symptoms": "లేత ఆకుల ఈనెల వెంట సన్నని పసుపు చారలు; మొక్క గిడసబారి కంకి సరిగా ఏర్పడదు; ఆకులపై పసుపు మొజాయిక్ కనిపించవచ్చు.", "management_cultural": "గడ్డి కలుపు తీసి వైరస్‌ను మోసే దీపపు పురుగులను తగ్గించండి; త్వరగా విత్తండి; తట్టుకునే హైబ్రిడ్లు వాడండి.", "prevention": "ఈ వైరస్‌ను తట్టుకునే హైబ్రిడ్లు వాడండి; తెగులు ఎప్పుడూ ఉండే ప్రాంతాల్లో ఆలస్యంగా విత్తవద్దు; సోకిన మొక్కలను పీకేయండి."}, "hi": {"common_name": "मक्का धारी विषाणु", "symptoms": "नई पत्तियों की नसों के साथ पतली पीली धारियाँ; बौनापन और भुट्टे का कम विकास; पत्तियों पर पीली चितकबरी बनावट हो सकती है।", "management_cultural": "घास वाले खरपतवार हटाकर रोग फैलाने वाले फुदकों को कम करें; जल्दी बोएँ; सहनशील संकर लगाएँ।", "prevention": "इस विषाणु को सहने वाले संकर लगाएँ; जहाँ रोग हमेशा रहता है वहाँ देर से बुवाई न करें; रोगग्रस्त पौधे उखाड़ दें।"}}$json$::jsonb),
('Cotton leaf curl disease', $json${"te": {"common_name": "పత్తి ఆకు ముడత తెగులు", "symptoms": "లేత ఆకులు పైకి ముడుచుకుని మందంగా మారడం; ఈనెలు ఉబ్బడం; మొక్క గిడసబారి కాయలు తగ్గడం.", "management_cultural": "సోకిన మొక్కలను తీసివేయండి; తెల్లదోమను అదుపులో ఉంచండి; దగ్గరలో తెగులు సోకిన ఆశ్రయ మొక్కలు లేకుండా చూడండి.", "prevention": "దొరికే చోట తట్టుకునే రకాలు నాటండి; వైరస్ లేని నాటు సామగ్రి వాడండి; నారుమడిలో కాంతిని ప్రతిఫలించే మల్చ్ వాడండి."}, "hi": {"common_name": "कपास का पत्ती मरोड़ रोग", "symptoms": "नई पत्तियाँ ऊपर की ओर मुड़ना और मोटी होना; नसें फूलना; पौधे बौने और टिंडे कम।", "management_cultural": "रोगग्रस्त पौधे हटाएँ; सफेद मक्खी को नियंत्रित रखें; आसपास रोगग्रस्त आश्रयी पौधे न रहने दें।", "prevention": "जहाँ मिलें प्रतिरोधी किस्में लगाएँ; विषाणुमुक्त रोपण सामग्री लें; नर्सरी में प्रकाश लौटाने वाली मल्च लगाएँ।"}}$json$::jsonb),
('Alternaria leaf spot of cotton', $json${"te": {"common_name": "పత్తి ఆల్టర్నేరియా ఆకు మచ్చ తెగులు", "symptoms": "ఆకులపై తరచుగా వలయాలతో గుండ్రని ముదురు మచ్చలు; తేమ కాలంలో ఆకులు రాలడం.", "management_cultural": "పంట మార్పిడి చేయండి; పొటాష్ సమతుల్యంగా ఇవ్వండి; మరీ దగ్గరగా నాటవద్దు.", "prevention": "పంట అవశేషాలను నాశనం చేయండి; మొగ్గ, కాయ దశల్లో పరిశీలించండి."}, "hi": {"common_name": "कपास का अल्टरनेरिया पत्ती धब्बा", "symptoms": "पत्तियों पर अक्सर छल्लों वाले गोल गहरे धब्बे; नम मौसम में पत्तियाँ गिरना।", "management_cultural": "फसल चक्र अपनाएँ; पोटाश का संतुलित पोषण दें; बहुत घनी रोपाई न करें।", "prevention": "फसल अवशेष नष्ट करें; कली और टिंडे बनने के समय निरीक्षण करें।"}}$json$::jsonb),
('Late blight of potato', $json${"te": {"common_name": "బంగాళాదుంప ఆలస్య మాడు తెగులు", "symptoms": "టమాటా ఆలస్య మాడు తెగులుకు కారణమైన జీవే కారణం; దుంప తొక్క కింద గోధుమ చారల కుళ్లు.", "management_cultural": "దుంపలు కప్పబడేలా మట్టి ఎగదోయండి; పొడి వాతావరణంలో తవ్వండి; మంచి దుంపలనే నిల్వ చేయండి.", "prevention": "ధృవీకరించిన విత్తన దుంపలు; పారవేసిన దుంపల కుప్పలు తొలగించడం; ఎక్కువ కాలం పంట మార్పిడి."}, "hi": {"common_name": "आलू का पछेती झुलसा", "symptoms": "टमाटर के पछेती झुलसा वाला ही रोगाणु; कंदों में छिलके के नीचे भूरी धारीदार सड़न।", "management_cultural": "कंदों को बचाने के लिए मिट्टी चढ़ाएँ; सूखे मौसम में खुदाई करें; केवल अच्छे कंद भंडार करें।", "prevention": "प्रमाणित बीज कंद; फेंके हुए कंदों के ढेर हटाना; लंबा फसल चक्र।"}}$json$::jsonb),
('Potato scab', $json${"te": {"common_name": "బంగాళాదుంప గజ్జి తెగులు", "symptoms": "దుంప పైభాగంలో గరుకైన బెరడు లాంటి మచ్చలు; రూపం, మార్కెట్ నాణ్యత తగ్గుతుంది; ఆకులు సాధారణంగా ఆరోగ్యంగా ఉంటాయి.", "management_cultural": "వీలైతే నేల pH ను 5.2-5.5 దగ్గర ఉంచండి; దుంప ఏర్పడే దశలో తగినంత నీరు ఇవ్వండి; పంట మార్పిడి చేయండి.", "prevention": "గజ్జి లేని విత్తనం వాడండి; పచ్చి పశువుల ఎరువు వేయవద్దు; మొలిచిన 2-5 వారాల మధ్య నేల తేమ సమంగా ఉంచండి."}, "hi": {"common_name": "आलू का स्कैब (पपड़ी रोग)", "symptoms": "कंद की सतह पर खुरदरे कॉर्क जैसे धब्बे; दिखावट और बाज़ार गुणवत्ता घटती है; पत्तियाँ आमतौर पर स्वस्थ रहती हैं।", "management_cultural": "जहाँ संभव हो मिट्टी का pH 5.2-5.5 के पास रखें; कंद बनने के समय पर्याप्त सिंचाई करें; फसल चक्र अपनाएँ।", "prevention": "स्कैब-मुक्त बीज लें; ताज़ा गोबर न डालें; अंकुरण के 2-5 सप्ताह बाद तक मिट्टी में एक समान नमी रखें।"}}$json$::jsonb),
('Anthracnose on chili', $json${"te": {"common_name": "మిరప పండు కుళ్లు తెగులు (ఆంత్రాక్నోజ్)", "symptoms": "కాయలు, ఆకులపై లోపలికి కుంగిన ముదురు మచ్చలు; కాయలు రాలవచ్చు; తేమలో గులాబీ రంగు బీజాల గుంపులు.", "management_cultural": "సోకిన కాయలను తీసివేయండి; నీరు పోయేలా చేయండి; కాయలకు గాయాలు కాకుండా చూడండి; మొక్కల మధ్య దూరం పెంచండి.", "prevention": "శుభ్రమైన విత్తనం వాడండి; మల్చింగ్ చేయండి; సమయానికి కోయండి; పంట అవశేషాలను నాశనం చేయండి."}, "hi": {"common_name": "मिर्च का फल सड़न (एन्थ्रेक्नोज)", "symptoms": "फल और पत्तियों पर धँसे हुए गहरे धब्बे; फल गिर सकते हैं; नमी में गुलाबी बीजाणुओं के समूह।", "management_cultural": "रोगग्रस्त फल हटाएँ; जल निकास सुधारें; फलों को चोट से बचाएँ; पौधों की दूरी बढ़ाएँ।", "prevention": "साफ बीज लें; मल्च बिछाएँ; समय पर तुड़ाई करें; फसल अवशेष नष्ट करें।"}}$json$::jsonb),
('Chili leaf curl virus', $json${"te": {"common_name": "మిరప ఆకు ముడత వైరస్", "symptoms": "ఆకులు కిందికి ముడుచుకోవడం, పసుపు రంగు, గిడసబారిన పెరుగుదల; కాయ కట్టడం తగ్గడం.", "management_cultural": "సోకిన మొక్కలను పీకేయండి; వైరస్‌ను మోసే తెల్లదోమను అదుపులో ఉంచండి; సోకిన టమాటా, మిరప పొలాల దగ్గర నాటవద్దు.", "prevention": "దొరికే చోట తట్టుకునే హైబ్రిడ్లు; నారుమడికి వల రక్షణ; సమతుల్య పోషణ."}, "hi": {"common_name": "मिर्च का पत्ती मरोड़ विषाणु", "symptoms": "पत्तियाँ नीचे की ओर मुड़ना, पीलापन, रुकी हुई बढ़वार; फल कम लगना।", "management_cultural": "रोगग्रस्त पौधे उखाड़ें; विषाणु फैलाने वाली सफेद मक्खी को नियंत्रित रखें; रोगग्रस्त टमाटर या मिर्च के खेत के पास न लगाएँ।", "prevention": "जहाँ मिलें प्रतिरोधी संकर; नर्सरी पर जाली; संतुलित पोषण।"}}$json$::jsonb),
('Powdery mildew of mango', $json${"te": {"common_name": "మామిడి బూడిద తెగులు", "symptoms": "పూత, ఆకులు, పిందెలపై తెల్లని పొడి లాంటి పెరుగుదల; తీవ్రమైతే పూత మాడి పిందెలు రాలడం.", "management_cultural": "గాలి ఆడేలా కత్తిరించండి; తీవ్రంగా సోకిన పూగుత్తులను తీసివేయండి; నీరు సమతుల్యంగా ఇవ్వండి.", "prevention": "పూత సమయంలో గమనించండి; తోటను శుభ్రంగా ఉంచండి; పూతకు ముందు నత్రజని ఎక్కువ వేయవద్దు."}, "hi": {"common_name": "आम का चूर्णिल आसिता (सफेद चूर्ण रोग)", "symptoms": "बौर, पत्तियों और छोटे फलों पर सफ़ेद चूर्ण जैसी परत; गंभीर स्थिति में बौर झुलसना और फल गिरना।", "management_cultural": "हवा के लिए छँटाई करें; अधिक रोगग्रस्त बौर हटाएँ; संतुलित सिंचाई करें।", "prevention": "फूल आने के समय निगरानी करें; बाग साफ रखें; बौर से पहले अधिक नाइट्रोजन न दें।"}}$json$::jsonb),
('Anthracnose of mango', $json${"te": {"common_name": "మామిడి మచ్చ తెగులు (ఆంత్రాక్నోజ్)", "symptoms": "పండ్లు, ఆకులు, కొమ్మలపై కుంగిన ముదురు మచ్చలు; పూత మాడటం; కోత తర్వాత పండు కుళ్లు.", "management_cultural": "ఎండు కొమ్మలను కత్తిరించండి; అలవాటు ఉన్న చోట పిందెలకు సంచులు కట్టండి; సరైన పక్వతలో కోయండి.", "prevention": "తోటను శుభ్రంగా ఉంచండి; పూత సమయంలో పై నుండి నీరు చల్లవద్దు; సిఫారసు ఉన్న చోట కోత తర్వాత వేడి నీటి శుద్ధి చేయండి."}, "hi": {"common_name": "आम का एन्थ्रेक्नोज (श्यामवर्ण)", "symptoms": "फल, पत्तियों और टहनियों पर धँसे हुए गहरे धब्बे; बौर झुलसना; तुड़ाई के बाद फल सड़ना।", "management_cultural": "सूखी टहनियाँ काटें; जहाँ चलन हो छोटे फलों पर थैली चढ़ाएँ; सही पकाव पर तुड़ाई करें।", "prevention": "बाग साफ रखें; फूल के समय ऊपर से सिंचाई न करें; जहाँ सलाह हो तुड़ाई के बाद गर्म पानी से उपचार करें।"}}$json$::jsonb),
('Sigatoka leaf spot', $json${"te": {"common_name": "అరటి సిగటోకా ఆకు మచ్చ తెగులు", "symptoms": "పసుపు చారలు క్రమంగా పసుపు వలయంతో గోధుమ మచ్చలుగా మారడం; ఆకులు ముందే ఎండి దిగుబడి తగ్గడం.", "management_cultural": "నీరు పోయేలా చేయండి; తీవ్రంగా సోకిన ఆకులను తీసివేయండి; మొక్కల సంఖ్య సరిగా ఉంచండి.", "prevention": "టిష్యూ కల్చర్ మొక్కలు వాడండి; ఆకు మచ్చల స్థాయిని గమనించండి; ముఖ్యంగా పొటాష్‌తో సమతుల్య పోషణ ఇవ్వండి."}, "hi": {"common_name": "केले का सिगाटोका पत्ती धब्बा", "symptoms": "पीली धारियाँ जो पीले घेरे वाले भूरे धब्बों में बदलती हैं; पत्तियाँ समय से पहले सूखने से उपज घटती है।", "management_cultural": "जल निकास सुधारें; अधिक रोगग्रस्त पत्तियाँ हटाएँ; पौधों की सही संख्या रखें।", "prevention": "टिशू कल्चर पौधे लगाएँ; पत्ती धब्बों के स्तर पर नज़र रखें; खासकर पोटाश के साथ संतुलित पोषण दें।"}}$json$::jsonb),
('Banana bunchy top', $json${"te": {"common_name": "అరటి వెర్రి తల తెగులు", "symptoms": "ఆకులు, మధ్య ఈనెపై ముదురు ఆకుపచ్చ చారలు; ఆకులు నిటారుగా, గట్టిగా గుత్తిగా ఉండటం; మొక్క గిడసబారి గెల వేయకపోవడం.", "management_cultural": "సోకిన దుబ్బులను పూర్తిగా తీసివేయండి; దీన్ని మోసే పేనుబంకను (Pentalonia nigronervosa) అదుపులో ఉంచండి; తెగులు ఉన్న ప్రాంతాల నుండి పిలకలు తేవద్దు.", "prevention": "వైరస్ పరీక్ష చేసిన నాటు సామగ్రి వాడండి; పిలకల రవాణాకు దేశ నిబంధనలు పాటించండి; గ్రామం అంతా కలిసి సోకిన మొక్కలను తీసివేయండి."}, "hi": {"common_name": "केले का गुच्छ शीर्ष रोग", "symptoms": "पत्तियों और मध्य शिरा पर गहरी हरी धारियाँ; पत्तियाँ सीधी, कड़ी और गुच्छे में; पौधे बौने, फल नहीं।", "management_cultural": "रोगग्रस्त पूरे झुंड को हटाएँ; इसे फैलाने वाले माहू (Pentalonia nigronervosa) को नियंत्रित रखें; रोग वाले क्षेत्र से रोपण सामग्री न लाएँ।", "prevention": "विषाणु-जाँची रोपण सामग्री लें; पुत्तियों के लिए राष्ट्रीय नियमों का पालन करें; पूरे गाँव के साथ मिलकर रोगग्रस्त पौधे हटाएँ।"}}$json$::jsonb),
('Late leaf spot', $json${"te": {"common_name": "వేరుశనగ ఆలస్య ఆకు మచ్చ తెగులు (టిక్కా)", "symptoms": "పాత ఆకులపై ముదురు గోధుమ నుండి నల్లని మచ్చలు; ఆకులు రాలడం; కాయ నిండడం తగ్గడం.", "management_cultural": "ధాన్యపు పంటలతో రెండేళ్ల మార్పిడి; అవశేషాలను లోతుగా దున్నండి; మరీ దగ్గరగా విత్తవద్దు.", "prevention": "తట్టుకునే రకాలు; త్వరగా విత్తడం; తేమ తగ్గేలా కలుపు తీయడం."}, "hi": {"common_name": "मूंगफली का पछेती पत्ती धब्बा (टिक्का)", "symptoms": "पुरानी पत्तियों पर गहरे भूरे से काले धब्बे; पत्तियाँ गिरना; फलियाँ कम भरना।", "management_cultural": "अनाज के साथ दो साल का फसल चक्र; अवशेषों की गहरी जुताई; घनी बुवाई न करें।", "prevention": "प्रतिरोधी किस्में; जल्दी बुवाई; नमी घटाने के लिए खरपतवार नियंत्रण।"}}$json$::jsonb),
('Groundnut rust', $json${"te": {"common_name": "వేరుశనగ తుప్పు తెగులు", "symptoms": "ఆకులపై చిన్న నారింజ-గోధుమ పొక్కులు; ఆకులు పసుపు రంగుకు మారి రాలడం; తేమ వాతావరణంలో వేగంగా వ్యాపించడం.", "management_cultural": "త్వరగా విత్తండి; సీజన్ చివరి పంట వేయవద్దు; తానుగా మొలిచిన మొక్కలను నాశనం చేయండి.", "prevention": "ఎక్కువ మంచు లేదా వర్షం తర్వాత గమనించండి; కొంతవరకు తట్టుకునే రకాలు వాడండి; పొలాన్ని శుభ్రంగా ఉంచండి."}, "hi": {"common_name": "मूंगफली का रतुआ", "symptoms": "पत्तियों पर छोटे नारंगी-भूरे फफोले; पत्तियाँ पीली होकर गिरना; नम मौसम में तेज़ी से फैलना।", "management_cultural": "जल्दी बुवाई करें; मौसम के अंत की फसल न लगाएँ; अपने-आप उगे पौधे नष्ट करें।", "prevention": "भारी ओस या बारिश के बाद निगरानी करें; मध्यम प्रतिरोधी किस्में लगाएँ; खेत साफ रखें।"}}$json$::jsonb),
('Tomato mosaic virus', $json${"te": {"common_name": "టమాటా మొజాయిక్ వైరస్", "symptoms": "ఆకులపై లేత, ముదురు ఆకుపచ్చ మచ్చలు కలిసి ఉండటం; ఆకులు వంకర పోవడం; పండు పరిమాణం తగ్గడం; చల్లని వాతావరణంలో ఎక్కువవడం.", "management_cultural": "సోకిన మొక్కలను తీసివేయండి; పనిముట్లను శుద్ధి చేయండి; తడిగా ఉన్న మొక్కలను ముట్టుకోవద్దు; తట్టుకునే రకాలు వాడండి.", "prevention": "వైరస్ పరీక్ష చేసిన విత్తనం వాడండి; పొగాకును దగ్గరకు రానివ్వవద్దు; గ్రీన్‌హౌస్‌లో మొక్కల మధ్య చేతులు కడుక్కోండి."}, "hi": {"common_name": "टमाटर मोज़ेक विषाणु", "symptoms": "पत्तियों पर हल्के और गहरे हरे चितकबरे धब्बे; पत्तियाँ विकृत होना; फल छोटे रहना; ठंडे मौसम में लक्षण बढ़ना।", "management_cultural": "रोगग्रस्त पौधे हटाएँ; औज़ार कीटाणुरहित करें; गीले पौधों को न छुएँ; प्रतिरोधी किस्में लगाएँ।", "prevention": "विषाणु-जाँचा बीज लें; तंबाकू दूर रखें; ग्रीनहाउस में पौधों के बीच हाथ धोएँ।"}}$json$::jsonb),
('Rice sheath blight', $json${"te": {"common_name": "వరి పాము పొడ తెగులు", "symptoms": "నీటి మట్టం దగ్గర ఆకు తొడిమలపై అండాకారపు బూడిద-ఆకుపచ్చ మచ్చలు; సోకిన భాగంపై గట్టి శిలీంధ్ర గుళికలు; కంకిలో తాలు గింజలు.", "management_cultural": "నత్రజని మితంగా వేయండి; పిలకలు మరీ దట్టంగా రాకుండా చూడండి; వీలైతే పొలంలో నీటిని కొద్దిరోజులు తీసివేయండి.", "prevention": "పంట మార్పిడి; శిలీంధ్ర గుళికలు కప్పబడేలా లోతుగా దున్నండి; పైరు పడిపోకుండా చూడండి."}, "hi": {"common_name": "धान का शीथ झुलसा (पर्णच्छद अंगमारी)", "symptoms": "पानी की सतह के पास पत्ती के आवरण पर अंडाकार धूसर-हरे धब्बे; रोगग्रस्त भाग पर फफूंद की कड़ी गोलियाँ; बाली में खाली दाने।", "management_cultural": "नाइट्रोजन सीमित रखें; बहुत घने कल्ले न होने दें; जहाँ संभव हो खेत का पानी थोड़े समय के लिए निकालें।", "prevention": "फसल चक्र; फफूंद की गोलियाँ दबाने के लिए गहरी जुताई; फसल को गिरने से बचाएँ।"}}$json$::jsonb),
('Red rot of sugarcane', $json${"te": {"common_name": "చెరకు ఎర్ర కుళ్లు తెగులు", "symptoms": "మూడో లేదా నాలుగో ఆకు కొన నుండి అంచుల వెంట వాడిపోవడం; చీల్చిన గడలో ఎర్రబడిన లోపలి భాగంపై అడ్డంగా తెల్లని మచ్చలు; గడలు ఎండిపోవడం.", "management_cultural": "సోకిన దుబ్బులను త్వరగా తీసి నాశనం చేయండి; ఒక సీజన్ వరితో, తర్వాత ఇతర పంటలతో మార్పిడి చేయండి; సోకిన పంటను కార్శిగా ఉంచవద్దు.", "prevention": "తెగులు లేని నర్సరీ నుండి ఆరోగ్యకరమైన ముచ్చెలు నాటండి; స్థానికంగా సిఫారసు చేసిన తట్టుకునే రకాలు వాడండి; నీరు నిలవకుండా చూడండి."}, "hi": {"common_name": "गन्ने का लाल सड़न रोग", "symptoms": "तीसरी या चौथी पत्ती सिरे से किनारों के साथ मुरझाना; चीरने पर गन्ने का भीतरी भाग लाल और उसमें आड़े सफ़ेद धब्बे; गन्ने सूख जाना।", "management_cultural": "रोगग्रस्त झुंड जल्दी निकालकर नष्ट करें; एक मौसम धान और उसके बाद दूसरी फसलें लगाएँ; रोगग्रस्त फसल की पेड़ी न रखें।", "prevention": "रोगमुक्त नर्सरी से स्वस्थ टुकड़े लगाएँ; स्थानीय रूप से सुझाई प्रतिरोधी किस्में लें; जलभराव से बचें।"}}$json$::jsonb),
('Sugarcane smut', $json${"te": {"common_name": "చెరకు కాటుక తెగులు", "symptoms": "మధ్య మొవ్వు పొడవైన నల్లని పొడి కొరడాలా మారడం, మొదట దానిపై సన్నని తెల్లని పొర ఉండటం; మొక్కలు గిడసబారి గడలు సన్నగా ఉండటం.", "management_cultural": "బీజాలు వ్యాపించకుండా కోసే ముందు కొరడాను సంచితో కప్పండి, తర్వాత దుబ్బు మొత్తం తీసి నాశనం చేయండి; సోకిన పొలంలో కార్శి పంట వేయవద్దు.", "prevention": "నమ్మకమైన నర్సరీ నుండి ఆరోగ్యకరమైన లేదా వేడి శుద్ధి చేసిన ముచ్చెలు వాడండి; తట్టుకునే రకాలు నాటండి."}, "hi": {"common_name": "गन्ने का कंडुआ रोग", "symptoms": "बीच की कोंपल लंबे काले धूल-भरे कोड़े जैसी हो जाना, शुरू में पतली सफ़ेद झिल्ली से ढकी; पौधे बौने और गन्ने पतले।", "management_cultural": "बीजाणु न फैलें इसलिए काटने से पहले कोड़े को थैली से ढकें, फिर पूरा झुंड निकालकर नष्ट करें; रोगग्रस्त खेत में पेड़ी न लें।", "prevention": "भरोसेमंद नर्सरी से स्वस्थ या गर्मी से उपचारित टुकड़े लें; प्रतिरोधी किस्में लगाएँ।"}}$json$::jsonb),
('Early shoot borer of sugarcane', $json${"te": {"common_name": "చెరకు పీక పురుగు", "symptoms": "ఒకటి నుండి మూడు నెలల పంటలో మధ్య మొవ్వు ఎండిపోవడం (డెడ్ హార్ట్); అది తేలిగ్గా ఊడి వచ్చి చెడు వాసన వస్తుంది; మొదలు దగ్గర చిన్న రంధ్రాలు.", "management_cultural": "బోదెల వెంట చెరకు చెత్తతో మల్చింగ్ చేయండి; పెసర వంటి పప్పుధాన్యాన్ని అంతర పంటగా వేయండి; ఎండిన మొవ్వులున్న పిలకలను తీసి నాశనం చేయండి.", "prevention": "సీజన్‌లో త్వరగా నాటండి; ఈ పురుగును తట్టుకునే రకాలు వాడండి; లేత పంటను తరచుగా పరిశీలించండి."}, "hi": {"common_name": "गन्ने का अगेती प्ररोह बेधक", "symptoms": "एक से तीन महीने की फसल में बीच की कोंपल सूखना (मृत केंद्र); वह आसानी से निकल आती है और बदबू देती है; आधार के पास छोटे छेद।", "management_cultural": "मेड़ों पर गन्ने की सूखी पत्तियों की मल्च बिछाएँ; मूंग जैसी दलहन की अंतर-फसल लें; सूखी कोंपल वाले प्ररोह निकालकर नष्ट करें।", "prevention": "मौसम में जल्दी रोपाई करें; इस कीट को सहने वाली किस्में लें; छोटी फसल का नियमित निरीक्षण करें।"}}$json$::jsonb),
('Fall armyworm', $json${"te": {"common_name": "కత్తెర పురుగు", "symptoms": "లేత ఆకులపై పారదర్శకంగా కనిపించే చిన్న మచ్చలు; తర్వాత చిరిగిన రంధ్రాలు, సుడిలో తడి రంపపు పొట్టు లాంటి విసర్జన; కంకులకు రంధ్రాలు పడవచ్చు.", "management_cultural": "మొలకెత్తినప్పటి నుండి సుడులను తరచుగా చూడండి; చిన్న పొలాల్లో గుడ్ల గుంపులను, పురుగులను చేతితో నలిపివేయండి; మిత్ర పురుగులను కాపాడండి.", "prevention": "చుట్టుపక్కల రైతులతో కలిసి ఒకేసారి త్వరగా విత్తండి; వేర్వేరు సమయాల్లో విత్తవద్దు; రెక్కల పురుగులను గమనించడానికి లింగాకర్షక బుట్టలు వాడండి."}, "hi": {"common_name": "फॉल आर्मीवर्म (सैनिक कीट)", "symptoms": "नई पत्तियों पर छोटे पारदर्शी धब्बे; बाद में फटे हुए छेद और गोभ में गीले बुरादे जैसा मल; भुट्टों में छेद हो सकते हैं।", "management_cultural": "अंकुरण से ही गोभ नियमित देखें; छोटे खेतों में अंडों के समूह और इल्लियाँ हाथ से मसलें; मित्र कीट बचाएँ।", "prevention": "पड़ोसियों के साथ एक ही समय पर जल्दी बोएँ; अलग-अलग समय पर बुवाई न करें; पतंगों पर नज़र के लिए फेरोमोन ट्रैप लगाएँ।"}}$json$::jsonb),
('Brown planthopper', $json${"te": {"common_name": "వరి సుడిదోమ", "symptoms": "మొక్కలు పసుపు, తర్వాత గోధుమ రంగుకు మారి గుండ్రని ప్రాంతాల్లో ఎండి (సుడి) వ్యాపించడం; పిలకల మొదళ్ల దగ్గర చిన్న గోధుమ పురుగులు గుంపుగా ఉండటం.", "management_cultural": "ఉధృతి మొదట్లో పొలంలో నీటిని మూడు నాలుగు రోజులు తీసివేయండి; నత్రజని ఎక్కువ వేయవద్దు; సాలీళ్లు, ఇతర మిత్ర పురుగులను కాపాడండి.", "prevention": "తట్టుకునే రకాలు వేయండి; వరి తర్వాత వెంటనే వరి వేయవద్దు; పిలకల దశ నుండి పూత వరకు మొక్కల మొదళ్లను పరిశీలించండి."}, "hi": {"common_name": "भूरा फुदका", "symptoms": "पौधे पीले, फिर भूरे होकर गोल घेरों में सूखना (हॉपर बर्न) और फैलना; कल्लों के आधार पर छोटे भूरे कीट जमा होना।", "management_cultural": "प्रकोप की शुरुआत में खेत का पानी तीन-चार दिन निकाल दें; अधिक नाइट्रोजन न दें; मकड़ियों और दूसरे मित्र जीवों को बचाएँ।", "prevention": "प्रतिरोधी किस्में उगाएँ; धान के तुरंत बाद धान न लगाएँ; कल्ले से फूल आने तक पौधों का आधार देखें।"}}$json$::jsonb),
('Yellow stem borer of rice', $json${"te": {"common_name": "వరి కాండం తొలుచు పురుగు", "symptoms": "లేత మొక్కల్లో మధ్య మొవ్వు ఎండిపోవడం (డెడ్ హార్ట్); పెద్ద మొక్కల్లో కంకి తెల్లబడి తాలు గింజలు ఉండటం (తెల్ల కంకి).", "management_cultural": "కోసిన వెంటనే నేలను దున్ని మొదళ్లలోని పురుగులు, ప్యూపాలను నాశనం చేయండి; నారుమడిలో గుడ్ల గుంపులను తీసివేయండి; గుడ్లపై బతికే మిత్ర పురుగులను కాపాడండి.", "prevention": "చుట్టుపక్కల రైతులతో కలిసి ఒకేసారి నాటండి; తట్టుకునే రకాలు వాడండి; నత్రజని ఎక్కువ వేయవద్దు."}, "hi": {"common_name": "धान का पीला तना छेदक", "symptoms": "छोटे पौधों में बीच की कोंपल सूखना (मृत केंद्र); बड़े पौधों में बाली सफ़ेद और दाने खाली (सफ़ेद बाली)।", "management_cultural": "कटाई के तुरंत बाद जुताई करके ठूँठ की इल्लियाँ और प्यूपा नष्ट करें; नर्सरी में अंडों के समूह हटाएँ; अंडों पर पलने वाले मित्र कीट बचाएँ।", "prevention": "पड़ोसियों के साथ एक ही समय पर रोपाई करें; सहनशील किस्में लें; अधिक नाइट्रोजन न दें।"}}$json$::jsonb),
('Tomato fruit borer', $json${"te": {"common_name": "టమాటా కాయ తొలుచు పురుగు", "symptoms": "చిన్న పురుగులు లేత ఆకులను తింటాయి; పెద్ద పురుగులు కాయలకు గుండ్రని రంధ్రాలు చేసి శరీరంలో కొంత భాగం బయట ఉంచి తింటాయి.", "management_cultural": "దెబ్బతిన్న కాయలను, పురుగులను ఏరి నాశనం చేయండి; ఎర పంటగా బంతి వరుసలు నాటండి; రెక్కల పురుగులను గమనించడానికి లింగాకర్షక బుట్టలు వాడండి.", "prevention": "టమాటా పూతకు వచ్చినప్పుడు బంతి మొగ్గ దశలో ఉండేలా నాటండి; పూలు, కాయలను ప్రతి వారం పరిశీలించండి; పంట అవశేషాలను నాశనం చేయండి."}, "hi": {"common_name": "टमाटर का फल छेदक", "symptoms": "छोटी इल्लियाँ कोमल पत्तियाँ खाती हैं; बड़ी इल्लियाँ फल में गोल छेद करके शरीर का कुछ भाग बाहर रखकर खाती हैं।", "management_cultural": "क्षतिग्रस्त फल और इल्लियाँ इकट्ठा करके नष्ट करें; गेंदे की कतारें फँसाने वाली फसल के रूप में लगाएँ; पतंगों पर नज़र के लिए फेरोमोन ट्रैप लगाएँ।", "prevention": "गेंदा ऐसे लगाएँ कि टमाटर में फूल आने पर वह कली में हो; फूल और फल हर सप्ताह देखें; फसल अवशेष नष्ट करें।"}}$json$::jsonb),
('Pink bollworm', $json${"te": {"common_name": "గులాబీ రంగు కాయ తొలుచు పురుగు", "symptoms": "పూలు విచ్చుకోకుండా గులాబీ పువ్వులా ముడుచుకుని ఉండటం; మొగ్గలు, లేత కాయలు రాలడం; విచ్చిన కాయల్లో రంగు మారిన దూది, జంటగా అతుక్కున్న గింజలు.", "management_cultural": "ముడుచుకున్న పూలను, దెబ్బతిన్న కాయలను ఏరి నాశనం చేయండి; రెక్కల పురుగులను గమనించడానికి లింగాకర్షక బుట్టలు వాడండి; సమయానికి పంటను ముగించి కట్టెను తొలగించండి.", "prevention": "స్థానికంగా సిఫారసు చేసిన స్వల్పకాలిక రకాలను చుట్టుపక్కల రైతులతో కలిసి ఒకేసారి విత్తండి; కార్శి పంట ఉంచవద్దు; పత్తి కట్టె, గింజలను పొలంలో ఉంచవద్దు."}, "hi": {"common_name": "गुलाबी सुंडी", "symptoms": "फूल बंद रहकर गुलाब जैसे दिखना; कलियाँ और छोटे टिंडे गिरना; खुले टिंडों में दागदार रुई और जुड़े हुए दोहरे बीज।", "management_cultural": "गुलाब जैसे बंद फूल और क्षतिग्रस्त टिंडे चुनकर नष्ट करें; पतंगों पर नज़र के लिए फेरोमोन ट्रैप लगाएँ; फसल समय पर समाप्त करके डंठल हटाएँ।", "prevention": "स्थानीय रूप से सुझाई कम अवधि की किस्में पड़ोसियों के साथ एक ही समय पर बोएँ; पेड़ी फसल न रखें; कपास के डंठल और बीज खेत में न छोड़ें।"}}$json$::jsonb),
('Chilli thrips', $json${"te": {"common_name": "మిరప తామర పురుగులు", "symptoms": "ఆకులు పైకి ముడుచుకుని, ముడతలు పడి చిన్నగా ఉండటం; మొక్కలు గిడసబారడం; పూలు, పిందెలు రాలవచ్చు.", "management_cultural": "జొన్న తర్వాత మిరప వేయవద్దు, ఉల్లితో కలిపి వేయవద్దు; నారుపై నీరు చల్లండి; బాగా దెబ్బతిన్న కొమ్మలను తీసివేయండి.", "prevention": "ముఖ్యంగా పొడి వాతావరణంలో లేత ఆకుల అడుగుభాగాన్ని తరచుగా పరిశీలించండి; వల కింద ఆరోగ్యకరమైన నారు పెంచండి."}, "hi": {"common_name": "मिर्च का थ्रिप्स", "symptoms": "पत्तियाँ ऊपर की ओर मुड़ना, सिकुड़ना और छोटी रहना; पौधे बौने; फूल और छोटे फल गिर सकते हैं।", "management_cultural": "ज्वार के बाद या प्याज के साथ मिर्च न लगाएँ; पौध पर पानी छिड़कें; अधिक प्रभावित टहनियाँ हटाएँ।", "prevention": "खासकर सूखे मौसम में नई पत्तियों की निचली सतह बार-बार देखें; जाली के नीचे स्वस्थ पौध तैयार करें।"}}$json$::jsonb),
('Zinc deficiency of rice (Khaira)', $json${"te": {"common_name": "వరిలో జింక్ లోపం (ఖైరా)", "symptoms": "నాటిన రెండు నుండి నాలుగు వారాల్లో పాత ఆకులపై తుప్పు-గోధుమ మచ్చలు; పిలకలు తక్కువగా ఉండి మొక్కలు గిడసబారడం; ఎదుగుదల ఒకేలా లేకపోవడం.", "management_cultural": "నేల పరీక్ష చేయించండి; వీలైన చోట పొలాన్ని కొంతకాలం ఆరనివ్వండి; సేంద్రియ పదార్థం వేయండి.", "prevention": "ముఖ్యంగా క్షార నేలలు లేదా ఎప్పుడూ నీరు నిలిచే పొలాల్లో నాటే ముందు నేల పరీక్ష చేయించండి; తట్టుకునే రకాలు ఎంచుకోండి."}, "hi": {"common_name": "धान में जिंक की कमी (खैरा)", "symptoms": "रोपाई के दो से चार सप्ताह बाद पुरानी पत्तियों पर जंग जैसे भूरे धब्बे; कम कल्लों वाले बौने पौधे; असमान बढ़वार।", "management_cultural": "मिट्टी की जाँच कराएँ; जहाँ संभव हो खेत को कुछ समय सूखने दें; जैविक पदार्थ डालें।", "prevention": "रोपाई से पहले मिट्टी की जाँच कराएँ, खासकर क्षारीय या हमेशा पानी भरी मिट्टी में; सहनशील किस्में चुनें।"}}$json$::jsonb),
('Iron deficiency of groundnut', $json${"te": {"common_name": "వేరుశనగలో ఇనుము లోపం", "symptoms": "లేత ఆకులు పసుపు రంగుకు మారినా ఈనెలు ఆకుపచ్చగా ఉండటం; తీవ్రమైతే ఆకులు కాగితంలా తెల్లబడి ఎండిపోవడం.", "management_cultural": "నీరు పోయేలా చేయండి, ఎక్కువ నీరు పెట్టవద్దు; సేంద్రియ పదార్థం వేయండి; నేల pH పరీక్ష చేయించండి.", "prevention": "క్షార లేదా సున్నపు నేలల్లో తట్టుకునే రకాలు ఎంచుకోండి; నీరు నిలవకుండా చూడండి."}, "hi": {"common_name": "मूंगफली में लोहे की कमी", "symptoms": "सबसे नई पत्तियाँ पीली पर नसें हरी रहना; गंभीर स्थिति में पत्तियाँ कागज़ जैसी सफ़ेद होकर सूखना।", "management_cultural": "जल निकास सुधारें और अधिक पानी न दें; जैविक पदार्थ डालें; मिट्टी का pH जाँचें।", "prevention": "क्षारीय या चूने वाली मिट्टी में सहनशील किस्में चुनें; जलभराव से बचें।"}}$json$::jsonb),
('Blossom-end rot of tomato', $json${"te": {"common_name": "టమాటా కాయ అడుగు కుళ్లు", "symptoms": "కాయ అడుగున చిన్న గోధుమ మచ్చ పెరిగి, ముదురు రంగుకు మారి, కుంగి తోలులా అవుతుంది; ఇది అంటువ్యాధి కాదు.", "management_cultural": "లోతుగా, క్రమంగా నీరు పెట్టండి; తేమ సమంగా ఉండేలా మల్చింగ్ చేయండి; దెబ్బతిన్న కాయలను తీసివేయండి.", "prevention": "నేల ఒకసారి ఎండి ఒకసారి తడవకుండా చూడండి; నత్రజని ఎక్కువ వేయవద్దు; నేల pH, కాల్షియం పరీక్ష చేయించండి."}, "hi": {"common_name": "टमाटर का फल के निचले सिरे का सड़न", "symptoms": "फल के निचले सिरे पर छोटा भूरा धब्बा जो बढ़कर गहरा, धँसा और चमड़े जैसा हो जाता है; यह संक्रमण नहीं है।", "management_cultural": "गहरी और नियमित सिंचाई करें; नमी एक समान रखने के लिए मल्च बिछाएँ; प्रभावित फल हटाएँ।", "prevention": "मिट्टी को बार-बार बहुत सूखा और बहुत गीला न होने दें; अधिक नाइट्रोजन न दें; मिट्टी का pH और कैल्शियम जाँचें।"}}$json$::jsonb),
('Nitrogen deficiency', $json${"te": {"common_name": "నత్రజని లోపం", "symptoms": "కింది పాత ఆకులు మొదట లేత ఆకుపచ్చ, తర్వాత పసుపు రంగుకు మారడం; మొక్కజొన్నలో ఆకు కొన నుండి మధ్య ఈనె వెంట V ఆకారంలో పసుపు; ఎదుగుదల సన్నగా, నెమ్మదిగా ఉండటం.", "management_cultural": "నేల పరీక్ష చేయించండి; కంపోస్ట్ లేదా పశువుల ఎరువు వేయండి; పప్పుధాన్యాలతో మార్పిడి చేయండి; వేళ్ల దగ్గర నీరు నిలవడం లేదా మరీ పొడిగా ఉండటం లేదని చూడండి.", "prevention": "నేల పరీక్ష ఆధారంగా పోషణ ప్రణాళిక వేయండి; నష్టం తగ్గేలా స్థానిక సలహా ప్రకారం విడతలుగా వేయండి."}, "hi": {"common_name": "नाइट्रोजन की कमी", "symptoms": "निचली पुरानी पत्तियाँ पहले हल्की हरी और फिर पीली होना; मक्का में पत्ती के सिरे से मध्य शिरा के साथ V आकार का पीलापन; बढ़वार पतली और धीमी।", "management_cultural": "मिट्टी की जाँच कराएँ; खाद या कंपोस्ट डालें; दलहन के साथ फसल चक्र अपनाएँ; देखें कि जड़ों में पानी भरा या बहुत सूखा तो नहीं।", "prevention": "मिट्टी की जाँच के आधार पर पोषण की योजना बनाएँ; नुकसान घटाने के लिए स्थानीय सलाह के अनुसार किस्तों में दें।"}}$json$::jsonb)
) AS v (common_name, translations)
WHERE lower(d.common_name) = lower(v.common_name)
  AND d.translations IS DISTINCT FROM v.translations;

COMMIT;
