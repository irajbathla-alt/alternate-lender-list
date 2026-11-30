# v0.5 — REF-001 batch 003 (PDF 201–300)
Confidential independent R&D. All 100 pages rendered in 25 four-page sheets and visually examined sequentially. Each page receives its own note; this is not a word-for-word transcription or Sanskrit certification. Prior versions preserved below. Source coordinates are PDF / printed page, and S.S. denotes Samarangana Sutradhara as discussed by D. N. Shukla. No external material used.

## Added source findings and implementation controls
| ID | Source | Finding | Model treatment |
|---|---|---|---|
| B03-01 | 202/207 | Six measurement types are distinguished, many sculptural; comparative component heights also described. | Store measure type, physical dimension, unit and measurement basis; avoid mixing sculpture and residential dimensions. |
| B03-02 | 203/208, quoting Acharya on Manasara XXXV | Height/breadth ratios: 1 Santika (peaceful), 5/4 Paustika (strong/rich), 3/2 Jayada (joy-giving), 7/4 Sarvakamika/Dhanada (good in every way/wealth-giving), 2 Adbhuta (marvellous). | Candidate traditional proportional classification, not empirically demonstrated stability or wealth. Exact match only in prototype, no tolerance or ranking implied. Scope of architectural object must be established. |
| B03-03 | 203–205/208–210 | Several angula/hasta and measuring-rod types; p208's 18-inch hasta approximation and p209's modern-foot equivalence differ; p210 also lists a 6-angula Hasta in a separate table. | Store named unit tradition and conversion provenance, never silently convert feet to hastas; no universal modern conversion. |
| B03-04 | 206–212/211–217 | Ayadi is a set of six tests; Shukla distinguishes two main computational traditions and additional Vayas quotient. The favorable-count rule on p211 is not fully specified. | Implement exact remainder arithmetic only for explicitly supplied canonical units and chosen formula family; no automatic overall auspicious score. |
| B03-05 | 210/215 | Manasara: Aya=(8L) mod12, Vyaya=(9B) mod10, Rksa=(8L) mod27, Yoni=(3B) mod8, Vara=(9C) mod7, Tithi=(9C) mod30. L length, B breadth, C circumference in printed formula. | Separate family; require explicitly defined integer inputs in source-specific unit, not guessed conversion or silently substitute height for C. |
| B03-06 | 210–211/215–216 | Other texts: Yoni=(3P) mod8, Vyaya=(3P) mod14 OR (9P) mod10, Aya=(8P) mod12, Rksa=(8P) mod27, Tithi=(8P) mod30, Vara=(8P) mod7, Vayas=floor(8P/27). P perimeter. | Return both Vyaya variants if text unspecified, as alternatives not independent scores; Vayas is quotient not remainder. |
| B03-07 | 208–209/213–214 | Eight Yoni categories; odd generally auspicious, even inauspicious; Dhvaja preferred. Quoted discussion maps remainder 1 east, 2 SE, 3 S etc; zero NE, warned against. Various texts use different inputs. | Store Yoni index and traditional parity association; preserve raw zero and display zero as eighth category; do not infer measured bearing from computed Yoni or universally penalize a south-facing house. |
| B03-08 | 211/216 | P=11 worked example: Yoni 1, Vyaya 5/9, Aya 4, Rksa 7, Tithi 28, Vara 4, Vayas 3. | Regression test all results; retain note that surrounding group description of Vyaya (12) differs from divisors 14/10. |
| B03-09 | 212–219/217–224 | Chandas as building aspect; four independent profiles in Mankad's analysis, two combinatorial procedures. | Record profile/typology separately. No wealth inference from profile. The 49th pattern example on printed p222 contains '59'; no silent correction. |
| B03-10 | 221–250/227–256 | Settlement categories, street layouts, water, gardens, transport, markets and occupational allocations. | Optional neighborhood context dataset, not residential directional rule. Exclude caste/social segregation prescriptions. |
| B03-11 | 255–258/261–264, S.S. 8.2, 8.48–62 | Jangala dry, Anupa water-rich, Sadharana mixed; soil/site descriptions include debris, hollowness, vegetation and water. | Distinguish environmental context from measurable site evidence. Professional soil/drainage assessment separate; never taste soil. |
| B03-12 | 259/265, S.S. 8.66 | Town site preference: north, northeast or east declivity with raised middle (mirror-like). | Town-only traditional criterion, not automatic residential score. |
| B03-13 | 259/265, S.S. ch48 | House ground: declivity SE/fire quarter (fear of fire), S (death), SW (ailments), W (loss of grain/wealth), NW (foreign residence/quarrels/ailments), central depression worst; text treats these as traditional consequences. | Store candidate directional slope associations with source and context; do not predict harm, illness, or actual wealth loss. Modern safety independent. |
| B03-14 | 259/265, S.S. ch20 | Immediate house surroundings: unequal left/right levels, hollow or low rear disfavored; westward slope with frontal projection identified as fittest in this specific discussion. | Preserve exception/possible tension with ch48 and ch8; require definition of house front, left/right observation frame and projection. No generic west slope penalty. |
| B03-15 | 259/265, Yukti-kalpataru 136–137 | Raised center with E/NE slope; north declivity linked to wealth, west to loss of peace/prosperity, central depression to poverty, border depression to happiness. South decline linked to sanitation/disease. | Source-specific traditional association; record high/low points and slope vectors, not simply compass facing. Never equate with flood or disease risk. |
| B03-16 | 265–266/271–272 | S.S. ch12 spatial lines and convergence fractions at town scale; cardinal roads preferred, hill terrain exception to diagonal street avoidance. | Retain fractions for later diagram/source verification before residential Marma mapping. Terrain exception applies to streets, not universal house alignment. |
| B03-17 | 276/282, S.S. X.104–106; Agni Purana 108 | Lakshmi and Kubera images at main door, both facing east, traditionally associated with prosperity, peace and happiness of town. | Optional cultural practice, not proof of wealth effect or neutralization of any defect. |
| B03-18 | 277/283 | Temples face inward toward town; image carved on town-facing wall prescribed if temple orientation rule violated. | Explicit source-supported historical remedy for temple context ONLY; no application to residential door faults. Printed eighth direction repeats East; unresolved. |
| B03-19 | 286–288/292–294 | S.S. square town preference conflicts with Mayamata/Devi Purana shape flexibility, other Puranas favor circular, Agni/Kalika favorable bow examples. | Separate town geometry from lot/house geometry; preserve contradictions. Do not assign household penalties from town shape. |
| B03-20 | 290–294/296–300 | Author expressly argues for modern adaptation and treats fortifications/religious town dedications as obsolete in civic planning; emphasizes spacing, ventilation and infrastructure. | Modern liveability and actual risk layer independent from traditional alignment. Historical recommendations not binding today. |
| B03-21 | 296–300/303–307 | Residential, royal, devotional and public buildings explicitly separated. Architectural preliminaries (orientation, grid, measurement, Ayadi, Chandas) and nonarchitectural rites listed separately. | Enforce property scope and distinguish ritual from geometry. Foundations in printed p306 are historical, not modern engineering specs. |

