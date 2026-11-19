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
  );

COMMIT;