## Prototype: calculation only
The accompanying `ayadi_engine_v0_5.py` implements B03-05–08 and the ratio lookup in B03-02. It uses integer canonical units for modular calculations; dimensions that cannot be expressed without a verified conversion/rounding method remain unknown. No formula chooses the measured facing of a home. No gain/loss monetary prediction, weighting or calendar recommendations. The printed worked example is a regression fixture. The previous Vedha and gate logic remains unchanged in `rule_engine_v0_2.py`.

## Source continuity and ambiguity
All 100 supplied PDF pages exist; printed numbers are 206–224, part divider, 227–300, part divider, then 303–307. Unnumbered openings explicitly marked as inferred; no claim that unprinted divider/verso numbers constitute missing content. Preserve p208–210 unit inconsistencies; p216 Vyaya group/divisor discrepancy; p222 59/49 pattern mismatch; p251 length/area conversion anomaly; p278 duplicated NE in diagram; p283 repeated East in eighth-direction list. Sanskrit verse verification and exact source editions remain pending. Page register contains the actual observed content and does not mark full-page scholarly signoff. No final weights or remedies claiming guaranteed neutralization.

## Progress
REF-001 sequential visual overview 300/827; total 300/2233 (13.4%). Prior targeted readings excluded from this count. Next REF-001 PDF 301–400, dedicated residential architecture. Independent confidential project; no external deployment.


---

# Archived prior version 0.4 (retained for provenance)

# v0.4 — REF-001 batch 002 (PDF 101–200)
Confidential independent R&D. Every supplied page image in this range was inspected and assigned a page note; not a word-for-word transcription or certified Sanskrit translation. Printed pp.118–119 and 152–153 appear absent. The previous versions are preserved below, with this update taking precedence where they conflict. All citations in this section are REF-001, PDF / printed page.

## New rule and control register
| ID | Source | Finding | Model behavior | Status |
|---|---|---|---|---|
| B02-01 | 174/179 | Five fundamental canons: Dinnirnaya (orientation), Vastu-pada-vinyasa (site plan), Mana (proportions), Ayadi-Sadvarga (six canons), Patakadi-Sat-Chandas (building character). | Separate these modules; do not assign weights by assuming equal importance. | Framework |
| B02-02 | 186–191/191–196; S.S. 13.3–5 | Paramasayika 81 for residences/palaces and Indra temple; 100 for other temples/pavilions, 64 for settlements/camps. | Default 9×9 residential grid under S.S.; retain scope and alternate source traditions. | Candidate geometry rule |
| B02-03 | 190–191/195–196 | Brahma nine central cells; four adjacent cardinal deities six cells each; eight inner corner deities one cell each; outer 32 deities, eight double shares; 45 deities occupy 81 cells. | Preserve grouped allocations. Exact deity positions require appendix verification, not invented coordinates. | Counts verified in synopsis |
| B02-04 | 182–184/187–189 | Brihat Samhita describes vulnerable regions; S.S. treats certain intersections as points. Nine atimarmas in B.S.; line intersections and center have differing severity. | Source-specific point/region representation, not universal buffer. Record placement of doors, walls, columns, beams and windows; defer precise geometry to appendix. | Candidate; scope pending |
| B02-05 | 156/161 | Manasara XXXVI synopsis considers Brahmasthana unfit for residential building, generally places family shrine there, domestic functions around. | Flag central occupation for Manasara-specific assessment; do not convert to universal structural prohibition. | Source-specific |
| B02-06 | 190/195; 156/161; 174/179 | S.S. uses nine central cells as site reference for building center; Manasara prescribes central arrangement; early central post analogy. | Distinguish site center, building center, courtyard, shrine and structural post. Preserve conflict/interpretation rather than automatic deduction. | Control |
| B02-07 | 175–178/180–183 | Gnomon and shadow geometry establish cardinal axes; texts differ in equatorial and other latitude methods. | Record true north, method, uncertainty, survey date when applicable. Do not use orientation guessed from images. | Measurement control |
| B02-08 | 115/116; 157/162 | S.S. synopsis door height seven hastas and width half; Manasara commonly 2:1 with alternatives; author notes use context. | Store source-specific ratios and exceptions; do not impose historical dimensions on modern homes. | Candidate, no scoring |
| B02-09 | 113/114; 117/120 | House declivity, corridors, orientation, materials and Vedha addressed. Barren/gravelly/loose land and central door listed among defects in synopsis. | Record actual slope, soil, circulation and entrance wall-relative position; verify detailed rule and scope before deducting. | Candidate |
| B02-10 | 116/117 | Masonry chapter enumerates 20 qualities and defects; emphasizes walls not straying/falling/breaking. | Separate practical structural inspection from traditional score; no professional safety certification. | Control |
| B02-11 | 108/109; 117/120 | Santika on failed seating of nail/pillar and disturbed, spoiled or damaged building elements; fruit stock and worship; new houses under a year mentioned. | Historical ritual record only. No guaranteed correction, no automatic point recovery; physical repairs and safety independent. | Remedy lead |
| B02-12 | 104–105/105–106; 148/151; 167/172 | Soil/topography, vegetation and water examined; different soil classifications across sources. | Store source-specific site criteria; modern drainage/geotechnical evidence separate. Exclude caste-based assignment. | Control |
| B02-13 | 112–113/113–114; 152/157; 164/169 | One-to-ten-room Sala typology in S.S.; terms in southern texts may designate larger mansions. | Identify layout type, source and occupancy; no automatic equation to modern bedroom count. | Control |
| B02-14 | 139–140/142–143; 149–165/154–170 | Shukla compares northern/southern sources, disputes Acharya's universal Manasara lineage and Bhattacharyya's dating. | Track original work, commentator, edition, quoted lineage and disagreement. No independent-vote inflation. | Control |
| B02-15 | 192–198/197–203 | Mankad solar spectrum/deity analogies, traditional diurnal associations and aliases. | Store in symbolic evidence layer only; not validated causal health/wealth rules. | Excluded from causal scoring |
| B02-16 | 200/205 | Aparajita Kamada 81 residences, Bhadraka 64 settlements; square for houses/towns/temples, round wells, semicircular tanks. | Alternative grid terminology; distinguish plot vs water feature shapes. | Candidate, source-specific |
| B02-17 | 183/188; 195/200 | B.S. nine especially vulnerable points; Agni Purana lists twelve Marmas; author discusses open spaces. | Preserve variant counts, do not merge into a fabricated map; verify appendix and original context. | Candidate |

## Geometry specification (proposed software convention, not a textual formula)
With surveyed axes and a rectangular site of width W and height H, normalized local coordinates u=x/W and v=y/H are mapped to column floor(9u)+1 and row floor(9v)+1, for 0<=u,v<1, north-to-south rows and west-to-east columns. Boundary points are handled explicitly; nonrectangular shapes require an agreed reference boundary and uncertainty. Cells in rows 4–6 and columns 4–6 constitute the nine-cell central block under the illustrative rectangular convention. Record separate site and building footprints; do not select a reference geometry silently. Exact perimeter deity map and marma coordinates are not yet verified. Room polygon overlap by cell is preferable to centroid-only classification, but is a design choice, not a traditional rule.

## Source integrity and scoring
Printed p191 has apparent 'eighty-nine' wording contradicted by repeated 81 in pp194–196; preserve transcription discrepancy, use corroborated 81 provisionally. Printed p204's grid table contains apparent numeric irregularities; preserve rather than silently repair. Distinguish original S.S. chapter numbering from Shukla's rearranged numbering: original chapter 42 Santika was identified in batch 001, rearranged XLVII on printed p120. Earlier historical social prescriptions, omens and unverified scientific analogies remain excluded from scoring. No final numeric weights or new numerical penalties added; prior Vedha distance prototype unchanged. Compatibility is not a prediction of financial, health or career outcomes.

## Progress
Sequential visual overview: REF-001 200/827, total corpus 200/2233, excluding earlier targeted readings from this count. Full scholarly signoff remains pending. Next batch REF-001 PDF 201–300. The page register retains raw corrupted OCR for provenance but the notes were based on rendered pages. No public deployment, no external research.


---

# Archived prior version 0.3 (retained for provenance)

# Confidential Vastu Property Intelligence — v0.3
## REF-001 / Batch 001 / PDF pages 1–100
Incremental supplement to v0.2; preserve all previous candidate rules. All 100 page images examined in sequence and individually logged. This is a visual reading pass, not a certified line-by-line Sanskrit translation. Printed pages 8–9 and 72–73 appear absent in the supplied scan. No source material reconstructed. No external research or deployment.

## New source-grounded requirements
| ID | REF-001 PDF / printed | Extracted finding | Proposed model control |
|---|---|---|---|
| F01 | 30/29; 43/42; 49/48 | Civil houses, palace architecture and devotional architecture treated separately. | Require property scope; do not score residential property using exclusively temple or palace rules. |
| F02 | 32–33/31–32 | Author calls for correlation of texts and actual buildings. | Mark traditional textual support separately from modern empirical evidence; record contradictory evidence. |
| F03 | 36/35; 38–39/37–38 | Planning extends beyond the house; land topography and soil examination fundamental. | Capture site boundary, surroundings, ground elevation and soil information independently of floor-plan features. |
| F04 | 37/36; 47/46; 97/98 | Mandala, grid, measurements, Siras and Marma-vedha feature in planning. | Maintain distinct site and structure geometries; defer exact grid and marma assignments until relevant chapters read. |
| F05 | 37/36 | Ayadi six perimeter formulas differ among works. | Store formula variants by text; do not merge or calculate absent formula parameters. |
| F06 | 39/38, S.S. ch.8 | Loose and porous soil discouraged in the cited historical text. | Record as historical site criterion; no engineering judgment from historical labels; professional geotechnical assessment separate. |
| F07 | 42/41; 90/91; 96/97 | Orientation by gnomon; east-west determination, seasonal and latitude-dependent shadows. | Require stated north reference and measurement uncertainty; accept surveyed orientation; avoid inferring direction from photo alone. |
| F08 | 72/71 | Early Sutras recognize central supporting pillar and quadrangular or circular sites. | Prohibit blanket penalty for a central structural support or circular site; retain context and resolve later prescriptions. |
| F09 | 63/62; 68/67; 78/79; 83/84 | Different traditions; authors may borrow or quote same text. | Preserve underlying text, commentator, secondary author and school; deduplicate claims by original lineage, not number of books. |
| F10 | 94/95; Visvakarma synopsis ch.54 | Straight and winding stairs both prescribed. | Capture stair geometry; do not infer a prohibition on a winding stair or direction from this synopsis. |
| F11 | 95–96/96–97 | Roofing/drainage, water supply, site and northline part of planning. | Capture drainage and water separately; modern inspection independent; no unsupported directional outcome. |
| F12 | 98/99 | S.S. original chapter 42 covers Santika (propitiatory measures). | Add remedy research target; no remedy effect or score recovery until actual passage verified. |

## Rule object schema (design decision)
rule_id; reference_id; PDF_page; printed_page; original_text; original_chapter_verse; commentator; school; property_scope; feature; measurement_definition; precondition; condition; exception; traditional_association; evidence_status; lineage_key; conflicts; severity_candidate; remedy_candidate; modern_safety_override. Unknowns explicitly null. No final feature weights assigned.

## Batch closure
100/827 REF-001 pages received this sequential visual pass. Next sequential batch REF-001 PDF 101–200. Prior targeted review remains recorded separately. No change to v0.2 numerical rule behavior; this batch supplies source classification, input requirements, exclusions and a roadmap. Full line-level signoff remains pending for all pages, especially Sanskrit captions and original verse verification. No caste-based historical classification will be used in scoring. Score is a traditional compatibility assessment, not a calibrated forecast of health, wealth or career.


---

# Archived prior version 0.2 (retained for provenance)

# Vastu Property Intelligence — Confidential R&D v0.2

This is an incremental supplement to model_v0.1.md, not a completed corpus interpretation. All three source PDFs were reopened directly. The page inventory covers 2,233 pages; detailed reading and translation remain incomplete. No user verification is required. No external sources or deployment used.

## Newly inspected passages and candidate rules

All page numbers are explicit PDF / printed book coordinates. The original works are secondary scholarly treatments of classical texts. A clear reading of an English passage is not equivalent to a verified translation of every underlying Sanskrit verse.

| ID | Source (PDF / printed) | Reading | Model implementation and limits |
|---|---|---|---|
| E04 | R1 327 / 334, S.S. 39.11–17 | Utsanga: house and Vastu doors in same direction; Hinabahu: house on left when entering Vastu; Purnabahu: house on right; Pratyaksaya: Vastu door at hind part of house. First and third auspicious; second and fourth inauspicious. | Record the relationship of plot gate to house, not just compass bearing. Use explicit relationship classification, not an invented angular tolerance; unresolved geometry is unknown. |
| E05 | R1 330 / 337 | Dvara-Vedha is an obstruction of doors, related by Shukla to light and air; road, tree, corner, wall, pillar, water channel, temple among examples. Distance of twice house height removes Vedha in the cited rule. References: Matsya Purana 255.14; Agni Purana 104.34; Brihat Samhita 53.76. | Compute distance / house height for a confirmed relevant obstruction. At or beyond 2, no Vedha under this particular rule (extension beyond exactly 2 is model interpretation). Below 2 flag potential deviation, not automatic harm. Modern sightlines, tree stability, daylight, egress and privacy independent. |
| E06 | R1 328 / 335, S.S. 39.35–37; 48.91 onward | Door should be well laid, good-looking, appropriate materials and direction, not disproportionately high/low, frames neither thin nor crooked; noisy closing and self-closing described as inauspicious. Seventeen named defects enumerated. | Door condition feature. No penalty for code-required self-closing fire doors; no mapping of Sanskrit defect labels until translated. |
| E07 | R1 326–327 / 333–334; R3 255–256 / 236–237 | Shukla describes a usual 2:1 ratio, residential 3:1 in Visvakarma-prakasa and Brihat Samhita, alternative S.S. formulas. Bhattacharyya also distinguishes domestic and temple rules. | Measure height and width; record traditions separately, no modern requirement or fixed penalty. |
| E08 | R1 329 / 336; R3 256 / 237 | Auspicious entrance decorations including Lakshmi, pitchers, leaves, fruits and other motifs. | Optional cultural practice; no demonstrated reversal of a spatial defect; no score restoration. |
| H05 | R1 309–311 / 316–318 | Catussala: four sides of open quadrangle; Trisala three, Dvisala two, Ekasala one. Ten broad forms include combinations of these. | Recognize courtyard typology if present. Do not equate modern rectangular floor-plan wings with ancient Sala automatically. |
| H06 | R1 311 / 318 | Musa/Bhadra developed as an opening admitting air/light; placement and number differentiate Sala subtypes. | Record openings and daylight/ventilation as features; precise subtype mapping pending. |
| H07 | R1 333 / 340 | Residential Garbhagrha described as central compound with reservoir, covered in the cited account; distinct from temple sanctum. | Preserve context; no inference that all present-day houses require a central reservoir or all central water is beneficial. |
| H08 | R1 334–337 / 341–344 | Stairs (Sopana, Nisreni), ventilators (Vatayana, Avalokana), roof apertures, roof water channels, kitchen and urinal appear in glossary/description. | Feature vocabulary; direction prescriptions not established by these pages. |
| H09 | R1 320–322 / 327–329 | Masonry must be proportionate, straight, strong and properly aligned; weak/thin, haphazard, wrong corners and raised middle identified as defects; brick joints and mortar guidance. | Separate structural inspection; do not predict calamities. Do not infer a modern engineering tolerance from ancient text. |
| H10 | R1 323 / 330 | Timber should be selected with load-bearing capacity in mind; decayed, damaged or diseased trees listed as unsuitable among other historical criteria. | Practical material condition separated from ceremonial selection and historical species restrictions. |
| S03 | R2 341–344 / 336–339 | Shukla explicitly notes non-uniform early sets of guardians; later eight-direction set differs from Gobhila's ten-regent system and Buddhist/Jain variants. | School/version field required. Do not convert a deity association into room rule or economic outcome. |
| X01 | R3 256 / 237 | Chapter transitions explicitly from domestic door discussion to temple doors; subsequent cardinal/midwall rule is in temple section. | Do not import temple midwall prescription as domestic rule. Preserve residential middle-door restriction in R1 with scope/meaning unresolved. |
| X02 | R3 254 / no visible print number | The actual PDF image is blank although surrounding printed pages are 234 and 236. | Source continuity gap: printed page 235 appears missing in supplied scan. Do not reconstruct missing text from guesswork. |

## Automated rule evaluation prototype

The new Vedha and gate-relationship rules have sufficiently explicit conditions for a small deterministic prototype. The prototype never calculates a final prosperity score. It returns traditional alignment flags and missing-input flags, with source coordinates. The gate category is an explicit classification, not inferred from a compass direction alone. Distance is measured from the door to a confirmed relevant obstruction, and must be expressed in the same units as house height. A relevant obstruction must be established; simply being nearby does not prove Vedha. No automatic remedy, physical-risk conclusion, or causal prediction is inferred.

## Remaining requirements

The full visual reading, diagrams, tables, Sanskrit passages, printed-page continuity, room-by-room directional mapping, relative weights, and scoring validation remain open. Volume I's text layer is severely corrupted; Volume II lacks a usable text layer. No claim of exhaustive extraction or empirical predictive accuracy is made. Review progress is documented in page_register_v0.2.jsonl. Page notes identify what was actually inspected and preserve all prior review statuses. Every unreviewed or unreadable passage remains explicitly pending.


---

# Archived prior version 0.1 (retained for provenance)

# Vastu Property Intelligence — confidential R&D
## Model v0.1 | Source-grounded prototype, not validated or ready for buyer use

### Corpus
REF-001: D. N. Shukla, Vastu-Sastra Vol. I, Hindu Science of Architecture, 827 PDF pages.
REF-002: D. N. Shukla, Vastu-Sastra Vol. II, Hindu Canons of Iconography & Painting, 882 PDF pages.
REF-003: T. Bhattacharyya, The Canons of Indian Art or A Study on Vastuvidya, 524 PDF pages.
Total 2,233 PDF pages. The page register contains every page and any existing extracted text. It is an inventory, not a completed reading. No page has full-page signoff. REF-001 text layer is unreliable; REF-002 is image-only. No external sources used.

### Initial rule register
PDF page and printed page are separate coordinates. References below identify inspected passages, not an exhaustive translation of the classical originals. S.S. = Samarangana Sutradhara as discussed by Shukla.

| ID | Feature | Extracted proposition / context | Source | Treatment |
|---|---|---|---|---|
| G01 | Grid | 81 padas for private houses; 64 for temples in Bhattacharyya's comparison; Aparajitaprccha table gives 81 for residential and 100 for temples/pavilions/palaces | R1 PDF 200 / printed 205; R3 PDF 238 / printed 219 | 9x9 candidate for residence; retain alternative school grids |
| G02 | Centre | Brahma occupies central portion; early texts describe central post and rites | R3 PDF 21 / printed 4, PDF 238 / printed 219 | Record centre use; do not penalize all central columns |
| G03 | Sensitive points | Agni Purana discussion lists twelve marmas and advises against building on marked locations | R1 PDF 195 / printed 200 | Flag intersection; exact coordinates and scope pending |
| G04 | Plot form | Early domestic site descriptions permit quadrangular, square, oblong and in some sources circular shapes | R3 PDF 25 / printed 8, PDF 48 / printed 31, PDF 234 / printed 215 | No universal penalty for non-square shapes |
| G05 | Drainage | Gobhila discussion prefers level site draining east or north | R3 PDF 29 / printed 12 | Traditional alignment; actual drainage independent safety check |
| G06 | Cardinal alignment | Author summarizes orientation to cardinal rather than intercardinal directions; acknowledges constraints | R3 PDF 237 / printed 218 | Record exact bearing; tolerance is a model choice, not classical fact |
| E01 | Entrance | Gobhila associates east with fame/strength, north with children/livestock, south with broad fulfilment, and advises against west/back door | R3 PDF 49 / printed 32; PDF 253 / printed 234 | Source-specific; do not rank all south doors negatively or remove egress |
| E02 | Entrance position | S.S. building bylaws advise against door in middle of house and exactly opposing doors; upper-storey doors should conform to below | R1 PDF 319 / printed 326 | Candidate flags; exact meaning of middle and scope require verse review |
| E03 | Vedha | Road/crossroad, other building, door or tree listed as frontage obstructions | R1 PDF 319 / printed 326; R3 PDF 240 / printed 221 | Record obstruction type; geometry/severity pending |
| H01 | Room relationships | Dining room near kitchen; room dimensions should support furniture and usability | R1 PDF 316 / printed 323 | Functional relationship, not proof of wealth |
| H02 | House form | Text distinguishes interior Sala and exterior Alinda, and gives a variety of model houses | R1 PDF 315–317 / printed 322–324 | Capture house typology; do not force traditional courtyard plan on modern dwelling |
| H03 | Defects | Wrong orientation, absent essential component, poor masonry, wrong materials identified as architectural defects; mystical defects discussed separately | R1 PDF 342–343 / printed 349–350 | Separate building condition and traditional flags |
| H04 | Liveability | Sanitation, ventilation, lighting and practical comfort identified in concluding remarks | R1 PDF 345 / printed 352 | Independent practical property assessment |
| S01 | Directional symbolism | Dikpala table: E Indra, SE Agni, S Yama, SW Nirriti, W Varuna, NW Vayu, N Kubera, NE Isana | R2 PDF 342 / printed 337 | Cultural reference only; no automatic room mapping or score |
| S02 | Directional variants | Gobhila's early directional deity assignments differ from later Dikpala table (e.g. SE Vayu, N Soma) | R3 PDF 49 / printed 32; R2 PDF 342 / printed 337 | Preserve distinct historical variants |
| R01 | Remedies | Rituals and auspicious ornamentation occur in the sources, but the inspected passages do not establish quantified neutralization of a specific modern residential layout defect | R1 PDF 342–343 / printed 349–350; R3 PDF 46–50 / printed 29–33 | No automatic score restoration; no unsafe or discriminatory ritual prescriptions |

### Model design (proposed, not source claims)
Input layers: surveyed plot polygon; building footprint by floor; true-north bearing and uncertainty; door facing and coordinates; room polygons; stove, sink, beds, stairs, toilets, water infrastructure and service zones; slope/drainage; obstructions; structural and moisture observations. Unknown is distinct from absent, and not applicable is distinct from unknown. No room-specific ideal direction is assumed without text verification.

Rule object: rule_id, source_reference, PDF_page, printed_page, cited_original_text, reviewed_translation, school, building_type, feature, predicate, exceptions, traditional_association, explicit_severity, evidence_status, conflicting_rule_ids, remediation_source, applicable_weight, review_status.

Evaluation: (1) scope and property type; (2) determine surveyed orientation and uncertainty; (3) overlay the selected grid; (4) test conditions using actual door positions and room geometry; (5) reconcile only within the relevant school and context, retaining disputed rules; (6) score verified applicable groups, with related rules grouped to avoid double-counting; (7) output separately source-backed traditional associations and real-world property risks.

Scoring framework: normalized feature weights w_i (sum = 1 among applicable feature groups), alignment ratings a_i in [0,1]. For known group set K, lower bound L = 100 * sum_K(w_i*a_i), upper bound U = L + 100 * sum_unknown(w_i). Coverage C = 100 * sum_K(w_i). A point score, if appropriate, is 100 * sum_K(w_i*a_i)/sum_K(w_i). Withhold score if evidence coverage is insufficient. Exact weights, rating scales, threshold and overrides are unassigned until the source extraction is complete. Distinguish source confidence from property measurement confidence. Do not infer empirical wealth, career, disease or family outcome probabilities from alignment scores.

Candidate weight methodology: evidence of residential applicability, textual emphasis (explicit importance, rule strength, repetition of independent sources rather than duplicated quotations), and explicit consequence language. Separate source confidence from weights. Document disagreements; compare sensitivity across alternative weight schemes; no fabricated training data or ML claims.

Output: Vastu compatibility score or range, evidence coverage, traditional wealth/career and health/harmony associations only where supported, top 3 source-supported deviations, remedies classified as source-supported cultural practice, physical improvement, or unverified. Building safety, local code and normal home inspection remain independent and take priority. Never advise removing load-bearing elements, blocking exits, tasting soil or using discriminatory historical caste rules. No final buyer's guide yet.

### Remaining research gates
1. Verify every page including front matter, diagrams, tables, Sanskrit anthology, errata and blank scans. Record section, page meaning, relevant rules or reason not applicable; reconcile source/page references.
2. Compare the original verses, source terminology and translations; map all residential room, entrance, plot, water and stair rules. Resolve or retain conflicting variants, review modern applicability and source confidence.
3. Review actual remediation evidence and restrictions. No presumed neutralization.
4. Complete and test feature weights, scoring coverage and sensitivity; test synthetic floor plans for direction, boundaries, missing data and conflicts before any buyer-facing use.
